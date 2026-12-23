from common import *
PAD=400; H+=PAD; HZ+=PAD
rng=np.random.default_rng(11)
P=Puffs(W,H)
def tower(cx,base,w,h,n,depth=3,big=1.):
    for i in range(n):
        t=rng.random()**.8; u=rng.normal()*.42*(1-t*.62)
        r=(w*.17)*(1.15-t*.55)*rng.uniform(.7,1.2)*big
        P.grow(cx+u*w,base-t*h,rng.uniform(-40,40)-t*30,r,rng,depth)
# one great thunderhead on the right, a lower bank on the left, small ones between
tower(1720,HZ-40,820,640,30)
tower(2180,HZ-30,620,380,16)
tower(330,HZ-30,900,330,24)
tower(960,HZ-20,700,150,16,3,.7)
tower(1330,HZ-20,500,190,10,3,.8)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
# painterly warp
w1=fbm(W,H,24,19,4,rng)-.5; w2=fbm(W,H,24,19,4,rng)-.5
def warp(a,s=26,o=1): return map_coordinates(a,[yy+w1*s,xx+w2*s],order=o,mode='nearest')
n=np.stack([warp(P.n[...,i]) for i in range(3)],-1); a=warp(P.a)
z=P.z.copy(); z[z<-1e8]=-300; z=warp(z)
ao=np.clip((gf(z,28)-z)/70,-.5,1)            # creases
n=.42*n+.33*np.stack([gf(n[...,i],6) for i in range(3)],-1)+.25*np.stack([gf(n[...,i],26) for i in range(3)],-1)
n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-5
hgt=np.clip((HZ-yy)/640,0,1)
base_fade=1-ss(HZ-120,HZ+6,yy+w1*90)*.72
# high cirrus
ci=fbm(W,H,5,26,6,rng,.55); ca=xx/W
cirrus=ss(.52,.78,map_coordinates(ci,[np.clip(yy+xx*.16-140,0,H-1),xx],order=1,mode='nearest'))*ss(1100,420,yy)*(.35+.65*ss(0,420,yy))
wisp=ss(.5,.8,fbm(W,H,7,30,6,rng))*np.exp(-((yy-(HZ-150))/90)**2)
# stars
st=np.zeros((H,W),np.float32); m=3600
band=lambda x:1-np.abs(x)
sx=rng.integers(0,W,m); sy=(rng.random(m)**1.3*HZ).astype(int); st[sy,sx]=rng.random(m)**4*1.6+.25
stars=gf(st,.75)*4.2
for i in range(64):
    x,y=rng.integers(0,W),int(rng.random()**1.3*1000); s=rng.uniform(1.6,2.8); 
    sl=np.s_[max(0,y-22):y+22,max(0,x-22):x+22]; Y=yy[sl]-y; X=xx[sl]-x
    stars[sl]+=np.exp(-(X*X+Y*Y)/(2*s*s))*1.1+.45*np.exp(-np.abs(X)/6-Y*Y/1.2)+.45*np.exp(-np.abs(Y)/6-X*X/1.2)
