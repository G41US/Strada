"""Strada / 750 mm road cone. Run via rebuild.py --generate.

The origin is the centre of the base at grade. Split the weighted foot,
sleeve and recessed grip into separate meshes for editing.
"""
from math import cos, sin, tau
from pathlib import Path
import sys

import bpy


output = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
output.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'


def finish(name, color, roughness):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color = (*color, 1)
    surface = material.node_tree.nodes.get('Principled BSDF')
    surface.inputs['Base Color'].default_value = material.diffuse_color
    surface.inputs['Roughness'].default_value = roughness
    return material


rubber = finish('Recycled rubber', (.031, .033, .036), .87)
orange = finish('Safety orange', (.99, .205, .009), .43)
stripe = finish('Reflective sleeve', (.955, .947, .876), .26)
liner = finish('Grip lining', (.115, .029, .011), .8)


def shell(name, profile, outline):
    """Each ring gives height, radius and the material up to the next ring."""
    count = len(outline)
    vertices = [(r*x, r*y, z) for z, r, _ in profile for x, y in outline]
    faces = []
    for row in range(len(profile) - 1):
        for i in range(count):
            a, b = row*count + i, row*count + (i+1) % count
            faces.append((a, b, b+count, a+count))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    palette = list(dict.fromkeys(m for z, r, m in profile))
    for material in palette:
        mesh.materials.append(material)
    for face in mesh.polygons:
        row = face.index // count
        face.material_index = palette.index(profile[row][2])
        face.use_smooth = count > 8 and profile[row+1][0] != profile[row][0]
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)


square = [(1, .83), (.83, 1), (-.83, 1), (-1, .83),
          (-1, -.83), (-.83, -1), (.83, -1), (1, -.83)]
circle = [(cos(i*tau/24), sin(i*tau/24)) for i in range(24)]
shell('Ballast', [(0, .213, rubber), (.008, .224, rubber), (.036, .224, rubber),
                  (.047, .213, rubber), (.047, .09, rubber)], square)
shell('Sleeve', [(.044, .185, orange), (.06, .182, orange), (.072, .167, orange),
                 (.085, .162, orange), (.235, .133, stripe), (.345, .112, orange),
                 (.465, .089, stripe), (.57, .069, orange), (.702, .044, orange),
                 (.72, .044, orange)], circle)
shell('Hollow grip', [(.715, .044, orange), (.72, .049, orange), (.744, .049, orange),
                      (.75, .045, orange), (.75, .03, liner), (.612, .032, liner),
                      (.612, .001, liner)], circle)
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        area.spaces.active.shading.color_type = 'MATERIAL'
        region = area.spaces.active.region_3d
        region.view_location = (0, 0, .37)
        region.view_distance = 1.5
bpy.ops.wm.save_as_mainfile(filepath=str(output / 'RoadCone.blend'), compress=True)
