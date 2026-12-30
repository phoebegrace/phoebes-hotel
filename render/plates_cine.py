"""All web pictures for one camera from the renders of exterior_cine.py.
usage: python plates_cine.py NAME DATA2X.exr OUTDIR key=value ...   (camera keys as in grade_cine.py; look=dusk:prefix for each mood, repeatable)
for a mood prefix P it reads P_mirror.exr (sea = perfect mirror), P.exr (real sea, only the bottom of the frame), P_over_sky.exr and P_over_fg.exr (both 1.2 times wider than the frame)
writes NAME_<mood>.webp, NAME_<mood>_still.jpg, NAME_<mood>_sky.webp, NAME_<mood>_leaves.webp, and once: NAME_m.png NAME_k.webp NAME_d.png NAME_l.webp NAME_n.webp NAME_focus.json"""
import sys, os, json, numpy as np, OpenEXR
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter as G, maximum_filter, minimum_filter
import grade_cine as g
name,data,out=sys.argv[1:4]; p=dict(g.P,grain=0.); moods=[]; Q=94
for a in sys.argv[4:]:
    k,v=a.split('=',1)
    if k=='look' and ':' in v: moods.append(v.split(':',1))
    elif k=='q': Q=int(v)
    else: p[k]=tuple(float(q) for q in v.split(',')) if ',' in v else float(v)
f=OpenEXR.File(data,separate_channels=True); c={k.split('.',1)[1]:v.pixels for q in f.parts for k,v in q.channels.items()}; H2,W2=c['Depth.Z'].shape; H,W=H2//2,W2//2
half=lambda a:a.astype('f4').reshape(H,2,W,2,*a.shape[2:]).mean((1,3))
far=c['Depth.Z']>1e6; pos=np.stack([c['Position.'+k] for k in 'XYZ'],-1); N=np.stack([c['Normal.'+k] for k in 'XYZ'],-1); R=np.rint(c['Combined.R']*16).astype(int); sea2=(c['Combined.B']>.75)&~far; sea=half(sea2); sky=half(far)
D=g.mirrored(pos,far,p,H,W); I8=lambda a:(np.clip(a,0,1)*255+.5).astype('u1')
def save(a,n,**k): Image.fromarray(I8(a) if a.dtype!=np.uint8 else a).save(f'{out}/{name}_{n}',**k)
ends=g.depth2x(data,H,W)
# 1 pictures
bright=None
for mood,pre in moods:
    C,Z=g.load(pre+'_mirror.exr',True); M=g.grade(C,Z,p,(sea,D,0.),ends); save(M,mood+'.webp',quality=Q,method=6); Image.fromarray(I8(M)).save(f'{pre}_mirror.png')
    S=None
    if os.path.exists(pre+'.exr') and os.path.getsize(pre+'.exr')>9999: B,_=g.load(pre+'.exr'); F=C.copy(); n=B.shape[0]; s=maximum_filter(sea[H-n:],3)[...,None]; F[H-n:]=F[H-n:]*(1-s)+B*s; S=g.grade(F,Z,p,(sea,D,1.),ends); Image.fromarray(I8(S)).save(f'{pre}_still.png')
    sk,_=g.load(pre+'_over_sky.exr'); sk=g.grade(sk,np.full(sk.shape[:2],1e9),dict(p,vig=0.)); save(sk,mood+'_sky.webp',quality=93,method=6)
    L,a=g.leaves(pre+'_over_fg.exr'); a=np.where(a<.004,0,a); LL=np.where(a[...,None]>.004,L,0)
    w=G(a,6)[...,None]; fill=np.stack([G(L[...,i]*a,6) for i in range(3)],-1)/np.maximum(w,1e-4); LL=np.where(a[...,None]>.05,L,fill)          # colour carried a little past the edge, so filtering never picks up black
    save(np.dstack([LL,a]),mood+'_leaves.webp',quality=88,method=6,exact=True)
    if S is not None: oh,ow=a.shape; y0,x0=(oh-H)//2,(ow-W)//2; La,aa=L[y0:y0+H,x0:x0+W],a[y0:y0+H,x0:x0+W,None]; S=S*(1-aa)+La*aa; S=np.clip(S+np.random.default_rng(2).normal(0,.005,(H,W,1)),0,1); save(S,mood+'_still.jpg',quality=88,optimize=True,progressive=True)
    lum=(M@np.array([.2126,.7152,.0722])); bright=lum if bright is None else np.maximum(bright,lum); print(mood,'done',flush=True)
