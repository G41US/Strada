"""Serie / Four coachbuilt bodies on Strada running gear. Dimensions in metres.
From project root: blender -b --factory-startup -t 2 --python-exit-code 1 -P art/serie/serie.py
Optional arguments after -- select one model, e.g. -- Savio. The editable
workshops include reference wheels. In game the selected chassis supplies
the wheels, brake assemblies and cockpit. Body packets store the STR1
header and a single indexed group, compressed with gzip.
"""
import sys, gzip, struct
from pathlib import Path
from math import pi, sin, cos
ART = Path(__file__).resolve().parent
sys.path.insert(0,str(ART.parent))
import viaggio as v
from viaggio import (bpy, Surface, Part, strip, flange, rect, block, beam, oval, badge,
                     seq, smooth, curve, BODY, BLACK, ALLOY, SILVER, CHROME, RUBBER,
                     RED, STOP, TAIL, LAMP, DARK, GLASS, TRIM, STEEL, AMBER)
MODELS = ['Savio','Vetta','Brenta','Lampo']
# floorpan, height, rear deck, backlight top, screen top, screen foot
DATA = [(0,1.448,-1.684,-.949,.135,.959),
        (1,1.760,-2.203,-1.812,.289,1.113),
        (1,1.783,-.783,-.551,.297,1.125),
        (0,1.341,-1.951,-.811,.051,.992)]
PAINT = [(.071,.211,.317),(.112,.225,.177),(.58,.209,.047),(.48,.035,.048)]

class Shell(v.Stamp):
    def __init__(self,model,lite):
        self.model,self.lite = model,lite
        super().__init__(DATA[model][0])

    def knots(self):
        k=self.model
        _,self.roof,self.r0,self.r1,self.f1,self.f0=DATA[k]
        self.pillars=[
            (-1.47,-1.375,-1.254,-1.196,-1.15,-1.121,-.455,-.414,-.318,-.27,.717,.813),
            (-2.018,-1.917,-1.419,-1.351,-1.214,-1.163,-.465,-.422,-.308,-.271,.899,.979),
            (-.682,-.62,-.591,-.564,-.528,-.491,-.45,-.416,-.368,-.321,.902,.993),
            (-1.43,-1.35,-1.225,-1.171,-1.111,-1.041,-.69,-.659,-.594,-.556,.729,.81)][k]
        self.side_slope=[.193,.149,.143,.203][k]
        self.sill=[.157,.232,.226,.144][k]
        self.crown=[.044,.052,.046,.043][k]
        self.gap=[.064,.107,.122,.051][k]
        if k==3:
            self.rise=[(y,z-.084*smooth(-1.83,-.85,y)*(1-smooth(.35,1.32,y))) for y,z in self.rise]
        if k==2:
            self.rise=[(y,1.105 if y<-.64 else z) for y,z in self.rise]
        if self.lite:self.side_steps=(0.,.12,.38,.74,1.)
        samples=super().knots()
        if not self.lite:
            samples=sorted(samples+[(a+b)/2 for a,b in zip(samples,samples[1:]) if b-a>.042])
        return samples

    def glass_finish(self,y,j):
        if self.model==2 and y<-.32:return BODY
        return super().glass_finish(y,j)

    def canopy_finish(self,y,u):
        if self.model==2 and y<self.r0:
            return TRIM if u>.92 else DARK
        if self.model in (0,3) and self.r1<=y<=self.f1:
            return BODY
        return super().canopy_finish(y,u)

    def roofline(self,y,u):
        x,t,z=super().roofline(y,u)
        if self.model==2:
            # Drop the bed between the raised sides, retaining the rear gate.
            z-=.295*smooth(self.low+.035,self.low+.14,y)*smooth(-.8,-.932,y)*smooth(.96,.78,abs(u))
        return x,t,z

