# Packs the plates for the live layer: python web_cine.py raw3/web_src docs/img
import sys,numpy as np
from PIL import Image,ImageFilter
S=sys.argv[1]+'/'; D=sys.argv[2]+'/'; MASK={}
for n in ('hero','phone'):
    m=np.asarray(Image.open(S+n+'_m.png').convert('L')); r=np.asarray(Image.open(S+n+'_rooms.png').convert('RGB'))
    lev=r[...,0]//16; lev=np.where(m//16==lev,lev,0); full=np.zeros_like(m); bay=np.zeros_like(m); H_,W_=m.shape; kx,ky=(23,11) if n=='hero' else (13,7)
    for L in range(1,13):                                                                      # each room as one whole patch: lamps, doors and window bars inside it close up
        a=Image.fromarray(((lev==L)*255).astype('uint8'))
        for f,seq in ((ImageFilter.MaxFilter,1),(ImageFilter.MinFilter,-1)): a=a.resize((W_,H_*2),Image.NEAREST).filter(f(kx)).resize((W_,H_),Image.NEAREST)
        c=(np.asarray(a)>127)&(m//16==L); ys,xs=np.where(lev==L)
        if not len(xs): continue
        cols=np.zeros(W_,int)                                                                  # the bay seen most often in each column; gaps take the nearest one
        for x in np.unique(xs): v=r[ys[xs==x],x,1]; cols[x]=np.bincount(v).argmax()
        have=np.where(cols>0)[0]; near=have[np.abs(np.arange(W_)[:,None]-have[None]).argmin(1)]; cols=cols[near]
        full[c]=L*16; bay[c]=np.broadcast_to(cols,(H_,W_))[c]
    Image.fromarray(np.dstack([m,bay,full])).save(D+n+'_id.png',optimize=True)                 # floor band, bay, floor again but only where there is a room
    soft=Image.fromarray(((full>0)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.3))
    d=Image.open(S+n+'_d.png').convert('L'); k=np.asarray(Image.open(S+n+'_k.webp').convert('RGB').resize(d.size,Image.BILINEAR))
    raw=np.asarray(d); big=np.asarray(d.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3.2)))              # near things carry a thin rim of what is behind them, so their edges never stretch
    Image.fromarray(np.dstack([big,raw,np.asarray(soft.resize(d.size,Image.BILINEAR))])).save(D+n+'_z.png',optimize=True)  # rim depth, true depth, soft rooms
    import base64,io
    b=io.BytesIO(); Image.open(S+n+'_m.png').convert('L').save(b,'PNG',optimize=True); MASK[n]='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
    for mood in ('dusk','night'):
        w=1536 if n=='hero' else 864
        for part,q in (('sky',95),('leaves',84)):
            im=Image.open(S+f'{n}_{mood}_{part}.webp'); ww=2048 if (part=='sky' and n=='hero') else w
            im=im.resize((ww,round(ww*im.height/im.width)),Image.LANCZOS)
            if part=='leaves':                                                                   # colour bled under the edges so no fringe shows
                a=np.asarray(im).astype(float); al=a[...,3:]/255; g=lambda x:np.asarray(Image.fromarray(np.clip(x,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(6))).astype(float)
                num=g(a[...,:3]*al); den=g(np.repeat(al*255,3,2))/255; fill=np.where(den>.004,num/np.maximum(den,.004),0); rgb=np.where(al>.35,a[...,:3],fill)
                im=Image.fromarray(np.dstack([rgb,a[...,3:]]).clip(0,255).astype('uint8'))
            im.save(D+f'{n}_{mood}_{part}.webp',quality=q,method=6,exact=True)
for n in ('suite','sea','twin','ground','pool'):                                                # close views: a wide soft depth, so railings stay straight while the camera moves
    Image.open(S+f'arrive_{n}_d.png').convert('L').resize((400,225),Image.BILINEAR).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(4)).save(D+f'arrive_{n}_d.png',optimize=True)
# calm-water ripples that tile: height from a spectrum, slopes in R and G, height in B, soft cloudy noise in A's place (a second file)
def tile(N,seed,kmin,kmax,p,wind,spread):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(N,1/N); kx,ky=np.meshgrid(f,f); k=np.hypot(kx,ky); k[0,0]=1; c=(kx*np.cos(wind)+ky*np.sin(wind))/k
    A=np.where((k>=kmin)&(k<=kmax),k**-p,0)*(spread+(1-spread)*c*c); z=A*np.exp(2j*np.pi*r.random((N,N)))
    h=np.real(np.fft.ifft2(z)); sx=np.real(np.fft.ifft2(1j*kx*z)); sy=np.real(np.fft.ifft2(1j*ky*z)); s=np.sqrt((sx**2+sy**2).mean()/2); return h/h.std(),sx/s,sy/s
h,sx,sy=tile(512,3,3,150,2.35,1.2,.25); c=tile(512,8,1,60,1.75,0,1.)[0]
e=lambda x,s:np.clip(127.5+x*s,0,255)
Image.fromarray(np.dstack([e(sx,40),e(sy,40),e(c,44)]).astype('uint8')).save(D+'ripple.webp',quality=92,method=6)

# the floor masks and the place of each floor go into the page's own code
import json,re
j=open(D+'../data.js').read()
for k,n in (('FOCUS','hero'),('FOCUS_PHONE','phone')): j=re.sub(r'const '+k+r' = .*?;\n',lambda m:'const '+k+' = '+open(S+n+'_focus.json').read().strip()+';\n',j)
j=re.sub(r'const MASKS = .*?;\n',lambda m:'const MASKS = '+json.dumps(MASK)+';\n',j); open(D+'../data.js','w').write(j)