# 2 floor mask, coded as before: grey = level * 16 (1..12 floors, 13 ground, 14 pool, 0 nothing)
Z0,FH=9.4,3.4; X,Y,Zz=pos[...,0],pos[...,1],pos[...,2]; r2=np.where((R>0)&(R<15),R,0); inb=(X>-13)&(X<25.4)&(Y>-2)&(Y<16)&~far; lv=np.where(inb&(Zz>Z0-.05)&(Zz<Z0+13*FH),np.minimum(12,np.floor((Zz-Z0+.05)/FH).astype(int)+1),0)
lv=np.where((lv==0)&(r2>=13),r2,lv); lv=np.where(r2==12,12,lv)
bayid=np.clip(np.rint(np.maximum(c['Combined.G'],0)*32),0,31).astype(int); room=np.where((r2>=1)&(r2<=12),bayid,0)
inp=(X>10-2-31.5)&(X<10-2+31.5)&(Y>-9)&(Y<19)&(Zz>.3)&(Zz<8.4)&~far; lv=np.where((lv==0)&inp,13,lv)                                     # ground floor as one solid band, columns and all
mh,mw=(H*1600//W,1600) if W>H else (H,W); near=lambda a:a[((np.arange(mh)+.5)*H2/mh).astype(int)][:,((np.arange(mw)+.5)*W2/mw).astype(int)]
m=near(lv)
for k in range(1,15):
    w_=61 if k<14 else 31; b_=np.pad(m==k,((0,0),(w_,w_))); b_=minimum_filter(maximum_filter(b_,(1,w_)),(1,w_))[:,w_:-w_]              # bridge railings and columns along the floor
    gr=maximum_filter(b_,5 if k<13 else (9 if k<14 else (17,9))); m=np.where(gr&(m==0),k,m)                          # the pool is a thin line from here, so its target is taller
core=near((X>24.9)&(Y>2.2)&(Zz>8.4)&~far); m=np.where(core,0,m)                                       # the stair wall seen past the slab ends is no floor
Image.fromarray((m*16).astype('u1'),'L').save(f'{out}/{name}_m.png',optimize=True)
lev={}
for k in range(1,15):
    y,x=np.nonzero(m==k)
    if len(x): lev[k]=[round(float(x.mean())/mw,4),round(float(y.mean())/mh,4),round(float(np.percentile(x,99))/mw,4)]
x=np.nonzero((m>0)&(m<13))[1]; json.dump({'x':round(float(x.mean())/mw,4),'levels':lev},open(f'{out}/{name}_focus.json','w')); print({k:int((m==k).sum()) for k in range(1,15)},json.dumps(lev))
# 3 mattes: R sea, G sky, B lamps and windows (soft edged, full size); rooms: R level*16, G (bay+1)*8, nearest only
b=np.clip((bright-.34)/.3,0,1)*(1-sea)*(1-sky); save(np.dstack([sea,sky,G(b,.7)]),'k.webp',lossless=True,method=6)
rm=near(np.where(room>0,r2,0)); save(np.dstack([(rm*16).astype('u1'),(near(room)*8).astype('u1'),np.zeros_like(rm).astype('u1')]),'rooms.png',optimize=True)
# 4 depth: grey = sqrt(8/z), z in metres (sky 0). On the sea it is the distance of the thing mirrored there, so reflections shift with the view the way real ones do
d=np.array(p['look'])-np.array(p['cam']); d/=np.linalg.norm(d); vz=(pos-np.array(p['cam']))@d; zz=np.where(far,1e9,np.maximum(vz,.1)); zz=minimum_filter(zz.reshape(H,2,W,2).min((1,3)),5); zz=np.where(sea>.5,np.minimum(D,1e9),zz); dw,dh=(1280,H*1280//W) if W>H else (W//2,H//2)
de=np.asarray(Image.fromarray(np.sqrt(np.clip(8/zz,0,1)).astype('f4'),'F').resize((dw,dh),Image.BOX)); save(G(de,1.),'d.png',optimize=True)
# 5 line drawing and normals
def edge(a): return np.maximum(np.abs(np.diff(a,axis=0,append=a[-1:])),np.abs(np.diff(a,axis=1,append=a[:,-1:])))
Nn=np.where((far|sea2)[...,None],0,N); lz=np.log(np.where(far,4e4,np.maximum(c['Depth.Z'],.5))); land=(~far)&(c['Depth.Z']>240); e=sum(edge(Nn[...,i]) for i in range(3)); e=np.where(land,0,e); e=np.clip((e-.35)*1.6,0,1)
# distance jumps, judged by the second difference so a floor running away from you is not a jump
def jump(a): return np.maximum(np.abs(np.roll(a,-1,0)+np.roll(a,1,0)-2*a),np.abs(np.roll(a,-1,1)+np.roll(a,1,1)-2*a))
j=np.clip((jump(np.where(sea2,np.log(200),lz))-.035)*9,0,1); j[[0,-1]]=0; j[:,[0,-1]]=0; ln=np.maximum(e,j); ln=half(ln); dens=G(ln,5.); ln=ln*np.clip(1.25-2.6*np.maximum(dens-.18,0),.16,1); save(np.clip(ln*1.7,0,1),'l.webp',quality=82,method=6)
nn=half(np.where(far[...,None],0,N))*.5+.5; Image.fromarray(I8(nn)).resize((dw,dh),Image.LANCZOS).save(f'{out}/{name}_n.webp',quality=88,method=6)
