"""Turns a linear multilayer EXR from exterior_cine.py into a picture: haze by real distance and height, lens glow, white balance, AgX tone curve, a restrained colour grade and fine grain.
The same maths is easy to port to the site's shader. usage: python grade_cine.py in.exr out.png [key=value ...]   needs numpy scipy OpenEXR pillow"""
import sys, numpy as np, OpenEXR
from scipy.ndimage import gaussian_filter as G, median_filter, minimum_filter, maximum_filter
from PIL import Image
P=dict(exp=0.,wb=(1.,1.,1.),lens=30.,shift=.112,cam=(-57.6,-118.,1.75),look=(-8.,0.,1.75),haze=.00012,hazec=(.52,.66,.86),mist=.0010,mh=9.,glow=.10,contrast=1.35,sat=1.12,grain=.006,warm=1.,vig=.10)
FAR=20000.                                                             # the mist pass runs to here; must match setup() in exterior_cine.py
IN=np.array([[.842479062253094,.0784335999999992,.0792237451477643],[.0423282422610123,.878468636469772,.0791661274605434],[.0423756549057051,.0784336,.879142973793104]])
OUT=np.array([[1.19687900512017,-.0980208811401368,-.0990297440797205],[-.0528968517574562,1.15190312990417,-.0989611768448433],[-.0529716355144438,-.0980434501171241,1.15107367264116]])
def agx(c):
    c=np.maximum(c@IN.T,1e-10); x=np.clip((np.log2(c)+12.47393)/(4.026069+12.47393),0,1); x2=x*x; x4=x2*x2
    return 15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232
def load(p,raw=False):
    f=OpenEXR.File(p,separate_channels=True); ch={k:v for q in f.parts for k,v in q.channels.items()}; nm=list(ch); g=lambda s:next(n for n in nm if n.endswith(s)); pre=g('Combined.R')[:-1]
    m=np.clip(ch[next(n for n in nm if '.Mist.' in n)].pixels.astype('f4'),0,1)             # smooth-edged distance: the mist pass is sqrt(z/FAR), averaged over the pixel like the picture is
    md=None if raw else median_filter(m,5); m=m if raw else np.where(m<md*.6,np.where(md>.07,np.minimum(md,.14),m),m)               # leaf speckle in the distance pass
    return np.stack([ch[pre+c].pixels for c in 'RGB'],-1).astype('f4'),np.where(m>.9995,1e9,m*m*FAR)
def depth2x(p,h,w):
    """the same distance from the unsmoothed data pass at twice the size: free of the speckle that glass and small leaves leave in the mist pass"""
    f=OpenEXR.File(p,separate_channels=True); ch={k:v for q in f.parts for k,v in q.channels.items()}; z=ch[next(n for n in ch if n.endswith('Depth.Z'))].pixels.astype('f4'); q=np.sqrt(np.clip(z/FAR,0,1)).reshape(h,2,w,2); return q.mean((1,3)),q.min((1,3)),q.max((1,3))
def haze(m,vz,p):
    """how much of the picture survives at this distance: (through distant air, through the mist lying on the water)"""
    sky=m>.945; Z=np.minimum(m,1)**2*FAR; dz=vz*Z; f=dz/p['mh']; k=np.where(abs(f)<1e-3,1.,(1-np.exp(-np.clip(f,-40,40)))/np.where(abs(f)<1e-3,1,f)); od=np.minimum(p['mist']*np.exp(-max(p['cam'][2]+1.5,0)/p['mh'])*Z*np.clip(k,0,1e3),1.3)
    return np.where(sky,1,np.exp(-p['haze']*Z)),np.where(sky,1,np.exp(-od))
def mirrored(pos,far,p,h,w):
    """how far away the thing seen IN the water is, for haze on reflections. pos: world positions (H,W,3), far: sky there. Every point is flipped below the sea and projected back through the camera"""
    ZW=-1.5; cam=np.array(p['cam']); d=np.array(p['look'])-cam; d/=np.linalg.norm(d); r=np.cross(d,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,d); q=36/p['lens']; big=max(w,h)
    P=pos[(~far)&(pos[...,2]>ZW+.05)].astype('f8'); P[:,2]=2*ZW-P[:,2]; v=P-cam; z=v@d; ok=z>.2; v,z=v[ok],z[ok]; x=(v@r)/z; y=(v@u)/z-p['shift']*q; ix=np.floor((x/q*big/w+.5)*w).astype(int); iy=np.floor((.5-y/q*big/h)*h).astype(int)
    ok=(ix>=0)&(ix<w)&(iy>=0)&(iy<h); o=np.full((h,w),1e9); np.minimum.at(o,(iy[ok],ix[ok]),np.linalg.norm(v[ok],axis=1)); c=minimum_filter(o,5); o=np.where(o>1e8,c,o)
    for i in range(h-2,-1,-1): o[i]=np.where(o[i]>1e8,o[i+1],o[i])      # what the splat missed between the shore and the ridges' reflection
    return o
