import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, uniform_filter as uf, map_coordinates
W,H=2400,1500; HZ=930
def hexc(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],float)/255
def ramp(t,stops):
    t=np.clip(t,0,1); xs=[s[0] for s in stops]; cs=np.array([hexc(s[1]) for s in stops])
    return np.stack([np.interp(t,xs,cs[:,k]) for k in range(3)],-1).astype(np.float32)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def noise(w,h,fx,fy,rng):
    g=rng.random((fy+3,fx+3)).astype(np.float32)
    return np.asarray(Image.fromarray(g).resize((w,h),Image.BICUBIC,box=(1,1,fx+1,fy+1)))
def fbm(w,h,fx,fy,oct,rng,gain=.5):
    o=np.zeros((h,w),np.float32);a=1;s=0
    for i in range(oct):
        o+=a*noise(w,h,min(fx*2**i,w),min(fy*2**i,h),rng);s+=a;a*=gain
    return o/s
def kuwahara(img,r,alpha=None):
    "painterly smoothing; keeps edges"
    k=(r+1)|1
    lum=img[...,:3].mean(-1)
    out=np.zeros_like(img); bv=np.full(lum.shape,9.,np.float32)
    for oy in (-1,1):
        for ox in (-1,1):
            o=(oy*(k//2),ox*(k//2)); 
            m=uf(lum,k,origin=o); v=uf(lum*lum,k,origin=o)-m*m
            c=np.stack([uf(img[...,i],k,origin=o) for i in range(img.shape[-1])],-1)
            b=v<bv; out[b]=c[b]; bv[b]=v[b]
    return out
def save(rgb,name,alpha=None,q=84):
    a=np.clip(rgb,0,1)
    if alpha is not None:
        a=np.concatenate([a,np.clip(alpha,0,1)[...,None]],-1)
    Image.fromarray((a*255+.5).astype(np.uint8)).save(f'out/{name}.webp',quality=q,method=4,alpha_quality=85)
class Puffs:
    "depth-buffered spheres with multi-scale normals: cumulus and foliage"
    def __init__(s,w,h):
        s.w,s.h=w,h; s.z=np.full((h,w),-1e9,np.float32); s.n=np.zeros((h,w,3),np.float32); s.a=np.zeros((h,w),np.float32); s.id=np.zeros((h,w),np.float32)
    def stamp(s,x,y,z,r,pn,mix,idv=0):
        x0,x1=max(0,int(x-r-1)),min(s.w,int(x+r+2)); y0,y1=max(0,int(y-r-1)),min(s.h,int(y+r+2))
        if x0>=x1 or y0>=y1: return
        yy,xx=np.mgrid[y0:y1,x0:x1].astype(np.float32); dx=(xx-x)/r; dy=(yy-y)/r; d2=dx*dx+dy*dy
        m=d2<1; nz=np.sqrt(np.clip(1-d2,0,1)); Z=z+nz*r
        sl=np.s_[y0:y1,x0:x1]
        s.a[sl]=np.maximum(s.a[sl],np.clip((1-np.sqrt(d2))*r/1.6,0,1))
        b=m&(Z>s.z[sl]); s.z[sl][b]=Z[b]
        n=np.stack([dx,dy,nz],-1)*mix+pn*(1-mix); s.n[sl][b]=n[b]; s.id[sl][b]=idv
    def grow(s,x,y,z,r,rng,depth,pn=None,mix=1.,kids=(7,8,7),shrink=(.36,.58),up=.35,idv=None):
        if idv is None: idv=rng.random()
        pn=np.zeros(3,np.float32) if pn is None else pn
        s.stamp(x,y,z,r,pn,mix,idv)
        if depth==0 or r<3: return
        for _ in range(kids[min(depth,len(kids))-1]):
            v=rng.normal(size=3); v[1]-=up; v[2]=abs(v[2])*.8; v/=np.linalg.norm(v)
            rr=r*rng.uniform(*shrink)
            s.grow(x+v[0]*r*.86,y+v[1]*r*.86,z+v[2]*r*.86,rr,rng,depth-1,(pn*(1-mix)+v*mix).astype(np.float32),.5,kids,shrink,up,rng.random())
