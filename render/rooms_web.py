# relit rooms to web pictures: python rooms_web.py raw3/rooms docs/img
import sys,os,numpy as np
from PIL import Image
def white(f,ex,con):                                                # bath and hall: pale stone and linen go back to white, warmth stays with the timber and the lamps
    a=np.asarray(Image.open(f).convert('RGB')).astype(float)/255; a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)*([.86,1.03,1.16] if 'bath' in f else [.9,1.02,1.1])*2**ex; l=(a@[.2126,.7152,.0722])[...,None]; m=a.max(-1,keepdims=True)
    k=.75*np.clip(1-(m-a.min(-1,keepdims=True))/np.maximum(m,1e-4)*1.5,0,1)*np.clip((l-.04)/.2,0,1); a=np.clip(a*(1-k)+l*np.array([1.03,1.,.955])*k,0,1); a=np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-6)**(1/2.4)-.055)
    return Image.fromarray(((a+con*(a-.5)*2*a*(1-a))*255+np.random.default_rng(1).random(a.shape)).clip(0,255).astype('uint8'))
def grade(f):                                                       # lamplight less orange, shadows a little cooler, a soft fall-off to the corners: the tower's own look
    a=np.asarray(Image.open(f).convert('RGB')).astype(float)/255; a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); a=a*[.92,1.015,1.09]
    l=(a@[.2126,.7152,.0722])[...,None]; a=l+(a-l)*.84; a=a*(1-(.10*np.clip(1-l/.10,0,1))*[1.,.7,0.]); h,w=l.shape[:2]; y,x=np.mgrid[0:h,0:w]
    a=a*(1-.26*np.clip(np.hypot((x/w-.5)*1.1,y/h-.5)*1.35,0,1)**3)[...,None]; a=np.clip(a,0,1); a=np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)
    return Image.fromarray((a*255+np.random.default_rng(1).random(a.shape)).clip(0,255).astype('uint8'))
for k in ('bath','hall','bath_day'):
    f=f'{sys.argv[1]}/{k}.png'
    if os.path.exists(f): (white(f,.28,.28) if k=='bath' else white(f,.3,.3) if k=='hall' else Image.open(f).convert('RGB')).save(f'{sys.argv[2]}/{k}.jpg',quality=88,optimize=True,progressive=True); print(k)
for k in ('suite','sea','garden','detail'):
    f=f'{sys.argv[1]}/{k}.png'
    if os.path.exists(f): grade(f).save(f'{sys.argv[2]}/{k}.jpg',quality=84 if k=='suite' else 88,optimize=True,progressive=True); print(k)