def grade(C,Z,p,refl=None,ends=None):
    h,w=Z.shape; cam=np.array(p['cam']); d=np.array(p['look'])-cam; d/=np.linalg.norm(d); r=np.cross(d,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,d); q=36/p['lens']
    xs=((np.arange(w)+.5)/w-.5)*q*w/max(w,h); ys=(.5-(np.arange(h)+.5)/h)*q*h/max(w,h)+p['shift']*q; vz=d[2]+xs[None,:]*r[2]+ys[:,None]*u[2]
    m=np.sqrt(np.clip(Z/FAR,0,1)); skyk=Z>1e6; hor=C[skyk]; rows=np.where(skyk.any(1))[0]
    if len(rows): sel=skyk.copy(); sel[:max(0,rows[-1]-max(4,h//12))]=False; hc=np.median(C[sel],axis=0)
    else: hc=np.array([.1,.12,.16])
    if len(rows) and not skyk.all():                                     # air takes the colour of the sky right above that part of the skyline, not one colour for the whole frame
        ln=h-1-np.argmax(skyk[::-1],0); num=np.zeros((w,3)); den=np.zeros(w); n_=max(4,h//18)
        for i in range(n_): y=np.clip(ln-i-2,0,h-1); ok=skyk[y,np.arange(w)]; num[ok]+=C[y[ok],np.arange(w)[ok]]; den+=ok
        s=w*.05; num,den=G(num,(s,0),mode='nearest'),G(den,s,mode='nearest'); hc=(num/np.maximum(den,1e-3)[:,None])[None]
    # at an outline the distance is an average of near and far, so split it back into the two and mix their haze instead
    lo,hi=(minimum_filter(m,5),maximum_filter(m,5)) if ends is None else (minimum_filter(ends[1],5),maximum_filter(ends[2],5)); edge=hi>1.5*lo
    if ends is not None: edge&=~((ends[2]<ends[1]*1.03)&(abs(m-ends[0])<.06*ends[0])); lo=np.where((ends[1]>1.5*lo)&(m>.94*ends[1]),ends[1],lo)      # where near ridge, far ridge and sky meet, a pixel with nothing near in it starts from the far ridge
    if ends is not None: m=np.where(edge,m,ends[0])                         # outlines: how much of the pixel is covered comes from the many-sample mist pass; everywhere else the clean distance wins
    f=np.clip((m-lo)/np.maximum(hi-lo,1e-4),0,1); T1,T2=haze(m,vz,p); L,H=haze(lo,vz,p),haze(hi,vz,p); T1=np.where(edge,L[0]*(1-f)+H[0]*f,T1)[...,None]; T2=np.where(edge,L[1]*(1-f)+H[1]*f,T2)[...,None]
    if refl is not None:                                                  # sea pixels: haze by the whole path to the thing reflected. refl=(smooth sea mask, distance, 1 for a real sea, 0 for the perfect mirror)
        S,D,fr=refl; a,b=haze(np.sqrt(np.clip(D/FAR,0,1)),-vz,p); bl=(h*.02,w*.015) if fr else 1.; a,b=G(a,bl)[...,None],G(b,bl)[...,None]; S=S[...,None]; c=np.abs(vz)[...,None]/np.sqrt(1+xs[None,:]**2+vz**2)[...,None]; F=1-fr*(1-(.02+.98*(1-np.clip(c,0,1))**5)); T1=T1*(1-S)+a*S; T2=T2*(1-S)+b*S
    else: S,F=0.,1.
    spill=G(np.minimum(C,3.),(w*.045,w*.045,0)); A_=hc*np.array(p['hazec'])*(1-S+S*F); C=C*T1+A_*(1-T1); C=C*T2+(A_*.7+spill*.4)*(1-T2)      # mist picks up the light around it
    b=np.minimum(C,40.); g=sum(wt*G(b,(w*s,w*s,0)) for s,wt in ((.0015,.45),(.006,.28),(.022,.17),(.07,.10))); C=C*(1-p['glow'])+g*p['glow']
    C=C*np.array(p['wb'])*2**p['exp']
    yy,xx=np.mgrid[-1:1:h*1j,-1:1:w*1j]; C=C*(1-p['vig']*np.clip((xx*xx*.7+yy*yy*.6),0,1.3)**1.4)[...,None]
    v=agx(C); l=(v@np.array([.2126,.7152,.0722]))[...,None]; v=np.clip(v,0,1); v=v**1.0; v=l+(v-l)*p['sat']; v=np.clip(v,0,1); v=v+(p['contrast']-1)*(v-.42)*4*v*(1-v)*.9
    v=v@OUT.T; v=np.clip(v,0,1); v=v+np.random.default_rng(1).normal(0,p['grain'],(h,w,1)); return np.clip(v,0,1)
def alpha(p):
    f=OpenEXR.File(p,separate_channels=True); ch={k:v for q in f.parts for k,v in q.channels.items()}; return ch[next(n for n in ch if n.endswith('Combined.A'))].pixels.astype('f4')
def leaves(p,exp=0.):
    """foreground leaves as straight-alpha colour, graded like the rest"""
    C,_=load(p); a=np.clip(alpha(p),0,1); U=C/np.maximum(a,1e-3)[...,None]*2**exp; return np.clip(np.clip(agx(U),0,1)@OUT.T,0,1),a
if __name__=='__main__':
    p=dict(P); fg=zd=None
    for a in list(sys.argv[3:]):
        if a.startswith('fg='): fg=a[3:]; sys.argv.remove(a)
    for a in list(sys.argv[3:]):
        if a.startswith('z2='): zd=a[3:]; sys.argv.remove(a)
    for a in sys.argv[3:]:
        k,v=a.split('=',1); p[k]=tuple(float(q) for q in v.split(',')) if ',' in v else float(v)
    C,Z=load(sys.argv[1],bool(zd)); ends=depth2x(zd,*Z.shape) if zd else None; print('median',np.median(C),'p99',np.percentile(C,99)); I=grade(C,Z,p,ends=ends)
    if fg: L,a=leaves(fg); I=I*(1-a[...,None])+L*a[...,None]
    Image.fromarray((I*255+.5).astype('u1')).save(sys.argv[2],quality=93)
