import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from lib import *
ID={1:(1,0,0,1),2:(0,1,0,1),3:(0,0,1,1),4:(1,1,0,1),5:(1,0,1,1)}
def build():
    s=reset(); wh=Mat('white','#f1eee8',.42).m; pn=pane(); dk=metal('#2a2420',.4); trav=travertine('#b9ac96',(1.2,.6)); TX,TY=10,8; hide=[]
    def lit(c1,c2,strength,scale=.2):
        m=Mat('lit'); v=m.coord(); a=m.ramp(m.noise(v,scale,2,.4),[(.38,.08),(.5,.55),(.68,1.)]); f=m.ramp(m.noise(m.coord((26,26,.02)),1,2),[(.3,.55),(.7,1.)]); col=m.mix(m.ramp(m.noise(v,scale*.6,2),[(.35,c1),(.65,c2)]),f,1); e=m.node('Emission'); q=m.node('Math',operation='MULTIPLY'); m.link(a,q.inputs[0]); q.inputs[1].default_value=strength; m.link(col,e.inputs[0]); m.link(q.outputs[0],e.inputs[1]); m.link(e.outputs[0],m.out.inputs[0]); return m.m
    glowm=lit('#ffa24e','#ffcf8f',3.6); N=12; F=3.4; Z0=9.4; D=14; XR=TX+15; stone=travertine('#cdbfa6',(1.6,.8)); fin=wood('#7a5a3e','#553a26',1.,'z',.5); lm=leafmat('#1f3a1b','#44652a'); gp=pane()
    left=lambda i: TX-19+1.9*i                       # each floor steps back 1.9 m on the sea side
    for i in range(N):
        z=Z0+F*i; xl=left(i); w=XR-xl; cx=(xl+XR)/2; g=1 if i>=9 else 2 if i>=4 else 3; yf=TY-D/2
        box(cx-.5,TY-1.2,z-.42,w+1.6,D+2.6,.42,wh,.06)                                   # floor slab with a deep front balcony
        hide.append(box(cx,TY,z,w-.5,D-.6,3.0,pn,0)); o=box(cx,TY+1,z,w-4.5,D-7,3.0,glowm,0); o.color=ID[g]
        boxes([(xl+.25+k*1.75,yf+.3,z,.07,.14,3.0,0) for k in range(int((w-.5)/1.75)+1)]+[(xl+.25,yf+.3+k*1.9,z,.14,.07,3.0,0) for k in range(8)],dk)
        hide.append(mesh('rail',[(xl-1.25,yf-2.45,z),(XR+.2,yf-2.45,z),(XR+.2,yf-2.45,z+1.05),(xl-1.25,yf-2.45,z+1.05)],[(0,1,2,3)],gp)); box(cx-.5,yf-2.45,z+1.05,w+1.5,.05,.04,dk,0)
        k0=(i*7)%5; boxes([(xl+2.5+k0*2.2+q*.24,yf-2.2,z,.06,.16,3.0,0) for q in range(14)]+[(XR-3.6-k0*1.3+q*.24,yf-2.2,z,.06,.16,3.0,0) for q in range(9)],fin)
        if i:                                                                            # planted terrace on the roof of the floor below
            box(xl-1.0,TY-.6,z,1.3,D+.8,.55,wh,.03)
            for q in range(4): plant(xl-1.0,TY-6+q*3.7,z+.5,lm,12,1.5,.8,.3,seed=i*5+q,spread=.9)
    z=Z0+F*N; xl=left(N); box((xl+XR)/2-.5,TY-1.2,z-.42,XR-xl+1.6,D+2.6,.42,wh,.06)
    o=box((xl+XR)/2+1,TY+1,z,XR-xl-6,D-6,3.0,lit('#ffc98a','#ffe2b8',2.6,.5),0); o.color=ID[1]; boxes([(xl+1+k*2.6,TY-D/2+1.2,z,.12,.12,3.0,0) for k in range(5)]+[(xl+1+k*2.6,TY+D/2-1,z,.12,.12,3.0,0) for k in range(5)],dk)
    box((xl+XR)/2-.5,TY-.6,z+3.0,XR-xl+3.4,D+3,.3,wh,.06); [plant(xl-.4,TY-5+q*3.4,z,lm,12,1.6,.8,.3,seed=90+q,spread=.9) for q in range(4)]
    box(XR+2.4,TY+.5,0,4.8,D-2,z+7.5,stone,.05)                                          # the stone lift core that anchors the terraces
    # ground floor pavilion: restaurant and hall under one long roof
    box(TX-2,TY-2,0,64,30,.45,trav,.03); hide.append(box(TX-2,TY-1,.45,54,20,7.2,pn,0)); o=box(TX-2,TY+1,.45,48,13,7.2,lit('#ffa04a','#ffd096',5.5,.16),0); o.color=ID[4]
    boxes([(TX-29+k*2.25,TY-11,.45,.09,.2,7.2,0) for k in range(25)],dk); box(TX-2,TY-3,7.65,70,34,.7,wh,.12); box(TX+2,TY,8.35,30,D,Z0-8.35-.42,dk,0)
    boxes([(TX-34+k*6.4,TY-17.5,.45,.5,.5,7.2,0) for k in range(11)],wh)
    # quay, pool, sea, jetty
    box(0,150,-1.6,460,330,1.6,trav,0); sea=Mat('sea','#03121d',.035); v=sea.coord((1,.22,1)); sea.bump(sea.noise(v,.5,6,.6,.4),.055,1.); sea.bump(sea.noise(v,3,4,.5),.03,.3); mesh('sea',[(-4000,-4000,-1.5),(4000,-4000,-1.5),(4000,4000,-1.5),(-4000,4000,-1.5)],[(0,1,2,3)],sea.m)
    pm=lit('#19c7c0','#6fe8dc',2.2,.3)
    for o in (mesh('pool',[(-40,-14.6,.02),(-12,-14.6,.02),(-12,-7,.02),(-40,-7,.02)],[(0,1,2,3)],pm),mesh('edge',[(-40,-15.02,-1.5),(-12,-15.02,-1.5),(-12,-15.02,.02),(-40,-15.02,.02)],[(0,1,2,3)],pm)): o.color=ID[5]
    wd=wood('#6b5441','#463627',.5,'y',.6); box(30,-45,-.75,2.6,60,.22,wd,0); boxes([(30+sx*1.2,-17-i*6,-1.6,.2,.2,1.5,0) for i in range(10) for sx in (-1,1)],wd)
    for i in range(10):
        for sx in (-1,1): lathe(30+sx*1.2,-17-i*6,-.1,rprof(.07,.32,.01),glow('#ffcf96',40),12); bulb((30+sx*1.2,-17-i*6,.45),30,'#ffc58a',.1)
    bk=wood('#8a7862','#5f5141',2,'z',.9)
    for i,(x,y,h) in enumerate([(-52,-9,10),(-45,-4,12),(-33,2,9),(-25,-5,11),(-9,-10,9.5),(-3,-6,12.5),(40,-9,11),(47,-5,13),(55,-10,9),(63,-6,11.5),(72,-9,10),(-64,-7,12),(-76,-10,9.5),(84,-7,12)]):
        palm(x,y,0,h,lm,bk,i+3,FL=3.1); bulb((x+.8,y-1.6,.3),420,'#ffb673',.25)
    for i in range(34): x=-88+i*5.4; (abs(x-TX)>29) and plant(x,-12.5,0,lm,14,1.4,.9,.3,seed=i,spread=1.)
    # the mountains of Panay behind
    for y,hh,c,sd in ((330,95,'#101c27',1),(520,170,'#1b2c3c',5),(760,260,'#2a3f54',9)):
        grid(2600,300,220,26,lambda u,q:(u,y+q,max(0,hh*(.55+.5*noise.noise(Vector((u*.0035,sd,0)))+.25*noise.noise(Vector((u*.012,sd,3))))*(1-abs(q)/150)**.5)-1.5),Mat('hill',c,1).m)
    sky(s,-4.5,-58,1.6,0); return s,hide
if __name__=='__main__':
    out,w,h,sa,ex=sys.argv[1:6]; s,hide=build(); camera((-14,-128,2.6),(1,0,2.6),36,shift=(0,.2)); shoot(out,int(w),int(h),int(sa),float(ex),5200,k=110.,mask_hide=hide)
