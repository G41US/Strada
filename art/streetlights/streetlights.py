"""Original street furniture for Strada, in metres. Run in Blender 4.3.
blender -b --factory-startup -P streetlights.py -- OUTPUT_DIRECTORY
To export manual edits, open Streetlights.blend and use -- OUTPUT_DIRECTORY --export
"""
import bpy as b
from math import pi, cos, sin, atan2
from pathlib import Path
import sys

args = sys.argv[sys.argv.index('--')+1:]
out = Path(args[0]).resolve()
out.mkdir(parents=True, exist_ok=True)
names = ['Arco','Linea','Corte']
b.context.preferences.filepaths.save_version = 0

def material(name, rgb, metal=.0, rough=.35, watts=0):
    m = b.data.materials.new(name)
    m.diffuse_color = (*rgb,1)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (*rgb,1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Roughness'].default_value = rough
    if watts:
        p.inputs['Emission Color'].default_value = (*rgb,1)
        p.inputs['Emission Strength'].default_value = watts
    return m

def start(name):
    global coll
    coll = b.data.collections.new(name)
    b.context.scene.collection.children.link(coll)

def mesh(name, verts, faces, mat, smooth=0, bevel=0):
    data = b.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.materials.append(mat)
    data.update()
    assert not data.validate(), name
    obj = b.data.objects.new(name, data)
    coll.objects.link(obj)
    for f in data.polygons:
        f.use_smooth = f.index < smooth
    if bevel:
        mod = obj.modifiers.new('Edge radius','BEVEL')
        mod.width, mod.segments, mod.harden_normals = bevel, 2, True
        obj.modifiers.new('Face normals','WEIGHTED_NORMAL')
    return obj

def box(name, pos, size, mat, bevel=0, tilt=0):
    x,y,z = pos
    a,c,d = [v/2 for v in size]
    verts = [(x+i*cos(tilt)-k*sin(tilt),y+j,z+i*sin(tilt)+k*cos(tilt))
             for k in (-d,d) for i,j in [(-a,-c),(a,-c),(a,c),(-a,c)]]
    return mesh(name, verts, [(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)],mat,bevel=bevel)

def loft(name, rings, mat, smooth=True):
    n, last = len(rings[0]), (len(rings)-1)*len(rings[0])
    faces = []
    for k in range(0,last,n):
        for i in range(n):
            a, c = k+i, k+(i+1)%n
            faces.append((a,c,c+n,a+n))
    faces.extend([tuple(reversed(range(n))),tuple(range(last,last+n))])
    return mesh(name, sum(rings,[]), faces, mat, last if smooth else 0)

def lathe(name, profile, mat, n=16, x=0, y=0, phase=0, smooth=True):
    angles = [phase+i*2*pi/n for i in range(n)]
    return loft(name,[[(x+r*cos(u),y+r*sin(u),z) for u in angles] for z,r in profile],mat,smooth)

def tube(name, path, mat, n=12):
    # Circular sections swept along a bend in the vertical XZ plane.
    rings = []
    for i,(x,z,r) in enumerate(path):
        a,c = path[max(0,i-1)],path[min(len(path)-1,i+1)]
        t = atan2(c[0]-a[0],c[1]-a[1])
        rings.append([(x+r*cos(t)*cos(u),r*sin(u),z-r*sin(t)*cos(u))
                      for u in [j*2*pi/n for j in range(n)]])
    loft(name,rings,mat)

def base(color,accent):
    box('Anchor plate',(0,0,.025),(.46,.46,.05),color,.017)
    for x in [-.177,.177]:
        for y in [-.177,.177]:
            lathe('Nut',[(.05,.031),(.077,.031),(.082,.024)],steel,6,x,y,smooth=False)
    lathe('Socket',[(.05,.204),(.08,.204),(.098,.17),(.18,.151),(.23,.146),(.95,.138),(1.01,.119),(1.04,.119)],color)
    for z in [.15,.923]:
        lathe('Trim ring',[(z,.153 if z<.2 else .141),(z+.022,.153 if z<.2 else .141)],accent)
    box('Inspection recess',(0,-.139,.548),(.138,.018,.46),black,.008)
    box('Service door',(0,-.149,.548),(.124,.014,.44),color,.006)
    box('Latch',(0,-.16,.706),(.046,.01,.013),steel)

def arco():
    start('Arco')
    base(ink,teal)
    path = [(0,1,.111),(0,1.17,.11),(0,6.95,.073)]
    for i in range(1,13):
        t=i*pi/24
        path.append((1.25*(1-cos(t)),6.95+1.25*sin(t),.073-.018*i/12))
    tube('Swept mast',path+[(2.03,8.2,.055)],steel,16)
    for z in [1.12,6.78]:
        r = .116 if z<2 else .078
        lathe('Clamp',[(z,r),(z+.065,r)],ink)
    tube('Head coupler',[(1.79,8.2,.068),(1.95,8.2,.068)],ink)
    tube('Gasket',[(1.85,8.2,.071),(1.88,8.2,.071)],teal)
    def oval(tag,profile,mat):
        loft(tag,[[(2.46+rx*cos(i*pi/12),ry*sin(i*pi/12),z) for i in range(24)] for z,rx,ry in profile],mat)
    oval('Pressure casting',[(8.114,.53,.209),(8.14,.609,.246),(8.185,.625,.25),(8.25,.59,.232),(8.31,.4,.15),(8.32,.24,.1)],ink)
    oval('Aluminium lip',[(8.137,.613,.247),(8.161,.626,.254)],steel)
    oval('Optic surround',[(8.09,.47,.182),(8.119,.532,.212)],black)
    oval('Diffuser',[(8.07,.399,.148),(8.092,.469,.176)],cool)
    for i in range(-2,3):
        box('Heat sink',(2.38,i*.053,8.306),(.56,.022,.055),ink,.006)

def linea():
    start('Linea')
    base(ink,gold)
    box('Square shaft',(0,0,3.58),(.178,.158,5.2),ink,.022)
    box('Brass reveal',(0,-.081,3.61),(.022,.01,5.04),gold)
    box('Head block',(0,0,6.17),(.226,.21,.44),ink,.018)
    box('Cap',(0,0,6.4),(.217,.20,.04),gold,.008)
    box('Uplift brace',(.58,0,5.792),(1.35,.094,.092),gold,.011,.53)
    box('Outreach',(.985,0,6.22),(2.25,.198,.192),ink,.023)
    box('Shadow gap',(1.77,0,6.134),(1.22,.346,.077),black,.021)
    box('Blade',(1.77,0,6.209),(1.32,.38,.152),ink,.035)
    box('Edge trim',(1.77,0,6.147),(1.34,.39,.026),gold,.01)
    for side in [-1,1]:
        box('Linear optic',(1.77,side*.077,6.093),(1.108,.116,.027),neutral,.009)
    box('Walk arm',(-.373,0,4.57),(.788,.151,.13),ink,.016)
    box('Walk trim',(-.55,0,4.537),(.49,.247,.085),gold,.014)
    box('Walk optic',(-.55,0,4.49),(.439,.196,.029),amber,.01)

def corte():
    start('Corte')
    base(bronze,gold)
    lathe('Turned column',[(1,.121),(1.13,.117),(1.18,.099),(1.28,.076),(2.83,.065),(2.91,.095),(2.97,.097),(3.04,.135),(3.09,.169)],bronze)
    for z,r in [(1.16,.113),(2.87,.09),(2.96,.106)]:
        lathe('Ferrule',[(z,r),(z+.033,r)],gold)
    def octagon(label,profile,mat):
        lathe(label,profile,mat,8,phase=pi/8,smooth=False)
    octagon('Cup',[(3.04,.143),(3.1,.241),(3.13,.252),(3.15,.235)],bronze)
    octagon('Gold skirt',[(3.103,.244),(3.12,.255)],gold)
    octagon('Opaline panes',[(3.135,.208),(3.718,.318)],amber)
    for i in range(8):
        u = pi/8+i*pi/4
        loft('Stile',[[(r*cos(u)+.02*cos(j*pi/3),r*sin(u)+.02*sin(j*pi/3),z) for j in range(6)]
                     for z,r in [(3.13,.215),(3.73,.328)]],bronze)
    for z,r in [(3.23,.241),(3.59,.311),(3.64,.321)]:
        octagon('Glazing rail',[(z,r),(z+.015,r+.003)],bronze)
    octagon('Cornice',[(3.69,.336),(3.73,.369),(3.755,.418),(3.78,.418)],bronze)
    octagon('Drip edge',[(3.746,.422),(3.765,.426)],gold)
    octagon('Canopy',[(3.77,.434),(3.801,.41),(3.873,.229),(3.967,.11)],bronze)
    lathe('Crown',[(3.955,.109),(3.991,.11),(4.013,.055),(4.075,.048),(4.121,.009)],gold,12)

def export():
    for name in names:
        b.ops.object.select_all(action='DESELECT')
        for ob in b.data.collections[name].objects:
            ob.select_set(True)
        b.ops.export_scene.gltf(filepath=str(out/(name+'.glb')), export_format='GLB',
                                use_selection=True,export_apply=True,export_animations=False,
                                export_texcoords=False,export_yup=True)

if '--export' not in args:
    b.ops.wm.read_factory_settings(use_empty=True)
    b.context.scene.unit_settings.system = 'METRIC'
    steel = material('Satin aluminium',(.49,.57,.65),.68,.32)
    ink = material('Graphite',(.069,.094,.134),.62,.29)
    black = material('Seal',(.012,.015,.023),.1,.49)
    bronze = material('Patinated bronze',(.127,.075,.05),.64,.37)
    gold = material('Brushed brass',(.73,.395,.128),.74,.3)
    teal = material('Sea green enamel',(.027,.45,.48),.24,.27)
    cool = material('Arco LED',(.81,.918,1),watts=6)
    neutral = material('Linea LED',(1,.81,.535),watts=5)
    amber = material('Amber opal',(1,.435,.114),watts=3.3)
    arco()
    linea()
    corte()
    # Spread the collections in the working viewport without moving export pivots.
    for i,name in enumerate(names):
        for ob in b.data.collections[name].objects:
            ob.location.x = (i-1)*4
    for area in b.context.screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.shading.color_type = 'MATERIAL'
            view = area.spaces.active.region_3d
            view.view_location = (.6,0,4.12)
            view.view_distance = 14
            from mathutils import Vector
            view.view_rotation = Vector((.28,1,-.18)).to_track_quat('-Z','Y')
    b.ops.wm.save_as_mainfile(filepath=str(out/'Streetlights.blend'),compress=True)
for i,name in enumerate(names):
    for ob in b.data.collections[name].objects:
        ob.location.x -= (i-1)*4
b.context.view_layer.update()
export()
