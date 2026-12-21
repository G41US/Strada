"""STRADA / Hotel Stella. Build one level of detail per Blender process.

Run via rebuild.py. Local +Z is up. The street front faces -Y and the east
arcade faces +X. The lot is 25 by 24 m in block (3, 2) of the default city.
"""
import bpy as b, math, os, sys, random, collections
from math import pi, sin, cos, sqrt
from mathutils import Vector
from pathlib import Path
dest = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
dest.mkdir(parents=True, exist_ok=True)
far = '--far' in sys.argv
b.ops.wm.read_factory_settings(use_empty=True)
s = b.context.scene
s.unit_settings.system = 'METRIC'
s.unit_settings.length_unit = 'METERS'
rnd = random.Random(215)
W = 25.0
D = 24.0
ground = 4.6
H = 27.84
peak = 31.857762009836733 - 0.15

def rgb(h):
    return tuple(((int(h[j:j + 2], 16) / 255) ** 2.2 for j in (0, 2, 4))) + (1.0,)

def mat(name, h, metal=0, rough=0.7, grain=0):
    m = b.data.materials.new(name)
    m.diffuse_color = rgb(h)
    m.use_nodes = True
    nt = m.node_tree
    pr = nt.nodes.get('Principled BSDF')
    pr.inputs['Base Color'].default_value = rgb(h)
    pr.inputs['Metallic'].default_value = metal
    pr.inputs['Roughness'].default_value = rough
    if grain:
        new = nt.nodes.new
        link = nt.links.new
        tex = new('ShaderNodeTexCoord')
        tex.location = (-950, -90)
        noise = new('ShaderNodeTexNoise')
        noise.location = (-700, -90)
        noise.inputs['Scale'].default_value = grain
        noise.inputs['Detail'].default_value = 6
        link(tex.outputs['Object'], noise.inputs[0])
        mix = new('ShaderNodeMixRGB')
        mix.location = (-350, 190)
        mix.inputs[1].default_value = tuple((i * 0.58 for i in rgb(h)))
        mix.inputs[2].default_value = tuple((i * 1.24 for i in rgb(h)))
        link(noise.outputs[0], mix.inputs[0])
        link(mix.outputs[0], pr.inputs[0])
        bump = new('ShaderNodeBump')
        bump.location = (-350, -190)
        bump.inputs['Strength'].default_value = 0.45
        bump.inputs['Distance'].default_value = 0.018
        link(noise.outputs[0], bump.inputs['Height'])
        link(bump.outputs[0], pr.inputs['Normal'])
    return m
lime = mat('Apricot limewash', 'D89465', grain=2.6)
stone = mat('Travertine', 'F4DFBE', grain=4)
cap = mat('White limestone', 'FFF0D7', grain=5)
base = mat('Rusticated sandstone', 'D7B995', grain=7)
slate = mat('Pietra serena', '918375', grain=12)
iron = mat('Forged iron', '253532', 0.52, 0.34)
wood = mat('Walnut', '523224', grain=11)
green = mat('Painted cedar', '22504A', 0.03, 0.43)
light = mat('Louvre blades', '356458', 0.06, 0.46)
gold = mat('Antique brass', 'D7AD5B', 0.62, 0.32)
tile = mat('Coppi', 'B25936', grain=8)
ridge = mat('Barrel caps', 'DA7742', grain=9)
roof = mat('Seamed zinc', '586568', 0.42, 0.51)
can = mat('Bottle green canvas', '165149', grain=17)
cream = mat('Sailcloth', 'FFEDC6', grain=17)
glass = [mat('Glazing ' + str(i), c, 0.36, 0.19) for i, c in enumerate(('29353C', '405057', '53707B', '28302F'))]
terra = mat('Fired clay', 'A85538')
leaves = mat('Laurel', '3A592C')
flower = mat('Geranium', 'CE2A39')
edge = mat('Patina', '548678', 0.3, 0.42)
signs = []
objs = []
face = 0
w = W

def pt(x, y, z):
    """Transform facade-local metres to the lot, clipping the west party wall."""
    X, Y, Z = [(x - W / 2, y - D / 2, z), (W / 2 - y, x - D / 2, z), (W / 2 - x, D / 2 - y, z), (y - W / 2, D / 2 - x, z)][face]
    return (max(-W / 2, X), Y, Z)
