"""The close views a floor choice arrives at: NAME.exr + 2x data pass -> arrive_NAME.webp and arrive_NAME_d.png.  usage: python arrive_cine.py NAME x.exr x_data.exr OUTDIR cam=.. look=.. lens=.. shift=.."""
import sys, numpy as np, OpenEXR
from PIL import Image
from scipy.ndimage import gaussian_filter as G, minimum_filter
import grade_cine as g
name,src,data,out=sys.argv[1:5]; p=dict(g.P,grain=.004)
for a in sys.argv[5:]: k,v=a.split('=',1); p[k]=tuple(float(q) for q in v.split(',')) if ',' in v else float(v)
C,Z=g.load(src,True); h,w=Z.shape; f=OpenEXR.File(data,separate_channels=True); c={k.split('.',1)[1]:v.pixels for q in f.parts for k,v in q.channels.items()}
far=c['Depth.Z']>1e6; pos=np.stack([c['Position.'+k] for k in 'XYZ'],-1); sea=((c['Combined.B']>.75)&~far).astype('f4').reshape(h,2,w,2).mean((1,3)); refl=(sea,g.mirrored(pos,far,p,h,w),1.) if sea.any() else None
I=g.grade(C,Z,p,refl,g.depth2x(data,h,w)); Image.fromarray((I*255+.5).astype('u1')).save(f'{out}/arrive_{name}.webp',quality=90,method=6)
z=np.where(far,1e9,np.maximum(c['Depth.Z'],.1)).reshape(h,2,w,2).min((1,3)); d=np.asarray(Image.fromarray(np.sqrt(np.clip(8/minimum_filter(z,5),0,1)).astype('f4'),'F').resize((800,450),Image.BOX)); Image.fromarray((G(d,1.)*255+.5).astype('u1')).save(f'{out}/arrive_{name}_d.png',optimize=True)
