import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from lib import *
def build(kind='dining'):
    s=reset(); hall=kind=='hall'; pl=plaster('#ddd6c8'); cl=plaster('#ece8df'); oak=wood('#a8855f','#80603f',1,'x',.36,(1.9,.16)); wal=wood('#7d5a3d','#583b26',1.2,'z',.4); walx=wood('#7d5a3d','#583b26',1.2,'x',.4); br=metal(); linen=fabric('#f1ede4',.95,700,.15,.25,.96); vel=fabric('#3f4a3c' if not hall else '#d9d0bf',.8,600,.6,.15,.8); st=marble('#d9d4ca','#8a8070',2.4,.2,.35); chi=Mat('china','#f7f5f0',.14).m; gl=glass(); steel=metal('#c9b48a',.18)
    W,D,H=(15,20,4.6) if hall else (10.5,8.4,3.7)
    box(W/2,D/2-2,-.1,W+2,D+6,.1,oak,0); box(W/2,D/2-2,H,W+2,D+6,.2,cl,0); box(W+.1,D/2-2,0,.2,D+6,H,pl,0); box(W/2,-4,0,W,.2,H,pl,0)
    n=5 if hall else 4; gap=W/n; ar=[(gap*(i+.5),gap*.6,H*.52,.35 if not hall else .0) for i in range(n)]; arch_wall(0,W,D,H,.34,ar,pl); box(W/2,D+.5,0,W,.1,H,pl,0)
    for c,wd,sp,b in ar:
        area((c,D+.3,b+.12),wd*.9,34 if not hall else 60,'#ffb470',(c,D+.3,3),sy=.08)
        if not hall:
            for q in range(2):
                z=.95+q*.62; box(c,D+.3,z,wd,.24,.03,walx,.004)
                for k in range(6): xx=c-wd*.38+k*wd*.152; h=R.uniform(.2,.3); lathe(xx,D+.3,z+.03,[(.034,0),(.038,.01),(.038,h*.6),(.015,h*.78),(.014,h),(0,h)],Mat('bt',R.choice(['#22301f','#3d2412','#d7cbb0','#10161b']),.08).set('Transmission Weight',.6).m,28)
        else: curtain(c-wd/2,D+.3,c+wd/2,D+.3,.02,H*.9,fabric('#cfc3ad',.95,500),16,.05,c)
    # side windows on the left, with evening sky
    wn=[(y,1.7) for y in (([1,3.6,6.2] if not hall else [0,3,6,9,12,15,18]))]; o=arch_wall(-3,D,0,H,.3,[(y,w_,H*.55,.0) for y,w_ in wn],pl); o.rotation_euler[2]=math.pi/2; o.location=(0,D/2-1.5,0)
    for q in list(bpy.context.scene.objects):
        if q.name.startswith('cut') and q in [m.object for m in o.modifiers if m.type=='BOOLEAN']: q.rotation_euler[2]=math.pi/2
    for y,w_ in wn:
        box(-.02,y,0,.05,.04,H*.55+.85,metal('#3a3029',.35),0); box(-.02,y,2.1,.05,w_,.04,metal('#3a3029',.35),0); curtain(.24,y-w_/2-.35,.24,y-w_/2+.12,.02,H-.35,linen,5,.06,y); curtain(.24,y+w_/2-.12,.24,y+w_/2+.35,.02,H-.35,linen,5,.06,y+3)
    mesh('gd',[(-400,-200,-.3),(-.4,-200,-.3),(-.4,200,-.3),(-400,200,-.3)],[(0,1,2,3)],Mat('g','#2c3a22',.95).m)
    lm=leafmat('#27431f','#55752f')
    for i in range(10): plant(-1.8-(i%2),-1+i*(D/9),-.2,lm,22,2.3,.7,.24,seed=i+40,spread=.8)
    # chair
    def chair():
        lathe(0,0,.40,[(0,0),(.2,0),(.235,.02),(.24,.06),(.225,.09),(.12,.105),(0,.107)],vel,56); shell(0,0,.44,.225,.40,.03,math.pi*1.05,math.pi/2,vel,.45)
        for a in (.8,2.34,3.94,5.48): tube([(.17*math.cos(a),.17*math.sin(a),.41),(.225*math.cos(a),.225*math.sin(a),0)],.0135,wal)
    C=proto(chair)
    wine=[(.034,0),(.034,.002),(.006,.006),(.004,.05),(.004,.09),(.022,.105),(.04,.14),(.041,.17),(.034,.215),(.033,.215),(.0395,.17),(.0385,.141),(.02,.108),(0,.104)]
    def setting():
        lathe(0,0,0,[(.08,0),(.085,.003),(.142,.016),(.143,.018),(.085,.007),(0,.006)],chi,64); lathe(0,0,.012,[(.06,0),(.064,.003),(.103,.015),(.104,.017),(.064,.007),(0,.006)],chi,64)
        soft(0,0,.02,.075,.2,.012,fabric('#8d8a72' if not hall else '#c7b89c',.9,400),.005,.002,rot=.1)
        for x,w in ((-.17,.016),(-.195,.014),(.17,.017)): box(x,0,.001,.009,.2,.0025,steel,.001)
        lathe(.13,.19,0,wine,gl,48); lathe(.21,.14,0,[(.031,0),(.034,.003),(.037,.09),(.0358,.09),(.032,.008),(0,.008)],gl,48)
    S=proto(setting)
    rT=.92 if hall else .5
    def table():
        z=.735; top=collide(lathe(0,0,z-.03,rprof(rT,.03,.01),wal,96),.006); fl=collide(box(0,0,-.1,5,5,.1,None,0),.006); L=2*rT+(1.2 if hall else .62); n=int(L/.03); q=grid(L,L,n,n,lambda u,v:((u,v,z+.012+.004*noise.noise(Vector((u*4,v*4,1))))),linen)
        bm=bmesh.new(); bm.from_mesh(q.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.xy.length>L/2],context='VERTS'); bm.to_mesh(q.data); bm.free(); cloth(q,.45,.7,q=7); freeze([q],52); bpy.data.objects.remove(fl); top.modifiers.clear(); mod(q,'SOLIDIFY',thickness=.003); mod(q,'SUBSURF',levels=1,render_levels=1); lathe(0,0,0,rprof(.26,.02,.004),br,64); lathe(0,0,.02,rprof(.035,.68,.002),br,32)
    T_=proto(table); tz=.742
    can=lambda: (lathe(0,0,0,[(.033,0),(.036,.004),(.038,.075),(.0365,.075),(.033,.006),(0,.006)],glass('#ffe9cf',.12),40),lathe(0,0,.006,rprof(.031,.035,.002),Mat('wax','#f7ead2',.5).m,32),lathe(0,0,.05,[(.0,0),(.005,.007),(.004,.016),(0,.027)],glow('#ffb45a',70),16))
    K=proto(can)
    def vase():
        lathe(0,0,0,[(.03,0),(.045,.02),(.05,.07),(.024,.13),(.02,.17),(.024,.18)],Mat('v','#a79f8e',.6).m,48); r=random.Random(3)
        for i in range(9): a=i*2.4; q=.05+.1*r.random(); tube([(0,0,.12),(math.cos(a)*q*.5,math.sin(a)*q*.5,.28),(math.cos(a)*q*1.5,math.sin(a)*q*1.5,.34+.12*r.random())],.0016,lm,6); [link(bpy.data.objects.new('l',LF.data)) for _ in ()]
        for i in range(34): a=r.uniform(0,6.28); o=leaf(r.uniform(.05,.085),.024,lm,.4); o.location=(math.cos(a)*r.uniform(.01,.13),math.sin(a)*r.uniform(.01,.13),r.uniform(.2,.42)); o.rotation_euler=(r.uniform(-.3,1),r.uniform(-.4,.4),a)
    Vz=proto(vase)
    def tab(x,y,k,rot=0):
        T_(x,y,0,rot); cd=rT+(.34 if hall else .3)
        for i in range(k):
            a=rot+i/k*math.tau; C(x+math.cos(a)*cd,y+math.sin(a)*cd,0,a-math.pi/2+R.uniform(-.09,.09)); S(x+math.cos(a)*(rT-.19),y+math.sin(a)*(rT-.19),tz,a+math.pi/2)
        K(x+.09,y+.05,tz); K(x-.1,y-.08,tz) if hall else None; Vz(x-.05,y+.07,tz,rot,1.25 if hall else .8)
    if hall:
        for j in range(5):
            for i in range(3): tab(2.8+i*4.7,1.4+j*3.65,8,.2*i+.1*j)
    else:
        for x,y,r_ in ((2.35,2.6,.5),(5.2,1.7,1.2),(8.3,2.5,.3),(3.8,4.7,.9),(6.9,4.8,.2)): tab(x,y,4 if r_!=.5 else 4,r_)
        box(W/2,D-.55,.0,W-.4,.5,.12,walx,.004); nn=7
        for i in range(nn): xx=.2+(W-.4)/nn*(i+.5); soft(xx,D-.52,.12,(W-.4)/nn-.006,.62,.34,vel,.05,.02); soft(xx,D-.26,.46,(W-.4)/nn-.006,.16,.46,vel,.05,0)
        for i in range(4): x=1.35+i*2.6; tab_y=D-1.32; T_(x,tab_y); C(x,tab_y-.82,0,math.pi+R.uniform(-.1,.1)); S(x,tab_y-.31,tz,math.pi+math.pi); S(x,tab_y+.31,tz,math.pi); K(x+.12,tab_y,tz); pillow(x+.9,D-.44,.68,.44,.44,fabric('#b9a98f',.9,400),1.1,.1,7,8)
    # pendants
    op=Mat('opal','#ffffff',.3); op.set('Emission Color',hexc('#ffd3a0')); op.set('Emission Strength',2.6)
    def pend(r,L): lathe(0,0,0,[(r*math.sin(i/24*math.pi),-r*math.cos(i/24*math.pi)) for i in range(25)],op.m,48); lathe(0,0,r-.004,rprof(.028,.05,.003),br,24); lathe(0,0,r+.04,rprof(.0035,L,.0005),br,10)
    P=proto(lambda:pend(.13 if not hall else .16,3))
    for x,y in ([(2.35,2.6),(5.2,1.7),(8.3,2.5),(3.8,4.7),(6.9,4.8)]+[(1.35+i*2.6,D-1.32) for i in range(4)] if not hall else [(2.8+i*4.7+q*.55,1.4+j*3.65+q*.3) for i in range(3) for j in range(5) for q in (-1,0,1)]):
        z=(2.05 if not hall else 3.0+R.uniform(-.25,.45)); P(x,y,z); bulb((x,y,z-.18),16 if not hall else 13,'#ffc58a',.12)
    if not hall: 
        for x,y in ((.75,D-1.0),(W-.7,D-1.0)): lathe(x,y+.1,0,[(.15,0),(.21,.02),(.24,.25),(.22,.42),(.2,.42),(.2,.36),(0,.36)],Mat('pot','#8f8576',.8).m)
    sky(s,-4.5,-95,1.6,0); return s
if __name__=='__main__':
    kind,shot,out,w,h,sa,ex=sys.argv[1:8]; build(kind)
    c={'dining':((9.2,-1.6,1.45),(3.9,6.2,1.12),26),'hall':((7.5,-3.3,1.72),(7.4,14,1.75),23),'table':((3.05,1.45,1.18),(2.2,2.75,.78),45)}[shot]; camera(*c,*((2.2,None) if shot=='table' else (None,None))); shoot(out,int(w),int(h),int(sa),float(ex),4100,k=1.2 if shot=='table' else 3.)