vs = []
fs = []
ms = []

def poly(m, *v):
    i = len(vs)
    vs.extend((pt(*q) for q in v))
    fs.append(tuple(range(i, i + len(v))))
    ms.append(m)

def box(m, x, y, z, a, d, h):
    if min(a, d, h) < 0.0001:
        return
    i = len(vs)
    for k in [z, z + h]:
        for u, v in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
            vs.append(pt(x + u * a * 0.5, y + v * d * 0.5, k))
    for f in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        fs.append(tuple((i + j for j in f)))
        ms.append(m)

def group(label):
    """Flush the current mesh as one editable facade level or roof component."""
    if not vs:
        return
    me = b.data.meshes.new(label)
    me.from_pydata(vs, [], fs)
    me.update()
    mats = list(dict.fromkeys(ms))
    for m in mats:
        me.materials.append(m)
    me.polygons.foreach_set('material_index', [mats.index(m) for m in ms])
    ob = b.data.objects.new(label, me)
    s.collection.objects.link(ob)
    objs.append(ob)
    vs.clear()
    fs.clear()
    ms.clear()

def label(t, x, y, z, size, m):
    fo = b.data.curves.new(t, 'FONT')
    fo.body = t
    fo.align_x = 'CENTER'
    fo.align_y = 'CENTER'
    fo.size = size
    fo.extrude = 0.009
    fo.bevel_depth = 0.0015
    fo.bevel_resolution = 0
    fo.resolution_u = 3
    fo.space_character = 1.14
    fo.font = font
    obj = b.data.objects.new(t, fo)
    obj.location = pt(x, y, z)
    obj.rotation_euler = (pi / 2, 0, face * pi / 2)
    fo.materials.append(m)
    s.collection.objects.link(obj)
    signs.append(obj)
if not far:
    font = b.data.fonts.load(os.getenv('STRADA_SERIF', '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'))

def bal(x, l, z):
    """Stone balcony, brass details, guard rails and seeded flower boxes."""
    box(stone, x, -0.56, z - 0.2, l + 0.17, 1.24, 0.17)
    box(cap, x, -0.56, z - 0.065, l + 0.24, 1.3, 0.065)
    for j in (-1, 1):
        box(slate, x + j * (l / 2 - 0.23), -0.31, z - 0.45, 0.21, 0.62, 0.26)
        box(iron, x + j * l / 2, -0.55, z + 1.04, 0.047, 1.1, 0.06)
        for k in range(10):
            box(iron, x + j * l / 2, -0.055 - 0.11 * k, z, 0.023, 0.023, 1.05)
    for high in (0.08, 0.88, 1.04):
        box(iron, x, -1.1, z + high, l + 0.06, 0.059, 0.06 if high == 1.04 else 0.03)
    count = math.ceil(l / 0.109)
    for i in range(count + 1):
        u = x - l / 2 + i * l / count
        th = 0.042 if i % 5 == 0 else 0.021
        box(iron, u, -1.1, z, th, th, 1.06)
        if i % 2 == 0:
            box(gold, u, -1.1, z + 0.79, 0.04, 0.041, 0.06)
    if rnd.random() < 0.6:
        box(terra, x, -1.19, z + 0.64, 1.07, 0.24, 0.18)
        box(ridge, x, -1.19, z + 0.8, 1.12, 0.25, 0.05)
        for k in range(23):
            u = x + rnd.uniform(-0.56, 0.56)
            zz = z + rnd.uniform(0.82, 0.96)
            v = -1.19 + rnd.uniform(-0.09, 0.09)
            box(leaves, u, v, zz - 0.03, 0.135, 0.15, 0.105)
            if k % 2:
                box(flower, u, v, zz + 0.05, 0.082, 0.078, 0.061)

