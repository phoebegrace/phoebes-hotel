"""The pool film: one path-traced picture whose water, fire and palms move, as a clip that loops without a seam.
usage: python pool_film.py PREFIX DATA2X.exr ripple.webp OUT.mp4 OUT.jpg [frames] [first frame only]
PREFIX_poolmir.exr has pool and sea as perfect mirrors, PREFIX_poolbody.exr shows the lit basin with no reflection (both from exterior_cine.py)"""
import sys, subprocess, numpy as np, OpenEXR
from multiprocessing import Pool
from PIL import Image
from scipy.ndimage import gaussian_filter as G, distance_transform_edt, map_coordinates
import grade_cine as g
pre,data,rip,mp4,jpg=sys.argv[1:6]; N=int(sys.argv[6]) if len(sys.argv)>6 else 240; W0,H0=1600,900
cam=(-50.5,-16.6,1.7); look=(-26.,-3.,2.9); p=dict(g.P,grain=0.,cam=cam,look=look,lens=24.,shift=.07)
f=OpenEXR.File(data,separate_channels=True); c={k.split('.',1)[1]:v.pixels for q in f.parts for k,v in q.channels.items()}; H2,W2=c['Depth.Z'].shape; H,W=H2//2,W2//2
far=c['Depth.Z']>1e6; pos=np.stack([c['Position.'+k] for k in 'XYZ'],-1).astype('f4'); lev=np.rint(c['Combined.R']*16).astype(int)
pool2=(abs(pos[...,2]+.035)<.012)&(pos[...,0]>-48.01)&(pos[...,0]<-17.99)&(pos[...,1]>-14.61)&(pos[...,1]<-5.99)&~far; sea2=(c['Combined.B']>.75)&~far
half=lambda a:a.astype('f4').reshape(H,2,W,2,*a.shape[2:]).mean((1,3)); ends=g.depth2x(data,H,W); D=g.mirrored(pos,far,p,H,W)
def pic(n):
    C,Z=g.load(f'{pre}_{n}.exr',True); I=g.grade(C,Z,p,(half(sea2),D,0.),ends); return I
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); enc=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-7)**(1/2.4)-.055)
def fit(a):
    q=[np.asarray(Image.fromarray(x.astype('f4'),'F').resize((W0,H0),Image.LANCZOS)) for x in (np.moveaxis(a,-1,0) if a.ndim==3 else [a])]; return np.stack(q,-1) if a.ndim==3 else q[0]
M,B=[np.clip(fit(lin(np.clip(pic(n),0,1))),0,1).astype('f4') for n in ('poolmir','poolbody')]; K=np.clip(fit(half(pool2)),0,1); S=np.clip(fit(half(sea2)),0,1)
near=lambda a:a[((np.arange(H0)+.5)*H2/H0).astype(int)][:,((np.arange(W0)+.5)*W2/W0).astype(int)]; P=near(pos); isp,iss=K>.6,S>.6; fr=near(far)
def spread(I,m): i=distance_transform_edt(~m,return_distances=False,return_indices=True); return I[i[0],i[1]]      # carry the water's own picture past its edge, so a moving ripple never picks up the paving
Mp,Ms,Bp=spread(M,isp),spread(M,iss),spread(B,isp); wet=(K>.002)|(S>.002); Py,Px=np.nonzero(wet)
R=np.asarray(Image.open(rip).convert('RGB')).astype('f4')/255; T=R.shape[0]
d=np.array(look)-cam; d/=np.linalg.norm(d); dh=d[:2]/np.linalg.norm(d[:2]); rh=np.array([dh[1],-dh[0]]); q=36/24.; gx,gy=q,q*H0/W0
yy,xx=np.mgrid[0:H0,0:W0].astype('f4')
# world position on the water plane straight from the camera, so it stays smooth to the edge
r3=np.cross(d,[0,0,1]); r3/=np.linalg.norm(r3); u3=np.cross(r3,d); vx=((Px+.5)/W0-.5)*q; vy=(.5-(Py+.5)/H0)*q*H0/W0+.07*q; v=d+vx[:,None]*r3+vy[:,None]*u3; zp=np.where(K[Py,Px]>=S[Py,Px],-.035,-1.5); k_=(zp-cam[2])/np.minimum(v[:,2],-1e-3); w=np.stack([cam[0]+v[:,0]*k_,cam[1]+v[:,1]*k_],-1); dist=np.linalg.norm(v,axis=1)*k_; graze=np.clip((cam[2]-zp)/np.maximum(dist,.1),0,1)
def tile(uv,ch,blur=0):
    a=np.pad(BL[blur][...,ch],1,mode='wrap'); return map_coordinates(a,[(uv[:,1]%1)*T+.5,(uv[:,0]%1)*T+.5],order=1,mode='nearest').astype('f4')
