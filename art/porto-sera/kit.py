"""STRADA / Porto Sera building kit.

Shared pieces for the street buildings in buildings.py, built the same way
as hotel.py: meshes from coordinates in metres, named components, flat
material colours that export.py bakes into vertex colours.

Facade-local coordinates: x runs along the facade from its left end as seen
from the street, y is depth (0 = facade plane, negative = towards the street),
z is up from the sidewalk. The footprint is W x D, centred on the origin,
with face 0 (the main front) looking down Blender -Y, as for Hotel Stella.

Every helper honours Kit.far: the distance level keeps silhouettes, glass,
shutters, balconies and awnings as single quads or boxes and drops the rest.
"""
import bpy as b, math, os, random
from math import pi, sin, cos
from mathutils import Vector

SANS = os.getenv('STRADA_SANS', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf')
SERIF = os.getenv('STRADA_SERIF', '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf')


def rgb(h):
    return tuple(((int(h[j:j + 2], 16) / 255) ** 2.2 for j in (0, 2, 4))) + (1.0,)


class Kit:
    def __init__(self, W, D, seed, far):
        b.ops.wm.read_factory_settings(use_empty=True)
        self.s = b.context.scene
        self.s.unit_settings.system = 'METRIC'
        self.W, self.D, self.far = W, D, far
        self.rnd = random.Random(seed)
        self.face = 0
        self.vs, self.fs, self.ms = [], [], []
        self.signs, self.fonts, self.mats = [], {}, {}

    # Materials --------------------------------------------------------------
    def mat(self, name, h, metal=0, rough=0.7, grain=0):
        """Principled colour; grain adds Blender-only noise and bump."""
        if name in self.mats:
            return self.mats[name]
        m = b.data.materials.new(name)
        m.diffuse_color = rgb(h)
        m.use_nodes = True
        nt = m.node_tree
        pr = nt.nodes.get('Principled BSDF')
        pr.inputs['Base Color'].default_value = rgb(h)
        pr.inputs['Metallic'].default_value = metal
        pr.inputs['Roughness'].default_value = rough
        if grain:
            tex = nt.nodes.new('ShaderNodeTexCoord')
            noise = nt.nodes.new('ShaderNodeTexNoise')
            noise.inputs['Scale'].default_value = grain
            noise.inputs['Detail'].default_value = 6
            nt.links.new(tex.outputs['Object'], noise.inputs[0])
            mix = nt.nodes.new('ShaderNodeMixRGB')
            mix.inputs[1].default_value = tuple(i * 0.72 for i in rgb(h))
            mix.inputs[2].default_value = tuple(i * 1.15 for i in rgb(h))
            nt.links.new(noise.outputs[0], mix.inputs[0])
            nt.links.new(mix.outputs[0], pr.inputs[0])
            bump = nt.nodes.new('ShaderNodeBump')
            bump.inputs['Strength'].default_value = 0.35
            bump.inputs['Distance'].default_value = 0.015
            nt.links.new(noise.outputs[0], bump.inputs['Height'])
            nt.links.new(bump.outputs[0], pr.inputs['Normal'])
        self.mats[name] = m
        return m

    def glass(self, name='Glazing', h='2E3B42'):
        """Names starting with Glazing export to the game's glass slot."""
        return self.mat(name if name.startswith('Glazing') else 'Glazing ' + name, h, 0.36, 0.19)

    # Geometry ---------------------------------------------------------------
    def width(self, face=None):
        return self.W if (self.face if face is None else face) % 2 == 0 else self.D

    def pt(self, x, y, z):
        W, D = self.W, self.D
        return [(x - W / 2, y - D / 2, z), (W / 2 - y, x - D / 2, z),
                (W / 2 - x, D / 2 - y, z), (y - W / 2, D / 2 - x, z)][self.face]

    def poly(self, m, *v):
        i = len(self.vs)
        self.vs.extend(self.pt(*q) for q in v)
        self.fs.append(tuple(range(i, i + len(v))))
        self.ms.append(m)

    def box(self, m, x, y, z, a, d, h):
        """Box centred on x (along) and y (depth), from z up by h."""
        if min(a, d, h) < 0.0001:
            return
        i = len(self.vs)
        for k in (z, z + h):
            for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                self.vs.append(self.pt(x + u * a / 2, y + v * d / 2, k))
        for f in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            self.fs.append(tuple(i + j for j in f))
            self.ms.append(m)

    def prism(self, m, pts, z, h):
        """Vertical prism over a convex outline given in facade-local x, y."""
        n = len(pts)
        lo = [(x, y, z) for x, y in pts]
        hi = [(x, y, z + h) for x, y in pts]
        self.poly(m, *reversed(lo))
        self.poly(m, *hi)
        for k in range(n):
            self.poly(m, lo[k], lo[(k + 1) % n], hi[(k + 1) % n], hi[k])

    def group(self, label):
        """Flush the pending faces into one named, editable object."""
        if not self.vs:
            return None
        me = b.data.meshes.new(label)
        me.from_pydata(self.vs, [], self.fs)
        me.validate()
        me.update()
        mats = list(dict.fromkeys(self.ms))
        for m in mats:
            me.materials.append(m)
        me.polygons.foreach_set('material_index', [mats.index(m) for m in self.ms])
        ob = b.data.objects.new(label, me)
        self.s.collection.objects.link(ob)
        self.vs.clear(); self.fs.clear(); self.ms.clear()
        return ob

    def label(self, text, x, y, z, size, m, font=SANS, spacing=1.08):
        """Extruded lettering standing on the facade, readable from the street."""
        if self.far:
            return
        if font not in self.fonts:
            self.fonts[font] = b.data.fonts.load(font)
        fo = b.data.curves.new(text, 'FONT')
        fo.body = text
        fo.align_x = fo.align_y = 'CENTER'
        fo.size = size
        fo.extrude = 0.01
        fo.resolution_u = 2
        fo.space_character = spacing
        fo.font = self.fonts[font]
        fo.materials.append(m)
        ob = b.data.objects.new('Sign ' + text, fo)
        ob.location = self.pt(x, y, z)
        ob.rotation_euler = (pi / 2, 0, self.face * pi / 2)
        self.s.collection.objects.link(ob)
        self.signs.append(ob)

    # Walls ------------------------------------------------------------------
    def band(self, m, z0, z1, openings, t=0.32, x0=0, x1=None):
        """Solid wall between z0 and z1 with real openings (x0, x1, lo, hi).
        Side faces stop short of the corners so no two walls share a plane."""
        if x1 is None:
            x1 = self.width() - (t if self.face % 2 and x0 == 0 else 0)
        if self.face % 2 and x0 == 0:
            x0 = t
        if self.far:
            self.box(m, (x0 + x1) / 2, t / 2, z0, x1 - x0, t, z1 - z0)
            return
        cut = sorted(o for o in openings if o[1] > x0 and o[0] < x1)
        at = x0
        for a, c, lo, hi in cut:
            self.box(m, (at + a) / 2, t / 2, z0, a - at, t, z1 - z0)
            self.box(m, (a + c) / 2, t / 2, z0, c - a, t, lo - z0)
            self.box(m, (a + c) / 2, t / 2, hi, c - a, t, z1 - hi)
            at = c
        self.box(m, (at + x1) / 2, t / 2, z0, x1 - at, t, z1 - z0)

    def quoins(self, m, z0, z1, block=0.42, out=0.05):
        """Alternating long and short corner stones at both ends of the face."""
        if self.far:
            return
        w = self.width()
        n = max(1, round((z1 - z0) / block))
        step = (z1 - z0) / n
        for side in (0, 1):
            for k in range(n):
                a = 0.62 if k % 2 else 0.4
                x = a / 2 if side == 0 else w - a / 2
                self.box(m, x, -out / 2, z0 + k * step + 0.01, a, out, step - 0.02)

    def course(self, profile, z, x0=0, x1=None):
        """Cornice or string course: [(height, projection, material), ...] stacked."""
        x1 = self.width() if x1 is None else x1
        # Fronts and backs return round the corners; sides butt into them.
        wrap = 0 if self.face % 2 else 1
        if self.far:
            h = sum(p[0] for p in profile)
            d = max(p[1] for p in profile)
            self.box(profile[-1][2], (x0 + x1) / 2, -d / 2, z, x1 - x0 + 2 * d * wrap, d, h)
            return
        for h, d, m in profile:
            self.box(m, (x0 + x1) / 2, -d / 2, z, x1 - x0 + 2 * d * wrap, d, h)
            z += h

    # Openings ---------------------------------------------------------------
    def window(self, x, lo, hi, ww, glass, frame, surround=None, sill=None, shutter=None,
               slats=10, transom=0.72, head=None, blind=0.0, blind_mat=None):
        """Recessed casement: frame, mullion, transom, stone surround, sill,
        louvred persiane (shutter colour) or a lowered roller blind (blind 0..1)."""
        hh = hi - lo
        if self.far:
            self.poly(glass, (x - ww / 2, -0.01, lo), (x + ww / 2, -0.01, lo), (x + ww / 2, -0.01, hi), (x - ww / 2, -0.01, hi))
            if shutter:
                for j in (-1, 1):
                    u = x + j * (ww / 2 + ww * 0.27)
                    self.poly(shutter, (u - ww * 0.26, -0.02, lo), (u + ww * 0.26, -0.02, lo), (u + ww * 0.26, -0.02, hi), (u - ww * 0.26, -0.02, hi))
            return
        self.box(glass, x, 0.215, lo, ww, 0.03, hh)
        for j in (-1, 1):
            self.box(frame, x + j * (ww / 2 - 0.035), 0.13, lo, 0.07, 0.15, hh)
        self.box(frame, x, 0.13, lo, ww, 0.15, 0.06)
        self.box(frame, x, 0.13, hi - 0.06, ww, 0.15, 0.06)
        self.box(frame, x, 0.14, lo, 0.055, 0.1, hh)
        if transom:
            self.box(frame, x, 0.14, lo + hh * transom, ww, 0.1, 0.05)
        if blind > 0:
            m = blind_mat or frame
            drop = hh * blind
            self.box(m, x, 0.09, hi - drop, ww - 0.04, 0.03, drop)
            for k in range(1, int(drop / 0.12)):
                self.box(m, x, 0.07, hi - k * 0.12, ww - 0.06, 0.01, 0.015)
            self.box(m, x, 0.02, hi, ww + 0.1, 0.22, 0.2)
        if surround:
            for j in (-1, 1):
                self.box(surround, x + j * (ww / 2 + 0.07), -0.035, lo, 0.14, 0.07, hh + 0.02)
            self.box(surround, x, -0.035, hi, ww + 0.28, 0.07, 0.14)
        if head:
            self.box(head, x, -0.07, hi + 0.14, ww + 0.46, 0.18, 0.12)
            self.box(head, x, -0.1, hi + 0.26, ww + 0.56, 0.24, 0.05)
        if sill:
            self.box(sill, x, -0.05, lo - 0.08, ww + 0.3, 0.36, 0.08)
        if shutter:
            for j in (-1, 1):
                u = x + j * (ww / 2 + ww * 0.27 + (0.14 if surround else 0.02))
                a = ww * 0.52
                self.box(shutter, u, -0.09, lo, a, 0.05, hh)
                for k in range(1, slats + 1):
                    v = lo + hh * k / (slats + 1)
                    self.poly(shutter, (u - a / 2 + 0.05, -0.125, v), (u + a / 2 - 0.05, -0.125, v),
                              (u + a / 2 - 0.05, -0.1, v + 0.06), (u - a / 2 + 0.05, -0.1, v + 0.06))

    def door(self, x, z, w, h, frame, leaf, surround=None, fan=None, knob=None):
        """Panelled entrance door, optional stone surround and fanlight glass."""
        if self.far:
            self.poly(leaf, (x - w / 2, -0.01, z), (x + w / 2, -0.01, z), (x + w / 2, -0.01, z + h), (x - w / 2, -0.01, z + h))
            return
        self.box(leaf, x, 0.24, z, w, 0.06, h)
        for j in (-1, 1):
            self.box(frame, x + j * (w / 2 - 0.05), 0.17, z, 0.1, 0.14, h)
            for k in (0.1, 0.55):
                self.box(frame, x + j * w / 4, 0.2, z + h * k, w / 2 - 0.22, 0.03, h * 0.38)
        self.box(frame, x, 0.17, z + h - 0.1, w, 0.14, 0.1)
        self.box(frame, x, 0.18, z, 0.05, 0.1, h)
        if fan:
            self.box(fan, x, 0.21, z + h, w, 0.03, 0.55)
            self.box(frame, x, 0.17, z + h + 0.55, w, 0.14, 0.08)
        if knob:
            self.box(knob, x, 0.18, z + h * 0.48, 0.16, 0.06, 0.05)
        if surround:
            top = h + (0.63 if fan else 0)
            for j in (-1, 1):
                self.box(surround, x + j * (w / 2 + 0.12), -0.05, z, 0.24, 0.1, top + 0.02)
            self.box(surround, x, -0.06, z + top, w + 0.6, 0.12, 0.22)

    def storefront(self, x, w, z, h, frame, glass, fascia=None, text=None, letters=None,
                   awning=None, stripe=None, roller=0.0, roller_mat=None, door_at=0.5, font=SANS):
        """Shop window across an opening of width w: kick plate, mullions,
        glazed door, fascia with lettering, striped awning or roller shutter."""
        top = z + h
        if self.far:
            self.poly(glass, (x - w / 2, -0.01, z + 0.3), (x + w / 2, -0.01, z + 0.3), (x + w / 2, -0.01, top - 0.6), (x - w / 2, -0.01, top - 0.6))
            if fascia:
                self.box(fascia, x, -0.04, top - 0.6, w, 0.08, 0.6)
            if awning:
                self.box(awning, x, -0.7, top - 0.95, w + 0.1, 1.3, 0.22)
            return
        self.box(frame, x, 0.18, z, w, 0.12, 0.32)
        self.box(glass, x, 0.24, z + 0.32, w, 0.03, h - 0.92)
        n = max(2, round(w / 1.4))
        for k in range(n + 1):
            self.box(frame, x - w / 2 + k * w / n, 0.17, z, 0.07, 0.14, h - 0.6)
        self.box(frame, x, 0.17, top - 0.66, w, 0.14, 0.08)
        d = x - w / 2 + w * door_at
        for j in (-1, 1):
            self.box(frame, d + j * 0.5, 0.16, z, 0.1, 0.16, 2.35)
        self.box(frame, d, 0.16, z + 2.25, 1.1, 0.16, 0.1)
        self.box(frame, d, 0.2, z, 0.9, 0.08, 0.12)
        self.box(frame, d + 0.3, 0.14, z + 1.0, 0.04, 0.06, 0.4)
        if fascia:
            self.box(fascia, x, 0.0, top - 0.6, w + 0.3, 0.12, 0.6)
            self.box(fascia, x, -0.05, top - 0.04, w + 0.4, 0.12, 0.05)
            if text:
                self.label(text, x, -0.075, top - 0.3, 0.34, letters or frame, font)
        if roller > 0:
            m = roller_mat or frame
            drop = (h - 0.92) * roller
            self.box(m, x, 0.06, top - 0.6 - drop, w, 0.03, drop)
            for k in range(1, int(drop / 0.1)):
                self.box(m, x, 0.04, top - 0.6 - k * 0.1, w - 0.04, 0.012, 0.015)
            self.box(m, x, 0.0, top - 0.6, w + 0.1, 0.24, 0.05)
        if awning:
            self.awning(x, w + 0.1, top - 0.68, awning, stripe)

    def awning(self, x, w, z, m, stripe=None, reach=1.35, drop=0.5, valance=0.2):
        if self.far:
            self.box(m, x, -reach / 2, z - drop, w, reach, drop)
            return
        n = max(4, round(w / 0.3))
        for k in range(n):
            u, v = x - w / 2 + k * w / n, x - w / 2 + (k + 1) * w / n
            c = stripe if stripe and k % 2 else m
            self.poly(c, (u, -reach, z - drop), (v, -reach, z - drop), (v, -0.03, z), (u, -0.03, z))
            self.poly(c, (u, -0.03, z), (v, -0.03, z), (v, -reach, z - drop), (u, -reach, z - drop))
            self.box(c, (u + v) / 2, -reach, z - drop - valance, v - u, 0.015, valance)
        for j in (-1, 1):
            self.poly(m, (x + j * w / 2, -reach, z - drop), (x + j * w / 2, -0.03, z), (x + j * w / 2 + 0.02 * j, -0.03, z), (x + j * w / 2 + 0.02 * j, -reach, z - drop))

    def arch(self, x, rad, spring, wall, trim, glass, frame, t=0.32, seg=12):
        """Round-headed opening: the band leaves x +- rad up to spring + rad;
        this fills the spandrels, adds an archivolt, fanlight and frame."""
        if self.far:
            self.poly(glass, (x - rad, -0.01, 0.05), (x + rad, -0.01, 0.05), (x + rad, -0.01, spring), (x - rad, -0.01, spring))
            return
        top = spring + rad
        for k in range(seg):
            a, c = pi * k / seg, pi * (k + 1) / seg
            p = (x + rad * cos(a), 0, spring + rad * sin(a))
            q = (x + rad * cos(c), 0, spring + rad * sin(c))
            self.poly(wall, p, (p[0], 0, top), (q[0], 0, top), q)
            self.poly(wall, q, (q[0], t, q[2]), (p[0], t, p[2]), p)
            self.poly(glass, (x, 0.22, spring), q, p)
            r0, r1 = rad + 0.02, rad + 0.24
            self.poly(trim, (x + r0 * cos(a), -0.06, spring + r0 * sin(a)), (x + r1 * cos(a), -0.06, spring + r1 * sin(a)),
                      (x + r1 * cos(c), -0.06, spring + r1 * sin(c)), (x + r0 * cos(c), -0.06, spring + r0 * sin(c)))
        self.box(trim, x, -0.05, top + 0.02, 0.34, 0.1, 0.36)
        for j in (-1, 1):
            self.box(trim, x + j * (rad + 0.12), -0.04, 0, 0.24, 0.08, spring)
            self.box(frame, x + j * (rad - 0.05), 0.17, 0, 0.1, 0.16, spring)
        self.box(glass, x, 0.22, 0.4, 2 * rad, 0.03, spring - 0.4)
        self.box(frame, x, 0.17, spring - 0.05, 2 * rad, 0.16, 0.08)
        self.box(frame, x, 0.18, 0, 2 * rad, 0.14, 0.4)
        self.box(frame, x, 0.18, 0, 0.06, 0.1, spring)

    # Balconies --------------------------------------------------------------
    def balcony(self, x, l, z, depth, slab, rail, rail_mat, cap=None, bracket=None, flowers=None, pitch=0.12):
        """Projecting balcony at floor level z. rail: iron, baluster, glass, solid."""
        if self.far:
            self.box(slab, x, -depth / 2, z - 0.18, l, depth, 0.18)
            self.box(rail_mat[1] if rail == 'glass' else rail_mat, x, -depth + 0.02, z, l, 0.04, 1.05)
            return
        self.box(slab, x, -depth / 2, z - 0.18, l, depth, 0.18)
        if cap:
            self.box(cap, x, -depth / 2 - 0.02, z - 0.22, l + 0.08, depth + 0.04, 0.05)
        if bracket:
            for j in (-1, 1):
                self.box(bracket, x + j * (l / 2 - 0.25), -depth * 0.45, z - 0.5, 0.18, depth * 0.85, 0.32)
        front = -depth + 0.04
        if rail == 'iron':
            for h, t in ((0.05, 0.05), (0.98, 0.05), (0.85, 0.02)):
                self.box(rail_mat, x, front, z + h, l, t, t)
            n = max(2, round(l / pitch))
            for k in range(n + 1):
                self.box(rail_mat, x - l / 2 + k * l / n, front, z, 0.02, 0.02, 1.03)
            for j in (-1, 1):
                self.box(rail_mat, x + j * l / 2, -depth / 2, z + 0.98, 0.05, depth, 0.05)
                for k in range(1, int(depth / pitch)):
                    self.box(rail_mat, x + j * l / 2, -k * pitch, z, 0.02, 0.02, 1.0)
        elif rail == 'baluster':
            c = cap or rail_mat
            self.box(c, x, front, z, l, 0.26, 0.1)
            self.box(c, x, front, z + 0.86, l + 0.06, 0.28, 0.13)
            n = max(2, round(l / 0.24))
            for k in range(n):
                u = x - l / 2 + (k + 0.5) * l / n
                self.box(rail_mat, u, front, z + 0.1, 0.1, 0.1, 0.18)
                self.box(rail_mat, u, front, z + 0.28, 0.17, 0.17, 0.26)
                self.box(rail_mat, u, front, z + 0.54, 0.11, 0.11, 0.32)
            for j in (-1, 1):
                self.box(c, x + j * (l / 2 - 0.12), -depth / 2, z, 0.24, depth, 0.99)
        elif rail == 'glass':
            self.box(rail_mat[1], x, front + 0.02, z + 0.12, l - 0.06, 0.02, 0.8)
            self.box(rail_mat[0], x, front, z + 0.97, l, 0.06, 0.05)
            for k in range(round(l / 1.2) + 1):
                self.box(rail_mat[0], x - l / 2 + k * l / round(l / 1.2), front, z, 0.04, 0.04, 1.0)
            for j in (-1, 1):
                self.box(rail_mat[1], x + j * (l / 2 - 0.02), -depth / 2, z + 0.12, 0.02, depth - 0.06, 0.8)
                self.box(rail_mat[0], x + j * (l / 2 - 0.02), -depth / 2, z + 0.97, 0.05, depth, 0.05)
        else:
            self.box(rail_mat, x, front, z, l, 0.12, 1.05)
            for j in (-1, 1):
                self.box(rail_mat, x + j * (l / 2 - 0.06), -depth / 2, z, 0.12, depth, 1.05)
            self.box(cap or rail_mat, x, front, z + 1.05, l + 0.04, 0.16, 0.05)
        if flowers and self.rnd.random() < 0.7:
            leaves, bloom, trough = flowers
            for k in range(max(1, int(l / 1.4))):
                u = x - l / 2 + (k + 0.5) * l / max(1, int(l / 1.4))
                self.box(trough, u, front + 0.18, z, 0.7, 0.22, 0.22)
                for _ in range(9):
                    du, dv = self.rnd.uniform(-0.32, 0.32), self.rnd.uniform(-0.08, 0.08)
                    self.box(leaves, u + du, front + 0.18 + dv, z + 0.22, 0.13, 0.13, self.rnd.uniform(0.1, 0.22))
                    if self.rnd.random() < 0.5:
                        self.box(bloom, u + du, front + 0.18 + dv, z + 0.34, 0.08, 0.08, 0.06)

    def flowerbox(self, x, z, w, trough, leaves, bloom):
        """Window-sill planter, z = sill height."""
        if self.far:
            return
        self.box(trough, x, -0.3, z, w, 0.22, 0.2)
        for _ in range(int(w * 8)):
            u = x + self.rnd.uniform(-w / 2 + 0.06, w / 2 - 0.06)
            self.box(leaves, u, -0.3 + self.rnd.uniform(-0.07, 0.07), z + 0.2, 0.12, 0.12, self.rnd.uniform(0.08, 0.2))
            if self.rnd.random() < 0.45:
                self.box(bloom, u, -0.3, z + 0.3, 0.07, 0.07, 0.06)

    # Roofs ------------------------------------------------------------------
    def tiles(self, a, b_, c, d, m, ridge, rows):
        """A sloping roof plane a-b (eaves) to d-c (top), with tile courses."""
        self.poly(m, a, b_, c, d)
        if self.far:
            return
        for i in range(1, rows):
            t = i / rows
            p = [a[k] + (d[k] - a[k]) * t for k in range(3)]
            q = [b_[k] + (c[k] - b_[k]) * t for k in range(3)]
            lift = 0.04
            self.poly(ridge, p, q, (q[0], q[1], q[2] + lift), (p[0], p[1], p[2] + lift))

    def hip(self, z, rise, over, inset, tile, ridge, rows=16):
        """Hipped roof over the footprint in face-0 coordinates."""
        self.face = 0
        W, D = self.W, self.D
        lo = [(-over, -over, z), (W + over, -over, z), (W + over, D + over, z), (-over, D + over, z)]
        hi = [(inset, inset, z + rise), (W - inset, inset, z + rise), (W - inset, D - inset, z + rise), (inset, D - inset, z + rise)]
        if inset * 2 >= min(W, D):
            m = min(W, D) / 2
            hi = [(m, m, z + rise), (W - m, m, z + rise), (W - m, D - m, z + rise), (m, D - m, z + rise)]
        for k in range(4):
            self.tiles(lo[k - 1], lo[k], hi[k], hi[k - 1], tile, ridge, rows)
        self.poly(tile, *hi)

    def gable(self, x0, x1, y0, y1, z, rise, over, tile, ridge, wall, rows=12):
        """Pitched roof, ridge parallel to the facade (face-0 coordinates)."""
        self.face = 0
        ym = (y0 + y1) / 2
        a, b_ = (x0 - over, y0 - over, z), (x1 + over, y0 - over, z)
        c, d = (x1 + over, ym, z + rise), (x0 - over, ym, z + rise)
        self.tiles(a, b_, c, d, tile, ridge, rows)
        a2, b2 = (x1 + over, y1 + over, z), (x0 - over, y1 + over, z)
        self.tiles(a2, b2, d, c, tile, ridge, rows)
        self.box(ridge, (x0 + x1) / 2, ym, z + rise, x1 - x0 + 2 * over, 0.22, 0.12)
        for x in (x0 + 0.01, x1 - 0.01):
            self.poly(wall, (x, y0, z), (x, y1, z), (x, ym, z + rise))
            self.poly(wall, (x, ym, z + rise), (x, y1, z), (x, y0, z))

    def flat(self, z, parapet, cap, wall, deck):
        """Flat roof with deck and parapet on all four sides."""
        self.face = 0
        W, D = self.W, self.D
        self.poly(deck, (0, 0, z), (W, 0, z), (W, D, z), (0, D, z))
        for face in range(4):
            self.face = face
            w = self.width()
            self.box(wall, w / 2, 0.12, z, w, 0.24, parapet)
            self.box(cap, w / 2, 0.12, z + parapet, w + 0.06, 0.32, 0.06)
        self.face = 0

    def finish(self, path):
        """Convert lettering to meshes, frame the view and save the scene."""
        for ob in self.signs:
            b.context.view_layer.objects.active = ob
            ob.select_set(True)
            b.ops.object.convert(target='MESH')
            ob.select_set(False)
        for f in list(self.fonts.values()):
            b.data.fonts.remove(f)
        b.ops.object.select_all(action='DESELECT')
        b.context.preferences.filepaths.save_version = 0
        b.ops.wm.save_as_mainfile(filepath=str(path), compress=True)

    def triangles(self):
        return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in self.s.objects if o.type == 'MESH')
