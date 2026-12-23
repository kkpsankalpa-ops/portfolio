import sys
from common import *
from PIL import ImageDraw
from multiprocessing import get_context
KS=('day','sunset','night'); which=sys.argv[1]
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
HAZE={'day':'#BFE3F5','sunset':'#FFB98C','night':'#39569A'}
GR={'day':[(0,'#153F3B'),(.25,'#1F6846'),(.5,'#3F9A4B'),(.75,'#8CCB55'),(1,'#E4F596')],
 'sunset':[(0,'#1F1B40'),(.25,'#43305A'),(.5,'#7D4C61'),(.75,'#D18158'),(1,'#FFDB8E')],
 'night':[(0,'#050B20'),(.25,'#0B1B3B'),(.5,'#153258'),(.75,'#2E5A86'),(1,'#83AED0')]}
def ridge(y0,amp,f,seed,oct=6):
    r=np.random.default_rng(seed); return y0-amp*fbm(W,3,f,1,oct,r,.48)[1]
def tint(rgb,h,amt): return rgb*(1-amt)+hexc(h)*amt
def fwd(k,f):  # run per time of day in parallel
    f(k)
if which=='far':
    rng=np.random.default_rng(3); w1=0
    rs=[(ridge(HZ+6,210,5,21),.72),(ridge(HZ+10,150,8,22),.5)]
    base={'day':'#2C6FA8','sunset':'#5A3C7E','night':'#101F4E'}
    n1=fbm(W,H,60,90,5,rng); persp=np.clip((yy-HZ)/(H-HZ),1e-3,1)
    # waves: noise sampled in perspective
    big=fbm(2400,1500,90,130,4,rng); v=np.log(persp*60+1)*330; u=(xx-1200)/(persp*3+.35)+5200
    wv=map_coordinates(big,[v,u],order=1,mode='mirror')-.5
    fine=map_coordinates(big,[v*2.3+400,u*1.7+300],order=1,mode='mirror')-.5
    def go(k):
        sky=np.load(f'out/sky-{k}.npy')[400:]; 
        src=np.clip(HZ-(yy-HZ)*1.5-6+wv*150*persp**.5,0,HZ-1); sx=np.clip(xx+fine*110*persp**.5,0,W-1)
        ref=np.stack([map_coordinates(gf(sky[...,i],(5,16)),[src,sx],order=1) for i in range(3)],-1)
        deep={'day':'#1468A8','sunset':'#5A3D86','night':'#0A1640'}[k]
        c=tint(ref,deep,.34); c=c*(1-persp[...,None]*.25)+hexc(deep)*persp[...,None]*.25
        c+=(np.clip(wv*2.2+fine,-.5,.5)*.16)[...,None]*hexc({'day':'#FFFFFF','sunset':'#FFD9A0','night':'#8FB0F0'}[k])
        sxp={'day':2020,'sunset':1130,'night':620}[k]
        col=np.exp(-((xx-sxp)/(60+persp*330))**2); gl=ss(.10,.22,fine+wv*.6+col*.13)*col
        c+=gl[...,None]*hexc({'day':'#FFFFFF','sunset':'#FFF0BE','night':'#DCE8FF'}[k])*{'day':.45,'sunset':.95,'night':.7}[k]
        c+=(np.exp(-((yy-HZ)/14)**2))[...,None]*.18
        a=(yy>=HZ).astype(np.float32)
        for r,h in rs:
            m=ss(0,1.6,yy-r)*(yy<HZ+3); sh=np.gradient(n1,axis=1)*26+np.gradient(r)[None]*.22
            mc=hexc(base[k])*(1+np.clip(sh,-.5,.5)[...,None]*.5); mc=tint(mc,HAZE[k],h); mc=tint(mc,HAZE[k],0)
            fade=np.exp(-(HZ-yy)/46)[...,None]*.5; mc=mc*(1-fade)+hexc(HAZE[k])*fade
            c=c*(1-m[...,None])+mc*m[...,None]; a=np.maximum(a,m)
        save(kuwahara(np.clip(c,0,1).astype(np.float32),3),f'far-{k}',a,82)
