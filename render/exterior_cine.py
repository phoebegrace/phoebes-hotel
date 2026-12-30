"""The cinematic exterior. The tower itself is exterior.build(); this file swaps everything around and inside it:
photographed sky, eroded mountains, real rooms behind the glass, wet stone, scanned planting, palms, and separate passes for the web layer.
Assets are CC0 from Poly Haven, in $CINE_ASSETS (hdri/, models/, tex/). grade_cine.py turns the linear renders into pictures.
usage: python exterior_cine.py OUT [key=value ...]     keys: see OPT"""
import sys, os, time, math, random; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import exterior as ex
from exterior import *
A=os.environ.get('CINE_ASSETS','/tmp/claude-0/s/207886894681/scratchpad/hotelcine/assets')
OPT=dict(cam='-57.6,-118,1.75',look='-8,0,1.75',lens=30.,shift=.112,hdri='citrus_orchard_road_puresky',res='8k',rot=-123.,sky=.13,w=2560,h=1440,spp=64,passes='beauty',trees=1.,crop='',fgset='wide',shiftx=0.,threads=2,fast=0,fg=1,wave=.22,seed=3,mood='dusk',rooms=4.,deck=0)
# a mood changes only light, never geometry, so two moods line up exactly: sky tint, moonlight, and how each room's random number maps to brightness
MOOD=dict(dusk=dict(tint=(.74,.9,1.22),moon=0.,up=1.9,last=1.,on=[(0,.05),(.13,.06),(.15,.4),(.5,.8),(1.,1.25)]),
          night=dict(tint=(.54,.80,1.42),moon=.05,up=1.,last=0.,on=[(0,.7),(.13,.72),(.15,.75),(.5,1.),(1.,1.4)]))
LIVE={}
LAST=(6.2,2.75,1.05)                              # colour and strength of the last glow behind the left hills
X0,X1=-230,230; ZW=-1.5                         # the sea level

# ---------- pictures as materials ----------
def img(p,nc=False):
    i=bpy.data.images.load(p,check_existing=True)
    if nc: i.colorspace_settings.name='Non-Color'
    return i
def pbr(name,scale=.4,tint=None,wet=0.,bump=1.,rough=None,disp=.02,puddle=False):
    """scanned stone, box mapped in metres; wet: darker, glossier, with standing water in the low spots"""
    m=Mat('pbr_'+name,'#808080',.6); v=m.coord((scale,)*3)
    def tx(n,nc):
        t=m.node('TexImage',projection='BOX',projection_blend=.2); t.image=img(f'{A}/tex/{name}/{n}.jpg',nc); m.link(v,t.inputs[0]); return t.outputs[0]
    c=tx('Diffuse',False); r=tx('Rough',True); h=tx('Displacement',True)
    if tint: c=m.mix(c,tint,1.)
    if wet:
        c=m.mix(c,hexgrey(1-.45*wet),1.); pd=m.noise(m.coord((.13,.13,.13)),1.,5,.6); low=m.ramp(h,[(.2,1.),(.75,0.)]); 
        w=m.node('Math',operation='MULTIPLY_ADD'); m.link(pd,w.inputs[0]); w.inputs[1].default_value=1.6; w.inputs[2].default_value=-.95+.5*wet; w.use_clamp=True
        a=m.node('Math',operation='MULTIPLY_ADD'); m.link(low,a.inputs[0]); a.inputs[1].default_value=.1; m.link(w.outputs[0],a.inputs[2]); a.use_clamp=True
        k=m.ramp(a.outputs[0],[(.15,1.),(.6,0.)])                       # 1 dry .. 0 under water
        ro=m.node('Math',operation='MULTIPLY_ADD'); m.link(r,ro.inputs[0]); s=m.node('Math',operation='MULTIPLY'); m.link(k,s.inputs[0]); s.inputs[1].default_value=.55; m.link(s.outputs[0],ro.inputs[1]); ro.inputs[2].default_value=.045; m.link(ro.outputs[0],m.b.inputs['Roughness'])
        hh=m.node('Math',operation='MULTIPLY'); m.link(h,hh.inputs[0]); m.link(k,hh.inputs[1]); m.bump(hh.outputs[0],bump,disp)
    else:
        m.link(r,m.b.inputs['Roughness']) if rough is None else m.set('Roughness',rough); m.bump(h,bump,disp)
    m.link(c,m.b.inputs['Base Color']); return m
def hexgrey(v): g=int(255*max(0,v)**(1/2.2)); return '#%02x%02x%02x'%(g,g,g)
def math_(m,op,a,b=0.,c=0.,clamp=False):
    x=m.node('Math',operation=op); x.use_clamp=clamp
    for i,q in enumerate((a,b,c)):
        if hasattr(q,'links'): m.link(q,x.inputs[i])
        elif i<len(x.inputs): x.inputs[i].default_value=q
    return x.outputs[0]

# ---------- rooms ----------
def bay(m):
    """for a point on the tower: its height above the floor, and random numbers that are the same across one room"""
    g=m.node('NewGeometry'); sp=m.node('SeparateXYZ'); m.link(g.outputs['Position'],sp.inputs[0])
    fl=math_(m,'DIVIDE',math_(m,'SUBTRACT',sp.outputs[2],Z0-.2),F); z=math_(m,'SUBTRACT',math_(m,'MULTIPLY',math_(m,'FRACT',fl),F),.2); n=math_(m,'FLOOR',fl)
    u=math_(m,'DIVIDE',math_(m,'SUBTRACT',XR-.6,sp.outputs[0]),3.5); b=math_(m,'FLOOR',u); cx=m.node('CombineXYZ'); m.link(b,cx.inputs[0]); m.link(n,cx.inputs[1]); w=m.node('TexWhiteNoise'); m.link(cx.outputs[0],w.inputs['Vector']); s=m.node('SeparateColor'); m.link(w.outputs['Color'],s.inputs[0])
    return z,math_(m,'FRACT',u),s.outputs[0],s.outputs[1],s.outputs[2],sp
def roomwall(gain=1.):
    m=Mat('roomwall','#caa77e',.7); z,u,r1,r2,r3,sp=bay(m)
    v=m.coord((1,1,1)); pan=m.noise(m.coord((14,14,.5)),1.,6,.6,.8); wood_=m.ramp(pan,[(.3,'#6b4f38'),(.55,'#977453'),(.8,'#7d5f44')]); pl=m.ramp(m.noise(v,2.,5),[(.3,'#c9b396'),(.7,'#dccab0')]); dkp=m.ramp(m.noise(v,3.,5),[(.3,'#4f4a44'),(.7,'#665f57')])
    col=m.mix(wood_,pl,m.ramp(r2,[(.44,0.),(.46,1.)]),'MIX'); col=m.mix(col,dkp,m.ramp(r2,[(.84,0.),(.86,1.)]),'MIX'); m.link(col,m.b.inputs['Base Color'])
    cove=math_(m,'EXPONENT' if False else 'POWER',math_(m,'DIVIDE',z,3.,clamp=True),2.6)                          # light washing down from a cove in the ceiling
    lamp=math_(m,'POWER',math_(m,'SUBTRACT',1.,math_(m,'ABSOLUTE',math_(m,'SUBTRACT',u,.3))),7.)                     # a pool of lamp light off to one side
    e=math_(m,'ADD',math_(m,'MULTIPLY',cove,1.25),math_(m,'MULTIPLY',lamp,.5)); e=math_(m,'ADD',e,.12)
    on=m.ramp(r1,[(0,.05),(.13,.06),(.15,.4),(.5,.8),(1.,1.25)]); gn=m.node('Math',operation='MULTIPLY'); m.link(math_(m,'MULTIPLY',e,on),gn.inputs[0]); gn.inputs[1].default_value=gain; LIVE['on']=on.node; LIVE['gain']=gn.inputs[1]; e=gn.outputs[0]
    warm=m.ramp(r3,[(0,'#ffae5e'),(.6,'#ffc583'),(1,'#ffd9aa')]); em=m.mix(col,warm,1.); m.link(em,m.b.inputs['Emission Color']); m.link(e,m.b.inputs['Emission Strength']); return m.m
