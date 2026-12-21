"""STRADA / Porto Sera and neon district. Generate three editable signal scenes.

Run via rebuild.py. Blender units are metres. Each light is modelled around
its post origin. The lens material names connect to the traffic simulation.
"""
import bpy as b, numpy as np, math, sys
from pathlib import Path
from mathutils import Vector
from math import pi, sin, cos
b.ops.wm.read_factory_settings(use_empty=True)
s = b.context.scene
s.unit_settings.system = 'METRIC'
dest = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
dest.mkdir(exist_ok=True, parents=True)
b.context.preferences.filepaths.save_version = 0

def mat(name, col, metal=0, rough=0.4):
    m = b.data.materials.new(name)
    m.use_nodes = True
    base = m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color = (*col, 1)
    for key, val in [('Base Color', (*col, 1)), ('Metallic', metal), ('Roughness', rough)]:
        base.inputs[key].default_value = val
    return m
gold = mat('School bus yellow', (0.98, 0.41, 0.009), 0.18, 0.28)
ink = mat('Graphite enamel', (0.039, 0.052, 0.069), 0.34, 0.34)
rub = mat('EPDM seal', (0.008, 0.011, 0.015), 0.03, 0.61)
inner = mat('Visor lining', (0.016, 0.021, 0.029), 0.03, 0.55)
steel = mat('Galvanized steel', (0.36, 0.405, 0.46), 0.73, 0.36)
bolt = mat('Zinc fastener', (0.53, 0.56, 0.59), 0.83, 0.28)
iron = mat('Cast steel', (0.105, 0.13, 0.156), 0.65, 0.36)
white = mat('Reflective white', (0.87, 0.91, 0.92), 0.12, 0.27)

def start(name):
    global root, coll, groups, prefix
    prefix = name.split('_')[0]
    coll = b.data.collections.new(name)
    s.collection.children.link(coll)
    root = b.data.objects.new(name, None)
    coll.objects.link(root)
    root.empty_display_size = 0.08
    groups = {}

def add(tag, verts, faces, m, smooth=False, uv=None):
    vs, fs, ms, sm, uvs = groups.setdefault(tag, ([], [], [], [], []))
    off = len(vs)
    vs.extend(verts)
    fs.extend([tuple((off + i for i in f)) for f in faces])
    ms.extend([m] * len(faces))
    sm.extend([smooth] * len(faces))
    uvs.extend(uv if uv is not None else [(0, 0)] * len(verts))

def finish():
    for tag, (vs, fs, ms, sm, uvs) in groups.items():
        n = prefix + '_' + tag
        mesh = b.data.meshes.new(n)
        off = Vector((0, 0, 0))
        lens = tag.startswith('Lens')
        if lens:
            off = Vector(np.mean(vs, axis=0))
            vs = [Vector(v) - off for v in vs]
        mesh.from_pydata(vs, [], fs)
        mesh.update()
        mats = list(dict.fromkeys(ms))
        for m in mats:
            mesh.materials.append(m)
        for f, m, smooth in zip(mesh.polygons, ms, sm):
            f.material_index = mats.index(m)
            f.use_smooth = smooth
        if lens:
            layer = mesh.uv_layers.new(name='LED')
            for loop in mesh.loops:
                layer.data[loop.index].uv = uvs[loop.vertex_index]
        ob = b.data.objects.new(n, mesh)
        coll.objects.link(ob)
        ob.parent = root
        ob.location = off
        assert not mesh.validate(verbose=True), n
    return root

def axisframe(axis):
    v = Vector(axis).normalized()
    u = Vector((1, 0, 0)) if abs(v.x) < 0.9 else Vector((0, 1, 0))
    w = v.cross(u).normalized()
    return (w.cross(v), w, v)

def ring(c, axis, profile, m, N=24, smooth=True, cap=True, tag='Body', uv=False):
    N = min(N, 16 if N > 22 else 10)
    u, w, v = axisframe(axis)
    c = Vector(c)
    rr = [[tuple(c + v * h + (u * cos(j * 2 * pi / N) + w * sin(j * 2 * pi / N)) * r) for j in range(N)] for h, r in profile]

    def batch(verts, fs, sm):
        coords = None
        if uv:
            coords = [(0.5 + (Vector(P) - c).dot(u) / 0.3, 0.5 + (Vector(P) - c).dot(w) / 0.3) for P in verts]
        add(tag, verts, fs, m, sm, coords)
    for a, d in zip(rr, rr[1:]):
        batch(a + d, [(i, (i + 1) % N, N + (i + 1) % N, N + i) for i in range(N)], smooth)
    if cap:
        batch(rr[0], [tuple(reversed(range(N)))], False)
        batch(rr[-1], [tuple(range(N))], False)

