"""Floor mask (level*16, as on the old site) and FOCUS numbers from the data pass. usage: python mask_cine.py x_data.exr mask.png"""
import sys
import OpenEXR,numpy as np,json
from PIL import Image
f=OpenEXR.File(sys.argv[1],separate_channels=True); c={k:v.pixels for q in f.parts for k,v in q.channels.items()}
R=np.rint(c['ViewLayer.Combined.R']*16).astype(int); P=[c['ViewLayer.Position.'+k] for k in 'XYZ']; H,W=R.shape
r2=np.where((R>0)&(R<15),R,0)
# whole floor bands from true position: tower zone only
Z0,F=9.4,3.4; inb=(P[0]>-13)&(P[0]<25.4)&(P[1]>-2)&(P[1]<16); lv=np.where(inb&(P[2]>Z0-.05)&(P[2]<Z0+13*F),np.minimum(12,np.floor((P[2]-Z0+.05)/F).astype(int)+1),0)
lv=np.where((lv==0)&(r2>=13),r2,lv)
lv=np.where((r2==12),12,lv)
print({k:(int((r2==k).sum()),int((lv==k).sum())) for k in range(1,15)})
L={}
for k in range(1,15):
    y,x=np.nonzero(lv==k)
    if len(x): L[k]=[round(float(x.mean())/W,4),round(float(y.mean())/H,4),round(float(np.percentile(x,99))/W,4)]
x=np.nonzero((lv>0)&(lv<13))[1]; print(json.dumps({'x':round(float(x.mean())/W,4),'levels':L}))
Image.fromarray((lv*16).astype('u1')).save(sys.argv[2])