BL=[R]+[np.stack([G(R[...,i],s,mode='wrap') for i in range(3)],-1) for s in (1.5,4.)]
def slopes(t):                                                         # t runs 0..1 over the loop; every layer moves a whole number of tiles
    a=t; o=lambda sx,sy,ox=0,oy=0:np.stack([w[:,0]/sx+ox*a,w[:,1]/sy+oy*a],-1); s=0
    for (sx,sy,ox,oy,am,bl) in ((17.,13.,1,-1,.018,1),(7.3,9.1,-1,1,.021,1),(3.9,3.1,1,2,.012,2)):
        U=o(sx,sy,ox,oy); s=s+am*np.stack([tile(U,0,bl)-.5,tile(U,1,bl)-.5],-1)*np.where(bl==2,np.clip(1.4-dist/16,0,1),1)[...,None]*(1 if bl==1 else 1)
    return s*2.
def take(I,x,y): return np.stack([map_coordinates(I[...,i],[y,x],order=1,mode='nearest') for i in range(3)],-1)
bowls=[(-41.4,-3.6),(-27.2,-3.6)]; FM=[]; FL=np.zeros((H0,W0),bool)
for bx,by in bowls:
    m=(np.hypot(P[...,0]-bx,P[...,1]-by)<.75)&(P[...,2]>.40)&(P[...,2]<1.5)&~fr; ys,xs=np.nonzero(m); FL|=m; FM.append((xs.min(),xs.max(),ys.min(),ys.max()) if len(xs) else None)