def rod(a, d, r, m, N=16, tag='Body', smooth=True):
    v = Vector(d) - Vector(a)
    ring(a, v, [(0, r), (v.length, r)], m, N, smooth, True, tag)
Z = (0, 0, 1)
F = (0, -1, 0)

def box(c, size, r, m, tag='Body', step=4, bevel=0.002):
    step = min(3, step)
    bevel = 0
    x, y, z = c
    a, dep, h = [v / 2 for v in size]
    bevel = min(bevel, r * 0.85, dep * 0.8)

    def loop(t, b):
        return [(x + sx * (a - r) + (r - b) * cos(i * pi / 2 + j * pi / (2 * step)), y - t, z + sz * (h - r) + (r - b) * sin(i * pi / 2 + j * pi / (2 * step))) for i, (sx, sz) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]) for j in range(step + 1)]
    rings = [loop(-dep, bevel), loop(-dep + bevel, 0), loop(dep - bevel, 0), loop(dep, bevel)] if bevel else [loop(-dep, 0), loop(dep, 0)]
    N = len(rings[0])
    for a1, a2 in zip(rings, rings[1:]):
        add(tag, a1 + a2, [(i, (i + 1) % N, (i + 1) % N + N, i + N) for i in range(N)], m, True)
    add(tag, rings[0], [tuple(reversed(range(N)))], m)
    add(tag, rings[-1], [tuple(range(N))], m)

def visor(x, z, m, tag):
    N = 14
    rows = []
    for r, lip in [(0.164, False), (0.164, True), (0.158, True), (0.158, False)]:
        row = []
        for i in range(N + 1):
            a = math.radians(-109 + 218 * i / N)
            length = 0.043 + 0.232 * max(0, (cos(a) + 0.326) / 1.326) ** 0.74
            row.append((x + r * sin(a), -0.157 - (length if lip else 0), z + r * cos(a)))
        rows.append(row)
    for i, material in enumerate([m, m, inner, inner]):
        add(tag, rows[i] + rows[(i + 1) % 4], [(k + N + 1, k + N + 2, k + 1, k) for k in range(N)], material, i % 2 == 0)
    for k in [0, N]:
        add(tag, [a[k] for a in rows], [(3, 2, 1, 0) if k else (0, 1, 2, 3)], m)

def signal(x, z, code, phase, paint=ink, trim=None, horiz=False, suffix=''):
    tag = 'Housing' + suffix
    w = 0.389 * (len(code) if horiz else 1)
    h = 0.389 * (1 if horiz else len(code))
    if not trim:
        box((x, 0.014, z), (w - 0.17, 0.186, h - 0.17), 0.026, paint, tag, 3, 0.004)
    if trim:
        box((x, 0.032, z), (w + 0.204, 0.03, h + 0.204), 0.105, trim, tag, 7)
        box((x, 0.012, z), (w + 0.151, 0.019, h + 0.151), 0.08, ink, tag, 6)
    for i, k in enumerate(code):
        delta = 0.389 * (i - (len(code) - 1) / 2)
        cx = x + (delta if horiz else 0)
        cz = z - (0 if horiz else delta)
        box((cx, 0.015, cz), (0.382, 0.225, 0.387), 0.057, paint, tag, 5, 0.014)
        box((cx, 0.13, cz), (0.306, 0.061, 0.307), 0.06, paint, tag, 4, 0.016)
        box((cx, -0.103, cz), (0.376, 0.018, 0.378), 0.048, rub, tag, 4)
        box((cx, -0.13, cz), (0.384, 0.044, 0.384), 0.048, paint, tag, 5, 0.007)
        ring((cx, -0.15, cz), F, [(0, 0.176), (0.013, 0.176), (0.022, 0.162), (0.022, 0.147), (0.012, 0.147)], rub, 36, True, False, tag)
        for side in [-1, 1]:
            for pos in [-1, 1]:
                if side == 1:
                    rod((cx + 0.147, -0.15, cz + pos * 0.147), (cx + 0.147, -0.16, cz + pos * 0.147), 0.011, bolt, 6, tag, False)
                else:
                    rod((cx - 0.192, -0.107, cz + pos * 0.129 - 0.033), (cx - 0.192, -0.107, cz + pos * 0.129 + 0.033), 0.014, paint, 10, tag)
        label = 'Lens' + suffix + '_' + k
        if k in ('Walk', 'Stop'):
            rod((cx, -0.161, cz), (cx, -0.174, cz), 0.15, rub, 20, tag)
            symbol(cx, cz, k, label)
        else:
            ring((cx, -0.165, cz), F, [(0, 0.15), (0.014, 0.13), (0.019, 0.065)], lmats[k], 20, True, False, label)
            add(label, [(cx + 0.065 * cos(i * pi / 8), -0.184, cz + 0.065 * sin(i * pi / 8)) for i in range(16)], [tuple(range(16))], lmats[k])
        visor(cx, cz, paint, tag)
    return (w, h)