def sides(b):
    for sign in [-1,1]:
        face=Surface(b,0,sign)
        if b.model in (0,1):
            v.doors(b,sign,face)
        else:
            v.mirrors(b,sign,face)
            p=Part('11 · Long door and rocker')
            a=-.58 if b.model==3 else -.398
            z=b.sill+.094
            line=[(a,.891),(a,.595),(a+.03,z+.061),(a+.091,z),(.618,z),(.70,z+.087),(.716,.739),(.716,.896)]
            strip(p,face,line,.009,DARK,.013)
            flange(p,face,rect(a+.145,.811,.177,.03,.012),BLACK,.018,STEEL,.014)
            strip(p,face,[(y,curve(y,b.rise)+.005) for y in seq(b.pillars[0]+.01,.767,22)],.021,ALLOY,.013)
            p.build(False)
        p=Part('17 · Arch trim and sill inlay')
        if b.i:
            for y,r in b.axes:
                line=[(y+(r+b.gap+.038)*cos(a),r+(r+b.gap+.038)*sin(a)) for a in seq(0,pi,22)]
                strip(p,face,line,.041,TRIM,.016)
            block(p,(sign*1.005,0,.246),(.126,1.55,.066),ALLOY)
            block(p,(sign*1.063,0,.261),(.017,1.526,.022),SILVER)
        else:
            strip(p,face,[(y,.257) for y in seq(-.786,.683,12)],.031,BLACK,.014)
        if b.model==2:
            strip(p,face,[(-.755,.29),(-.755,.671),(-.755,1.078)],.013,DARK,.009)
        if not b.lite:
            for t in range(3):
                y=.486+t*.059
                strip(p,face,[(y,.536),(y+.069,.64)],.023,STEEL,.014)
        p.build(False)

def top(b):
    face=Surface(b,2)
    p=Part('13 · Hood press lines and wipers')
    for sign in [-1,1]:
        strip(p,face,[(sign*(.637-.13*t),b.f0+.05+t*(b.high-b.f0-.172)) for t in seq(0,1,16)],.009,DARK,.008)
    if not b.lite:
        for x in [-.332,.277]:v.wiper(face,p,x,b.f0-.077,.605,-.037)
    p.build(False)
    p=Part('14 · Bodystyle fittings')
    if b.model==1:
        for s in (-1,1):
            for y in (-1.541,-.635,.063):
                block(p,face(s*.558,y,.025),(.068,.21,.119),TRIM)
            beam(p,face(s*.558,-1.656,.096),face(s*.558,.165,.096),.058,.051,SILVER)
    elif b.model==2:
        for n in range(-5,6):
            block(p,(n*.118,-1.56,.838),(.047,1.158,.044),TRIM)
        for s in (-1,1):
            block(p,(s*.862,-1.529,1.117),(.096,1.397,.046),BLACK)
            beam(p,(s*.704,-.897,1.112),(s*.648,-.861,1.667),.075,.066,ALLOY)
            beam(p,(s*.704,-1.391,1.112),(s*.648,-.861,1.667),.074,.07,ALLOY)
        beam(p,(-.664,-.861,1.667),(.664,-.861,1.667),.079,.075,ALLOY)
    else:
        for s in (-1,1):
            block(p,face(s*.508,-2.078,.026),(.074,.145,.082 if b.model==0 else .16),BLACK)
        z=face(0,-2.078)[2]+(.057 if b.model==0 else .115)
        block(p,(0,-2.078,z),(1.51,.166,.03),BODY if b.model==0 else BLACK)
    if b.model==1:
        block(p,(0,-1.896,1.74),(1.32,.222,.052),BLACK)
        block(p,(0,-2.01,1.74),(.462,.019,.021),STOP)
    p.build(False)