def upper(x, z, width, door, style, shutter):
    lo = z + (0.035 if door else 0.89)
    hi = z + 2.64
    hh = hi - lo
    ww = 1.34 if door else 1.18
    for j in (-1, 1):
        box(lime, x + j * (ww + width) * 0.25, 0.16, z, (width - ww) / 2, 0.32, 3.32)
    box(lime, x, 0.16, z, ww, 0.32, lo - z)
    box(lime, x, 0.16, hi, ww, 0.32, z + 3.32 - hi)
    box(rnd.choice(glass), x, 0.217, lo, ww, 0.03, hh)
    for j in (-1, 1):
        box(stone, x + j * (ww / 2 + 0.063), -0.039, lo, 0.126, 0.085, hh)
        box(wood, x + j * (ww / 2 - 0.041), 0.125, lo, 0.082, 0.17, hh)
    for k in (0, 0.72, 1):
        box(wood, x, 0.136, lo + hh * k - 0.03, ww, 0.095, 0.06)
    box(wood, x, 0.116, lo, 0.064, 0.1, hh)
    box(stone, x, -0.075, hi, ww + 0.42, 0.2, 0.15)
    box(cap, x, -0.106, hi + 0.15, ww + 0.54, 0.26, 0.062)
    box(cap, x, -0.041, lo - 0.09, ww + 0.38, 0.41, 0.09)
    if style == 1:
        box(stone, x, -0.092, hi - 0.08, 0.21, 0.1, 0.28)
    if shutter:
        for j in (-1, 1):
            u = x + j * (ww / 2 + 0.42)
            box(green, u, -0.094, lo, 0.545, 0.074, hh)
            for k in range(1, 12):
                a = u - 0.223
                v = lo + hh * k / 12
                poly(light, (a, -0.164, v), (a + 0.446, -0.164, v), (a + 0.446, -0.133, v + 0.052), (a, -0.133, v + 0.052))
            for k in [0.065, 0.52, 0.935]:
                box(green, u, -0.147, lo + hh * k - 0.042, 0.54, 0.044, 0.084)

def arch(x, width, hotel, idx):
    rad = 1.24
    spring = 2.48
    for j in [-1, 1]:
        u = x + j * (rad + width * 0.5) / 2
        span = width / 2 - rad
        box(base, u, 0.18, 0, span, 0.36, 4.6)
        for k in range(9):
            box(stone, u, -0.048, 0.28 + k * 0.425, span, 0.103, 0.409)
        box(slate, u, -0.066, 0, span, 0.145, 0.28)
    box(base, x, 0.18, spring + rad, rad * 2, 0.36, 4.6 - spring - rad)
    for k in range(16):
        a = k * pi / 16
        c = (k + 1) * pi / 16

        def arc(ang, r, y):
            return (x + r * cos(ang), y, spring + r * sin(ang))
        aa = arc(a, rad, 0)
        cc = arc(c, rad, 0)
        poly(base, aa, (aa[0], 0, spring + rad + 0.001), (cc[0], 0, spring + rad + 0.001), cc)
        poly(base, cc, arc(c, rad, 0.36), arc(a, rad, 0.36), aa)
        poly(cap, arc(a + 0.005, rad, -0.148), arc(a + 0.005, rad + 0.2, -0.148), arc(c - 0.005, rad + 0.2, -0.148), arc(c - 0.005, rad, -0.148))
        if k % 2 == 0:
            poly(gold, (x - 0.016, 0.235, spring), (x + 0.016, 0.235, spring), arc(a + 0.009, rad, 0.235), arc(a - 0.009, rad, 0.235))
    box(glass[idx % 3], x, 0.305, 0, rad * 2, 0.055, 3.77)
    for j in [-1, 1]:
        box(stone, x + j * (rad + 0.094), -0.054, 0, 0.188, 0.184, spring)
        box(cap, x + j * (rad + 0.102), -0.069, spring - 0.15, 0.336, 0.245, 0.15)
        box(wood, x + j * (rad - 0.055), 0.175, 0, 0.11, 0.23, spring)
        box(wood, x + j * 0.57, 0.176, 0, 0.072, 0.125, spring)
    box(wood, x, 0.165, spring - 0.073, 2 * rad, 0.14, 0.095)
    box(wood, x, 0.173, 2.23, 2 * rad, 0.134, 0.096)
    box(wood, x, 0.17, 0, 0.056, 0.136, 2.23)
    for j in [-1, 1]:
        box(gold, x + j * 0.105, 0.083, 0.82, 0.03, 0.048, 0.44)
        box(wood, x + j * 0.574, 0.158, 0.015, 1.11, 0.145, 0.24)
    if hotel:
        box(green, x, -0.865, 2.96, width + 0.52, 1.84, 0.173)
        box(gold, x, -1.792, 3.04, width + 0.55, 0.043, 0.045)
        for j in [-1, 1]:
            u = x + j * 1.47
            poly(iron, (u, -1.73, 3.145), (u + 0.031, -1.73, 3.145), (u + 0.031, -0.05, 3.99), (u, -0.05, 3.99))
        box(green, x, -0.19, 3.794, 3.24, 0.096, 0.464)
        label('HOTEL STELLA', x, -0.263, 4.025, 0.392, gold)
    else:
        m = green if face == 0 else can
        for k in range(11):
            u = x - 1.37 + k * 2.74 / 11
            v = u + 2.74 / 11
            col = m if k % 2 == 0 else cream
            poly(col, (u, -1.24, 2.73), (v, -1.24, 2.73), (v, -0.03, 3.32), (u, -0.03, 3.32))
            poly(col, (u, -0.03, 3.32), (v, -0.03, 3.32), (v, -1.24, 2.73), (u, -1.24, 2.73))
            box(col, (u + v) / 2, -1.24, 2.535, v - u, 0.018, 0.195)
        if idx in (1, 5):
            label(('CAFFÈ' if idx == 1 else 'GELATO') if face == 0 else 'LIBRI' if idx == 1 else 'CASA', x, -0.195, 4.03, 0.37, wood)
