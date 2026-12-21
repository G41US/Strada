"""STRADA / Preview renders of the Porto Sera buildings.

    python render.py -- SCENES OUT [NAME ...]

For each NAME.blend in SCENES writes NAME.png (corner view), NAME-street.png
(pedestrian view of the ground floor) and NAME-far.png (distance level).
Cycles on the CPU with denoising; the scene files are not modified.
"""
import bpy as b, sys, math
from pathlib import Path
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
src, out = Path(args[0]), Path(args[1])
out.mkdir(parents=True, exist_ok=True)
names = args[2:] or ['PalazzoMoretti', 'CasaLiberty', 'CaseMarinare', 'CondominioAurora', 'PalazzinaBelvedere']


def stage(path):
    b.ops.wm.open_mainfile(filepath=str(path), load_ui=False)
    s = b.context.scene
    lo = Vector((1e9,) * 3); hi = -lo
    for o in s.objects:
        if o.type == 'MESH':
            for c in o.bound_box:
                p = o.matrix_world @ Vector(c)
                lo = Vector(map(min, lo, p)); hi = Vector(map(max, hi, p))
    # Pavement 4.5 m round the footprint, asphalt beyond.
    for name, sx, sy, z, colour in (('Pavement', hi.x - lo.x + 9, hi.y - lo.y + 9, 0.0, (0.42, 0.4, 0.37, 1)),
                                    ('Road', 300, 300, -0.15, (0.06, 0.06, 0.065, 1))):
        b.ops.mesh.primitive_plane_add(size=1, location=((hi.x + lo.x) / 2, (hi.y + lo.y) / 2, z - 0.005))
        p = b.context.object
        p.name = name
        p.scale = (sx, sy, 1)
        m = b.data.materials.new(name)
        m.use_nodes = True
        bs = m.node_tree.nodes['Principled BSDF']
        bs.inputs['Base Color'].default_value = colour
        bs.inputs['Roughness'].default_value = 0.85
        p.data.materials.append(m)
    world = b.data.worlds.new('Sky')
    world.use_nodes = True
    sky = world.node_tree.nodes.new('ShaderNodeTexSky')
    sky.sky_type = 'NISHITA'
    sky.sun_elevation = math.radians(38)
    sky.sun_rotation = math.radians(235)
    sky.air_density = 1.2
    world.node_tree.links.new(sky.outputs[0], world.node_tree.nodes['Background'].inputs[0])
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.6
    s.world = world
    sun = b.data.lights.new('Sun', 'SUN')
    sun.energy = 4.2
    sun.angle = math.radians(1.5)
    so = b.data.objects.new('Sun', sun)
    so.rotation_euler = (math.radians(50), 0, math.radians(-35))
    s.collection.objects.link(so)
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = int(__import__("os").getenv("SAMPLES", 40))
    s.cycles.use_denoising = True
    s.render.resolution_x, s.render.resolution_y = (1100, 760) if not __import__("os").getenv("FAST") else (550, 380)
    s.render.threads_mode = 'AUTO'
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = -1.3
    return s, lo, hi


def shoot(s, eye, target, lens, path):
    cam = b.data.cameras.new('Camera')
    cam.lens = lens
    co = b.data.objects.new('Camera', cam)
    s.collection.objects.link(co)
    co.location = eye
    co.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler()
    s.camera = co
    s.render.filepath = str(path)
    b.ops.render.render(write_still=True)


for name in names:
    s, lo, hi = stage(src / (name + '.blend'))
    h = hi.z
    size = max(hi.x - lo.x, hi.y - lo.y, h)
    target = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, h * 0.45))
    corner = Vector((hi.x + size * 0.75, lo.y - size * 1.15, 1.7 + size * 0.12))
    shoot(s, corner, target, 30, out / (name + '.png'))
    shoot(s, Vector((hi.x * 0.35, lo.y - 7.5, 1.65)), Vector((hi.x * 0.05, lo.y, 3.4)), 24, out / (name + '-street.png'))
    s, lo, hi = stage(src / (name + '-Far.blend'))
    shoot(s, corner, target, 30, out / (name + '-far.png'))
    print('rendered', name)
