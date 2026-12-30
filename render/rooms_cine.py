# The evening rooms relit to sit beside the new tower: same cameras and furniture, so the depth pictures still fit.
# The flat ceiling light is almost off, the cove and the lamps do the work, and dusk comes in through the glass.
# python rooms_cine.py out_folder width height samples room [room ...]     rooms: suite sea garden detail bath bath_day
import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import lib, bedroom, bath
OUT,W,H,S=sys.argv[1],*map(int,sys.argv[2:5])
_area,_bulb,_sky=lib.area,lib.bulb,lib.sky
DAY=False; LAMP=1.; FILL=.05; COVE=.3; SKY=1.
def area(loc,size,power,color='#ffffff',look=(0,0,0),portal=False,sy=None):
    if not portal: power*=COVE if sy else FILL; color='#ffb070' if sy else '#ffc48c'
    return _area(loc,size,power,color,look,portal,sy)
def bulb(loc,power,color='#ffc58a',r=.03): return _bulb(loc,power*LAMP,'#ffb46e',r)
def sky(scene,elev,rot,strength=.12,sun=1.,size=.8): return _sky(scene,34,rot+20,.17,.55,1.2) if DAY else _sky(scene,elev,rot,strength*SKY,sun,size)      # DAY: the bath at eleven in the morning
for m in (lib,bedroom,bath): m.area,m.bulb,m.sky=area,bulb,sky
#        exposure, white balance
LOOK={'suite':(1.25,4650),'sea':(1.25,4650),'garden':(1.1,4650),'detail':(.75,4600),'bath':(.95,4650),'bath_day':(.55,5900)}
for k in sys.argv[5:]:
    t=time.time(); ex,wb=LOOK[k]; COVE,FILL,LAMP={'bath':(.55,.10,1.3),'bath_day':(.12,.25,.15),'garden':(.22,.05,1.),'detail':(.3,.05,.9)}.get(k,(.3,.05,1.))
    DAY=k=='bath_day'
    if k in ('bath','bath_day'): bath.build(); lib.camera((3.75,-1.35,1.32),(1.75,3.2,.92),26)
    else:
        kind='suite' if k=='detail' else k; bedroom.build(kind,True); a,b,l=bedroom.SH[k]; lib.camera(a,b,l,*((2.,None) if k=='detail' else (None,None)))
    s=lib.bpy.context.scene; s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('T','4'))
    lib.render(f'{OUT}/{k}.png',W,H,S,ex,wb); print(k,'done',round(time.time()-t),flush=True)
