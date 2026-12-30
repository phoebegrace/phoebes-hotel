"""Set re-rendered pieces into a finished plate: python patch_cine.py BASE.exr OUT.exr PIECE.exr x0,x1,y0,y1 [PIECE.exr crop ...]   (crop as given to exterior_cine.py, y from the bottom)"""
import sys, numpy as np, OpenEXR
rd=lambda p:{k.split('.',1)[1]:v.pixels.astype('f4') for q in OpenEXR.File(p,separate_channels=True).parts for k,v in q.channels.items() if 'Combined' in k or 'Mist' in k}
B=rd(sys.argv[1]); H,W=B['Combined.R'].shape; lum=lambda d:np.log(d['Combined.R']+d['Combined.G']+d['Combined.B']+.01)
for f,c in zip(sys.argv[3::2],sys.argv[4::2]):
    P=rd(f); x0,x1,y0,y1=map(float,c.split(',')); h,w=P['Combined.R'].shape; X,Y=round(x0*W),round((1-y1)*H); L,l=lum(B),lum(P); best=min(((float(np.median(abs(L[Y+a:Y+a+h,X+b:X+b+w]-l))),Y+a,X+b) for a in range(-2,3) for b in range(-2,3) if 0<=Y+a and Y+a+h<=H and 0<=X+b and X+b+w<=W)); print(f,best); _,Y,X=best
    yy,xx=np.mgrid[0:h,0:w]; a=np.clip(np.minimum.reduce([xx,w-1-xx,yy,h-1-yy])/14,0,1).astype('f4')
    for k in B: B[k][Y:Y+h,X:X+w]=B[k][Y:Y+h,X:X+w]*(1-a)+P[k]*a
parts=[OpenEXR.Part({'compression':OpenEXR.ZIP_COMPRESSION,'type':OpenEXR.scanlineimage},{'ViewLayer.'+k:v for k,v in B.items() if s in k},s) for s in ('Combined','Mist')]
OpenEXR.File(parts).write(sys.argv[2])