if far:
    for face in range(4):
        w = W if face % 2 == 0 else D
        bay = w / 7
        box(lime, w / 2, 0.16, 0, w, 0.32, H)
        box(stone, w / 2, -0.02, 0, w, 0.07, 4.57)
        if face < 3:
            for j in range(7):
                x = bay * (j + 0.5)
                box(glass[0], x, -0.085, 0, 2.5, 0.09, 3.55)
                if face < 2:
                    if j == 3 and face == 0:
                        box(green, x, -0.865, 2.96, bay + 0.52, 1.84, 0.173)
                    else:
                        box(green, x, -0.62, 2.65, 2.74, 1.24, 0.22)
                for f in range(7):
                    z = ground + f * 3.32
                    u = x - 0.6
                    q = x + 0.6
                    poly(glass[1], (u, -0.048, z + 0.89), (q, -0.048, z + 0.89), (q, -0.048, z + 2.64), (u, -0.048, z + 2.64))
                    if face < 2:
                        for delta in [-0.94, 0.94]:
                            l = x + delta - 0.265
                            r = x + delta + 0.265
                            poly(green, (l, -0.046, z + 0.89), (r, -0.046, z + 0.89), (r, -0.046, z + 2.64), (l, -0.046, z + 2.64))
                        if j in [1, 5] and f % 2 == 0 or (j == 3 and f in [0, 1, 3, 5]):
                            xw = 2.14 + (2 * bay if j == 3 and f == 0 else 0)
                            box(stone, x, -0.56, z - 0.2, xw + 0.22, 1.3, 0.2)
                            box(iron, x, -1.1, z + 0.95, xw, 0.085, 0.15)
            box(cap, w / 2, -0.15, 4.34, w, 0.37, 0.26)
        box(cap, w / 2, -0.15, H - 0.36, w, 0.72, 0.36)
        group('Facade')
    face = 0
