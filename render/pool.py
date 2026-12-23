import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from lib import *
def build(ev=True):
    s=reset(); wh=plaster('#e4dfd4'); trav=travertine('#cdbfa8',(1.2,.6)); cop=travertine('#d6cab5'); wal=wood('#8a6343','#5f412a',1.2,'z',.45); walx=wood('#8a6343','#5f412a',1.2,'x',.45); br=metal('#3a3029',.35); lin=fabric('#ece6da',.95,500,.15,.4,.93); acc=fabric('#3f4a3c',.85,500,.4,.3,.8)
    PX,PY=4.2,12.5
    for x,y,w,d in ((-16-PX,8,32,60),(16+PX,8,32,60)): box(x,y,-.12,w,d,.12,trav,0)
    box(0,-9.85,-.12,2*PX,19.7,.12,trav,0); box(0,PY+12.65,-.12,2*PX,25.3,.12,trav,0)
    for x in (-PX+.12,PX-.12): box(x,PY/2,-.02,.42,PY+.5,.05,cop,.004)
    for y in (.0,PY): box(0,y,-.02,2*PX+.1,.42,.05,cop,.004)
    ti=Mat('tile','#5f9a9b',.25); b=ti.node('TexBrick'); b.offset=0; b.inputs['Scale'].default_value=1; b.inputs['Brick Width'].default_value=.05; b.inputs['Row Height'].default_value=.05; b.inputs['Mortar Size'].default_value=.0025; b.inputs['Color1'].default_value=hexc('#4b8c90'); b.inputs['Color2'].default_value=hexc('#7fb3ae'); b.inputs['Mortar'].default_value=hexc('#cfd8d2'); ti.link(ti.coord(),b.inputs['Vector']); ti.link(b.outputs[0],ti.b.inputs['Base Color'])
    box(0,PY/2,-1.6,2*PX,PY,.1,ti.m,0); [box(x,PY/2,-1.6,.1,PY,1.55,ti.m,0) for x in (-PX,PX)]; [box(0,y,-1.6,2*PX,.1,1.55,ti.m,0) for y in (0,PY)]
    mesh('w',[(-PX,0,-.075),(PX,0,-.075),(PX,PY,-.075),(-PX,PY,-.075)],[(0,1,2,3)],surf('#c4ecec',.055,1.5))
    for y in (2,5.5,9): 
        for x in (-PX+.12,PX-.12): bulb((x,y,-.6),110,'#bffff0',.08)
    # building
    Y=17; F=3.5; bays=6; bw=4.7; x0=-bays*bw/2
    for f in range(2):
        z=f*F; box(0,Y+1.9,z+F-.32,bays*bw+1.2,8.2,.32,wh,.02); box(0,Y+7,z,bays*bw,.2,F,wh,0)
        for i in range(bays+1):
            x=x0+i*bw; box(x,Y+3,z,.3,7.6,F-.3,wh,.01)
        for i in range(bays):
            x=x0+(i+.5)*bw; box(x,Y+2.6,z-.0,bw,7,.03,walx,0) if f else None
            for q in (-1.5,0,1.5): box(x+q,Y+1.6,z,.05,.06,F-.32,br,0)
            box(x,Y+1.6,z+2.75,bw,.07,.05,br,0); mesh('p',[(x-bw/2,Y+1.6,z),(x+bw/2,Y+1.6,z),(x+bw/2,Y+1.6,z+3.1),(x-bw/2,Y+1.6,z+3.1)],[(0,1,2,3)],pane())
            box(x,Y+6.8,z,bw-.4,.05,F-.5,wal,0); area((x,Y+4,z+2.9),2.4,95 if ev else 25,'#ffb673',(x,Y+4.2,0)); bulb((x+.9,Y+5.8,z+1.1),22 if ev else 5)
            curtain(x-bw/2+.2,Y+1.95,x-bw/2+(.95 if i%2 else 1.7),Y+1.95,z+.03,z+3.1,sheer('#f3e9d8',.8),8,.05,i+f*9,16); curtain(x+bw/2-(1.6 if i%2 else .8),Y+1.95,x+bw/2-.2,Y+1.95,z+.03,z+3.1,sheer('#f3e9d8',.8),7,.05,i+f*7+3,16)
            if f:
                box(x,Y-1.95,z+1.0,bw,.045,.035,br,.004); mesh('g',[(x-bw/2+.18,Y-1.95,z+.04),(x+bw/2-.18,Y-1.95,z+.04),(x+bw/2-.18,Y-1.95,z+1.),(x-bw/2+.18,Y-1.95,z+1.)],[(0,1,2,3)],pane())
            if f and i in (1,4):
                for k in range(15): box(x-bw/2+.28+k*.1,Y-1.7,z,.045,.07,F-.32,wal,.004)
            lathe(x,Y-.6,z+F-.345,rprof(.07,.02,.002),glow('#ffcf96',30 if ev else 4),20)
            if ev: bulb((x,Y-.6,z+F-.45),18)
    box(0,Y+1.9,2*F,bays*bw+2.6,9.6,.16,walx,.02); box(0,Y+1.9,2*F+.16,bays*bw+2.2,9.2,.12,br,.01)
    # loungers
    def lounger():
        box(0,0,.18,.72,1.95,.06,wal,.01); [box(a,b_,0,.05,.05,.2,wal,.004) for a in (-.3,.3) for b_ in (-.8,.8)]; soft(0,-.36,.24,.68,1.24,.11,lin,.04,.02); o=soft(0,0,0,.68,.8,.11,lin,.04,.02); o.location=(0,.58,.3); o.rotation_euler=(.72,0,0); pillow(0,.78,.62,.5,.3,acc,.8,0,7,3)
        o=soft(.02,-.72,.36,.36,.26,.07,fabric('#fbf9f4',.95,300),.03,.01)
    L=proto(lounger)
    for y in (3.1,4.35,7.4,8.65): L(PX+2.0,y,0,-math.pi/2+.0); L(-PX-2.0,y,0,math.pi/2)
    def table(): lathe(0,0,0,rprof(.2,.42,.02),travertine('#d8ccb8'),72); lathe(-.05,.03,.42,[(.03,0),(.034,.004),(.037,.11),(.0355,.11),(.032,.008),(0,.008)],glass(),40)
    Tt=proto(table)
    for y in (3.72,8.02): Tt(PX+2.3,y); Tt(-PX-2.3,y)
    def umb():
        n=8; v=[(0,0,2.95)]+[(1.55*math.cos(i/n*math.tau),1.55*math.sin(i/n*math.tau),2.42) for i in range(n)]; f=[(0,i+1,(i+1)%n+1) for i in range(n)]; o=mesh('u',v,f,lin); mod(o,'SOLIDIFY',thickness=.012)
        for i in range(n): a=v[i+1];b_=v[(i+1)%n+1]; o=mesh('fl',[a,b_,(b_[0],b_[1],2.27),(a[0],a[1],2.27)],[(0,1,2,3)],lin); tube([(0,0,2.9),(a[0]*.98,a[1]*.98,2.4)],.011,walx)
        lathe(0,0,0,rprof(.027,3.02,.004),wal,24); lathe(0,0,0,rprof(.28,.09,.01),travertine(),48)
    U=proto(umb)
    for y in (3.72,8.02): U(PX+3.0,y,0,.2); U(-PX-3.0,y,0,.4)
    mesh('gr',[(-400,-60,-.14),(400,-60,-.14),(400,500,-.14),(-400,500,-.14)],[(0,1,2,3)],Mat('gr','#2c3a22',.95).m)
    lm=leafmat('#223d1d','#486a2b'); bk=wood('#8a7862','#5f5141',2,'z',.9)
    for i,(x,y,h) in enumerate([(-9.2,5.5,6.8),(-10.8,11.5,8.4),(-8.2,14.2,6.1),(9.4,6.2,7.4),(11,12.2,8.8),(8.4,14.4,6.4),(-17,18,10),(18,19,11)]): palm(x,y,0,h,lm,bk,i+2)
    pt=Mat('pot','#b9ae9c',.8).m
    for i,x in enumerate((-6.4,-3.3,3.3,6.4)): lathe(x,Y-2.4,0,[(.2,0),(.33,.03),(.38,.4),(.36,.62),(.33,.62),(.33,.55),(0,.55)],pt); plant(x,Y-2.4,.5,lm,30,1.5,.5,.2,seed=i+3,spread=.6)
    for i in range(26):
        x=(-1 if i%2 else 1)*(8.2+R.uniform(0,2.4)); plant(x,1+i*.62,0,lm,16,R.uniform(.5,1.1),.45,.17,seed=i,spread=.55)
    if ev: sky(s,-4.5,-70,1.6,0)
    else: sky(s,38,150,.13,.6)
    return s
if __name__=='__main__':
    ev,out,w,h,sa,ex=sys.argv[1:7]; build(ev=='1'); camera((-1.9,-4.6,1.55),(.35,12,1.95),25); shoot(out,int(w),int(h),int(sa),float(ex),5200,k=4.)