def interiors(boxes_,rr):
    """boxes_: the old glowing blocks. Each becomes a back wall with furniture, lamps and a cove light, tinted per room"""
    wall=roomwall(3.4); bedm=fabric('#d9d2c6',.9,300); sofa=fabric('#7d776d',.9,300); head=wood('#5b3f29','#3f2b1c',1,'z',.4); shade=glow('#ffc47e',9); brass=metal('#a5824e',.3); art=Mat('art','#2c3338',.5).m; cove=glow('#ffc88a',5.5)
    for o in boxes_:
        lv=round(o.color[0]*16); d=o.data; xs=[(o.matrix_world@v.co) for v in d.vertices]; x0,x1=min(p.x for p in xs),max(p.x for p in xs); z=min(p.z for p in xs); y=min(p.y for p in xs); col=tuple(o.color)
        d.materials.clear(); d.materials.append(wall); parts=[]
        nb=int((x1-x0)/3.5)+2; beds=[];heads=[];sofas=[];arts=[];cv=[];sh=[];st=[]
        for k in range(nb):
            c=XR-.6-1.75-k*3.5
            if c-1.6<x0 or c+1.6>x1+.3: continue
            q=rr.random(); cv.append((c,y-.16,z+2.86,3.1,.09,.04,0))
            if q<.6: beds.append((c+.2,y-1.15,z+.12,1.9,2.1,.5,0)); heads.append((c+.2,y-.08,z,2.9,.12,1.35,0)); beds.append((c+.2,y-.35,z+.62,1.7,.45,.2,0)); L=((c-1.12,y-.35),(c+1.48,y-.35))
            elif q<.85: sofas+=[(c,y-1.2,z+.1,2.3,.9,.38,0),(c,y-.82,z+.4,2.3,.22,.45,0)]; arts.append((c,y-.05,z+1.25,1.5,.05,1.0,0)); L=((c+1.4,y-1.),)
            else: heads.append((c,y-.2,z,2.2,.4,2.3,0)); arts.append((c,y-2.,z,.6,.6,.72,0)); L=((c-.9,y-1.5),)
            for lx,ly in L:
                if rr.random()<.8: hz=.75 if q<.6 else 1.35; sh.append((lx,ly,z+hz,.26,.26,.3,0)); st.append((lx,ly,z,.03,.03,hz,0))
        for it,mt in ((beds,bedm),(heads,head),(sofas,sofa),(arts,art),(cv,cove),(sh,shade),(st,brass)):
            if it: q=ex_boxes(it,mt); q.color=col; q['room']=lv