else:
    for face in range(4):
        w = W if face % 2 == 0 else D
        bay = w / 7
        street = face < 2
        if face == 3:
            box(base, w / 2, 0.17, 0, w, 0.34, H)
            group('Party wall (west)')
            continue
        for j in range(7):
            x = (j + 0.5) * bay
            if street:
                arch(x, bay, j == 3 and face == 0, j)
            else:
                box(base, x, 0.15, 0, bay, 0.3, ground)
                box(wood, x, -0.031, 0.01, 1.22, 0.08, 2.3)
        for i in range(8):
            box(cap, i * bay, -0.136, 0.03, 0.25, 0.18, 4.19)
        for z, th, depth, m in [(4.22, 0.19, 0.23, stone), (4.41, 0.13, 0.35, cap), (4.54, 0.06, 0.39, base)]:
            box(m, w / 2, -depth / 2, z, w, depth, th)
        group(['Entrance', 'East arcade', 'Courtyard'][face])
        for f in range(7):
            z = ground + 3.32 * f
            for j in range(7):
                x = (j + 0.5) * bay
                balcony = street and (j in [1, 5] and f in [0, 2, 4, 6] or (j == 3 and f in [0, 1, 3, 5]) or (f == 0 and j in [2, 4]))
                upper(x, z, bay, balcony, f % 2, street and (f < 6 or j % 2 == 1))
                if balcony:
                    if f == 0 and j in [2, 4]:
                        continue
                    bal(x, 2.14 + 2 * bay if j == 3 and f == 0 else 2.14, z)
            for side in [-1, 1]:
                x = w / 2 + side * (w / 2 - 0.26)
                for k in range(7):
                    box(stone, x, -0.041, z + k * 3.32 / 7, 0.47 + 0.18 * (k % 2), 0.104, 3.32 / 7 - 0.014)
                box(edge, w / 2 + side * (w / 2 - 0.66), -0.116, z, 0.079, 0.083, 3.32)
            if f in [1, 5]:
                box(stone, w / 2, -0.076, z - 0.11, w, 0.178, 0.14)
            group(['South', 'East', 'North'][face] + ' | Level ' + str(f + 1))
        for z, th, d, m in [(H - 0.46, 0.16, 0.21, stone), (H - 0.3, 0.13, 0.28, base), (H - 0.17, 0.17, 0.54, cap)]:
            box(m, w / 2, -d / 2, z, w, d, th)
        for k in range(42):
            box(cap, (k + 0.5) * w / 42, -0.155, H - 0.63, 0.173, 0.31, 0.2)
        group('Eaves ' + str(face))
    face = 0

def tier(inset, z):
    return [(inset, inset, z), (W - inset, inset, z), (W - inset, D - inset, z), (inset, D - inset, z)]

def hip(i0, z0, i1, z1, m):
    l = tier(i0, z0)
    u = tier(i1, z1)
    for k in range(4):
        poly(m, l[k - 1], l[k], u[k], u[k - 1])
hip(-0.36, H, 8, peak - 0.45, tile)
for i in range(1, 1 if far else 32):
    t = i / 32
    d = -0.36 + 8.36 * t
    z = H + t * (peak - 0.45 - H)
    hip(d - 0.043, z + 0.005, d, z + 0.044, tile)
    hip(d, z + 0.044, d + 0.05, z + 0.023, ridge)
poly(roof, *tier(8, peak - 0.45))
for x in [9, 16]:
    box(roof, x, 12, peak - 0.45, 0.85, 2, 0.45)
for x in [4.5, W - 4.5]:
    for y in [5, D - 5]:
        box(base, x, y, H + 1.5, 0.85, 0.69, 2)
        box(cap, x, y, H + 3.5, 1, 0.84, 0.12)
        for j in [-1, 1]:
            box(terra, x + j * 0.22, y, H + 3.62, 0.255, 0.255, peak - H - 3.62)
group('Hipped roof and stacks')
if not far:
    for k in range(8):
        box(slate, W / 2, D / 2, k * 3.32 + ground - 0.205, W - 0.64, D - 0.64, 0.205)
    group('Floor plates')
    for ob in signs:
        b.context.view_layer.objects.active = ob
        ob.select_set(True)
        b.ops.object.convert(target='MESH')
        ob.select_set(False)
        objs.append(ob)
if not far:
    b.data.fonts.remove(font)
b.ops.object.select_all(action='DESELECT')
for a in b.context.screen.areas:
    if a.type == 'VIEW_3D':
        v = a.spaces.active
        v.shading.color_type = 'MATERIAL'
        v.overlay.show_overlays = False
        r = v.region_3d
        r.view_distance = 48
        r.view_location = (0, 0, 15)
        r.view_rotation = Vector((-0.6, 1, -0.25)).to_track_quat('-Z', 'Y')
b.context.preferences.filepaths.save_version = 0
name = 'HotelStellaFar' if far else 'HotelStella'
b.ops.wm.save_as_mainfile(filepath=str(dest / (name + '.blend')), compress=True)