def post(x, y, h, large=False, stripes=False):
    tag = 'Post'
    f = 1.46 if large else 1
    ring((x, y, 0), Z, [(0, 0.183 * f), (0.045, 0.183 * f), (0.061, 0.16 * f), (0.074, 0.127 * f), (0.31, 0.119 * f), (0.34, 0.096 * f), (0.36, 0.084 * f)], iron, 16, True, True, tag)
    for j in range(6):
        a = j * pi / 3
        X = x + 0.149 * f * cos(a)
        Y = y + 0.149 * f * sin(a)
        rod((X, Y, 0.043), (X, Y, 0.071), 0.019 * f, bolt, 6, tag, False)
    r = 0.073 * f
    if stripes:
        for i in range(6):
            rod((x, y, 0.35 + i * 0.323), (x, y, 0.35 + (i + 1) * 0.323), r, ink if i % 2 == 0 else white, 20, tag)
    rod((x, y, 0.35 + 6 * 0.323 if stripes else 0.35), (x, y, h), r, ink if stripes else steel, 20, tag)
    for a in [0.345, h - 0.049]:
        ring((x, y, a), Z, [(0, r + 0.009), (0.044, r + 0.009), (0.054, r + 0.002)], iron, 20, True, True, tag)
    ring((x, y, h), Z, [(0, r), (0.023, r * 0.83), (0.029, r * 0.36)], iron, 20, True, True, tag)

def pushbutton():
    box((0, -0.105, 1.11), (0.16, 0.12, 0.292), 0.041, gold, 'Button', 5, 0.014)
    box((0, -0.166, 1.11), (0.131, 0.014, 0.254), 0.03, ink, 'Button')
    ring((0, -0.173, 1.078), F, [(0, 0.056), (0.012, 0.056), (0.016, 0.045)], bolt, 24, True, True, 'Button')
    rod((0, -0.187, 1.078), (0, -0.196, 1.078), 0.037, gold, 24, 'Button')
    box((0, -0.175, 1.186), (0.08, 0.008, 0.013), 0.005, white, 'Button')
    for k in [-1, 1]:
        rod((-0.04, -0.175, 1.186), (-0.01, -0.175, 1.186 + k * 0.026), 0.007, white, 8, 'Button')
traffic = ['Red', 'Amber', 'Green']
lmats = {key: mat(name, color) for key, name, color in [('Red', 'M_lensR', (1, 0.015, 0.007)), ('Amber', 'M_lensY', (1, 0.43, 0.003)), ('Green', 'M_lensG', (0.008, 1, 0.36)), ('Stop', 'M_pedR', (1, 0.022, 0.009)), ('Walk', 'M_pedG', (0.005, 1, 0.5))]}

def pedestrian_mask(kind):
    """Sample the original 256 px diode grid without external image files."""
    N = 256
    y, x = np.mgrid[-1:1:complex(N), -1:1:complex(N)]
    dx = np.round(x * 18) / 18
    dy = np.round(y * 18) / 18

    def stroke(a, c, d, e, w):
        t = np.clip(((dx - a) * (d - a) + (dy - c) * (e - c)) / ((d - a) ** 2 + (e - c) ** 2), 0, 1)
        return np.hypot(dx - a - t * (d - a), dy - c - t * (e - c)) < w

    def disc(xc, yc, r):
        return np.hypot(dx - xc, dy - yc) < r
    if kind == 'Stop':
        mask = disc(0, 0.595, 0.16) | stroke(0, 0.3, 0, -0.1, 0.18)
        for k in [-1, 1]:
            mask |= stroke(k * 0.108, -0.13, k * 0.108, -0.71, 0.081) | stroke(k * 0.145, 0.295, k * 0.279, 0.19, 0.074) | stroke(k * 0.279, 0.19, k * 0.279, -0.16, 0.072)
    if kind == 'Walk':
        mask = disc(0.144, 0.594, 0.15) | stroke(0.063, 0.31, -0.086, -0.084, 0.139) | stroke(-0.04, 0.275, -0.308, 0.12, 0.078) | stroke(-0.308, 0.12, -0.39, -0.099, 0.076) | stroke(0.094, 0.26, 0.27, 0.06, 0.079) | stroke(0.27, 0.06, 0.485, -0.035, 0.082) | stroke(-0.085, -0.099, -0.24, -0.4, 0.1) | stroke(-0.24, -0.4, -0.45, -0.65, 0.094) | stroke(-0.065, -0.104, 0.204, -0.32, 0.094) | stroke(0.204, -0.32, 0.317, -0.704, 0.092)
    return mask

