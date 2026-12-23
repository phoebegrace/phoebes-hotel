import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from lib import *
def build(cut=False,fresh=True):
    s=reset() if fresh else bpy.context.scene; st=marble('#dedbd4','#857d70',.75,.2,.6); fl=marble('#c9c2b5','#8d8475',1.4,.28,.35); pl=plaster('#e2ddd2'); wal=wood('#8f6a4a','#68482f',1.2,'z',.42); walx=wood('#8f6a4a','#68482f',1.2,'x',.42); br=metal('#b8945c',.2); brz=metal('#3a3029',.35)
    W,D,H=4.6,4.2,2.95
    box(W/2,D/2-1,-.1,W,D+4,.1,fl,0); cut or box(W/2,D/2-1,H,W,D+4,.1,pl,0); box(W+.1,D/2-1,0,.2,D+4,H,pl,0); cut or box(W/2,-2.4,0,W,.2,H,pl,0)
    for i in range(3): box(W/6+i*W/3,D+.05,0,W/3-.004,.1,H,st,.002)
    for i in range(3): 
        o=bpy.context.scene.collection.objects[-1-i]; o.rotation_euler=(0,0,0)
    lm=leafmat('#27431f','#55752f')
    if not cut:
        # window with timber louvres
        box(-.1,-1.4,0,.2,1.8,H,pl,0); box(-.1,D/2,0,.2,D+1,.34,st,.004); box(-.1,D/2,2.62,.2,D+1,.33,pl,0)
        for y in (-.5,1.05,2.6,4.12): box(-.06,y,.34,.08,.05,2.28,brz,.003)
        for i in range(21):
            o=box(-.32,2.7,.42+i*.106,.012,3.1,.088,walx,.003); o.rotation_euler[1]=.62
        for y in (1.12,2.68,4.24): box(-.32,y,.34,.05,.05,2.3,wal,.004)
        box(-.2,4.3,.3,.42,.22,2.65,pl,0)
        for i in range(9): plant(-1.6-(i%3)*.7,-.9+i*.62,-.6,lm,24,2.2+.3*(i%2),.75,.24,seed=i+20,spread=.9)
        mesh('gd',[(-60,-60,-.62),(-.6,-60,-.62),(-.6,60,-.62),(-60,60,-.62)],[(0,1,2,3)],Mat('g','#4c5a35',.95).m)
    # tub: lofted ellipse, outer then inner skin
    tm=Mat('tub','#f3f1ec',.22); tm.set('Coat Weight',.4); cx,cy=2.15,2.75; prof=[(.60,.27,0),(.635,.30,.015),(.68,.325,.12),(.76,.36,.32),(.825,.385,.52),(.86,.4,.585),(.865,.405,.605),(.85,.395,.612),(.825,.375,.605),(.79,.355,.55),(.72,.32,.34),(.62,.27,.16),(.45,.19,.11),(.01,.005,.1)]; seg=96; v=[];f=[]
    for a,b,z in prof:
        for i in range(seg):
            t=i/seg*math.tau; c,q=math.cos(t),math.sin(t); e=.86; v.append((cx+a*abs(c)**e*(1 if c>0 else -1),cy+b*abs(q)**e*(1 if q>0 else -1),z+(.05*c*c if .5<z<.62 else 0)))
    for j in range(len(prof)-1):
        for i in range(seg): f.append((j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i))
    o=mesh('tub',v,f,tm.m,True); mod(o,'SUBSURF',levels=1,render_levels=2)
    mesh('wa',[(cx+.765*math.cos(i/64*math.tau),cy+.342*math.sin(i/64*math.tau),.47) for i in range(64)],[tuple(range(64))],surf('#dcefea',.05,5))
    # floor tap
    tx,ty=2.15,3.42; lathe(tx,ty,0,rprof(.05,.012,.002),br,40); tube([(tx,ty,0),(tx,ty,.5),(tx,ty,.92),(tx,ty-.1,1.02),(tx,ty-.26,1.02),(tx,ty-.33,.95),(tx,ty-.335,.9)],.0135,br,24); lathe(tx,ty,.6,rprof(.026,.09,.004),br,32); tube([(tx-.09,ty,.645),(tx+.09,ty,.645)],.009,br); [lathe(tx+a,ty,.615,rprof(.017,.06,.003),br,28) for a in (-.1,.1)]
    # stool, towels, tray
    def stool(x,y): lathe(x,y,.40,rprof(.19,.035,.008),wal,72); [tube([(x+.13*math.cos(a),y+.13*math.sin(a),.4),(x+.17*math.cos(a),y+.17*math.sin(a),0)],.014,wal) for a in (0.5,2.6,4.7)]
    stool(3.42,2.35); tw=fabric('#f6f3ec',.98,260,.3,.9,.95)
    for i in range(3): soft(3.42,2.35,.436+i*.062,.31-.012*i,.22,.06,tw,.028,.006,rot=.25+.04*i,nz=.003)
    lathe(3.36,2.33,.625,[(.02,0),(.034,.006),(.036,.07),(.03,.08),(.012,.09),(.012,.11),(0,.112)],Mat('amber','#5a2c0c',.1).set('Transmission Weight',.7).m,40)
    box(2.0,2.75,.655,.13,.92,.022,walx,.006); lathe(2.0,2.62,.678,[(.028,0),(.032,.004),(.034,.05),(.0325,.05),(.03,.006),(0,.006)],glass(),40); lathe(2.0,2.62,.684,rprof(.028,.026,.002),Mat('wax','#f7efe0',.5).set('Subsurface Weight',.4).m,36)
    soft(2.0,2.86,.677,.1,.16,.022,tw,.009,.002)
    th=grid(.42,.95,26,58,lambda u,q:(2.72+u,2.37+q*.55,.70),tw)
    tb=collide(bpy.data.objects['tub'],.008); cloth(th,.5,1.2,q=7); gr=collide(box(2.2,2.5,-.1,6,6,.1,None,0)); freeze([th],42); bpy.data.objects.remove(gr); mod(th,'SOLIDIFY',thickness=.009,offset=1); mod(th,'SUBSURF',levels=1,render_levels=2); tb.modifiers.remove(tb.modifiers['c'])
    # vanity and mirror on the right
    vx=W-.29; box(vx,1.55,.52,.56,2.0,.3,walx,.008); box(vx-.005,1.55,.82,.58,2.04,.03,st,.004); lathe(vx-.02,1.55,.85,[(.12,0),(.19,.02),(.215,.12),(.207,.122),(.18,.03),(.0,.015)],tm.m,72); tube([(W-.06,1.55,1.06),(W-.16,1.55,1.06),(W-.24,1.55,1.03)],.012,br)
    o=lathe(0,0,0,rprof(.46,.02,.004),br,96); o.location=(W-.005,1.55,1.62); o.rotation_euler=(0,-math.pi/2,0); o=lathe(0,0,.0205,[(.452,0),(0,.0005)],metal('#f4f4f4',.0),96); o.location=(W-.026,1.55,1.62); o.rotation_euler=(0,-math.pi/2,0)
    for y in (.95,2.15): lathe(vx+.12,y,1.35,rprof(.045,.42,.02),Mat('op','#fff1da',.4).m,32); bulb((vx-.02,y,1.56),9)
    pt=Mat('pot','#8f8576',.8); pt.bump(pt.noise(pt.coord(),14,6),.4,.006); lathe(.62,3.62,0,[(.13,0),(.19,.02),(.215,.2),(.2,.36),(.185,.36),(.19,.31),(0,.3)],pt.m); plant(.62,3.62,.3,lm,28,1.25,.4,.19,seed=9,spread=.5)
    box(2.3,1.2,.0,1.3,.72,.022,fabric('#b8ad99',.98,200,.3,1.,.9),.01)
    if not fresh: return s
    area((-.02,1.8,1.48),4.6,1,look=(3,1.8,1.48),portal=True,sy=2.3); sky(s,-4.5,-112,1.6,0); area((2.3,2.2,H-.05),2.6,210,'#ffd2a0',(2.3,2.2,0)); area((2.3,D-.04,H-.03),4.4,90,'#ffbd82',(2.3,D-.1,0),sy=.05); return s
if __name__=='__main__':
    out,w,h,sa,ex=sys.argv[1:6]; build(); camera((3.75,-1.35,1.32),(1.75,3.2,.92),26); shoot(out,int(w),int(h),int(sa),float(ex),4300,k=2.2)