if which=='mid':
    rng=np.random.default_rng(8); P=Puffs(W,H)
    def top(x):
        l=HZ+70-250*np.exp(-((x-120)/430)**2)-70*np.exp(-((x-620)/160)**2)
        r=HZ+80-210*np.exp(-((x-2330)/380)**2)-90*np.exp(-((x-1850)/170)**2)
        return min(l,r)
    for i in range(1500):
        x=rng.choice([rng.uniform(-20,900),rng.uniform(1600,2420)]); t=top(x)
        if t>HZ+62: continue
        y=rng.uniform(t,HZ+80); rr=rng.uniform(10,21)
        P.grow(x,y,(y-t)*1.2+rng.uniform(0,10),rr,rng,1,kids=(8,),shrink=(.3,.55),up=.5)
    n=P.n/(np.linalg.norm(P.n,axis=-1,keepdims=True)+1e-5); a=P.a.copy(); a[HZ+72:]=0
    im=Image.new('RGBA',(W*2,H*2)); d=ImageDraw.Draw(im); win=Image.new('L',(W*2,H*2)); dw=ImageDraw.Draw(win)
    def house(x,y,w,h):
        x,y,w,h=[int(v*2) for v in (x,y,w,h)]
        d.rectangle([x,y-h,x+w,y],fill=(238,228,212,255)); d.rectangle([x+w*.62,y-h,x+w,y],fill=(196,182,180,255))
        d.polygon([(x-5,y-h),(x+w*.3,y-h*1.75),(x+w*.8,y-h*1.75),(x+w+5,y-h)],fill=(190,92,66,255))
        for q in (.14,.4,.72):
            b=[x+w*q,y-h*.7,x+w*(q+.13),y-h*.3]; d.rectangle(b,fill=(92,104,130,255)); dw.rectangle(b,fill=255)
    r2=np.random.default_rng(5)
    for i in range(30):
        x=r2.choice([r2.uniform(20,700),r2.uniform(1780,2360)]); t=top(x); y=r2.uniform(max(t+45,HZ+5),HZ+66)
        if t<HZ+20: house(x,y,r2.uniform(24,40),r2.uniform(13,20))
    # white stupa on the right headland
    cx,by=1850,int(top(1850))+16; g=lambda p:[(int(2*(cx+x)),int(2*(by+y))) for x,y in p]
    d.rectangle([*g([(-52,-8)])[0],*g([(52,8)])[0]],fill=(222,220,228,255)); d.pieslice([*g([(-43,-62)])[0],*g([(43,46)])[0]],180,360,fill=(250,248,244,255))
    d.pieslice([*g([(8,-60)])[0],*g([(43,44)])[0]],270,360,fill=(205,208,226,255))
    d.rectangle([*g([(-10,-74)])[0],*g([(10,-60)])[0]],fill=(236,234,236,255)); d.polygon(g([(-7,-74),(7,-74),(0,-116)]),fill=(244,214,130,255))
    obj=np.asarray(im.resize((W,H),Image.LANCZOS)).astype(np.float32)/255; wi=np.asarray(win.resize((W,H),Image.LANCZOS)).astype(np.float32)/255
    def go(k):
        L=np.array({'day':(.5,-.75,.4),'sunset':(0,-.45,.4),'night':(-.5,-.75,.35)}[k]); li=n@(L/np.linalg.norm(L))
        if k=='sunset': li=li*.7+.35*n[...,0]*np.sign(1130-xx)
        c=ramp(.36+.44*li,GR[k]); hz=np.clip((yy-(HZ-230))/300,0,1)*.34+.16; c=tint(c,HAZE[k],0)*(1-hz[...,None])+hexc(HAZE[k])*hz[...,None]
        tn={'day':(1,1,1),'sunset':(1,.68,.62),'night':(.24,.32,.6)}[k]; oa=obj[...,3:]; c=c*(1-oa)+obj[...,:3]*tn*oa
        al=np.maximum(a,obj[...,3])
        if k!='day':
            f=1 if k=='night' else .6; c=c*(1-wi[...,None]*f)+hexc('#FFE2A0')*wi[...,None]*f
            c+=(gf(wi,7)*2.2+gf(wi,20)*3)[...,None]*hexc('#FF9A3C')*f*.55
        save(kuwahara(np.clip(c,0,1).astype(np.float32),3),f'mid-{k}',al,82)