def symbol(cx, cz, k, label):
    a = pedestrian_mask(k)
    for j in range(-17, 18):
        xs = [i for i in range(-17, 18) if a[round(127.5 + j * 127.5 / 18), round(127.5 + i * 127.5 / 18)]]
        while xs:
            start = end = xs.pop(0)
            while xs and xs[0] == end + 1:
                end = xs.pop(0)
            add(label, [(cx + (i + u) * 0.0086, -0.175, cz + (j + v) * 0.0086) for i, u, v in [(start, -0.5, -0.5), (end, 0.5, -0.5), (end, 0.5, 0.5), (start, -0.5, 0.5)]], [(0, 1, 2, 3)], lmats[k])

def mast(length, direction=1):
    post(0, 0.332, 6.58, True)
    ring((0, 0.332, 6.26), (direction, 0, 0), [(0, 0.115), (0.23, 0.115), (1.37, 0.092), (length - 0.04, 0.067), (length, 0.055)], steel, 20, True, True, 'Arm')
    rod((0, 0.332, 5.103), (1.585 * direction, 0.332, 6.25), 0.056, iron, 16, 'Arm')
    for za in [5.106, 6.26]:
        rod((0, 0.332, za - 0.155), (0, 0.332, za + 0.155), 0.132, iron, 20, 'Arm')

def save(name, origin=0, mirror=False):
    ob = finish()
    b.ops.object.select_all(action='DESELECT')
    for sub in list(ob.children):
        sub.select_set(True)
        sub.parent = None
        sub.data.transform(sub.matrix_basis)
        sub.location = (0, 0, 0)
        for v in sub.data.vertices:
            v.co.y -= origin
            if mirror:
                v.co.y = -v.co.y
        if mirror:
            sub.data.flip_normals()
        sub.data.update()
    for item in list(s.objects):
        if item.type != 'MESH' or not item.select_get():
            b.data.objects.remove(item, do_unlink=True)
    for c in list(s.collection.children):
        if not c.objects:
            b.data.collections.remove(c)
    b.context.view_layer.objects.active = next(iter(s.objects))
    b.ops.object.select_all(action='DESELECT')
    for area in b.context.screen.areas:
        if area.type == 'VIEW_3D':
            view = area.spaces.active
            view.shading.color_type = 'MATERIAL'
            region = view.region_3d
            region.view_distance = 12 if mirror else 8 if origin else 4.5
            region.view_location = (4.4 if mirror else 2 if origin else 0, 0, 3 if origin else 1.6)
            region.view_rotation = Vector((-0.36, -1 if mirror else 1, -0.18)).to_track_quat('-Z', 'Y')
    b.ops.wm.save_as_mainfile(filepath=str(dest / (name + '.blend')), compress=True)

# Porto Sera, 19 m road. Head centres 5.05 and 8.55 m from the post.
start('06_DoubleMast')
mast(9.15)
for i, cx in enumerate([5.05, 8.55]):
    signal(cx, 5.535, traffic, None, ink, gold, False, ['_A', '_B'][i])
    rod((cx, 0.332, 5.142), (cx, 0.332, 6.335), 0.038, iron, 16, 'Arm')
    for za in [5.15, 5.921]:
        rod((cx, 0.332, za), (cx, 0.123, za), 0.035, iron, 16, 'Arm')
    rod((cx - 0.08, 0.332, 6.26), (cx + 0.08, 0.332, 6.26), 0.105, iron, 16, 'Arm')
save('PortoSignal', 0.332, True)

# Neon district, horizontal unit.
start('02_Horizontal')
mast(5.6, direction=-1)
# Place the head above the outer lane. Keep the red lens on the left.
centre = 5.25 - 10.1
signal(centre, 5.45, traffic, None, gold, None, True)
for x in [centre - 0.389, centre + 0.389]:
    rod((x, 0, 5.64), (x, 0, 5.82), 0.029, iron, 16, 'Hang')
    rod((x, 0, 5.64), (x, 0, 5.68), 0.052, gold, 16, 'Hang')
    rod((x, 0, 5.8), (x, 0.332, 5.8), 0.036, iron, 16, 'Hang')
    rod((x, 0.332, 5.77), (x, 0.332, 6.31), 0.038, iron, 16, 'Hang')
    rod((x - 0.07, 0.332, 6.26), (x + 0.07, 0.332, 6.26), 0.098, iron, 16, 'Hang')
save('TrafficSignal', 0.332)

# Crosswalk button and walk/stop pictograms.
start('05_Pedestrian')
post(0, 0, 3.165)
_, h = signal(0.421, 2.688, ['Stop', 'Walk'], 'Walk', ink, white)
for za in [2.444, 2.93]:
    rod((0, 0, za), (0.322, 0, za), 0.031, iron, 16, 'Mount')
    rod((0, 0, za - 0.047), (0, 0, za + 0.047), 0.087, iron, 20, 'Mount')
pushbutton()
save('PedSignal')
