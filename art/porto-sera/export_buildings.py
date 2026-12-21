"""STRADA / Export the street buildings for packing (non-destructive).

    python export_buildings.py -- SCENES STAGE [NAME ...]

Opens NAME.blend and NAME-Far.blend, joins every mesh in memory, bakes each
material colour into a vertex colour and writes NAME.glb / NAME-Far.glb with
the three shading classes the game reads (as export.py does for the hotel).
"""
import bpy as b, numpy as np, sys
from pathlib import Path

args = sys.argv[sys.argv.index('--') + 1:]
src, out = Path(args[0]).resolve(), Path(args[1]).resolve()
out.mkdir(parents=True, exist_ok=True)
names = args[2:] or ['PalazzoMoretti', 'CasaLiberty', 'CaseMarinare', 'CondominioAurora', 'PalazzinaBelvedere']


def pack(path, title):
    b.ops.object.select_all(action='SELECT')
    b.context.view_layer.objects.active = next(o for o in b.context.scene.objects if o.type == 'MESH')
    if len(b.context.selected_objects) > 1:
        b.ops.object.join()
    ob = b.context.object
    me = ob.data
    ob.name = title
    mask = np.array([p.material_index for p in me.polygons], dtype='i')
    rgb, idx = [], []
    for m in me.materials:
        sh = m.node_tree.nodes.get('Principled BSDF')
        rgb.append(list(sh.inputs['Base Color'].default_value))
        idx.append(2 if m.name.startswith('Glazing') else 1 if sh.inputs['Metallic'].default_value > 0.2 else 0)
    colours = np.asarray(rgb, dtype='f')[mask]
    layer = me.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='CORNER')
    layer.data.foreach_set('color', np.repeat(colours, np.array([p.loop_total for p in me.polygons]), axis=0).ravel())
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
    b.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True, export_animations=False)


for name in names:
    for suffix in ('', '-Far'):
        b.ops.wm.open_mainfile(filepath=str(src / (name + suffix + '.blend')), load_ui=False)
        for ob in b.context.scene.objects:
            if ob.type == 'MESH' and (ob.hide_get() or ob.hide_viewport or ob.hide_select):
                raise ValueError(f'Unhide and enable selection for {ob.name} first')
        pack(out / (name + suffix + '.glb'), name)
