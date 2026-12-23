import sys, os, time; sys.path.insert(0,__file__.rsplit('/',1)[0])
from lib import *
TX,TY=10,8; N=12; F=3.4; Z0=9.4; D=14; XR=TX+15
left=lambda i: TX-21+24*(i/N)**1.7            # the sea side sweeps back like a sail
lvl=lambda n:(n/16,n/16,n/16,1)               # mask value for a level: 1..12 floors, 13 ground floor, 14 pool
def build():
    s=reset(); wh=Mat('white','#f1eee8',.42).m; pn=pane(); dk=metal('#2a2420',.4); trav=travertine('#b9ac96',(1.2,.6)); hide=[]
    def lit(c1,c2,strength,bay=3.5,row=F):
        # a wall of lit rooms: every bay gets its own brightness and warmth, with curtain folds over it
        m=Mat('lit'); b=m.node('TexBrick'); b.offset=0; b.inputs['Scale'].default_value=1; b.inputs['Brick Width'].default_value=bay; b.inputs['Row Height'].default_value=row; b.inputs['Mortar Size'].default_value=.09; b.inputs['Bias'].default_value=.1
        b.inputs['Color1'].default_value=(1,1,1,1); b.inputs['Color2'].default_value=(.22,.22,.22,1); b.inputs['Mortar'].default_value=(.03,.03,.03,1); m.link(m.coord((1,1,1),rot=(math.pi/2,0,0)),b.inputs['Vector'])
        f=m.ramp(m.noise(m.coord((30,30,.02)),1,2),[(.3,.6),(.7,1.)]); col=m.mix(m.ramp(m.noise(m.coord(),.12,2),[(.35,c1),(.65,c2)]),f,1); col=m.mix(col,b.outputs['Color'],1)
        e=m.node('Emission'); e.inputs[1].default_value=strength; m.link(col,e.inputs[0]); m.link(e.outputs[0],m.out.inputs[0]); return m.m
    glowm=lit('#ff9c45','#ffd08c',5.);cur=sheer('#fff1dc',.82); bulbm=glow('#ffd9a8',60); import random; rr=random.Random(7); led=glow('#ffe2b0',9); aqua=glow('#2fd6cc',3.2); stone=travertine('#cdbfa6',(1.6,.8)); fin=wood('#7a5a3e','#553a26',1.,'z',.5); lm=leafmat('#1f3a1b','#44652a'); gp=pane()
    for i in range(N):
        z=Z0+F*i; xl=left(i); w=XR-xl; cx=(xl+XR)/2; yf=TY-D/2; step=left(i)-left(i-1) if i else 0
        box(cx-.5,TY-1.2,z-.42,w+1.6,D+2.6,.42,wh,.06); box(cx-.5,yf-2.52,z-.5,w+1.5,.05,.06,led,0); box(xl-1.32,TY-1.2,z-.5,.05,D+2.5,.06,led,0)
        hide.append(box(cx,TY,z,w-.5,D-.6,3.0,pn,0)); o=box(cx,TY+1.6,z,w-4.5,D-8.2,3.0,glowm,0); o.color=lvl(i+1)
        nb=int((w-1)/3.5); boxes([(XR-.6-k*3.5,TY-4.2,z,.14,5.0,3.0,0) for k in range(nb+1)],wh)
        hide.append(boxes([(XR-.6-k*3.5-(.5+rr.random()*1.1 if k%2 else 3.5-.5-rr.random()*1.1)/1-0,yf+.75,z+.03,.9+rr.random()*.9,.03,2.95,0) for k in range(nb) if rr.random()<.8],cur))
        for k in range(nb): lathe(XR-.6-k*3.5-1.75+rr.uniform(-.6,.6),TY-3.6,z+2.35,[(.14*math.sin(q/8*math.pi),-.14*math.cos(q/8*math.pi)) for q in range(9)],bulbm,12)
        boxes([(xl+.25+k*1.75,yf+.3,z,.07,.14,3.0,0) for k in range(int((w-.5)/1.75)+1)]+[(xl+.25,yf+.3+k*1.9,z,.14,.07,3.0,0) for k in range(8)],dk)
        hide.append(mesh('rail',[(xl-1.25,yf-2.45,z),(XR+.2,yf-2.45,z),(XR+.2,yf-2.45,z+1.05),(xl-1.25,yf-2.45,z+1.05)],[(0,1,2,3)],gp)); box(cx-.5,yf-2.45,z+1.05,w+1.5,.05,.04,dk,0)
        k0=(i*7)%5; boxes([(xl+2.5+k0*2.2+q*.24,yf-2.2,z,.06,.16,3.0,0) for q in range(14) if xl+2.5+k0*2.2+q*.24<XR-1]+[(XR-3.6-k0*1.3+q*.24,yf-2.2,z,.06,.16,3.0,0) for q in range(9)],fin)
        if step>1.3:
            box(xl-.9,TY-.6,z,min(1.3,step-.4),D+.8,.55,wh,.03)
            for q in range(4): plant(xl-.9,TY-6+q*3.7,z+.5,lm,12,1.5,.8,.3,seed=i*5+q,spread=.9)
    z=Z0+F*N; xl=left(N); w=XR-xl; box((xl+XR)/2-.5,TY-1.2,z-.42,w+1.6,D+2.6,.42,wh,.06); box((xl+XR)/2-.5,TY-D/2-2.52,z-.5,w+1.5,.05,.06,led,0)
    o=box((xl+XR)/2+1.5,TY+1,z,w-5,D-6,3.0,lit('#ffc98a','#ffe2b8',4.5,2.4),0); o.color=lvl(12); boxes([(xl+1+k*2.6,TY-D/2+1.2,z,.12,.12,3.0,0) for k in range(4)],dk)
    box((xl+XR)/2-.5,TY-.6,z+3.0,w+3.4,D+3,.3,wh,.06); box((xl+XR)/2-.5,TY-D/2-2.1,z+2.92,w+3.3,.05,.06,led,0)
    # the sky pool: a glass-fronted pool that reaches out over the sea from the roof terrace
    box(xl-6.5,TY-2,z-1.5,11,8,.3,wh,.05); o=box(xl-6.5,TY-2,z-1.2,10.6,7.6,1.25,aqua,0); o.color=lvl(12); box(xl-6.5,TY-2,z-1.2,11,8,.12,wh,0); box(xl-6.5,TY-6.05,z+.08,11,.06,.05,led,0)
    box(XR+2.4,TY+.5,0,4.8,D-2,z+7.5,stone,.05); box(XR+2.4,TY-D/2+1.45,z+7.4,.12,.12,6,dk,0); lathe(XR+2.4,TY-D/2+1.45,z+13.3,rprof(.16,.3,.05),glow('#ff5a4a',25),12)
    # ground floor pavilion: restaurant and hall under one long roof
    box(TX-2,TY-2,0,64,30,.45,trav,.03); hide.append(box(TX-2,TY-1,.45,54,20,7.2,pn,0)); o=box(TX-2,TY+1,.45,48,13,7.2,lit('#ff9a40','#ffd096',8.5,4.5,7.4),0); o.color=lvl(13)
    boxes([(TX-29+k*2.25,TY-11,.45,.09,.2,7.2,0) for k in range(25)],dk); box(TX-2,TY-3,7.65,70,34,.7,wh,.12); box(TX-2,TY-19.95,7.6,69.8,.05,.07,led,0); box(TX+2,TY,8.35,30,D,Z0-8.35-.42,dk,0)
    boxes([(TX-34+k*6.4,TY-17.5,.45,.5,.5,7.2,0) for k in range(11)],wh)
    # quay, pool, sea, jetty
    box(0,150,-1.6,460,330,1.6,trav,0); sea=Mat('sea','#03121d',.035); v=sea.coord((1,.22,1)); sea.bump(sea.noise(v,.5,6,.6,.4),.055,1.); sea.bump(sea.noise(v,3,4,.5),.03,.3); mesh('sea',[(-4000,-4000,-1.5),(4000,-4000,-1.5),(4000,4000,-1.5),(-4000,4000,-1.5)],[(0,1,2,3)],sea.m)
    for o in (mesh('pool',[(-48,-14.6,.02),(-18,-14.6,.02),(-18,-6,.02),(-48,-6,.02)],[(0,1,2,3)],aqua),mesh('edge',[(-48,-15.02,-1.5),(-18,-15.02,-1.5),(-18,-15.02,.02),(-48,-15.02,.02)],[(0,1,2,3)],aqua)): o.color=lvl(14)
    mesh('shore',[(-110,-15.03,-1.5),(110,-15.03,-1.5),(110,-15.03,-1.15),(-110,-15.03,-1.15)],[(0,1,2,3)],glow('#35c9c4',.9))
    wd=wood('#6b5441','#463627',.5,'y',.6); box(30,-45,-.75,2.6,60,.22,wd,0); boxes([(30+sx*1.2,-17-i*6,-1.6,.2,.2,1.5,0) for i in range(10) for sx in (-1,1)],wd)
    for i in range(10):
        for sx in (-1,1): lathe(30+sx*1.2,-17-i*6,-.1,rprof(.07,.32,.01),glow('#ffcf96',40),12); bulb((30+sx*1.2,-17-i*6,.45),30,'#ffc58a',.1)
    bk=wood('#8a7862','#5f5141',2,'z',.9)
    for i,(x,y,h) in enumerate([(-58,-9,10),(-52,-3,12),(-14,-10,9.5),(-9,-5,12.5),(48,-9,11),(54,-5,13),(61,-10,9),(69,-6,11.5),(78,-9,10),(-66,-7,12),(-76,-10,9.5),(88,-7,12),(-86,-6,11)]):
        palm(x,y,0,h,lm,bk,i+3,FL=3.1); bulb((x+.8,y-1.6,.3),520,'#ffb673',.25)
    for i in range(34): x=-88+i*5.4; (abs(x-TX+2)>37 and not -50<x<-16) and plant(x,-12.5,0,lm,14,1.4,.9,.3,seed=i,spread=1.)
    for y,hh,c,sd in ((330,95,'#0f1b28',1),(520,170,'#1a2c3f',5),(760,260,'#27405a',9)):
        grid(2600,300,220,26,lambda u,q:(u,y+q,max(0,hh*(.55+.5*noise.noise(Vector((u*.0035,sd,0)))+.25*noise.noise(Vector((u*.012,sd,3))))*(1-abs(q)/150)**.5)-1.5),Mat('hill',c,1).m)
    o=lathe(-330,1500,430,[(26*math.sin(i/16*math.pi),-26*math.cos(i/16*math.pi)) for i in range(17)],glow('#fff3dc',7),32)      # the moon
    sky(s,-4.5,-58,1.6,0); return s,hide