def fascia(b):
    k=b.model
    nose,tail=Surface(b,1,1),Surface(b,1,-1)
    p=Part('20 · Grille and blade optics')
    high=b.i==1
    def insert(face,x,z,w,h,mat,d=.018,r=.026):
        flange(p,face,rect(x,z,w,h,r,2),mat,d,BLACK,.012)
    z=.653 if high else .539
    width=(.90,.998,1.046,.76)[k]
    height=(.225,.348,.395,.171)[k]
    # Wrap the grille in strips so the centre cannot sink into a bowed bumper.
    w=width/2
    v.panel(p,nose,[(w-.053,z-height/2,0),(w,z-height/2+.047,0),
                     (w,z+height/2-.047,0),(w-.053,z+height/2,0)],DARK,.015,22)
    strip(p,nose,rect(0,z,width,height,.063,5),.017,SILVER if k!=3 else TRIM,.026,True)
    if k in (0,1):
        for j in range(-8,9):
            x=j*width/19
            strip(p,nose,[(x,z-height*.42),(x,z+height*.42)],.011,STEEL,.024)
    else:
        for j in [-1,0,1]:
            strip(p,nose,[(x,z+height*.24*j) for x in seq(-width*.46,width*.46,11)],.026 if high else .012,ALLOY,.025)
    badge(p,nose,oval(0,z,.063,.054,12),BLACK,SILVER,.03)
    strip(p,nose,[(-.036,z+.018),(0,z-.022),(.036,z+.018)],.012,CHROME,.037)
    for s in [-1,1]:
        cx=s*(.706 if high else .677)
        h=.733 if high else .613
        w=.342 if high else .369
        insert(nose,cx,h,w,.183 if high else .113,BLACK,.02)
        strip(p,nose,[(cx+s*u,h+.028+.121*u) for u in seq(-w*.46,w*.46,9)],.022,LAMP,.043)
        if high:
            strip(p,nose,[(cx+s*.15,h+.049),(cx+s*.15,h-.079)],.024,LAMP,.047)
        for j in [-1,1]:
            x=cx+j*.067
            badge(p,nose,oval(x,h-.021,.044,.026,10),GLASS,CHROME,.043,.007)
            flange(p,nose,oval(x,h-.021,.023,.015,10),LAMP,.05)
        insert(nose,cx,.397,.31,.142,TRIM,.018)
        for j in range(3):
            strip(p,nose,[(cx+.112*u,.36+j*.034) for u in (-1,0,1)],.011,BLACK,.031)
        strip(p,nose,[(cx+s*.147,h-.037),(cx+s*.156,h-.037)],.024,AMBER,.052)
        # Three rear signatures and a separate high-mounted stop segment.
        x=s*(.779 if k==2 else .639)
        y=.739 if high else .722
        if k==3:
            insert(tail,x,y,.469,.218,BLACK,.018,.047)
            for i in [-1,1]:
                lamp=x+.112*i
                badge(p,tail,oval(lamp,y,.094,.094,20),RED,TRIM,.034,.013)
                strip(p,tail,oval(lamp,y,.071,.071,20),.021,TAIL,.045,True)
                flange(p,tail,oval(lamp,y,.047,.047,16),STOP,.044)
        else:
            insert(tail,x,y,.157 if k==2 else .46,.371 if k==2 else .131,RED,.018)
        if k==2:
            for j in range(3):
                insert(tail,x,y+(j-1)*.11,.102,.06,STOP if j==1 else TAIL,.038,.01)
        elif k==1:
            insert(tail,s*.838,.878,.071,.284,RED,.028)
            strip(p,tail,[(x+s*u,y+.027+u*.083) for u in seq(-.195,.197,8)]+[(s*.838,.993)],.029,TAIL,.047)
            insert(tail,x,y-.021,.347,.026,STOP,.043)
        elif k==0:
            for j in range(2):
                strip(p,tail,[(x+s*u,y+j*.056-.027+u*.083) for u in seq(-.193,.193,9)],.022,TAIL if j else STOP,.04)
        insert(tail,s*.701,.429,.218,.038,RED,.034)
        if not high:
            for j in [-1,1]:
                badge(p,tail,oval(s*.678+j*.066,.281,.06,.046,12),DARK,SILVER,.045,.013)
    # Bumper returns, diffuser, sill and a separate shut line round the boot.
    baseline=b.sill
    v.panel(p,tail,[(.814,baseline+.008,.021),(.85,baseline+.096,.05),
                   (.84,baseline+.117,.05)],[TRIM,ALLOY],.02,24)
    v.panel(p,nose,[(.848,baseline+.008,.02),(.856,baseline+.047,.031),
                   (.777,baseline+.114,.031)],[ALLOY,TRIM],.022,24)
    if high:
        v.horizontal(p,tail,.794,.344,.024,.031,SILVER,.041,18)
        v.horizontal(p,nose,.749,.323,.02,.026,SILVER,.042,18)
    else:
        for j in [-3,-2,-1,1,2,3]:
            block(p,tail(j*.136,baseline+.068,.03),(.016,.092,.127),BLACK)
        v.panel(p,nose,[(.472,.235,.014),(.408,.35,.025)],DARK,.03,14)
    v.horizontal(p,tail,.824,.521 if high else .497,.033,.008,DARK,.015,26)
    for s in [-1,1]:
        x=s*(.664 if k==2 else .394)
        strip(p,tail,[(x*.82,.547),(x,.594),(x,.812),(x*1.32,.946)],.009,DARK,.015)
        strip(p,tail,[(s*(.411+.044*j),.865+.003*j) for j in range(10)],.013,STEEL,.012)
    if k==0:strip(p,tail,[(x,.754) for x in seq(-.431,.431,24)],.018,TAIL,.043)
    if k==2:
        insert(tail,0,.956,.308,.068,BLACK,.026,.013)
        insert(tail,0,.968,.188,.023,SILVER,.033,.007)
    elif k==1:
        insert(tail,0,.975,.378,.018,STOP,.026,.006)
    else:
        insert(tail,0,.904,.33,.022,STOP,.023,.007)
    insert(tail,0,.601,.168,.037,ALLOY,.023,.008)
    for face in (nose,tail):
        strip(p,face,[(x,b.sill+.068) for x in seq(-.813,.813,28)],.075,TRIM,.012)
    p.build(False)
    if not b.lite:
        plate=['SV408IO','VE810QA','BR315LA','LA508GP'][k]
        v.registration(b,nose,plate)
        v.registration(b,tail,plate)

