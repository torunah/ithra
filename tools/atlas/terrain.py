import numpy as np,sys
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt as edt,gaussian_filter as blur
W,H,H0=768,512,58;G=H-H0+70
yy,xx=np.mgrid[0:G,0:W].astype(float)
def hexc(s):return np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in s.split()],float)
def noise(seed,scale,oct=4,shape=(G,W),ys=1.0):
    r=np.random.default_rng(seed);out=np.zeros(shape);amp=1;tot=0
    for o in range(oct):
        s=max(2,scale/2**o);h,w=int(shape[0]/(s*ys))+3,int(shape[1]/s)+3
        im=Image.fromarray(r.random((h,w)).astype('f4')).resize((int(w*s),int(h*s*ys)+1),Image.BICUBIC)
        out+=np.asarray(im)[:shape[0],:shape[1]]*amp;tot+=amp;amp*=.5
    return out/tot
def ridged(seed,scale,oct=5):
    r=np.zeros((G,W));a=1;t=0
    for o in range(oct):r+=a*(1-abs(2*noise(seed+o*7,scale/2**o,1)-1))**2;t+=a;a*=.5
    return r/t
def mask(polys,holes=(),seed=1,warp=26):
    im=Image.new('L',(W,G));q=ImageDraw.Draw(im)
    for p in polys:q.polygon([tuple(a) for a in p],fill=255)
    for (cx,cy,rx,ry) in holes:q.ellipse((cx-rx,cy-ry,cx+rx,cy+ry),fill=0)
    a=np.asarray(im);dx=(noise(seed,70,4)-.5)*2*warp;dy=(noise(seed+9,70,4)-.5)*2*warp
    return a[np.clip(yy+dy,0,G-1).astype(int),np.clip(xx+dx,0,W-1).astype(int)]>0
def blob(cx,cy,rx,ry,p=2):return np.exp(-(((xx-cx)/rx)**2+((yy-cy)/ry)**2)**(p/2))
def spline(pts,n=40):
    P=np.array([pts[0]]+list(pts)+[pts[-1]],float);out=[]
    for i in range(1,len(P)-2):
        a,b,c,e=P[i-1:i+3]
        for t in np.linspace(0,1,n,False):out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-e)*t*t+(3*b-a-3*c+e)*t**3))
    return out+[P[-2]]
class Map:
    def __init__(s):
        s.img=np.zeros((H,W,3));s.depth=np.full((H,W),-1.);s.sprites=[]
    def sky(s,cols,seed,cloud,hills):
        c=hexc(cols);n=noise(seed,60,4,(H0+20,W),.35)
        for y in range(H0+20):
            t=np.clip(y/(H0)*(len(c)-1)+(n[y]-.5)*1.6,0,len(c)-1);s.img[y]=c[np.round(t).astype(int)]
        cl=hexc(cloud);m=noise(seed+3,70,5,(H0+20,W),.28)
        for k,th in enumerate((.56,.61,.66)):s.img[:H0+20][m>th]=cl[k]
        r=np.random.default_rng(seed)
        for k,col in enumerate(hexc(hills)):
            h=noise(seed+20+k,60,5,(1,W))[0];t=H0-(h-.3)*(34-10*k)
            for x in range(W):s.img[int(min(H0,t[x])):H0+20,x]=col
    def terrain(s,z,col,water,wcol):
        ymin=np.full(W,H);X=np.arange(W)
        for g in range(G-1,-1,-1):
            zz=np.where(water[g],0,z[g]);y=np.round(H0+g-zz).astype(int);y=np.maximum(y,0)
            c=np.where(water[g][:,None],wcol[g],col[g]);n=ymin-y
            m=n.max()
            for j in range(max(0,m)):
                k=(j<n);yy_=y+j;s.img[yy_[k],X[k]]=c[k]*(1 if j<2 else .9 if j%5 else .78);s.depth[yy_[k],X[k]]=g
            ymin=np.minimum(ymin,y)
        d=s.depth;e=np.zeros((H,W),bool);e[1:]|=(d[1:]-d[:-1]>9)&(d[1:]>=0)&(d[:-1]>=0);s.img[e]*=.55
    def put(s,spr,x,g,z=0,tol=4):s.sprites.append((g,x,z,spr,tol))
    def finish(s,colors=110):
        for g,x,z,spr,tol in sorted(s.sprites,key=lambda t:t[0]):
            h,w=spr.shape[:2];x0=int(round(x-w/2));y0=int(round(H0+g-z))-h+1
            for j in range(h):
                y=y0+j
                if not 0<=y<H:continue
                for i in range(w):
                    X=x0+i
                    if 0<=X<W and spr[j,i,3]>0 and s.depth[y,X]<=g+tol:s.img[y,X]=spr[j,i,:3]
        im=Image.fromarray(np.clip(s.img,0,255).astype('u1'))
        return im.quantize(colors,Image.MEDIANCUT,dither=0)
