import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from lib import *
import time
def build(kind='suite',evening=False,cut=False):
    s=reset(); suite=kind=='suite'
    wall=plaster('#e6dfd2'); ceil=plaster('#efece6'); oak=wood('#b89a78','#94744f',1,'y',.42,(2.1,.19)); wal=wood('#c2a27a','#a3835c',1.2,'z',.42); walx=wood('#b08f68','#8f7050',1.2,'x',.4)
    linen=fabric('#efece5',.95,900,.15,.2,.95); duv=fabric('#f3f1ec',.95,1100,.1,.12,.97); acc=fabric({'suite':'#e3dac8','sea':'#aebbc2','garden':'#cdb89a'}[kind],.8,700,.6,.2,.8); flax=fabric('#b9a98f',.95,500,.2,.5,.85); brass=metal(); bronze=metal('#3a3029',.35); bou=boucle('#e4ddd0'); stone=marble('#d9d4ca','#8a8070',2.4,.22,.35)
    W,D,H=6.6,5.6,3.05
    box(W/2,D/2-1,-.1,W,D+4,.1,oak,0); cut or box(W/2,D/2-1,H,W+.6,D+4,.2,ceil,0); box(W/2,D+.1,0,W,.2,H,wall,0); box(W+.1,D/2-1,0,.2,D+4,H,wall,0); cut or box(W/2,-2.6,0,W,.2,H,wall,0)
    # window wall: header, frames, balcony
    box(-.1,D/2-1,2.72,.24,D+4,.34,wall,0); box(-.1,-1.6,0,.24,2.1,H,wall,0); box(-.1,D-.05,0,.24,.5,H,wall,0)
    for y in (-.5,1.3,3.1,5.27): box(-.08,y,0,.07,.055,2.72,bronze,.003)
    for z in (0,2.67): box(-.08,2.35,z,.09,5.8,.05,bronze,.003)
    for y in (.4,4.2): mesh('p',[(-.08,y-.88,.05),(-.08,y+.88,.05),(-.08,y+.88,2.67),(-.08,y-.88,2.67)],[(0,1,2,3)],pane())
    trav=travertine('#c9bca6',(1.2,.6)); box(-1.3,2.3,-.16,2.4,8,.14,trav,.004); box(-2.42,2.3,-.02,.1,8,.12,trav,.004); box(-2.42,2.3,1.02,.05,8,.035,bronze,.004); [mesh('g',[(-2.42,yy-.98,.1),(-2.42,yy+.98,.1),(-2.42,yy+.98,1.02),(-2.42,yy-.98,1.02)],[(0,1,2,3)],pane()) for yy in (-.7,1.3,3.3,5.3)]; [box(-2.42,yy,.0,.03,.012,1.03,bronze,0) for yy in (-1.7,.3,2.3,4.3,6.3)]; cut or box(-1.3,2.3,2.95,2.7,9,.2,ceil,.01)
    # curtains
    sh=sheer(); curtain(.17,-.55,.17,.55,.012,2.78,sh,9,.05,2); curtain(.17,3.75,.17,5.2,.012,2.78,sh,12,.05,5); dr=fabric('#a89a83',.95,600,.2,.4,.85); curtain(.3,4.95,.3,5.5,.012,2.78,dr,6,.065,9); curtain(.3,-1.0,.3,-.45,.012,2.78,dr,6,.065,11); box(.22,2.3,2.79,.12,6.6,.03,bronze,.002)
    # headboard wall
    bx=3.55
    if kind=='garden':
        box(bx,D-.02,0,W,.05,1.15,wal,.004)
        for i in range(56): box(.06+i*.118,D-.06,0,.07,.05,1.12,wal,.012)
        box(bx,D-.06,1.13,W,.12,.035,walx,.006)
    else:
        n=94
        for i in range(n): box(.55+i*.0637,D-.025,.1,.042,.05,H-.1,wal,.012,3)
        box(3.55,D-.004,0,6.1,.008,H,bronze,0); box(3.55,D-.03,0,6.1,.075,.1,walx,.004)
    vel=acc; hw=3.0 if suite else 2.6
    box(bx,D-.09,.18,hw,.05,.98,walx,.01)
    k=9
    for i in range(k): soft(bx-hw/2+hw/k*(i+.5),D-.15,.24,hw/k-.004,.12,.95,vel,.045,0,nz=.002)
    twin=kind=='garden'; beds=[(bx-.82,1.1),(bx+.82,1.1)] if twin else [(bx,2.0)]
    for bxx,bw in beds:
        BL=2.08; cy=D-.22-BL/2
        box(bxx,cy,.06,bw+.02,BL,.2,walx,.012); box(bxx,cy,0,bw-.3,BL-.3,.07,bronze,0); soft(bxx,cy,.27,bw,BL,.29,linen,.07,.012)
        c1=collide(box(bxx,cy,.27,bw,BL,.295,None,.05)); fl=collide(box(bxx,cy,-.1,6,6,.105,None,0)); n1=int((bw+.95)/.032); fw,fl_=bw+.95,1.62
        cyd=cy-BL/2+fl_/2-.40
        q=grid(fw,fl_,n1,int(fl_/.032),lambda u,v:(bxx+u*.985,cyd+v,.66+.018*noise.noise(Vector((u*3,v*3,bxx)))+.008*noise.noise(Vector((u*9,v*9,2)))),duv); cloth(q,.55,1.6,q=8,self_col=False); freeze([q],46); mod(q,'SOLIDIFY',thickness=.035,offset=1); mod(q,'SUBSURF',levels=1,render_levels=2)
        bpy.data.objects.remove(c1); c2=collide(q,.006)
        f=grid(fw*.985,.44,n1,14,lambda u,v:(bxx+u*.985,cyd+fl_/2-.02+v,.69+.01*noise.noise(Vector((u*5,v*5,7)))),linen); cm=collide(box(bxx,cy,.27,bw,BL,.32,None,.05),.006); cloth(f,.5,2.,q=6); freeze([f],34); mod(f,'SOLIDIFY',thickness=.05,offset=1); mod(f,'SUBSURF',levels=1,render_levels=2)
        th=grid(bw+.7,.62,int((bw+.7)/.032),19,lambda u,v:(bxx+u*.985,cy-BL/2+.42+v+.03*math.sin(u*2),.74+.012*noise.noise(Vector((u*6,v*6,4)))),flax); cloth(th,.5,1.,q=6); freeze([th],40); mod(th,'SOLIDIFY',thickness=.012,offset=1); mod(th,'SUBSURF',levels=1,render_levels=2)
        for o in (cm,fl): bpy.data.objects.remove(o)
        q.modifiers.remove(q.modifiers[-1]) if q.modifiers[-1].type=='COLLISION' else None
        yb=D-.36
        px=[-.5,.5] if bw>1.5 else [0]
        for i,p in enumerate(px): pillow(bxx+p,yb-.02,.86,.82,.55,linen,1.18,R.uniform(-.04,.04),6,i); pillow(bxx+p*1.02,yb-.2,.82,.72,.5,duv,1.02,R.uniform(-.06,.06),6,i+2)
        if bw>1.5: pillow(bxx-.3,yb-.4,.78,.5,.5,acc,.98,.09,7,5); pillow(bxx+.28,yb-.42,.78,.5,.5,flax,.95,-.12,7,6)
        else: pillow(bxx,yb-.4,.75,.56,.36,acc,.95,.05,7,5)
    # bedside tables, lamps, small things
    sx=[bx-1.62,bx+1.62] if not twin else [bx]
    cer=Mat('cer','#cfc8bb',.45); cer.bump(cer.noise(cer.coord(),24,5),.25,.004); shade=sheer('#f0e4cf',.93)
    for i,x in enumerate(sx):
        y=D-.42; r=.235 if not twin else .2
        for a in range(40): t=a/40*math.tau; lathe(x+math.cos(t)*(r-.012),y+math.sin(t)*(r-.012),.02,rprof(.0175,.45,.004),wal,10)
        lathe(x,y,.0,rprof(r-.01,.47),bronze); lathe(x,y,.47,rprof(r+.02,.028,.008),stone,96)
        lathe(x,y+.04,.498,[(.05,0),(.085,.01),(.105,.07),(.1,.14),(.06,.2),(.026,.235),(.02,.25)],cer.m); lathe(x,y+.04,.74,rprof(.006,.12,.001),brass,16)
        lathe(x,y+.04,.79,[(.165,0),(.13,.23)],shade,64); d=bpy.context.scene.collection.objects[-1]; d.data.polygons[-1].use_smooth=False
        bm=bmesh.new(); bm.from_mesh(d.data); [bm.faces.remove(fc) for fc in list(bm.faces) if len(fc.verts)>4]; bm.to_mesh(d.data); bm.free(); mod(d,'SOLIDIFY',thickness=.002)
        bulb((x,y+.04,.9),28 if evening else 5)
    x,y=sx[-1],D-.55
    box(x-.03,y-.0,.499,.15,.21,.022,fabric('#7c6f5d',.7),.003,rot=.2); box(x-.03,y,.521,.135,.195,.018,fabric('#d8d2c4',.7),.003,rot=.05)
    lathe(sx[0]+.12,D-.56,.499,[(.03,0),(.033,.004),(.036,.1),(.0345,.1),(.031,.008),(.0,.008)],glass(),48)
    # rug, armchair, side table
    rg=boucle('#cfc6b6'); box(bx-.1,2.75,.001,4.5,2.9,.018,rg,.008)
    if not twin:
        ax,ay=1.35,1.55; ang=.55
        seat=lathe(ax,ay,.17,[(.0,0),(.34,.0),(.385,.03),(.395,.12),(.385,.2),(.34,.245),(.2,.262),(0,.266)],bou,72); 
        v=[];f=[];nA=64;nP=20
        for i in range(nA+1):
            t=i/nA; a=ang+math.pi*.5+(t-.5)*math.pi*1.28; e=min(1,min(t,1-t)*9)**.5; hh=.20+(.33+.12*math.sin(math.pi*t))*(.35+.65*e); th=.075*(.45+.55*e)
            for j in range(nP): b=j/nP*math.tau; cx=.39+th*math.cos(b)*1.0; cz=.17+hh/2+ (hh/2)*(abs(math.sin(b))**.55)*(1 if math.sin(b)>0 else -1); v.append((ax+math.cos(a)*cx,ay+math.sin(a)*cx,cz))
        for i in range(nA):
            for j in range(nP): a=i*nP+j; b=i*nP+(j+1)%nP; f.append((a,b,b+nP,a+nP))
        f+= [tuple(range(nP)),tuple(reversed(range(nA*nP,nA*nP+nP)))]; bk=mesh('back',v,f,bou,True); mod(bk,'SUBSURF',levels=1,render_levels=2)
        lathe(ax,ay,.0,rprof(.26,.17,.01),walx); pillow(ax-.02,ay+.13,.58,.44,.3,acc,1.05,ang,7,8)
        tx,ty=2.05,1.12; lathe(tx,ty,0,rprof(.13,.02,.004),brass); lathe(tx,ty,.02,rprof(.012,.5,.001),brass,24); lathe(tx,ty,.52,rprof(.2,.022,.007),stone,96)
        cup=Mat('cup','#f4f2ee',.18).m; lathe(tx-.04,ty+.02,.543,[(.0,.004),(.045,.004),(.07,.012),(.072,.014),(.045,.008),(0,.008)],cup); lathe(tx-.04,ty+.02,.551,[(.022,0),(.034,.02),(.04,.055),(.0385,.055),(.032,.02),(.02,.006),(0,.005)],cup); lathe(tx-.04,ty+.02,.551,[(0,.045),(.0375,.045)],Mat('coffee','#1c0d06',.1).m)
    # framed local textile, bench
    pl=Mat('patadyong','#6d2230',.9); vv=pl.coord((1,1,1))
    if kind=='garden':
        sp=pl.node('SeparateXYZ'); pl.link(vv,sp.inputs[0]); cols=[]
        for ax_ in (0,2):
            mm=pl.node('Math',operation='MULTIPLY'); mm.inputs[1].default_value=5.5; pl.link(sp.outputs[ax_],mm.inputs[0]); fr=pl.node('Math',operation='FRACT'); pl.link(mm.outputs[0],fr.inputs[0]); r_=pl.ramp(fr.outputs[0],[(0,'#7d2b36'),(.34,'#24324a'),(.5,'#c9a35a'),(.54,'#1f4a3d'),(.8,'#7d2b36')]); r_.node.color_ramp.interpolation='CONSTANT'; cols.append(r_)
        pl.link(pl.mix(cols[0],cols[1],.5,'MIX'),pl.b.inputs['Base Color'])
        for px_ in (bx-.82,bx+.82): box(px_,D-.03,1.5,.72,.035,.92,walx,.004); box(px_,D-.05,1.54,.64,.01,.84,Mat('mat','#efece4',.9).m,0); o=box(px_,D-.058,1.64,.46,.006,.64,pl.m,0)
    if suite:
        soft(bx,2.72,.36,1.5,.44,.1,acc,.035,.01); box(bx,2.72,.3,1.46,.4,.06,walx,.008)
        for a in (-.62,.62):
            for b in (-.15,.15): lathe(bx+a,2.72+b,0,rprof(.018,.3,.002),bronze,20)
    pot=Mat('pot','#8f8576',.8); pot.bump(pot.noise(pot.coord(),14,6),.4,.006); lathe(.78,5.0,0,[(.13,0),(.2,.02),(.235,.2),(.225,.4),(.2,.43),(.19,.43),(.2,.38),(0,.37)],pot.m); plant(.78,5.0,.36,leafmat(),30,1.35,.4,.2,seed=5,spread=.5)
    if cut: return s
    sea=water(deep='#0b2e3c',bump=.5,scale=.35); mesh('sea',[(-6000,-6000,-9),(-14,-6000,-9),(-14,6000,-9),(-6000,6000,-9)],[(0,1,2,3)],sea)
    lm=leafmat('#25401f','#4b6a2c'); bark=wood('#8a7862','#5f5141',2,'z',.9)
    palm(-9,9,-8,8.8,lm,bark,3); palm(-12,14.5,-8,7.9,lm,bark,8); palm(-7.2,13,-8,7.4,lm,bark,12)
    # ceiling cove light
    if evening: area((bx,D-.25,H-.03),6,150,'#ffbd82',(bx,D-.3,0),sy=.05); area((bx,2.4,H-.05),3,240,'#ffd2a0',(bx,2.4,0))
    area((-.02,2.35,1.36),5.6,1,look=(3,2.35,1.36),portal=True,sy=2.65)
    if evening: sky(s,-4.5,262,1.6,0); bpy.context.scene.world.color=(0,0,0)
    else: sky(s,30,-118,.13,.5,1.5)
    return s
SH={'suite':((5.55,-1.15,1.32),(2.35,4.1,1.02),24),'sea':((5.9,.25,1.3),(2.0,4.6,.98),24),'garden':((5.7,-.6,1.32),(2.6,4.6,1.02),25),'detail':((3.6,3.35,1.02),(5.15,5.2,.78),50)}
if __name__=='__main__':
    kind,shot,ev,out,w,h,sa,ex=sys.argv[1:9]; t=time.time(); build(kind,ev=='1'); print('built',time.time()-t); a,b,l=SH[shot]; camera(a,b,l,*((2.,None) if shot=='detail' else (None,None)))
    shoot(out,int(w),int(h),int(sa),float(ex),4300 if ev=='1' else 5600,k=1.1 if shot=='detail' else 2.6); print('done',time.time()-t)