d=(xx*.52+yy*1.0-1180)/1.13; mw=fbm(W,H,9,6,6,rng)
milky=np.exp(-(d/190)**2)*ss(.28,.75,mw); milky2=np.exp(-(d/75)**2)*ss(.3,.7,fbm(W,H,14,9,6,rng))
T={
'day':dict(sky=[(0,'#1450AE'),(.42,'#2878D4'),(.74,'#76BDF1'),(1,'#D8F1FB')],L=(.55,-.72,.42),
  ramp=[(0,'#5580C0'),(.28,'#7FA6DB'),(.46,'#A9C8EC'),(.6,'#D6E6F8'),(.74,'#FBFAF4'),(1,'#FFFFFF')],haze='#CFEAF8',sun=(2020,550),sc='#FFFBE8',cir='#FFFFFF'),
'sunset':dict(sky=[(0,'#2B2F7E'),(.3,'#6A4FA6'),(.56,'#D0709C'),(.78,'#FF9F7A'),(1,'#FFE3A1')],L=(-.62,.28,.5),
  ramp=[(0,'#43408C'),(.27,'#6F559F'),(.46,'#A8659A'),(.62,'#E98484'),(.78,'#FFB98A'),(1,'#FFEBC0')],haze='#FFC58F',sun=(1130,HZ-70),sc='#FFF3C9',cir='#FFB08A'),
'night':dict(sky=[(0,'#050A26'),(.35,'#0E1D52'),(.7,'#25418A'),(1,'#5E7FBE')],L=(-.5,-.6,.35),
  ramp=[(0,'#101A44'),(.3,'#1D2C63'),(.55,'#31478A'),(.75,'#5673B4'),(.9,'#93ADDC'),(1,'#CFE0F8')],haze='#3F5C9E',sun=(660,560),sc='#F4F6FF',cir='#5B77B8'),
}
np.save('out/w1.npy',w1)
import os,sys
from multiprocessing import get_context
def light(k):
    t=T[k]
    c=ramp(yy/HZ+w1*.05,t['sky']); sx_,sy_=t['sun']; ds=np.hypot(xx-sx_,yy-sy_); sc=hexc(t['sc'])
    if k=='night':
        dark=1-.0*yy; vis=ss(HZ,HZ-420,yy)
        c+=milky[...,None]*hexc('#5E7BD0')*.42*vis[...,None]+milky2[...,None]*hexc('#D7B8F0')*.34*vis[...,None]
        c+=(stars*vis*(1+milky))[...,None]*hexc('#EAF1FF')
        c+=np.exp(-ds/210)[...,None]*.42*hexc('#A9C2FF'); disc=ss(46,43,ds)
        cr=fbm(W,H,60,38,3,rng); c=c*(1-disc[...,None])+disc[...,None]*(sc*(.86+.2*cr[...,None]))
    else:
        g=(np.exp(-ds/120)*.8+np.exp(-ds/420)*.45)[...,None]; c=c*(1-g*.8)+sc*g*.95
        disc=ss(52,46,ds)[...,None]; c=c*(1-disc)+disc
    cl=hexc(t['cir']); f=(cirrus*(.55 if k!='night' else .25)+wisp*.35)[...,None]; c=c*(1-f)+cl*f
    L=np.array(t['L'],float); L/=np.linalg.norm(L)
    li=n@L
    if k=='sunset':  # light comes from the low sun: point at it
        vx=sx_-xx; vy=sy_-yy; q=np.sqrt(vx*vx+vy*vy+260**2); li=(n[...,0]*vx+n[...,1]*vy+n[...,2]*150)/q
        li=li*.8+.2*np.exp(-ds/500)
    v=(.37 if k=='day' else .45)+(.40 if k=='day' else .46)*li-.24*np.clip(ao,0,1)+.12*np.clip(-ao,0,1)+(.10*(hgt-.35) if k!='sunset' else .1*(.5-hgt))
    rim=np.clip(a-gf(a,5),0,1)*1.1
    cc=ramp(v+rim*.35,t['ramp'])
    hz=(1-hgt)**2.2*.62; hzc=hexc(t['haze']); cc=cc*(1-hz[...,None])+hzc*hz[...,None]
    al=(a*base_fade)[...,None]; c=c*(1-al)+cc*al
    # glow over the horizon, light bloom
    g=np.exp(-((yy-HZ)/85)**2)[...,None]*.5; c=c*(1-g)+hexc(t['haze'])*g
    b=np.clip(c-.8,0,1); c=c+np.stack([gf(b[...,i],24) for i in range(3)],-1)*(.12 if k=='day' else .4)
    p=kuwahara(np.clip(c,0,1).astype(np.float32),5); 
    if k=='night': p=np.maximum(p,c*(1-a[...,None]*base_fade[...,None]))
    p=p*.85+np.clip(c,0,1)*.15
    np.save(f'out/sky-{k}.npy',p.astype(np.float32)); save(p,f'sky-{k}',q=82)

if __name__=='__main__':
    with get_context('fork').Pool(3) as p: p.map(light,sys.argv[1:] or list(T))
