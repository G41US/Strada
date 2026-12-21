"""STRADA / Non-destructive export. Only joins objects in memory.
Run through rebuild.py to export either generated or hand-edited scenes.
"""
from pathlib import Path
import sys
import bpy as b, numpy as np, os

def pack(path):
    b.ops.object.select_all(action='SELECT')
    b.context.view_layer.objects.active = next((o for o in b.context.scene.objects if o.type == 'MESH'))
    if len(b.context.selected_objects) > 1:
        b.ops.object.join()
    ob = b.context.object
    me = ob.data
    ob.name = 'Hotel Stella'
    mask = np.array([v.material_index for v in me.polygons], dtype='i')
    rgb = []
    idx = []
    for m in me.materials:
        sh = m.node_tree.nodes.get('Principled BSDF')
        rgb.append(list(sh.inputs['Base Color'].default_value))
        idx.append(2 if m.name.startswith('Glazing') else 1 if sh.inputs['Metallic'].default_value > 0.2 else 0)
    colors = np.asarray(rgb, dtype='f')[mask]
    color = me.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='CORNER')
    color.data.foreach_set('color', np.repeat(colors, np.array([f.loop_total for f in me.polygons]), axis=0).ravel())
    me.materials.clear()
    for n, mt, r in [('Masonry and timber', 0, 0.69), ('Metal', 0.5, 0.34), ('Glass', 0.36, 0.19)]:
        m = b.data.materials.new(n)
        m.use_nodes = True
        nt = m.node_tree
        v = nt.nodes.new('ShaderNodeVertexColor')
        v.layer_name = 'Color'
        bs = nt.nodes.get('Principled BSDF')
        nt.links.new(v.outputs['Color'], bs.inputs['Base Color'])
        bs.inputs['Metallic'].default_value = mt
        bs.inputs['Roughness'].default_value = r
        me.materials.append(m)
    me.polygons.foreach_set('material_index', np.asarray(idx, dtype='i')[mask])
    me.update()
    b.ops.export_scene.gltf(filepath=os.path.abspath(path), export_format='GLB', use_selection=True, export_animations=False)

source, output = [Path(arg).resolve() for arg in sys.argv[sys.argv.index('--') + 1:]]
output.mkdir(parents=True, exist_ok=True)


def load(name):
    b.ops.wm.open_mainfile(filepath=str(source / (name + '.blend')), load_ui=False)
    external = b.utils.blend_paths(absolute=True, packed=False)
    if external:
        raise ValueError(f'{name} has external dependencies: {external}')
    for obj in b.context.scene.objects:
        if obj.type == 'MESH' and (obj.hide_get() or obj.hide_viewport or obj.hide_select):
            raise ValueError(f'Unhide and enable selection for {obj.name} first')


for scene, filename in [('RoadCone', 'road_cone.glb'),
                        ('PortoSignal', 'porto_signal.glb'),
                        ('TrafficSignal', 'traffic_signal.glb'),
                        ('PedSignal', 'ped_signal.glb')]:
    load(scene)
    b.ops.object.select_all(action='SELECT')
    b.ops.export_scene.gltf(filepath=str(output / filename), export_format='GLB',
                            use_selection=True, export_animations=False,
                            export_yup=True, export_texcoords=False)

load('HotelStella')
pack(str(output / 'Stella.glb'))

# Preserve the triangulation and material order of the original distance bake.
load('HotelStellaFar')
b.ops.object.select_all(action='SELECT')
b.context.view_layer.objects.active = b.data.objects['Facade']
b.ops.object.join()
stage = str(output / 'distance-stage.glb')
b.ops.export_scene.gltf(filepath=stage, use_selection=True, export_format='GLB',
                        export_animations=False)
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=stage)
pack(str(output / 'Stella-Distance.glb'))