HERO=((-14,-128,2.6),(1,0,2.6),.2)
def target(which):                         # where each fly-in ends: camera position and the point it looks at
    if which=='pool': return (-33,-40,4.5),(-33,-10,.5)
    if which=='ground': return (TX-2,-34,4.2),(TX-2,TY-9,4.2)
    i={'suite':10,'sea':6,'twin':2}[which]; z=Z0+F*i+1.6; cx=(left(i)+XR)/2-1; return (cx,TY-D/2-21,z),(cx,TY-D/2,z)
if __name__=='__main__':
    out,mode=sys.argv[1:3]; s,hide=build(); cam=camera(HERO[0],HERO[1],36,shift=(0,HERO[2])); s.render.use_persistent_data=True; t0=time.time()
    if 'hero' in mode: render(out+'/ext.png',2400,1350,48,1.0,5200); print('HERO',time.time()-t0,flush=True)
    if 'hero' in mode: shoot(out+'/ext',2400,1350,1,1,5200,k=110.,mask_hide=hide,beauty=False); [setattr(o,'hide_render',False) for o in hide]; bpy.context.view_layer.material_override=None; s.cycles.filter_width=1.5; next(x for x in s.world.node_tree.nodes if x.type=='BACKGROUND').inputs[1].default_value=1.6; print('FLATS',time.time()-t0,flush=True)
    if 'clips' in mode:
        n=40
        for which in ('suite','sea','twin','ground','pool'):
            os.makedirs(f'{out}/clip_{which}',exist_ok=True); p1,a1=target(which)
            for f in range(n):
                k=f/(n-1); e=k*k*(3-2*k)*.55+k**1.7*.45; p=Vector(HERO[0]).lerp(Vector(p1),e); a=Vector(HERO[1]).lerp(Vector(a1),min(1,e*1.25)); p.z+=math.sin(k*math.pi)*4
                cam.location=p; cam.rotation_euler=(a-p).to_track_quat('-Z','Y').to_euler(); cam.data.shift_y=HERO[2]*(1-min(1,e*1.3))
                render(f'{out}/clip_{which}/{f:03d}.png',800,450,10,1.0,5200)
            print('CLIP',which,time.time()-t0,flush=True)
        cam.location=HERO[0]; cam.rotation_euler=(Vector(HERO[1])-Vector(HERO[0])).to_track_quat('-Z','Y').to_euler(); cam.data.shift_y=HERO[2]
    print('ALLDONE',time.time()-t0,flush=True)