if which=='near':
    rng=np.random.default_rng(14); S=2
    crest=lambda x: 1150-34*np.exp(-((x-1200)/620)**2)+95*np.sin((x-300)/900)*0-120*np.exp(-((x-60)/330)**2)-150*np.exp(-((x-2340)/360)**2)
    cx=crest(xx); V=.50+.30*(fbm(W,H,9,14,5,rng)-.5)*2-.10*ss(0,300,yy-cx)+.22*np.exp(-(yy-cx)/26)*(yy>cx)
    # a worn path to the clearing
    pc=1200+130*np.sin((yy-1150)/120.)*((yy-1150)/350); pw=20+(yy-1150)*.42
    path=ss(1.25,.8,np.abs(xx-pc)/np.maximum(pw,1)+(fbm(W,H,60,60,3,rng)-.5)*.5)*ss(1205,1290,yy)
    A=ss(-1,2,yy-cx)
    im=Image.fromarray((np.clip(V,0,1)*255).astype(np.uint8)).resize((W*S,H*S)); al=Image.fromarray((A*255).astype(np.uint8)).resize((W*S,H*S)); fl=Image.new('RGBA',(W*S,H*S)); bk=Image.new('L',(W*S,H*S)); dk=ImageDraw.Draw(bk)
    d=ImageDraw.Draw(im); da=ImageDraw.Draw(al); df=ImageDraw.Draw(fl)
    n=60000; X=rng.uniform(0,W,n); Yk=np.sort(rng.random(n)**1.25)
    for i in range(n):
        x=X[i]; c0=crest(x); y=c0+2+Yk[i]*(H-c0); q=(y-1000)/500
        if path[min(H-1,int(y)),int(x)]>.45: continue
        h=(7+26*q**1.6)*rng.uniform(.6,1.4); b=rng.normal()*.35+.12; v=V[min(H-1,int(y)),int(x)]
        v=np.clip(v+rng.normal()*.13+(.1 if rng.random()<.2 else -.04),0,1); f=int(v*255); w=max(1,int(1+2.2*q))
        pts=[(x*S,y*S),((x+b*h*.35)*S,(y-h*.6)*S),((x+b*h)*S,(y-h)*S)]
        d.line(pts,fill=f,width=w*S//2+1); da.line(pts,fill=255,width=w*S//2+1)
    cols=[(255,255,255,255),(255,196,214,255),(255,226,120,255),(190,170,255,255)]
    for i in range(1500):
        x=rng.uniform(0,W); c0=crest(x); y=c0+20+rng.random()**.7*(H-c0); q=(y-1000)/500
        if abs(x-1200)<430 and y<1330 or path[min(H-1,int(y)),int(x)]>.2: continue
        if fbmask[int(min(H-1,y)),int(x)]<.5 if 'fbmask' in globals() else False: continue
        r=(1.5+4*q)*rng.uniform(.7,1.2)*S; col=cols[rng.choice(4,p=[.45,.25,.2,.1])]
        for t in range(5): 
            an=t*1.257+rng.random(); df.ellipse([x*S+np.cos(an)*r*.8-r*.6,y*S+np.sin(an)*r*.6-r*.5,x*S+np.cos(an)*r*.8+r*.6,y*S+np.sin(an)*r*.6+r*.5],fill=col)
        df.ellipse([x*S-r*.4,y*S-r*.35,x*S+r*.4,y*S+r*.35],fill=(255,190,70,255))
    # palms
    def palm(x,y,h,lean,sz):
        P0,P1,P2=(x,y),(x+lean*.2,y-h*.55),(x+lean,y-h); last=None
        for t in np.linspace(0,1,60):
            px=(1-t)**2*P0[0]+2*t*(1-t)*P1[0]+t*t*P2[0]; py=(1-t)**2*P0[1]+2*t*(1-t)*P1[1]+t*t*P2[1]; w=(15-7*t)*sz
            for off,vv in ((-w*.5,.12),(-w*.1,.24),(w*.25,.42)):
                bx=[(px+off)*S,(py-h*.012)*S,(px+off+w*.42)*S,(py+h*.012)*S]; d.rectangle(bx,fill=int(255*(vv+(.06 if int(t*30)%2 else 0)))); da.rectangle(bx,fill=255); dk.rectangle(bx,fill=255)
        for j,an in enumerate(np.concatenate([np.linspace(-3.45,.31,12)+rng.normal(size=12)*.13])):
            Lh=rng.uniform(165,225)*sz; pv=None
            for t in np.linspace(.02,1,44):
                qx=P2[0]+np.cos(an)*Lh*t; qy=P2[1]+np.sin(an)*Lh*t*.85+ (t**2.3)*Lh*(.30+.42*abs(np.cos(an))); 
                if pv:
                    tx,ty=qx-pv[0],qy-pv[1]; m=np.hypot(tx,ty)+1e-6; tx/=m; ty/=m; ll=44*sz*np.sin(np.pi*min(1,t*.92+.07))**.7
                    for sd in (-1,1):
                        ex=qx+(tx*.62-ty*sd*.55)*ll; ey=qy+(ty*.62+tx*sd*.55)*ll+ll*.34
                        vv=np.clip(.52-.34*(sd*np.sign(tx)>0)+.2*(an>-2.6 and an<-.5)+rng.normal()*.07,0.05,1)
                        ps=[(qx*S,qy*S),((qx*.45+ex*.55+tx*3)*S,(qy*.45+ey*.55-3)*S),(ex*S,ey*S)]
                        d.line(ps,fill=int(vv*255),width=int(3.4*sz*S*.7)+1); da.line(ps,fill=255,width=int(3.4*sz*S*.7)+1)
                    d.line([pv[0]*S,pv[1]*S,qx*S,qy*S],fill=190,width=int(3*sz*S*.6)+1)
                pv=(qx,qy)
    palm(330,crest(330)+16,430,90,1.05); palm(150,crest(150)+22,560,-50,1.3); palm(520,crest(520)+10,290,60,.72)
    # big shade tree on the right
    for (x0,y0,x1,y1,w) in [(2150,crest(2150)+30,2135,860,46),(2140,930,2010,770,24),(2140,900,2270,740,26),(2138,870,2120,690,24)]:
        for t in np.linspace(0,1,90):
            px=x0+(x1-x0)*t+8*np.sin(t*5); py=y0+(y1-y0)*t; ww=w*(1.25-.65*t)
            for off,vv in ((-.5,.10),(-.1,.2),(.22,.34)): bx=[(px+off*ww)*S,(py-5)*S,(px+(off+.35)*ww)*S,(py+5)*S]; d.rectangle(bx,fill=int(vv*255)); da.rectangle(bx,fill=255); dk.rectangle(bx,fill=255)
    V=np.asarray(im.resize((W,H),Image.LANCZOS)).astype(np.float32)/255; A=np.asarray(al.resize((W,H),Image.LANCZOS)).astype(np.float32)/255
    BK=np.asarray(bk.resize((W,H),Image.LANCZOS)).astype(np.float32)/255
    F=np.asarray(fl.resize((W,H),Image.LANCZOS)).astype(np.float32)/255
    P=Puffs(W,H)
    for i in range(46):
        an=rng.uniform(0,6.28); q=rng.random()**.5; x=2140+np.cos(an)*300*q; y=640+np.sin(an)*165*q-40*(1-q)
        P.grow(x,y,rng.uniform(-60,60)+60*(1-q),rng.uniform(52,86),rng,3,kids=(7,8,9),shrink=(.26,.46),up=.45)
    w1=fbm(W,H,110,70,3,rng)-.5; w2=fbm(W,H,110,70,3,rng)-.5; wp=lambda a:map_coordinates(a,[yy+w1*22,xx+w2*22],order=1)
    TN=np.stack([wp(P.n[...,i]) for i in range(3)],-1); TN/=np.linalg.norm(TN,axis=-1,keepdims=True)+1e-5; TA=wp(P.a); idm=wp(P.id)
    TA*=1-(fbm(W,H,240,150,2,rng)>.69)*.9
    dap=fbm(W,H,50,60,3,rng); shade=np.exp(-(((xx-2120)/420)**2+((yy-1190)/75)**2))*ss(.3,.55,dap)
    def go(k):
        L=np.array({'day':(.35,-.85,.35),'sunset':(-.85,-.1,.35),'night':(-.6,-.75,.3)}[k]); tl=TN@(L/np.linalg.norm(L))
        v=V-.26*shade; c=ramp(v,GR[k])
        bc=ramp(V*1.5,{'day':[(0,'#3A2A33'),(.5,'#80604F'),(1,'#D9B78E')],'sunset':[(0,'#251A38'),(.5,'#6B3F52'),(1,'#F0A070')],'night':[(0,'#070C22'),(.5,'#1C2C54'),(1,'#5B7CB0')]}[k]); c=c*(1-BK[...,None])+bc*BK[...,None]
        pcx={'day':'#F3E3B4','sunset':'#E59A72','night':'#31507E'}[k]; pm=path[...,None]*.9; c=c*(1-pm)+hexc(pcx)*(.8+.35*(v[...,None]-.4))*pm
        tn=np.array({'day':(1,1,1),'sunset':(1,.74,.62),'night':(.42,.54,.86)}[k]); f=F[...,3:]; c=c*(1-f)+F[...,:3]*tn*f
        t=ramp(.36+.42*tl+(idm-.5)*.14,GR[k]); ta=TA[...,None]; c=c*(1-ta)+t*ta; a=np.maximum(np.maximum(A,F[...,3]),TA)
        if k=='sunset': 
            rim=np.clip(a-np.roll(gf(a,3),3,1),0,1); c+=rim[...,None]*hexc('#FFC27A')*.8
        p=kuwahara(np.clip(c,0,1).astype(np.float32),2)*.6+np.clip(c,0,1)*.4
        save(p,f'near-{k}',a,82)
get_context('fork').Pool(3).map(go,KS)