fat=lambda a,n:G(a.astype('f4'),n)>.02
BACK=spread(M,~fat(FL,1.2)); FA=G(fat(FL,.7).astype('f4'),.6); FC=spread(M,FL)                 # flames as their own layer, so only the fire is bent and never the wall behind it
gd=[np.where(fr,0,np.exp(-((P[...,0]-bx)**2+(P[...,1]-by)**2+(P[...,2]-.6)**2)/9.)).astype('f4') for bx,by in bowls]
wave=lambda t,s,ks=(3,5,7,11,13):sum(np.sin(2*np.pi*(k*t+((s*7.31+k*2.17)%1)))/(i+1.6) for i,k in enumerate(ks))/2.2
palms=[(.20,.09,.13,0.),(.02,.04,.10,.4)]                              # crowns: centre, reach (share of the width), phase
def frame(i):
    t=i/N; s=slopes(t); al=s@dh; ac=s@rh; ox=2*ac*graze/gx*W0*1.4; oy=2*al/gy*H0; F=.02+.98*(1-np.clip(graze+al*1.1,0,1))**5; refl=0; tw=0
    for j in range(-2,3): wt=np.exp(-j*j*.3); refl=refl+wt*np.where((K[Py,Px]>=S[Py,Px])[:,None],take(Mp,Px+ox,Py+oy+j*2.2),take(Ms,Px+ox*1.3,Py+oy*1.5+j*4.)); tw+=wt
    refl/=tw; ca=1-abs(tile(np.stack([w[:,0]/6.1+t,w[:,1]/5.3-t],-1),2,1)-tile(np.stack([w[:,0]/5.2-t,w[:,1]/6.7+t],-1),2,1))*4.2; ca=np.clip(ca,0,1)**3
    body=take(Bp,Px+s[:,0]*95,Py+s[:,1]*60)*(.80+.62*ca)[:,None]
    isP=K[Py,Px]>=S[Py,Px]; water=np.where(isP[:,None],body*(1-F)[:,None]+refl*F[:,None],refl*(F*.95)[:,None]+np.array([.0012,.003,.005])*(1-F)[:,None]); O=M.copy()
    e=np.maximum(K,S)[Py,Px][:,None]; e=np.clip(e,0,1); O[Py,Px]=M[Py,Px]*(1-e)+water*e
    for (bx,g_,b) in zip(range(2),gd,FM):
        O*=(1+.16*wave(t,bx+.3)*g_)[...,None]
        if b is None: continue
        x0,x1,y0,y1=b; hh=y1-y0+1; ww=x1-x0+1; a0,a1,b0,b1=max(0,x0-ww//3),min(W0,x1+ww//3),max(0,int(y0-hh*.7)),min(H0,y1+2); Y,X=np.mgrid[b0:b1,a0:a1].astype('f4'); h=np.clip((y1-Y)/hh,0,1.7)      # flames: licks run upward through the shape, more at the tips
        u=(X-x0)/ww; n1=sum(np.sin(2*np.pi*(k*u*1.0+m*h*.55-r*t+ph))/n for k,m,r,ph,n in ((1.3,1.6,11,.1,1.),(2.7,2.4,17,.6,1.7),(4.9,3.1,23,.3,2.6))); n2=sum(np.sin(2*np.pi*(k*u+m*h*.4-r*t+ph))/n for k,m,r,ph,n in ((1.1,1.1,9,.5,1.),(3.3,2.,19,.2,1.8)))
        sx=X+n1*ww*.030*h; sy=Y+(n2*.13*h)*hh; ta=lambda I:map_coordinates(I,[sy,sx],order=1,mode='nearest'); a_=ta(FA)[...,None]; new=np.stack([ta(FC[...,q_]) for q_ in range(3)],-1); dim=1+.16*wave(t,bx+.3)*g_[b0:b1,a0:a1,None]; un=(FA[b0:b1,a0:a1]>.004)[...,None]; base=np.where(un,BACK[b0:b1,a0:a1]*dim,O[b0:b1,a0:a1]); O[b0:b1,a0:a1]=base*(1-a_)+new*a_*(1+.10*wave(t,bx+.7))
    O=np.clip(O,0,1)
    dx=np.zeros((H0,W0),'f4'); dy=dx.copy()
    for cx,cy,rad,ph in palms:
        X=(xx/W0-cx); Y=(yy-cy*W0)/W0; l=np.hypot(X,Y)/rad; wt=np.clip((1.45-l)/.8,0,1); wt=wt*wt*(3-2*wt); dx+=wt*(3.4*np.sin(2*np.pi*(t+ph))+1.3*np.sin(2*np.pi*(3*t+ph))); a_=.010*np.minimum(l,1)*np.sin(2*np.pi*(4*t+ph)+l*3+np.arctan2(Y,X)*2); dx+=wt*-Y*W0*a_; dy+=wt*X*W0*a_
    top=yy<H0*.62; on=(abs(dx)+abs(dy)>.02)&top; O2=O.copy(); O2[on]=take(O,(xx-dx)[on],(yy-dy)[on]); return (np.clip(enc(O2),0,1)*255+np.random.default_rng(i).random((H0,W0,1))).clip(0,255).astype('uint8')
if __name__=='__main__':
    Image.fromarray(frame(0)).save(jpg,quality=90,optimize=True,progressive=True); print('still',FM,flush=True)
    if len(sys.argv)<=7:
        ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W0}x{H0}','-r','24','-i','-','-c:v','libx264','-preset','slow','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart','-an',mp4],stdin=subprocess.PIPE)
        with Pool(3) as pl:
            for im in pl.imap(frame,range(N)): ff.stdin.write(im.tobytes())
        ff.stdin.close(); ff.wait(); print('film',flush=True)