def export(k,group,lite):
    name=MODELS[k]
    data,count=v.packet(group)
    if lite:assert count<11000
    header=struct.pack('<4s6f',b'STR1',*v.HEADERS[DATA[k][0]])
    dest=v.ROOT/'public'/'models'/(name+('-lite' if lite else '')+'.bin')
    if 'verify' in v.ARGS:
        assert gzip.decompress(dest.read_bytes())==header+data, dest
    elif not v.DRY:
        dest.write_bytes(gzip.compress(header+data,compresslevel=9,mtime=0))
    return dest

def build(k,lite):
    name=MODELS[k]
    root=v.collection(v.SCENE.collection,name+(' traffic' if lite else ''))
    v.palette=v.finishes(DATA[k][0])
    paint=v.palette[BODY]
    paint.name='00 · '+name
    paint.diffuse_color=(*PAINT[k],1)
    paint.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=paint.diffuse_color
    v.batch=group=v.collection(root,name+' body')
    b=Shell(k,lite)
    sides(b)
    top(b)
    fascia(b)
    if not lite:v.glass_seals(b)
    dest=export(k,group,lite)
    if v.DRY:return
    if not lite:
        v.batch=wheels=v.collection(root,name+' wheels')
        v.wheel(b)
        v.assembly(b,root,group,wheels)
        pivot=bpy.data.objects[root.name]
        pivot.location=(0,0,0)
        pivot['Game model']=dest.name
        v.SCENE.name=name
        bpy.ops.wm.save_as_mainfile(filepath=str(ART/(name+'.blend')),compress=True)

for k,name in enumerate(MODELS):
    if set(MODELS).intersection(v.ARGS) and name not in v.ARGS:continue
    if 'export' in v.ARGS or 'verify' in v.ARGS:
        bpy.ops.wm.open_mainfile(filepath=str(ART/(name+'.blend')),load_ui=False,use_scripts=False)
        body=bpy.data.collections[name+' body']
        meshes=[ob for ob in body.objects if ob.type=='MESH']
        if any(ob.modifiers or ob.matrix_world!=v.Matrix.Identity(4) for ob in meshes):
            raise ValueError('Apply modifiers and keep body transforms at their original world coordinates')
        class BodyGroup:
            objects=meshes
        group=BodyGroup()
        group.name=name
        export(k,group,False)
        continue
    for lite in (True,False):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.filepaths.save_version=0
        v.SCENE=bpy.context.scene
        v.SCENE.unit_settings.system='METRIC'
        v.material_cache.clear()
        build(k,lite)