# sprites
def canvas(w,h):
    im=Image.new('RGBA',(w,h));return im,ImageDraw.Draw(im)
def rgb(h,a=255):return tuple(int(h[i:i+2],16) for i in (0,2,4))+(a,)
def outline(im,c='14131f'):
    a=np.asarray(im).copy();p=np.pad(a,((1,1),(1,1),(0,0)));m=p[...,3]>0
    o=np.zeros_like(m);o[1:]|=m[:-1];o[:-1]|=m[1:];o[:,1:]|=m[:,:-1];o[:,:-1]|=m[:,1:]
    p[o&~m]=rgb(c);return p
def conifer(r,pal):
    h=r.integers(11,17);w=7 if h<14 else 9;im,q=canvas(w,h);c=w//2;d,m,l=[rgb(x) for x in pal]
    q.line((c,h-2,c,h-1),fill=rgb('3c2a26'))
    tier=0
    for y in range(h-2):
        f=(y%4)/4;hw=int((y/(h-2))*c*.8+f*1.6)
        for x in range(c-hw,c+hw+1):
            if 0<=x<w:im.putpixel((x,y),l if x<c-hw/3 and y%4!=3 else d if x>c+hw/4 or y%4==3 else m)
    return outline(im)
def tree(r,pal,fruit=None,s=None):
    s=s or r.integers(8,12);im,q=canvas(s+2,s+3);d,m,l=[rgb(x) for x in pal];c=(s+2)//2
    q.rectangle((c-1,s-2,c,s+2),fill=rgb('4a3028'))
    for (cx,cy,rad) in ((c,s*.42,s*.40),(c-s*.22,s*.55,s*.3),(c+s*.22,s*.55,s*.3)):
        q.ellipse((cx-rad,cy-rad,cx+rad,cy+rad),fill=m)
    a=np.asarray(im).copy();gy,gx=np.mgrid[0:a.shape[0],0:a.shape[1]];leaf=(a[...,:3]==m[:3]).all(-1)&(a[...,3]>0)
    k=(gx-c)+(gy-s*.45)*1.1+r.normal(0,.9,leaf.shape)
    a[leaf&(k>s*.18)]=d;a[leaf&(k<-s*.22)]=l
    if fruit:
        f=np.argwhere(leaf)
        for y,x in f[r.choice(len(f),max(3,s//3),False)]:a[y,x]=rgb(fruit)
    return outline(Image.fromarray(a))
def house(roof,wall='d9c7a4',w=13,h=9,lit=True):
    im,q=canvas(w,h+6);R=rgb(roof);D=tuple(int(v*.66) for v in R[:3])+(255,);Wc=rgb(wall);S_=tuple(int(v*.72) for v in Wc[:3])+(255,)
    q.rectangle((1,6,w//2,h+5),fill=Wc);q.rectangle((w//2,6,w-2,h+5),fill=S_)
    q.polygon((0,7,w//4,0,w//2+1,7),fill=R);q.polygon((w//4,0,w-3,0,w-1,7,w//2,7),fill=D);q.line((w//4,0,w-3,0),fill=tuple(min(255,int(v*1.35)) for v in R[:3])+(255,))
    q.rectangle((2,h+2,3,h+5),fill=rgb('4a3028'))
    if lit:q.point([(w//2+2,h+1),(w//2+3,h+1),(w-4,h+1)],fill=rgb('ffd873'))
    return outline(im)
def tower(w,h,wall,roof,peak=10,lit=2,flat=False):
    im,q=canvas(w+4,h+peak);Wc=rgb(wall);S_=tuple(int(v*.68) for v in Wc[:3])+(255,);L=tuple(min(255,int(v*1.15)) for v in Wc[:3])+(255,)
    q.rectangle((2,peak,w+1,h+peak-1),fill=Wc);q.rectangle((2+w*.62,peak,w+1,h+peak-1),fill=S_);q.line((3,peak,3,h+peak),fill=L)
    for y in range(peak+3,h+peak,4):q.line((3+(y%3),y,5+(y%3),y),fill=S_)
    R=rgb(roof);D=tuple(int(v*.64) for v in R[:3])+(255,)
    if flat:
        for x in range(1,w+3,3):q.rectangle((x,peak-3,x+1,peak),fill=Wc)
        q.rectangle((1,peak-1,w+2,peak+1),fill=L)
    else:
        q.polygon((1,peak,(w+3)//2,0,w+2,peak),fill=R);q.polygon(((w+3)//2,0,w+2,peak,(w+3)//2+1,peak),fill=D)
    for i in range(lit):q.rectangle((w//2+1,peak+4+i*7,w//2+2,peak+6+i*7),fill=rgb('ffd873'))
    return outline(im)
def ship(sail='efe3c8',wreck=False,big=False):
    im,q=canvas(30,30);B=rgb('6b412f');D=rgb('43281f');L=rgb('9a6644')
    if wreck:
        q.polygon((5,29,3,18,8,21,20,22,27,15,24,29),fill=D);q.line((4,19,22,22),fill=L);q.line((6,24,23,25),fill=B)
        q.line((13,22,11,2),fill=L,width=2);q.line((6,8,18,6),fill=B);q.line((20,22,23,8),fill=L);q.polygon((8,9,17,7,15,13,12,12,10,16),fill=rgb('8f9a94'));q.point([(9,25),(13,26),(18,25)],fill=rgb('1a1420'))
    else:
        q.polygon((3,21,27,20,24,27,7,27),fill=B);q.line((3,21,27,20),fill=L);q.line((8,27,24,27),fill=D)
        q.line((10,4,10,21),fill=D);q.line((18,1,18,21),fill=D)
        S1=rgb(sail);S2=tuple(int(v*.78) for v in S1[:3])+(255,)
        q.polygon((6,6,13,6,14,17,6,18),fill=S1);q.polygon((12,3,23,3,25,17,14,18),fill=S1);q.polygon((20,3,23,3,25,17,21,17),fill=S2);q.line((18,1,23,1),fill=rgb('d6453d'))
    return outline(im)
def lerp(a,b,t):return a*(1-t[...,None])+b*t[...,None]
def shade(z):
    dx=np.gradient(z,axis=1);dy=np.gradient(z,axis=0);n=np.sqrt(dx*dx+dy*dy+1.4)
    return np.clip((.75+.72*dx-.14*dy)/n,0,1),np.hypot(dx,dy)
def tone(ramp,l,seed,j=.8):
    r=hexc(ramp);t=l*(len(r)-1)+(noise(seed,5,2)-.5)*j*2;return r[np.clip(np.round(t),0,len(r)-1).astype(int)]
def ocean(land,ramp,foam,seed):
    d=edt(~land);r=hexc(ramp);n=noise(seed,46,4,ys=.4);t=np.clip(d/16+(n-.5)*2.4,0,len(r)-1);c=r[np.round(t).astype(int)]
    w=noise(seed+4,13,2,ys=.2);c[(w>.71)&(d>8)]*=1.22;c[(w<.27)&(d>8)]*=.88
    f=hexc(foam);e=noise(seed+5,9,2);c[(d<2.2+e*2.6)]=f[0];c[(d>5+e*3)&(d<6.4+e*3)&(e>.44)]=f[1];return c
def road(pts,z,col,ramp='6e5136 d8b679 efd59a',w=2.6):
    im=Image.new('L',(W,G));q=ImageDraw.Draw(im)
    P=spline(pts);r=noise(99,24,2)
    P=[(x+(r[int(np.clip(y,0,G-1)),int(np.clip(x,0,W-1))]-.5)*16,y) for x,y in P];q.line([tuple(p) for p in P],fill=255,width=2)
    d=edt(np.asarray(im)==0);sm=blur(z,7);k=np.clip(1.6-d/8,0,1);z[:]=z*(1-k)+sm*k
    c=hexc(ramp);col[d<w+1.2]=c[0];col[d<w]=c[1];col[d<w-1.5]=c[2]
    return d
def clear(d,spots):
    for x,g,rx in spots:d=np.minimum(d,np.maximum(0,(np.hypot(xx-x,(yy-g)*1.5)-rx))+3)
    return d
def scatter(m,fn,dens,gap,r,z,ok,rd=None):
    n=0;used=np.zeros((G,W),bool);pts=r.integers((0,0),(G,W),(int(dens),2))
    for g,x in pts:
        if not ok[g,x] or used[g,x] or r.random()>m[g,x] or (rd is not None and rd[g,x]<6):continue
        a=gap;used[max(0,g-a//2):g+a//2+1,max(0,x-a):x+a+1]=True;M.put(fn(),x,g,z[g,x])