def ex_boxes(it,mt): return boxes(it,mt)
def pavilion(o,rr):
    """restaurant and hall: slatted wall with grazing light, pendants, bar, tables"""
    col=tuple(o.color); bpy.data.objects.remove(o)
    m=Mat('slats','#7b5536',.5); v=m.coord((14,14,.35)); c=m.ramp(m.noise(v,1.2,8,.6,.8),[(.3,'#5a4330'),(.55,'#8a6c50'),(.8,'#6e543c')]); m.link(c,m.b.inputs['Base Color'])
    g=m.node('NewGeometry'); sp=m.node('SeparateXYZ'); m.link(g.outputs['Position'],sp.inputs[0]); h=math_(m,'DIVIDE',math_(m,'SUBTRACT',sp.outputs[2],.45),7.2,clamp=True); up=math_(m,'ADD',math_(m,'MULTIPLY',math_(m,'POWER',h,3.),1.7),math_(m,'MULTIPLY',math_(m,'POWER',math_(m,'SUBTRACT',1.,h),4.),1.5)); up=math_(m,'ADD',up,.22)
    var=m.ramp(m.noise(m.coord((.16,.01,.01)),1.,2),[(.35,.55),(.65,1.3)]); m.link(m.mix(c,'#ffd2a0',1.),m.b.inputs['Emission Color']); m.link(math_(m,'MULTIPLY',math_(m,'MULTIPLY',up,var),5.),m.b.inputs['Emission Strength'])
    Y=9.2; P=[box(TX-2,Y+.6,.45,52,.4,7.2,m.m,0)]; P.append(boxes([(TX-27.6+k*.42,Y+.3,.45,.13,.2,7.2,0) for k in range(122)],m.m))
    fl=pbr('marble_01',.5,'#d8cbb8',rough=.12); box(TX-2,TY-1,.46,53.6,19.6,.02,fl.m,0); ce=wood('#8d6743','#6a4a2e',.4,'x',.5,(4,.22)); box(TX-2,TY-1,7.6,53.8,19.8,.04,ce,0)
    ball=glow('#ffcf94',11); br=metal('#a5824e',.3); prof=[(.24*math.sin(q/10*math.pi),-.24*math.cos(q/10*math.pi)) for q in range(11)]
    for k in range(46): x=TX-26+rr.random()*48; y=rr.uniform(0,7.4); z=rr.uniform(3.3,5.6); q=lathe(x,y,z,[(a*rr_s,b*rr_s) for rr_s in (rr.uniform(.7,1.25),) for a,b in prof],ball,16); P.append(q); P.append(tube([(x,y,z+.2),(x,y,7.6)],.012,br,2))
    tb=[];ch=[]; chm=fabric('#6d5a47',.9,300); tw=wood('#4a3222','#33221a',1,'x',.35)
    for k in range(34): x=TX-25+(k%17)*2.95+rr.uniform(-.3,.3); y=[.2,3.6][k//17]+rr.uniform(-.3,.3); tb.append((x,y,1.16,.95,.95,.05,rr.random())); tb.append((x,y,.47,.08,.08,.7,0)); [ch.extend([(x+dx*.85,y,.6,.5,.52,.34,0),(x+dx*1.07,y,.9,.07,.52,.5,0)]) for dx in (-1,1)]
    P+=[boxes(tb,tw),boxes(ch,chm)]; P.append(box(TX-2,Y-1.2,.45,13,.9,1.15,tw,.02)); P.append(boxes([(TX-2,Y-.02,1.7+k*.55,12,.05,.03,0) for k in range(4)],glow('#ffd49c',7)))
    P.append(boxes([(TX-7.6+rr.random()*11.4,Y-.1,1.74+.55*rr.randrange(4),.08,.08,rr.uniform(.2,.36),0) for k in range(95)],glass('#c98f4a',.05)))
    for q in P: q.color=col; q['room']=13

# ---------- planting ----------
def lib(n,pick):
    p=f'{A}/models/{n}/{n}.blend'
    with bpy.data.libraries.load(p,link=False) as (a,c): c.objects=[x for x in a.objects if pick(x)]
    out=[]
    for o in c.objects:
        if o.type!='MESH': continue
        for md in list(o.modifiers): o.modifiers.remove(md)
        out.append(o.data)
        for mt in o.data.materials:
            if mt: mt.use_fake_user=True
    return out
def inst(me,x,y,z,sc=1.,rz=0.,tilt=0.,col=None):
    o=bpy.data.objects.new('i',me); (col or bpy.context.scene.collection).objects.link(o); o.location=(x,y,z); o.rotation_euler=(tilt,tilt*.4,rz); o.scale=(sc,)*3; return o
def frond(L,sag,seed,mat,n=78,wide=.95):
    """one coconut frond: an arched stem with folded, drooping leaflets; younger ones stand up, older ones hang"""
    r=random.Random(seed); v=[];f=[]
    def P(t): return Vector((.05*math.sin(t*3+seed)*L*t,L*(t-.18*sag*t*t),L*(.34*t-(.30+.42*sag)*t*t*t**.35)))
    for i in range(25):
        t=i/24; p=P(t); w=.045*(1-t)+.006
        for dx,dz in ((-w,0),(0,w*.7),(w,0),(0,-w*.7)): v.append((p.x+dx,p.y,p.z+dz))
        if i: b=len(v)-8; [f.append((b+q,b+(q+1)%4,b+4+(q+1)%4,b+4+q)) for q in range(4)]
    for s in (-1,1):
        for i in range(n):
            t=.12+.88*(i+r.random()*.5)/n; p=P(min(1,t)); d=(P(min(1,t+.02))-P(t-.02)).normalized(); ll=wide*(math.sin(math.pi*min(1,t*.8+.17))**.8)*r.uniform(.85,1.1); a=1.15-.75*t+r.uniform(-.09,.09); side=Vector((s,0,0)); up=side.cross(d)*s; up=up if up.z>0 else -up
            dirv=(side*math.sin(a)+d*math.cos(a)+up*r.uniform(.05,.3)).normalized(); dr=r.uniform(.35,.75)*ll; w=.026; wv=d*w; b=len(v)
            for q in range(5):
                k=q/4; c=p+dirv*ll*k+Vector((0,0,-dr*k*k)); ww=wv*(1.-k**2.2)*(.6 if q==0 else 1.); v+=[tuple(c-ww),tuple(c+up*.012*(1-k)),tuple(c+ww)]
                if q: e=b+3*(q-1); f+=[(e,e+1,e+4,e+3),(e+1,e+2,e+5,e+4)]
    o=mesh('frond',v,f,mat,False); me=o.data; bpy.data.objects.remove(o); return me
def frondmat():
    m=Mat('frond','#2f4a22',.42); g=m.node('NewGeometry'); oi=m.node('ObjectInfo'); c=m.ramp(m.noise(m.coord((3,3,3)),1.,4),[(.3,'#24401c'),(.6,'#34491f'),(.85,'#585c2a')]); hs=m.ramp(oi.outputs['Random'],[(0,.7),(1,1.15)]); c=m.mix(c,hs,1.); m.link(c,m.b.inputs['Base Color']); m.set('Specular IOR Level',.6)
    tl=m.node('BsdfTranslucent'); m.link(m.mix(c,'#c9d86a',1.),tl.inputs[0]); x=m.node('MixShader'); x.inputs[0].default_value=.35; m.link(m.b.outputs[0],x.inputs[1]); m.link(tl.outputs[0],x.inputs[2]); m.link(x.outputs[0],m.out.inputs[0]); return m.m
def palmkit():
    fm=frondmat(); K={}
    K['up']=[frond(3.6,.25,i,fm) for i in range(2)]; K['mid']=[frond(4.5,.75,i+5,fm) for i in range(3)]; K['low']=[frond(4.4,1.45,i+9,fm) for i in range(2)]
    t=Mat('trunk','#6d6152',.85); v=t.coord((1,1,1)); w=t.node('TexWave',bands_direction='Z'); w.inputs['Scale'].default_value=2.2; w.inputs['Distortion'].default_value=2.2; w.inputs['Detail'].default_value=4; t.link(v,w.inputs['Vector']); t.link(t.mix(t.ramp(t.noise(v,3.,7,.65),[(.3,'#4e443a'),(.7,'#8d8070')]),t.ramp(w.outputs['Fac'],[(0,.55),(.35,1.)]),1.),t.b.inputs['Base Color']); t.bump(w.outputs['Fac'],.6,.03); t.bump(t.noise(v,18.,6,.7),.5,.02); K['trunk']=t.m; K['nut']=Mat('nut','#5c5a26',.5).m; return K
def coconut(K,x,y,z,h,seed,lean=None):
    r=random.Random(seed*7+1); a=r.random()*6.28; ln=lean if lean is not None else r.uniform(.6,2.4); dx,dy=math.cos(a)*ln,math.sin(a)*ln
    pt=lambda t:(x+dx*t**1.8,y+dy*t**1.8,z+h*t); c=tube([pt(i/8) for i in range(9)],.15,K['trunk']); c.data.resolution_u=8
    for i,p in enumerate(c.data.splines[0].bezier_points): p.radius=[1.75,1.2,1.05][i] if i<3 else 1.-.035*i
    T=pt(1); n=r.randint(23,29)
    for i in range(n):
        k=i/n; me=r.choice(K['up'] if k<.24 else K['mid'] if k<.72 else K['low']); el=1.05-1.25*k+r.uniform(-.12,.12); o=bpy.data.objects.new('fr',me); link(o); o.location=(T[0],T[1],T[2]+.1-.25*k); o.rotation_euler=(el,r.uniform(-.15,.15),i*2.39996+r.uniform(-.2,.2)); o.scale=(r.uniform(.85,1.1),)*3
    for i in range(r.randint(4,9)): b=i*1.1; lathe(T[0]+.3*math.cos(b),T[1]+.3*math.sin(b),T[2]-.25-r.random()*.25,[(.13*math.sin(q/8*math.pi),-.16*math.cos(q/8*math.pi)) for q in range(9)],K['nut'],10)
    return T

# ---------- land and sea ----------
def ridges(nx,ny,seed,octv=10,freq=3.2):
    """fbm whose detail fades on steep slopes, which carves valleys and leaves sharp ridgelines the way running water does"""
    rg=np.random.default_rng(seed); G=rg.random((256,256)); X,Y=np.meshgrid(np.linspace(0,1,nx)*nx/ny,np.linspace(0,1,ny)); a=np.zeros_like(X); b=1.; dx=np.zeros_like(X); dy=np.zeros_like(X); px,py=X*freq+rg.random()*50,Y*freq+rg.random()*50; tot=0
    for o in range(octv):
        ix,iy=np.floor(px).astype(int),np.floor(py).astype(int); fx,fy=px-ix,py-iy; u=fx**3*(fx*(fx*6-15)+10); w=fy**3*(fy*(fy*6-15)+10); du=30*fx**2*(fx*(fx-2)+1); dw=30*fy**2*(fy*(fy-2)+1); g=lambda i,j:G[(iy+j)%256,(ix+i)%256]
        A_,B,C,D_=g(0,0),g(1,0),g(0,1),g(1,1); k1,k2,k4=B-A_,C-A_,A_-B-C+D_; n=A_+k1*u+k2*w+k4*u*w; dx+=b*du*(k1+k4*w)*1.; dy+=b*dw*(k2+k4*u)*1.; a+=b*(1-abs(2*n-1) if o<3 else n)/(1+dx*dx+dy*dy); tot+=b; b*=.5; px,py=1.6*px+1.2*py,-1.2*px+1.6*py
    a-=a.min(); return a/a.max()
def land(x0,x1,y0,y1,hmax,seed,nx,ny,mat,foot=.25,shape=None):
    H=ridges(nx,ny,seed); ys=np.linspace(0,1,ny)[:,None]; xs=np.linspace(0,1,nx)[None,:]; env=np.clip(ys/foot,0,1); env=env*env*(3-2*env); H=H*env
    if shape is not None: H=H*np.interp(xs,*shape)
    X,Y=np.meshgrid(np.linspace(x0,x1,nx),np.linspace(y0,y1,ny)); V=np.stack([X,Y,H*hmax-2.2],-1).reshape(-1,3); q=np.arange(nx*(ny-1)).reshape(ny-1,nx)[:,:-1].ravel(); Fc=np.stack([q,q+1,q+nx+1,q+nx],1)
    d=bpy.data.meshes.new('land'); d.vertices.add(len(V)); d.vertices.foreach_set('co',V.astype('f').ravel()); d.loops.add(Fc.size); d.loops.foreach_set('vertex_index',Fc.ravel().astype('i')); d.polygons.add(len(Fc)); d.polygons.foreach_set('loop_start',np.arange(0,Fc.size,4,dtype='i')); d.update(calc_edges=True); d.polygons.foreach_set('use_smooth',np.ones(len(Fc),bool)); o=link(bpy.data.objects.new('land',d),mat); return o,(X,Y,H*hmax-2.2)
def forest(c1='#10180d',c2='#26331a',sc=.055):
    m=Mat('forest',c1,.95); m.set('Specular IOR Level',.1); v=m.coord((1,1,1)); x=m.node('TexVoronoi'); x.inputs['Scale'].default_value=sc; m.link(v,x.inputs['Vector']); n=m.noise(v,.006,8,.65); m.link(m.mix(m.ramp(n,[(.35,c1),(.65,c2)]),m.ramp(x.outputs[0],[(0,1.2),(.8,.35)]),1.),m.b.inputs['Base Color']); m.bump(x.outputs[0],-1.,9.); return m.m
def seamat(k=1.):
    """long swell, wind ripples and calm slicks; low roughness so lights stretch into long reflections"""
    m=Mat('sea','#02090d',.03); m.set('IOR',1.333); g=m.node('NewGeometry'); mp=m.node('Mapping'); mp.inputs['Rotation'].default_value=(0,0,.35); mp.inputs['Scale'].default_value=(.55,1.,1.); m.link(g.outputs['Position'],mp.inputs[0]); v=mp.outputs[0]
    slick=m.ramp(m.noise(v,.018,4,.55,1.2),[(.38,.25),(.62,1.)]); a=m.noise(v,.16,3,.5,.4); b=m.noise(v,.85,5,.55,.5); c=m.noise(v,4.2,4,.55)
    h=math_(m,'ADD',math_(m,'MULTIPLY',a,.16*k),math_(m,'MULTIPLY',math_(m,'ADD',math_(m,'MULTIPLY',b,.075*k),math_(m,'MULTIPLY',c,.012*k)),slick)); m.bump(h,1.,1.); return m.m
def tiles():
    """small stone mosaic, grey green"""
    m=Mat('tile','#8fa8a6',.3); b=m.node('TexBrick'); b.offset=0
    for k,v in dict(Scale=1,**{'Brick Width':.12,'Row Height':.12,'Mortar Size':.005}).items(): b.inputs[k].default_value=v
    b.inputs['Color1'].default_value=hexc('#8c9b9c'); b.inputs['Color2'].default_value=hexc('#b3bfbc'); b.inputs['Mortar'].default_value=hexc('#cdd6d2')
    g=m.node('NewGeometry'); mp=m.node('Mapping'); mp.inputs['Rotation'].default_value=(.0,.0,0); sp=m.node('SeparateXYZ'); m.link(g.outputs['Position'],sp.inputs[0]); c=m.node('CombineXYZ'); m.link(math_(m,'ADD',sp.outputs[0],sp.outputs[2]),c.inputs[0]); m.link(math_(m,'ADD',sp.outputs[1],sp.outputs[2]),c.inputs[1]); m.link(c.outputs[0],b.inputs['Vector']); m.link(b.outputs[0],m.b.inputs['Base Color'])
    v=m.coord((1,1,1)); x=m.node('TexVoronoi',feature='DISTANCE_TO_EDGE'); x.inputs['Scale'].default_value=1.7; d=m.node('VectorMath',operation='MULTIPLY_ADD'); nz=m.node('TexNoise'); nz.inputs['Scale'].default_value=1.3; m.link(v,nz.inputs['Vector']); m.link(nz.outputs['Color'],d.inputs[0]); d.inputs[1].default_value=(.8,.8,.8); m.link(v,d.inputs[2]); m.link(d.outputs[0],x.inputs['Vector'])
    ca=m.ramp(x.outputs[0],[(0.,1.),(.10,.30),(.4,.12)]); m.link(m.mix(ca,'#b9e6ea',1.),m.b.inputs['Emission Color']); m.set('Emission Strength',.10); return m.m      # a breath of caustic light, since the renderer does not trace it
def watermat(tint,bump=.0,under=False,scale=1.6):
    """a water surface: clear and tinted, with a mirror that grows at low angles. under: seen from below it is a full mirror, as real water is"""
    m=Mat('poolw'); n=None
    t=m.node('BsdfTransparent'); t.inputs[0].default_value=(*tint,1); g=m.node('BsdfGlossy'); g.inputs['Roughness'].default_value=.015; f=m.node('Fresnel'); f.inputs[0].default_value=1.33
    if bump:
        b=m.node('Bump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.08; m.link(m.noise(m.coord((1,1.5,1)),scale,5,.5,.4),b.inputs['Height']); m.link(b.outputs[0],g.inputs['Normal']); m.link(b.outputs[0],f.inputs['Normal'])
    x=m.node('MixShader'); m.link(t.outputs[0],x.inputs[1]); m.link(g.outputs[0],x.inputs[2]); m.link(f.outputs[0],x.inputs[0]); o=x.outputs[0]
    if under:
        ge=m.node('NewGeometry'); g2=m.node('BsdfGlossy'); g2.inputs['Roughness'].default_value=.05; g2.inputs[0].default_value=(.75,.92,.94,1)
        if bump: m.link(b.outputs[0],g2.inputs['Normal'])
        y=m.node('MixShader'); m.link(ge.outputs['Backfacing'],y.inputs[0]); m.link(o,y.inputs[1]); m.link(g2.outputs[0],y.inputs[2]); o=y.outputs[0]
    m.link(o,m.out.inputs[0]); return m.m
def quad(n,a,b,c,d,mat,col): o=mesh(n,[a,b,c,d],[(0,1,2,3)],mat); o.color=col; return o
def skypool():
    """a tiled basin with lamps along its foot, water behind clear glass on the two sides that face the sea"""
    z=Z0+F*N; x0,x1,y0,y1=1.2,11.8,2.2,9.8; zb,zt,zg=z-1.08,z-.05,z+.10; col=lvl(12); ti=tiles(); st=metal('#b9bcbc',.25)
    quad('sp_floor',(x0,y0,zb),(x1,y0,zb),(x1,y1,zb),(x0,y1,zb),ti,col); quad('sp_back',(x0,y1,zb),(x1,y1,zb),(x1,y1,zg),(x0,y1,zg),ti,col); quad('sp_end',(x1,y0,zb),(x1,y0,zg),(x1,y1,zg),(x1,y1,zb),ti,col)
    w=watermat((.60,.83,.87)); quad('sp_front',(x0,y0,zb),(x1,y0,zb),(x1,y0,zt),(x0,y0,zt),w,col); quad('sp_left',(x0,y1,zb),(x0,y0,zb),(x0,y0,zt),(x0,y1,zt),w,col)
    quad('sp_top',(x0,y0,zt),(x1,y0,zt),(x1,y1,zt),(x0,y1,zt),watermat((.66,.84,.87),.5,True),col)
    gl_=pane(); quad('sp_g1',(x0,y0-.03,zt),(x1,y0-.03,zt),(x1,y0-.03,zg),(x0,y0-.03,zg),gl_,col); quad('sp_g2',(x0-.03,y1,zt),(x0-.03,y0,zt),(x0-.03,y0,zg),(x0-.03,y1,zg),gl_,col)
    rim=glow('#e6f2ee',.55); boxes([((x0+x1)/2,y0-.03,zg,x1-x0+.06,.045,.025,0),(x0-.03,(y0+y1)/2,zg,.045,y1-y0,.025,0),((x0+x1)/2,y0-.035,zt-.012,x1-x0,.012,.02,0),(x0-.035,(y0+y1)/2,zt-.012,.012,y1-y0,.02,0)],rim).color=col
    boxes([(x0+2.65*k,y0-.04,zb,.022,.02,zg-zb,0) for k in range(5)]+[(x0-.04,y0+2.5*k,zb,.02,.022,zg-zb,0) for k in range(4)],Mat('joint','#1d3336',.3).m).color=col
    for k in range(4): bulb((x0+1.5+k*2.55,y1-.35,zb+.22),30,'#eafcff',.07)
    for k in range(2): bulb((x0+.9+k*4.8,y0+3.9,zb+.12),10,'#eafcff',.07)
def groundpool(ti):
    x0,x1,y0,y1=-48.,-18.,-14.6,-6.; zb,zt=-1.35,-.035; col=lvl(14)
    boxes([(-33,y0-.05,zb,30.2,.1,1.35,0),(-33,y1+.05,zb,30.2,.1,1.35,0),(x0-.05,-10.3,zb,.1,8.6,1.35,0),(x1+.05,-10.3,zb,.1,8.6,1.35,0),(-33,-10.3,zb-.1,30.2,8.8,.1,0)],ti).color=col
    w=quad('gp_top',(x0,y0,zt),(x1,y0,zt),(x1,y1,zt),(x0,y1,zt),watermat((.54,.80,.83),.35),col)
    for k in range(6): bulb((x0+2.5+k*5,y0+.35,-.8),170,'#e9fbff',.09); bulb((x0+2.5+k*5,y1-.35,-.8),170,'#e9fbff',.09)
    return w
def deckset():
    """what stands around the pool, for the pool pictures: long chairs and two bowls of fire"""
    wd=wood('#7a5a3f','#5a3f2a',1.2,'y',.5); li=fabric('#e6dfd2',.95,400); st=pbr('large_grey_tiles',.6,'#7d766c',rough=.7)
    for i,x in enumerate((-45.6,-43.4,-39.4,-37.2,-31.4,-29.2,-25.2,-23.0)):
        y=-3.4; box(x,y,.1,.74,2.,.09,wd,.01); boxes([(x+a,y+b,0,.06,.06,.12,0) for a in (-.3,.3) for b in (-.85,.85)],wd); soft(x,y-.32,.19,.68,1.32,.12,li,.04,.02); o=soft(0,0,0,.68,.78,.12,li,.04,.02); o.location=(x,y+.66,.33); o.rotation_euler=(.62,0,0)
    fl=Mat('flame'); lw=fl.node('LayerWeight'); lw.inputs[0].default_value=.35; g=fl.node('NewGeometry'); sp=fl.node('SeparateXYZ'); fl.link(g.outputs['Position'],sp.inputs[0]); h=math_(fl,'DIVIDE',math_(fl,'SUBTRACT',sp.outputs[2],.42),.75,clamp=True); e=fl.node('Emission'); fl.link(fl.ramp(h,[(0,'#ffd28a'),(.35,'#ff9a3c'),(1,'#d8481a')]),e.inputs[0]); e.inputs[1].default_value=14; tr=fl.node('BsdfTransparent'); x=fl.node('MixShader'); a=math_(fl,'MULTIPLY',math_(fl,'POWER',math_(fl,'SUBTRACT',1.,lw.outputs['Facing']),1.6),math_(fl,'SUBTRACT',1.,math_(fl,'MULTIPLY',h,.75)),clamp=True); fl.link(a,x.inputs[0]); fl.link(tr.outputs[0],x.inputs[1]); fl.link(e.outputs[0],x.inputs[2]); fl.link(x.outputs[0],fl.out.inputs[0])
    r=random.Random(4)
    for x in (-41.4,-27.2):
        y=-3.6; lathe(x,y,0,[(.3,0),(.42,.02),(.62,.34),(.64,.42),(.58,.42),(.54,.34),(0,.32)],st.m,48)
        for k in range(17):
            a=r.random()*6.28; q=.40*r.random()**.6; hh=r.uniform(.28,.72)*(1.1-q*1.3); w=r.uniform(.05,.10); lx,ly=x+math.cos(a)*q,y+math.sin(a)*q
            o=lathe(lx,ly,.36,[(w*math.sin(min(1,t*1.25+.08)*math.pi*.5)*(1-t)**.75*1.3,hh*t) for t in [i/12 for i in range(13)]],fl.m,14); o.rotation_euler=(r.uniform(-.2,.2),r.uniform(-.2,.2),0)
        bulb((x,y,.85),230,'#ff9a48',.22)

def spot(loc,look,power,col='#ffc48a',ang=40,blend=.8,r=.12):
    d=bpy.data.lights.new('sp','SPOT'); d.energy=power; d.color=hexc(col)[:3]; d.spot_size=math.radians(ang); d.spot_blend=blend; d.shadow_soft_size=r; o=bpy.data.objects.new('sp',d); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o

def build_cine(o):
    rr=random.Random(o['seed']); lathe0=ex.lathe; noop=lambda *a,**k:None
    class _Null:                                                           # stands in for hill meshes that are no longer wanted
        color=None
    ex.grid=noop; ex.palm=noop; ex.sky=noop; plant0=ex.plant
    ex.lathe=lambda x,y,z,prof,mat,*a,**k:_Null() if max(p[0] for p in prof) in (.14,) or max(p[0] for p in prof)>20 else lathe0(x,y,z,prof,mat,*a,**k)
    ex.plant=lambda *a,**k:PL.append(a[:3]); PL=[]; bulb0=ex.bulb; ex.bulb=lambda loc,p,*a,**k:None if p>=500 else bulb0(loc,p,*a,**k)
    s,hide=ex.build(); sc=s.collection
    for q in bpy.data.materials:                                                # the slab-edge light strips were as bright as signs; bring them down to a line
        if q.name.startswith('glow'):
            e=next((x for x in q.node_tree.nodes if x.type=='EMISSION'),None)
            if e and abs(e.inputs[1].default_value-9)<.01: e.inputs[1].default_value=2.6
            if e and abs(e.inputs[1].default_value-40)<.01: e.inputs[1].default_value=16
    by=lambda n:[q for q in s.objects if q.type=='MESH' and q.data.materials and q.data.materials[0] and q.data.materials[0].name.startswith(n)]
    for q in [q for q in s.objects if q.name.split('.')[0] in ('sea','shore')]: bpy.data.objects.remove(q)
    lit=[q for q in by('lit')]; bpy.context.view_layer.update(); interiors([q for q in lit if q.color[0]<12.5/16],rr); [pavilion(q,rr) for q in lit if q.color[0]>12.5/16]
    for q in by('white'):                                                  # party walls belong to their floor in the mask
        if q.name.startswith('boxes'):
            z=min(v.co.z for v in q.data.vertices)
            if z>=Z0-.1: q.color=lvl(min(12,round((z-Z0)/F)+1))
    # finishes on the tower: timber soffits, honed stone core with light grazing up it, clear water in the pools
    soff=wood('#93683f','#6d4a2b',.35,'x',.5,(3.2,.16)); step_=[]
    for i in range(N+1): z=Z0+F*i; xl=left(i); w=XR-xl; step_.append(box((xl+XR)/2-.5,TY-1.2,z-.455,w+1.3,D+2.3,.03,soff,0))
    zt=Z0+F*N; xl=left(N); box((xl+XR)/2-.5,TY-.6,zt+2.965,XR-xl+3.1,D+2.7,.03,soff,0); box(TX-2,TY-3,7.625,69.4,33.4,.02,soff,0)
    for q in [q for q in by('glow') if (q.color[0] in (lvl(14)[0],lvl(12)[0]) and q.color[0]!=1.) or (abs(q.location.y-(TY-6.05))<.01 and abs(q.location.z-(Z0+F*N+.08))<.01)]: bpy.data.objects.remove(q)      # the old glowing blocks, and the light bar that floated over the sky pool
    skypool(); LIVE['pool']=groundpool(tiles())
    for q in s.objects:
        if q.type=='MESH' and q.data.materials and q.data.materials[0] and q.data.materials[0].name.startswith('trav') and max(q.dimensions)>300: quay=q
    bpy.data.objects.remove(quay); stone=pbr('large_floor_tiles_02',.42,'#cfc2ae',wet=.62,bump=.5,disp=.004); dark=pbr('large_grey_tiles',.3,'#8f8577',wet=.6,disp=.03)
    q=boxes([(-139,0,0,182,330,3.,0),(106,0,0,248,330,3.,0),(-33,-0.5+5+0,0,30,321,3.,0),(-33,-164.8,0,30,.4,3.,0),(-33,-160.3,0,30,8.6,1.5,0)],stone.m); q.location=(0,150,-3.); box(0,-15.12,-3.,460,.25,3.02,dark.m,.03); box(-33,-15.2,-1.42,30,.05,.05,glow('#ffc88e',1.2),0)
    for y,h in ((-15.6,-.55),(-16.2,-1.0)): box(2,y,-3,64,.7,3+h,dark.m,.03)     # broad steps into the water in front of the pavilion
    boxes([(2,-15.27,-.12,63.6,.03,.04,0),(2,-15.97,-.62,63.6,.03,.03,0)],glow('#ffc88e',5))
    # a stone promenade running out on the left, leading the eye to the tower
    PX,PW=-60.,9.; box(PX,-75,-3.,PW,120,3.1,stone.m,.04); box(PX+PW/2+.06,-75,-3.,.3,120.2,3.22,dark.m,.05); boxes([(PX+PW/2+.22,-16-k*4.,-.32,.02,1.6,.05,0) for k in range(29)],glow('#ffc88e',7))
    for k in range(14): y=-20-k*7.5; box(PX+PW/2-.7,y,.1,.16,.16,.7,metal('#2a2420',.4) if k==0 else bpy.data.materials['metal'],.01); box(PX+PW/2-.7,y,.62,.17,.17,.1,glow('#ffcf96',22) if k==0 else GL[0],0); (k==0 and GL.append(bpy.context.scene.objects[-1].data.materials[0])); bulb((PX+PW/2-.7,y,.95),26,'#ffbf85',.08)
    sea=mesh('sea',[(-9000,-3000,ZW),(9000,-3000,ZW),(9000,12000,ZW),(-9000,12000,ZW)],[(0,1,2,3)],seamat(o['wave'])); sea.color=(1,1,1,0)
    # the coast: a jungle slope behind the hotel, then two mountain ranges
    fo=forest(); nh=2 if o['fast'] else 1
    L1,h1=land(-1500,1700,260,1500,330,21,900//nh,420//nh,fo,.55,([0,.25,.42,.6,.8,1],[1.,.75,.32,.45,.95,1.1]))
    land(-4200,4200,1500,4600,1150,o['seed']+5,1400//nh,600//nh,fo,.5,([0,.2,.38,.5,.62,.8,1],[.8,1.05,.8,.6,.8,1.1,.9])); land(-9000,9000,5000,10500,2100,33,1100//nh,360//nh,fo,.5)
    X,Y,H=h1; vil=[]                                                        # houses along the shore: only their lights show
    for k in range(260):
        j=int(rr.random()**2.2*X.shape[0]*.42); i=rr.randrange(X.shape[1]); 
        if noise.noise(Vector((X[j,i]*.004,3,0)))>.05 and H[j,i]>1: vil.append((X[j,i],Y[j,i],H[j,i]+5,rr.uniform(.7,1.7),.4,rr.uniform(.7,1.4),0))
    if vil: boxes(vil,glow('#ffb672',7))
    # planting
    K=palmkit(); hero_palms=[(-57.5,-24,13,11),(-62,-38,15,12),(-57.8,-53,12.5,13),(-62.4,-66,14.5,14),(-49.5,-3,13.5,1),(-44,3,16,2),(-54,8,14,3),(-37,14,17,4),(-52,18,16,5),(-28.4,17,18,6),(40.5,-9,13,7),(46,-3,16,8),(52,-11,12,9),(58,2,17,10),(66,-8,14,15),(75,-2,16,16),(84,-9,13,17),(-70,0,15,18),(-78,9,17,19),(-88,-3,14,20),(37,14,18,21),(47,22,19,22),(-103,4,16,24),(97,0,16,25),(112,-6,14,26)]
    for x,y,h,sd in hero_palms: T=coconut(K,x,y,0,h,sd); UP.append(spot((x+1.1,y-1.3,.25),(T[0],T[1],T[2]),5200,'#ffc081',30))
    isl=lib('pachira_aquatica_01',lambda n:n[-2:] in('_d','_c')); ant=lib('anthurium_botany_01',lambda n:n[-4:-1] in('01_',)); fer=lib('fern_02',lambda n:n[-2:] in('_b','_c')); cal=lib('calathea_orbifolia_01',lambda n:n[-2:] in('_a','_c')); shr=lib('shrub_04',lambda n:n.endswith('LOD1'))
    pach=[[d for d in isl if d.name.endswith(k)] for k in('_d','_c')]
    def clump(x,y,z,n,spread,sc=1.):
        for i in range(n):
            a=rr.random()*6.28; q=spread*rr.random()**.6; px,py=x+math.cos(a)*q,y+math.sin(a)*q*.6; t=rr.random(); rz=rr.random()*6.28
            if t<.22: k=rr.choice(pach); sz=sc*rr.uniform(1.3,2.3); [inst(d,px,py,z,sz,rz) for d in k]
            elif t<.5: inst(rr.choice(ant),px,py,z,sc*rr.uniform(1.3,2.2),rz,.1)
            elif t<.75: inst(rr.choice(fer),px,py,z,sc*rr.uniform(1.3,2.3),rz,.08)
            elif t<.85: inst(rr.choice(cal),px,py,z,sc*rr.uniform(1.6,2.6),rz)
            else: inst(rr.choice(shr),px,py,z,sc*rr.uniform(3.5,6.5),rz)
    for (x,y,z) in PL:
        if z>1: clump(x,y,z,3,.7,.75)                                     # the terraces up the tower's sea side
    soil=Mat('soil','#1b140e',.95).m
    for k in range(17): y=-19-k*6.6; box(PX-1.9,y,.1,2.4,5.2,.5,dark.m,.04); box(PX-1.9,y,.55,2.1,4.9,.06,soil,0); clump(PX-1.9,y,.6,11,1.9); UP.append(spot((PX-.5,y+rr.uniform(-1,1),.7),(PX-2.2,y,1.8),130,'#ffc48a',120))
    for k in range(40):
        x=-108+k*5.7
        if abs(x-TX+2)>38 and not -49<x<-17 and abs(x-PX)>5.5: box(x,-12.2,0,4.6,1.8,.5,dark.m,.04); clump(x,-12.2,.5,8,1.7)
    clump(-15.5,-4,0,16,2.4); clump(-52,-2,0,30,6); clump(44,0,0,34,7); clump(60,-2,0,26,6)
    rocks=lib('coast_rocks_05',lambda n:n.endswith('LOD3'))
    for k in range(46): x=rr.choice((rr.uniform(-54,-31),rr.uniform(36,120),rr.uniform(-150,-66))); inst(rocks[0],x,-15.9-rr.random()*1.8,-2.1+rr.uniform(-.2,.2),rr.uniform(.5,1.25),rr.random()*6.28,rr.uniform(-.2,.2))
    if o['trees']:
        jac=lib('jacaranda_tree',lambda n:n=='jacaranda_tree_LOD1')[0]; 
        for mt in jac.materials: hue(mt)
        ist=lib('island_tree_02',lambda n:n=='island_tree_02_LOD1')[0]; [hue(mt) for mt in ist.materials]
        for k in range(int(420*o['trees'])):
            x=rr.uniform(-330,360); y=rr.uniform(30,170)+abs(x)*.1
            if -36<x<47 and y<48: continue
            if rr.random()<.35: inst(jac,x,y,-1.5,rr.uniform(.6,.95),rr.random()*6.28)
            else: inst(ist,x,y,-1.2,rr.uniform(1.9,4.2),rr.random()*6.28)
    # light on the building
    for x in (XR+.9,XR+2.4,XR+3.9): spot((x,TY-D/2-1.6,8.6),(x,TY-D/2+1,46),22000,'#ffc890',26,1.,.2)
    for k in range(11): bulb((TX-31+k*6.4,TY-19,7.3),38,'#ffc890',.12)
    for x in (-46,-41,-35,-30,-25,44,52,61,70): GD.append(spot((x,-7 if x>0 else 2,.3),(x+1,6 if x>0 else 12,4),1700,'#ffc081',95))      # low garden lights under the trees
    UP[:]=[(q.data,q.data.energy) for q in UP]; GD[:]=[(q.data,q.data.energy) for q in GD]
    if o['deck']: deckset()
    # sky
    w=s.world.node_tree; bg=next(x for x in w.nodes if x.type=='BACKGROUND'); t=w.nodes.new('ShaderNodeTexEnvironment'); p=f"{A}/hdri/{o['hdri']}_{o['res']}.hdr"; t.image=img(p); c=w.nodes.new('ShaderNodeTexCoord'); mp=w.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,math.radians(o['rot'])); w.links.new(c.outputs['Generated'],mp.inputs[0]); w.links.new(mp.outputs[0],t.inputs[0])
    g=w.nodes.new('ShaderNodeMix'); g.data_type='RGBA'; g.blend_type='MULTIPLY'; g.inputs[0].default_value=1.; w.links.new(t.outputs[0],g.inputs[6]); g.inputs[7].default_value=(.74,.9,1.22,1); LIVE['tint']=g.inputs[7]; ld=bpy.data.lights.new('moon','SUN'); ld.angle=.02; ld.color=(.62,.76,1.); ld.energy=0; mo=bpy.data.objects.new('moon',ld); sc.objects.link(mo); mo.rotation_euler=Vector((-.62,.55,-.62)).to_track_quat('-Z','Y').to_euler(); LIVE['moon']=ld; sx=w.nodes.new('ShaderNodeSeparateXYZ'); w.links.new(c.outputs['Generated'],sx.inputs[0])
    def wm(op,a,b=0.,cl=False):
        n=w.nodes.new('ShaderNodeMath'); n.operation=op; n.use_clamp=cl
        for i,q in enumerate((a,b)):
            if hasattr(q,'links'): w.links.new(q,n.inputs[i])
            else: n.inputs[i].default_value=q
        return n.outputs[0]
    az=wm('ARCTAN2',sx.outputs[0],sx.outputs[1]); u_=wm('DIVIDE',wm('SUBTRACT',az,-.02),.40); band=wm('EXPONENT',wm('MULTIPLY',wm('MULTIPLY',u_,u_),-1.)); lowe=wm('EXPONENT',wm('MULTIPLY',wm('MAXIMUM',sx.outputs[2],0.),-7.5)); amt=wm('MULTIPLY',band,lowe)
    va=w.nodes.new('ShaderNodeMix'); va.data_type='RGBA'; va.blend_type='ADD'; w.links.new(amt,va.inputs[0]); w.links.new(g.outputs[2],va.inputs[6]); LIVE['last']=va.inputs[7]; w.links.new(va.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=o['sky']
    fgc=bpy.data.collections.new('fg'); sc.children.link(fgc); return s,hide,K,fgc,sea
GL=[]; UP=[]; GD=[]                                      # lamps shared, uplights, and garden lights that only burn at dusk
def hue(mt):
    """the scanned tree is bright green in daylight; pull it to a tropical dark green"""
    if not mt or not mt.use_nodes: return
    for b in [x for x in mt.node_tree.nodes if x.type=='BSDF_PRINCIPLED']:
        i=b.inputs['Base Color']
        if i.is_linked: q=mt.node_tree.nodes.new('ShaderNodeHueSaturation'); q.inputs['Value'].default_value=.55; q.inputs['Saturation'].default_value=.85; mt.node_tree.links.new(i.links[0].from_socket,q.inputs['Color']); mt.node_tree.links.new(q.outputs[0],i)
D2=math.radians
FG=dict(wide=[(1.72,1.22,2.3,D2(128),D2(-25),D2(20),.27,'mid'),(1.62,1.40,2.7,D2(158),D2(-15),D2(-25),.27,'low'),(2.0,.92,2.6,D2(104),D2(-30),0.,.25,'mid'),(1.70,-.95,2.4,D2(38),D2(25),D2(15),.27,'up'),(1.95,-.78,2.6,D2(62),D2(20),D2(-20),.27,'mid'),(1.45,-1.02,2.5,D2(12),D2(20),0.,.22,'up')],
        tall=[(1.66,2.92,2.3,D2(128),D2(-25),D2(20),.33,'mid'),(1.74,2.52,2.6,D2(108),D2(-15),D2(-20),.32,'low'),(1.3,3.2,2.5,D2(150),D2(-20),0.,.3,'mid')])
def foreground(K,fgc,cam,items):
    """leaves close to the lens, placed in the camera's own axes: (right, up, ahead, roll, pitch, yaw, size, kind)"""
    M=cam.matrix_world
    for x,y,d,ro,pi,ya,sc,kd in items:
        o=bpy.data.objects.new('fgleaf',K[kd][int(abs(x*10))%len(K[kd])]); fgc.objects.link(o); from mathutils import Matrix,Euler
        o.matrix_world=M@Matrix.Translation((x,y,-d))@Euler((pi,ya,ro)).to_matrix().to_4x4()@Matrix.Scale(sc,4)

def setup(s,o,w,h,spp):
    s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=7; c.diffuse_bounces=3; c.glossy_bounces=4; c.transmission_bounces=4; c.transparent_max_bounces=48; c.sample_clamp_indirect=4; c.sample_clamp_direct=0; c.caustics_reflective=c.caustics_refractive=False; c.blur_glossy=.6; c.use_light_tree=True
    s.render.threads_mode='FIXED'; s.render.threads=int(o['threads']); s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; s.render.use_persistent_data=True; s.view_settings.view_transform='Raw'
    vl=s.view_layers[0]; setattr(vl,"use_pass_depth" if hasattr(vl,"use_pass_depth") else "use_pass_z",True); vl.use_pass_mist=True; ms=s.world.mist_settings; ms.start=0; ms.depth=20000; ms.falloff="INVERSE_QUADRATIC"; i=s.render.image_settings
    try: i.media_type='MULTI_LAYER_IMAGE'
    except Exception: pass
    i.file_format='OPEN_EXR_MULTILAYER'; i.color_depth='16'; i.exr_codec='ZIP'
def crop(s,c):
    s.render.use_border=bool(c)
    if c: s.render.use_crop_to_border=True; s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=[float(q) for q in c.split(',')]
def shoot_exr(s,path): t=time.time(); s.render.filepath=path; bpy.ops.render.render(write_still=True); print('SHOT',path,round(time.time()-t,1),flush=True)
if __name__=='__main__':
    out=sys.argv[1]; o=dict(OPT)
    shots=[{}]
    for a in sys.argv[2:]:
        if a=='--': shots.append({}); continue
        k,v=a.split('=',1); v=type(OPT[k])(float(v)) if not isinstance(OPT[k],str) else v
        (o if len(shots)==1 else shots[-1]).__setitem__(k,v)
    t0=time.time(); s,hide,K,fgc,sea=build_cine(o); print('BUILD',round(time.time()-t0,1),len(s.objects),flush=True)
    vec=lambda q:tuple(float(e) for e in q.split(','))
    WMIR=Mat('mirror'); gl=WMIR.node('BsdfGlossy'); gl.inputs['Roughness'].default_value=0; gl.inputs[0].default_value=(1,1,1,1); WMIR.link(gl.outputs[0],WMIR.out.inputs[0]); seam=sea.data.materials[0]
    shots=[{**o,**q} for q in (shots if len(shots)==1 else shots[1:])]; n=0
    for p in shots:
        cam=camera(vec(p['cam']),vec(p['look']),p['lens'],shift=(p['shiftx'],p['shift'])); cam.data.clip_end=40000; cam.data.clip_start=.1; bpy.context.view_layer.update()
        nt=s.world.node_tree.nodes; env=next(x for x in nt if x.type=='TEX_ENVIRONMENT'); env.image=img(f"{A}/hdri/{p['hdri']}_{p['res']}.hdr"); next(x for x in nt if x.type=='MAPPING').inputs['Rotation'].default_value[2]=math.radians(p['rot']); bg=next(x for x in nt if x.type=='BACKGROUND'); bg.inputs[1].default_value=p['sky']; md=MOOD[p['mood']]; LIVE['tint'].default_value=(*md['tint'],1); LIVE['moon'].energy=md['moon']; LIVE['last'].default_value=(*[q*md['last'] for q in LAST],1); [setattr(d_,'energy',e_*md['up']) for d_,e_ in UP]; [setattr(d_,'energy',e_*md['last']) for d_,e_ in GD]; LIVE['gain'].default_value=p['rooms']
        for e_,(_,v_) in zip(LIVE['on'].color_ramp.elements,md['on']): e_.color=(v_,v_,v_,1)
        w,h,spp=int(p['w']),int(p['h']),int(p['spp'])
        for ps in p['passes'].split('+'):
            setup(s,p,w,h,spp); crop(s,p['crop']); fgc.hide_render=True; name=f'{out}_{n}' if len(shots)>1 else out; name+='' if ps=='beauty' else '_'+ps
            if ps=='beauty': shoot_exr(s,name+'.exr')
            elif ps=='mirror':                                   # the same picture with the sea as a flat perfect mirror: the web shader ripples this
                sea.data.materials[0]=WMIR.m; shoot_exr(s,name+'.exr'); sea.data.materials[0]=seam
            elif ps in('poolmir','poolbody'):                    # for the pool film: the pool and the sea as perfect mirrors, then the pool without any reflection
                pw=LIVE['pool']; keep=pw.data.materials[0]
                if ps=='poolmir': pw.data.materials[0]=sea.data.materials[0]=WMIR.m
                else: q=Mat('clear'); t_=q.node('BsdfTransparent'); t_.inputs[0].default_value=(.54,.80,.83,1); q.link(t_.outputs[0],q.out.inputs[0]); pw.data.materials[0]=q.m
                shoot_exr(s,name+'.exr'); pw.data.materials[0]=keep; sea.data.materials[0]=seam
            elif ps=='sky':                                      # sky alone, for clouds that drift behind everything
                hid=[q for q in s.objects if not q.hide_render]; [setattr(q,'hide_render',True) for q in hid]; s.cycles.samples=4; shoot_exr(s,name+'.exr'); [setattr(q,'hide_render',False) for q in hid]
            elif ps=='data':                                     # red: floor level/16 as on the old site (1 = none); green: which room, (bay+1)/32; blue: 1 sea, .5 nothing; also true normals and positions
                m=Mat('datam'); oi=m.node('ObjectInfo'); _,_,_,_,_,sp=bay(m); b_=math_(m,'FLOOR',math_(m,'DIVIDE',math_(m,'SUBTRACT',XR-.6,sp.outputs[0]),3.5)); c=m.node('CombineColor'); r=m.node('SeparateColor'); m.link(oi.outputs['Color'],r.inputs[0]); m.link(r.outputs[0],c.inputs[0]); inroom=math_(m,'LESS_THAN',r.outputs[0],.99); m.link(math_(m,'MULTIPLY',inroom,math_(m,'DIVIDE',math_(m,'ADD',b_,1.),32.)),c.inputs[1]); m.link(math_(m,'SUBTRACT',1.,oi.outputs['Alpha']),c.inputs[2]); e=m.node('Emission'); e.inputs[1].default_value=1; m.link(c.outputs[0],e.inputs[0]); m.link(e.outputs[0],m.out.inputs[0])
                vl=s.view_layers[0]; vl.use_pass_normal=vl.use_pass_position=True; vl.material_override=m.m; [setattr(q,'hide_render',True) for q in hide]; fw=s.cycles.filter_width; s.cycles.filter_width=.01; s.cycles.samples=1; s.cycles.use_denoising=False; bg.inputs[1].default_value=0; s.render.image_settings.color_depth='32'
                shoot_exr(s,name+'.exr'); vl.material_override=None; vl.use_pass_normal=vl.use_pass_position=False; s.cycles.filter_width=fw; bg.inputs[1].default_value=p['sky']; [setattr(q,'hide_render',False) for q in hide]
            elif ps=='fg':                                       # leaves by the lens, soft, on a clear background
                if not fgc.objects: foreground(K,fgc,cam,FG[p['fgset']])
                hid=[q for q in s.objects if not q.hide_render and q.name not in fgc.objects]; [setattr(q,'hide_render',True) for q in hid]; fgc.hide_render=False; s.cycles.samples=192; s.cycles.adaptive_threshold=.005; s.render.film_transparent=True; cam.data.dof.use_dof=True; cam.data.dof.aperture_fstop=1.1; cam.data.dof.focus_distance=130
                L=[bulb(tuple(cam.matrix_world@Vector((2.6,.4,-3.4))),26,'#ffbf85',.3),bulb(tuple(cam.matrix_world@Vector((2.4,-1.,-3.6))),14,'#ffbf85',.3)]; shoot_exr(s,name+'.exr'); [bpy.data.objects.remove(q) for q in L]; s.render.film_transparent=False; cam.data.dof.use_dof=False; [setattr(q,'hide_render',False) for q in hid]
                for q in list(fgc.objects): bpy.data.objects.remove(q)
        n+=1
