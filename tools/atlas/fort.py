"""Draws Larkhold for dist/art: four backdrops, four foregrounds and one sheet per building.

Each sheet holds seven frames side by side: ruin, first building site, level 1,
second site, level 2, third site and level 3. Needs Python with pillow.
Run from the repository root: python3 tools/atlas/fort.py
It also prints the boxes that dist/data/fort.js uses to place each building.
"""
import random,math
from pathlib import Path
from PIL import Image,ImageDraw
W,H=360,160
LEVEL=3 # level being drawn when a building is finished
INK=(24,20,32)
def c(h):return tuple(int(h[i:i+2],16) for i in (1,3,5))
def mix(a,b,t):return tuple(round(x+(y-x)*t) for x,y in zip(a,b))
class L:
    def __init__(s,seed=1):s.im=Image.new('RGBA',(W,H));s.p=s.im.load();s.r=random.Random(seed)
    def put(s,x,y,k,a=255):
        x,y=int(x),int(y)
        if 0<=x<W and 0<=y<H:s.p[x,y]=(*k,a)
    def rect(s,x,y,w,h,k):
        for j in range(int(h)):
            for i in range(int(w)):s.put(x+i,y+j,k)
    def line(s,x0,y0,x1,y1,k,w=1):
        n=int(max(abs(x1-x0),abs(y1-y0),1))
        for i in range(n+1):s.rect(round(x0+(x1-x0)*i/n),round(y0+(y1-y0)*i/n),w,w,k)
    def outline(s):
        q=s.im.copy().load()
        for y in range(H):
            for x in range(W):
                if q[x,y][3]==0 and any(0<=x+a<W and 0<=y+b<H and q[x+a,y+b][3]>0 for a,b in((1,0),(-1,0),(0,1),(0,-1))):s.p[x,y]=(*INK,255)
# materials: light, mid, dark, line
STONE=[c(x) for x in('#b4aeb0','#8f8a94','#6d6878','#4c4858')]
PLAST=[c(x) for x in('#ecd8ac','#d6ba88','#ab8a66','#6c4c3c')]
WOOD=[c(x) for x in('#b8804c','#94602f','#6c4428','#452a20')]
ROOF=dict(blue=[c(x) for x in('#6c8cb8','#4c6a98','#364c78','#263458')],red=[c(x) for x in('#d8664c','#b04838','#80322f','#562428')],

 thatch=[c(x) for x in('#e0c070','#c09a4c','#8c6a38','#5c4428')],green=[c(x) for x in('#6ca070','#4c8058','#346048','#244438')],brown=[c(x) for x in('#b88450','#946238','#6c442c','#482c24')])
GLOW,HOT=c('#ffd870'),c('#fff4c0')
def wall(l,x,y,w,h,m):
    for j in range(h):
        for i in range(w):
            f=i/w;k=m[0] if f<.12 else m[1] if f<.72 else m[2]
            if m is STONE:
                row=j//4
                if j%4==3 or (i+(row%2)*4)%8==7:k=mix(k,m[3],.55)
                elif l.r.random()<.07:k=m[0]
                elif l.r.random()<.07:k=m[2]
            elif m is WOOD:
                if i%4==3:k=m[3] if f>.6 else m[2]
                elif l.r.random()<.05:k=m[2]
            elif l.r.random()<.05:k=mix(k,m[2],.4)
            l.put(x+i,y+j,k)
def timbers(l,x,y,w,h):
    d,b=WOOD[2],WOOD[1]
    for i in(0,w//2-1,w-2):l.rect(x+i,y,2,h,d)
    l.rect(x,y,w,2,d);l.rect(x,y+h-2,w,2,d)
    for a in(2,w//2+1):
        for i in range(min(h-4,w//2-4)):l.put(x+a+i,y+h-3-i,b);l.put(x+a+i+1,y+h-3-i,d)
def roof(l,x,y,w,h,m,over=3,inset=.18):
    "Side-on roof: a trapezoid with staggered shingles. y is the eaves."
    for j in range(h):
        t=j/h;ins=round((w*inset)*t)-over
        a,b=x+ins,x+w-ins
        for i in range(a,b):
            f=(i-a)/(b-a);k=m[0] if f<.1 else m[1] if f<.75 else m[2]
            if j%3==0:k=mix(k,m[3],.5)
            elif (i+(j//3)*2)%5==0:k=mix(k,m[3],.35)
            elif l.r.random()<.06:k=m[0]
            if j<2:k=m[3]
            if j>=h-2:k=mix(m[0],HOT,.15)
            l.put(i,y-1-j,k)
def gable(l,x,y,w,h,m,face,over=2):
    "Front-facing gable with a coloured edge."
    cx=x+w/2-.5
    for j in range(h):
        half=(w/2+over)*(1-j/h)
        for i in range(math.ceil(cx-half),math.floor(cx+half)+1):
            e=half-abs(i-cx);k=(m[0] if i<cx else m[2]) if e<3 else face[1] if i<cx+w*.2 else face[2]
            if e<1:k=m[3]
            l.put(i,y-1-j,k)
def door(l,x,y,w,h,arch=True):
    for j in range(h):
        for i in range(w):
            if arch and j<w//2 and (i-w/2+.5)**2+(j-w/2+.5)**2>(w/2)**2:continue
            l.put(x+i,y-h+j,WOOD[3] if i%3==2 else WOOD[2])
    l.put(x+w-3,y-h//2,GLOW)
def window(l,x,y,w,h,lit,arch=False):
    l.rect(x-1,y-1,w+2,h+2,WOOD[3])
    for j in range(h):
        for i in range(w):l.put(x+i,y+j,(HOT if j<h*.4 and i<w*.6 else GLOW if j<h*.75 else c('#f0a048')) if lit else c('#2c3048'))
    if w>2:l.rect(x+w//2,y,1,h,WOOD[3])
    if arch:l.put(x-1,y-1,STONE[1]);l.put(x+w,y-1,STONE[1])
    if lit:l.rect(x-1,y+h+1,w+2,1,mix(STONE[0],GLOW,.4))
def banner(l,x,y,k,h=12):
    a,b=c(k),mix(c(k),INK,.35)
    l.rect(x-1,y,8,1,WOOD[2])
    for j in range(h):
        for i in range(6):
            if j>h-3 and 1<i<4 and j>=h-2+(i%2==0)*0:continue
            l.put(x+i,y+1+j,a if i<4 else b)
    l.rect(x+2,y+4,2,4,GLOW);l.put(x+1,y+5,GLOW);l.put(x+4,y+5,GLOW)
def merlons(l,x,y,w,m=STONE):
    for i in range(0,w,6):l.rect(x+i,y-3,min(4,w-i),3,m[0] if i<w*.6 else m[1])
def chimney(l,x,y,h):
    wall(l,x,y,6,h,STONE);l.rect(x-1,y,8,2,STONE[2])
def scaffold(l,x,y,w,h):
    for i in range(0,w+1,max(9,w//3)):l.rect(x+i,y-h,1,h,WOOD[0])
    for j in range(8,h,10):l.rect(x-2,y-j,w+5,2,WOOD[1]);l.rect(x-2,y-j+1,w+5,1,WOOD[3])
    l.line(x,y,x+min(w,h)-1,y-min(w,h)+1,WOOD[0])
def rafters(l,x,y,w,h,inset=.18):
    ins=round(w*inset);top=y-h
    l.rect(x+ins,top,w-2*ins,2,WOOD[0]);l.rect(x-2,y-2,w+4,2,WOOD[1])
    n=max(4,w//8)
    for k in range(n+1):
        a=x+(w-2)*k/n;b=x+ins+(w-2*ins-2)*k/n;l.line(a,y-2,b,top,WOOD[1] if k%2 else WOOD[0],2 if k in(0,n) else 1)
# --- buildings: x, ground line, stage 0 ruin / 1 building / 2 finished
def paint(name):return ROOF['thatch' if LEVEL==1 else name]
def hall(l,x,g,s):
    w,h=84,30
    wall(l,x,g-h,w,h,STONE);l.rect(x,g-3,w,3,STONE[2])
    for i in(0,20,60,80):l.rect(x+i,g-h,4,h,STONE[0] if i<60 else STONE[1]);l.rect(x+i+3,g-h,1,h,STONE[3])
    for i in(8,14,67,73):window(l,x+i,g-h+8,3,12,s==2 and LEVEL>1,True)
    if s==2:
        roof(l,x,g-h,w,26,paint('blue'),4,.14)
    if s==2 and LEVEL==3:
        l.rect(x+37,g-h-36,10,12,PLAST[1]);l.rect(x+44,g-h-36,3,12,PLAST[2]);window(l,x+40,g-h-33,4,6,True)
        gable(l,x+36,g-h-36,12,9,ROOF['blue'],ROOF['blue']);l.rect(x+41,g-h-50,1,6,WOOD[2])
    elif s==1:rafters(l,x,g-h,w,26,.14)
    wall(l,x+26,g-h-2,32,h+2,STONE)
    if s==2:gable(l,x+26,g-h-2,32,20,paint('blue'),STONE,3);window(l,x+39,g-h-10,6,5,LEVEL>1)
    elif s==1:gable(l,x+26,g-h-2,32,16,[WOOD[0],WOOD[1],WOOD[2],WOOD[3]],STONE,2)
    l.rect(x+34,g-20,16,20,STONE[3]);door(l,x+35,g,14,19)
    if s==2 and LEVEL==3:
        banner(l,x+27,g-26,'#b8383c');banner(l,x+51,g-26,'#b8383c');l.rect(x+31,g-1,22,2,STONE[0]);l.rect(x+29,g+1,26,2,STONE[1])
    if s==1:scaffold(l,x+59,g,26,h+6)
def tower(l,x,g,s):
    w,h=26,(44,52,60)[LEVEL-1] if s==2 else 46
    wall(l,x,g-h,w,h,STONE);l.rect(x-1,g-5,w+2,5,STONE[2])
    door(l,x+9,g,8,12);window(l,x+11,g-29,3,7,s==2 and LEVEL>1,True)
    if s==2:
        if LEVEL>1:window(l,x+11,g-47,3,7,True,True)
        wall(l,x-3,g-h-6,w+6,8,STONE);l.rect(x-3,g-h+1,w+6,1,STONE[3]);merlons(l,x-3,g-h-6,w+6)
    if s==2 and LEVEL==3:
        for i in(2,21):l.rect(x+i,g-h-20,2,14,WOOD[1])
        gable(l,x-1,g-h-19,28,14,ROOF['red'],ROOF['red'],2)
        for j in range(7):
            for i in range(-3+j//2,4-j//2):l.put(x+12+i,g-h-9-j,HOT if abs(i)<2 and j<4 else GLOW if j<5 else c('#f08838'))
        l.rect(x+8,g-h-9,10,2,WOOD[3]);banner(l,x+16,g-55,'#3c68a8',13)
    if s==1:scaffold(l,x-4,g,33,h+6);l.rect(x+w-2,g-h-16,2,16,WOOD[1]);l.line(x+w-2,g-h-16,x+4,g-h-13,WOOD[0],2);l.rect(x+5,g-h-12,1,9,PLAST[1]);l.rect(x+2,g-h-3,7,4,STONE[0])
def workshop(l,x,g,s):
    w,h=52,22
    wall(l,x,g-h,w,h,PLAST if s else STONE)
    if s:timbers(l,x,g-h,w,h)
    if s==2:roof(l,x,g-h,w,19,paint('brown'),4,.12)
    if s==2 and LEVEL>1:chimney(l,x+38,g-h-28,20)
    if s==1:rafters(l,x,g-h,w,19,.12)
    l.rect(x+22,g-17,24,17,WOOD[3]);l.rect(x+23,g-16,22,16,c('#33232c'))
    if s==2 and LEVEL>1:
        for j in range(9):
            for i in range(10):l.put(x+33+i,g-9+j,HOT if 2<i<7 and j>3 else c('#ff9c38') if j>1 else c('#a84c30'))
        l.rect(x+25,g-5,6,2,STONE[1]);l.rect(x+27,g-3,2,3,STONE[2])
    if s==2 and LEVEL==3:banner(l,x+16,g-h+2,'#c87a2c',11);l.rect(x-1,g-4,5,4,WOOD[1]);l.rect(x-1,g-4,5,1,WOOD[0])
    window(l,x+7,g-15,7,6,s==2 and LEVEL>1)
def kitchen(l,x,g,s):
    w,h=36,20
    wall(l,x,g-h,w,h,PLAST if s else STONE)
    if s:timbers(l,x,g-h,w,h)
    if s==2:roof(l,x,g-h,w,18,paint('red'),3,.16)
    if s==2 and LEVEL==3:chimney(l,x+5,g-h-25,18)
    if s==1:rafters(l,x,g-h,w,18,.16)
    door(l,x+13,g,8,13);window(l,x+25,g-14,6,6,s==2 and LEVEL>1)
    if s==2 and LEVEL==3:l.rect(x+24,g-6,8,2,WOOD[1]);[l.put(x+24+i,g-7,c(('#e85858','#ffd45c','#78b858')[i%3])) for i in range(8)]
def barracks(l,x,g,s):
    w,h=58,30
    wall(l,x,g-16,w,16,STONE)
    if s:wall(l,x-1,g-h,w+2,15,PLAST);timbers(l,x-1,g-h,w+2,15)
    else:wall(l,x,g-h,w,15,STONE)
    if s==2:
        roof(l,x-1,g-h,w+2,20,paint('green'),4,.12)
    if s==2 and LEVEL==3:
        for i in(12,38):wall(l,x+i,g-h-12,9,9,PLAST);window(l,x+i+3,g-h-10,3,5,True);gable(l,x+i,g-h-12,9,7,ROOF['green'],PLAST,2)
    if s==1:rafters(l,x-1,g-h,w+2,20,.12)
    for i in(5,49):window(l,x+i,g-26,5,6,s==2 and LEVEL>1)
    for i in(8,44):window(l,x+i,g-12,5,5,s==2 and LEVEL>1)
    door(l,x+23,g,12,14)
    if s==2 and LEVEL==3:
        for j in range(8):
            for i in range(-4+max(0,j-3),5-max(0,j-3)):l.put(x+29+i,g-25+j,c('#b8383c') if i<0 else c('#e8b850'))
    if s==1:scaffold(l,x+38,g,22,h+4)
def store(l,x,g,s):
    w,h=42,24
    wall(l,x,g-h,w,h,WOOD if s else STONE);l.rect(x,g-4,w,4,STONE[2])
    if s==2:gable(l,x,g-h,w,24,paint('brown'),WOOD,4)
    if s==2 and LEVEL==3:window(l,x+18,g-h-10,6,6,True);l.rect(x+19,g-h-17,14,2,WOOD[0]);l.rect(x+31,g-h-15,1,9,PLAST[1]);l.rect(x+28,g-h-6,7,6,WOOD[0]);l.rect(x+28,g-h-4,7,1,WOOD[3])
    if s==1:
        for a in(0,w-2):l.line(x+a,g-h-1,x+w/2-1,g-h-22,WOOD[0],2)
        l.rect(x+8,g-h-9,w-16,2,WOOD[1]);l.rect(x+w//2-1,g-h-20,2,19,WOOD[1])
    l.rect(x+9,g-18,24,18,WOOD[3])
    for a in(10,22):
        wall(l,x+a,g-17,10,17,WOOD);l.line(x+a,g-1,x+a+9,g-16,WOOD[0])
def curtain(l,g,s,a,b,h=24):
    wall(l,a,g-h,b-a,h,STONE);l.rect(a,g-h,b-a,2,STONE[0]);merlons(l,a,g-h,b-a)
def ruin(l,g,prof,seed):
    "Keep what lies under a jagged line, then age it."
    r=random.Random(seed);xs=[x for x in range(W) if any(l.p[x,y][3] for y in range(H))]
    a,b=min(xs),max(xs);cut={};v=0
    for x in range(a,b+1):
        t=(x-a)/(b-a);i=t*(len(prof)-1);k=int(i);base=prof[k]+(prof[min(k+1,len(prof)-1)]-prof[k])*(i-k)
        if (x-a)%4==0:v=r.choice((-3,-1,0,2,3))
        cut[x]=g-max(2,round((base+v)/4)*4+r.choice((0,0,1)))
    for x in range(a,b+1):
        for y in range(H):
            q=l.p[x,y]
            if not q[3]:continue
            if y<cut[x]:l.p[x,y]=(0,0,0,0);continue
            k=mix(q[:3],c('#5a5a6c'),.32)
            if y<cut[x]+2 and r.random()<.65:k=c('#7c9860') if r.random()<.6 else c('#587848')
            elif r.random()<.05:k=c('#587848')
            l.p[x,y]=(*k,255)
    for x in range(a+2,b,7):   # ivy
        if r.random()<.55:
            for j in range(r.randint(3,10)):
                if l.p[min(W-1,x),min(H-1,cut[x]+j)][3]:l.put(x+r.choice((0,0,1)),cut[x]+j,c('#486c40') if j%2 else c('#6c9450'))
def rubble(l,x,g,n,spread,seed):
    r=random.Random(seed)
    for _ in range(n):
        a,w=x+r.randint(0,spread),r.randint(3,6);h=r.randint(2,4);y=g+r.randint(-1,4)
        l.rect(a,y-h,w,h,STONE[1]);l.rect(a,y-h,w-1,1,STONE[0]);l.rect(a+w-1,y-h+1,1,h-1,STONE[3]);l.rect(a,y-1,w,1,STONE[2])
def man(l,x,g,k,act=0):
    skin=c('#e8b088');b=c(k)
    l.rect(x+1,g-11,4,2,c('#6c4430'));l.rect(x+1,g-9,4,2,skin);l.rect(x,g-7,6,4,b);l.rect(x+4,g-7,2,4,mix(b,INK,.3));l.rect(x+1,g-3,1,3,c('#443848'));l.rect(x+4,g-3,1,3,c('#443848'))
    if act:l.line(x+6,g-6,x+9,g-11,WOOD[0]);l.rect(x+8,g-13,4,2,STONE[0])
def tree(l,x,g,h,k,seed):
    r=random.Random(seed)
    for j in range(h):
        half=1+(j%9)*.55+j*h*.0016+r.random()*1.6
        for i in range(-int(half),int(half)+1):l.put(x+i,g-h+j,k if r.random()<.88 else mix(k,c('#58a07c'),.22))
# s is the light: 0 grey, 1 day, 2 dusk. walls counts how far the curtain wall is repaired.
def scene(s,walls):
    r=random.Random(5);out=Image.new('RGBA',(W,H));p=out.load()
    sky=[[c(x) for x in('#4c5870','#7c8494','#a8a8a8')],[c(x) for x in('#5080b0','#90b8cc','#e8d8b8')],[c(x) for x in('#3c4c8c','#b07898','#ffc078')]][s]
    for y in range(H):
        t=min(1,y//4*4/84);k=mix(sky[0],sky[1],t*2) if t<.5 else mix(sky[1],sky[2],t*2-1)
        for x in range(W):p[x,y]=(*k,255)
    def layer(seed):return L(seed)
    def lay(l):
        out.alpha_composite(l.im)
    l=layer(2)
    for _ in range(26):
        y=r.randint(3,48);x=r.randint(-10,W);l.rect(x,y,r.randint(14,56),r.choice((1,2)),mix(sky[1],(255,255,255),.28 if s else .1))
    if s:
        k=HOT if s==1 else c('#fff0b0');cx,cy,rad=(292,24,9) if s==1 else (288,24,9)
        for y in range(-rad,rad+1):
            for x in range(-rad,rad+1):
                if x*x+y*y<=rad*rad:l.put(cx+x,cy+y,k)
    lay(l)
    for n,(base,amp,t) in enumerate(((62,17,.42),(74,11,.66))):
        l=layer(3+n);k=mix(sky[1],c('#3c3c64') if s!=1 else c('#40687c'),t)
        for x in range(W):
            y=base-amp*abs(math.sin(x*.021+n*1.9))-amp*.45*math.sin(x*.057+n)+(x//3*7%5)*.5
            for j in range(int(y),96):l.put(x,j,mix(k,(255,255,255),.13) if j<y+2+(x*5%7)*.4 else k)
        lay(l)
    l=layer(6)
    for i in range(0,W,5):
        h=r.randint(12,26);tree(l,i,92,h,mix(c('#234c48'),sky[2],.18),i)
    lay(l)
    # ground
    g0,g1,g2=[(c('#6c7450'),c('#58603f'),c('#7c805c')),(c('#74a444'),c('#548838'),c('#98c050')),(c('#789c48'),c('#50783c'),c('#a8bc58'))][s]
    l=layer(7)
    for y in range(84,H):
        for x in range(W):
            if y<88+2*math.sin(x*.05):continue
            v=r.random();l.put(x,y,g1 if v<.2 else g2 if v<.3 else g0)
    for _ in range(420):
        x,y=r.randint(0,W),r.randint(92,H);l.rect(x,y,r.randint(3,8),1,r.choice((g1,g2)))
    d=[(c('#7c6850'),c('#66543f')),(c('#c09058'),c('#a07444')),([c('#c8a878'),c('#a88860')])][s]
    def dirt(x,y,hw):
        for i in range(int(-hw),int(hw)+1):
            if abs(i)<hw-r.random()*4:l.put(x+i,y,d[1] if r.random()<.22 else d[0])
    for y in range(96,H):
        t=(y-96)/(H-96);dirt(180+6*math.sin(t*3),y,9+t*46)
    for y in range(118,128):dirt(180,y,150-abs(y-123)*9)
    if s==2:   # cobbles
        for _ in range(230):
            y=r.randint(98,H-1);t=(y-96)/(H-96);x=int(180+6*math.sin(t*3)+(r.random()*2-1)*(5+t*40));l.rect(x,y,4,2,STONE[0] if r.random()<.5 else c('#b8a48c'));l.rect(x,y+1,4,1,c('#8c7860'))
    lay(l)
    l=layer(8);curtain(l,96,s,34,326)
    if walls==0:ruin(l,96,(18,10,3,14,6,2,2,12,5,16,7,20),3)
    elif walls==1:ruin(l,96,(27,27,27,27,27,22,16,8,14,10,18,12),3)
    l.outline();lay(l)
    return out.convert('RGB')
def front(s,walls):
    r=random.Random(9);out=Image.new('RGBA',(W,H))
    def layer(seed):return L(seed)
    def lay(l):
        out.alpha_composite(l.im)
    # life and props
    l=layer(30)
    if s==0:
        man(l,190,140,'#a83c3c')
        l.rect(206,139,9,2,WOOD[2]);[l.rect(209+a,132+b,2,5-b,q) for a,b,q in((0,0,c('#f08838')),(1,1,GLOW),(-1,2,c('#e05c30')))]
        for x,y in((142,142),(232,136),(74,134)):rubble(l,x,y,4,10,x)
        l.rect(150,128,14,2,WOOD[2]);l.line(228,118,238,113,WOOD[2],2)
    if walls==1:
        man(l,150,122,'#4c78a8',1);man(l,228,128,'#a83c3c');man(l,82,132,'#6c9450',1)
        for j,n in enumerate((5,4,3)):
            for i in range(n):
                l.rect(204+i*7+j*3,140-j*5,6,5,WOOD[1]);l.rect(205+i*7+j*3,141-j*5,4,3,WOOD[0]);l.put(206+i*7+j*3,142-j*5,WOOD[2])
        for j,n in enumerate((4,3)):
            for i in range(n):l.rect(108+i*8+j*4,138-j*5,7,4,STONE[1]);l.rect(108+i*8+j*4,138-j*5,7,1,STONE[0])
        l.rect(262,128,18,6,WOOD[1]);l.rect(260,127,24,2,WOOD[0])
        for a in(264,276):l.rect(a,133,5,5,WOOD[3]);l.rect(a+1,134,3,3,WOOD[0])
        l.rect(264,122,6,5,STONE[0]);l.rect(271,123,7,4,STONE[1])
    if walls>1 and s==1:
        man(l,150,126,'#4c78a8');man(l,228,125,'#b8383c');man(l,84,130,'#6c9450',1);man(l,288,137,'#c89048')
        for x,y in((262,136),(270,136),(266,130)):l.rect(x,y,7,6,WOOD[1]);l.rect(x,y,7,1,WOOD[0]);l.rect(x,y+3,7,1,WOOD[3])
    if s==2:
        man(l,150,126,'#4c78a8');man(l,205,125,'#b8383c');man(l,228,124,'#b8383c');man(l,84,130,'#6c9450',1);man(l,288,137,'#c89048');man(l,118,120,'#e8d8c0')
        for x in(138,218):l.rect(x+1,118,2,18,WOOD[3]);l.rect(x-1,112,6,6,WOOD[3]);l.rect(x,113,4,4,HOT)
        l.rect(94,134,18,6,STONE[1]);l.rect(94,134,18,2,STONE[0]);l.rect(97,135,12,2,c('#5cb0d0'));l.rect(94,122,2,12,WOOD[1]);l.rect(110,122,2,12,WOOD[1]);gable(l,93,124,20,8,ROOF['red'],ROOF['red'],2)
        for x,y in((262,136),(270,136),(266,130)):l.rect(x,y,7,6,WOOD[1]);l.rect(x,y,7,1,WOOD[0]);l.rect(x,y+3,7,1,WOOD[3])
    l.outline();lay(l)
    if s==0:  # crows and mist
        l=layer(32)
        for x,y in((92,30),(104,24),(246,36)):[l.put(x+a,y+b,INK) for a,b in((-3,-1),(-2,-2),(-1,-1),(0,0),(1,-1),(2,-2),(3,-1))]
        for _ in range(20):l2=r.randint(20,60);y=r.randint(84,104);x=r.randint(0,W);[l.put(x+i,y,c('#c0c4c8'),60) for i in range(l2)]
        lay(l)
    # dark frame of trees and grass, as in the other scenes
    l=layer(33);k=c('#12302c')
    for x,h in((2,92),(12,62),(350,98),(341,58)):tree(l,x,162,h,k if h>70 else c('#1a403a'),x)
    for x in range(W):
        for j in range(int(7+8*(abs(x-180)/180)**2+r.random()*4)):l.put(x,H-1-j,k if r.random()<.75 else c('#28584a'))
    lay(l)
    return out
# x, ground line, ruined outline and box (left, top, width, height)
BUILDINGS=dict(tower=(tower,74,95,(22,30,16,26)),hall=(hall,138,98,(26,12,20,9,16,28,14)),barracks=(barracks,233,106,(20,8,14,6,18,12)),
 kitchen=(kitchen,103,110,(10,16,6,12)),shop=(workshop,22,122,(8,18,10,5,14)),store=(store,295,122,(14,6,10,18)))
WIDE=dict(tower=26,hall=84,barracks=58,kitchen=36,shop=52,store=42)
def building(name,frame):
    global LEVEL
    f,x,g,prof=BUILDINGS[name];n=list(BUILDINGS).index(name);w=WIDE[name]
    LEVEL=max(1,frame//2);l=L(20+n)
    f(l,x,g,0 if frame==0 else 1 if frame==1 else 2)
    if frame==0:ruin(l,g,prof,40+n);rubble(l,x-2,g+2,7,w,n)
    if frame in(3,5):
        tall=min(g-2,g-min(y for y in range(H) if any(l.p[a,y][3] for a in range(W)))-2)
        scaffold(l,x+w-w//3-3,g,w//3+4,max(26,tall-6))
        for k in range(3):l.rect(x+2+k*5,g-3,4,3,STONE[1]);l.rect(x+2+k*5,g-3,4,1,STONE[0])
        l.rect(x+4,g-6,4,3,STONE[0])
    l.outline();out=Image.new('RGBA',(W,H));sh=L(1)
    xs=[a for a in range(W) if l.p[a,g-2][3]]
    for a in range(min(xs)-1,max(xs)+6):
        for j in range(3):sh.put(a+j,g+j,INK,90)
    smoke=L(31)
    chim={'kitchen':(x+8,g-46),'shop':(x+41,g-52)}.get(name)
    if chim and (frame==6 or name=='shop' and frame==4):
        for i in range(7):
            rad=1.5+i*.3;a0=chim[0]+i*1.4+math.sin(i)*2;b0=chim[1]-i*4
            for a in range(-3,4):
                for b in range(-3,4):
                    if a*a+b*b<rad*rad:smoke.put(a0+a,b0+b,c('#e8e0e0'),150-i*17)
    for q in(sh,smoke,l):out.alpha_composite(q.im)
    return out
SCENES=[(0,0),(1,1),(1,2),(2,2)]
# Seven frames of one builder: stand, raise, strike, two steps with a plank, two steps without.
def crew():
    sheet=Image.new('RGBA',(18*7,18))
    for i in range(7):
        l=L(1);x,g=5,16;man(l,x,g,'#4c78a8' if i<3 else '#a86a3c')
        if i==1:l.line(x+5,g-7,x+4,g-13,WOOD[0]);l.rect(x+2,g-15,5,2,STONE[0])
        if i==2:l.line(x+6,g-5,x+9,g-4,WOOD[0]);l.rect(x+9,g-6,2,4,STONE[0])
        if i>2:
            for k in(1,4):l.rect(x+k,g-3,1,3,(0,0,0));l.im.paste((0,0,0,0),(x+k,g-3,x+k+1,g))
            a,b=((0,5),(2,3))[(i-3)%2]
            for k in(a,b):l.rect(x+k,g-3,1,3,c('#443848'))
        if i in(3,4):l.rect(x-4,g-9,15,2,WOOD[0]);l.rect(x-4,g-8,15,1,WOOD[2])
        l.outline();sheet.paste(l.im.crop((0,0,18,18)),(i*18,0))
    return sheet
# A cloud that opens, drifts apart and thins out over eight frames.
def dust(w,h,puffs,size,seed):
    r=random.Random(seed);cloud=[(r.uniform(.2,.8),r.uniform(.45,.95),r.uniform(.6,1)) for _ in range(puffs)];sheet=Image.new('RGBA',(w*8,h))
    for f in range(8):
        l=L(1);t=f/7;grow=min(1,.45+t*1.1)*(1 if t<.55 else 1-(t-.55)*1.5)
        for n,(px,py,z) in enumerate(cloud):
            cx=w*(.5+(px-.5)*(.6+t*.9));cy=h*(py-t*.28)-1;rad=max(0,size*z*grow)
            for y in range(int(cy-rad),int(cy+rad)+1):
                for x in range(int(cx-rad),int(cx+rad)+1):
                    if 0<=x<w and 0<=y<h and (x-cx)**2+(y-cy)**2<=rad*rad:
                        k=c('#e6d6b8') if y<cy-rad*.25 else c('#c8b090') if y<cy+rad*.45 else c('#9c8468')
                        l.put(x,y,k,235 if t<.6 else 170)
        sheet.paste(l.im.crop((0,0,w,h)),(f*w,0))
    return sheet
def draw_all(folder):
    crew().save(folder/'fort-crew.png',optimize=True)
    dust(24,16,6,5,3).save(folder/'fort-dust.png',optimize=True)
    dust(104,64,22,17,8).save(folder/'fort-burst.png',optimize=True)
    boxes={}
    for i,(light,walls) in enumerate(SCENES):
        scene(light,walls).quantize(96,dither=0).save(folder/f'fort-back{i}.png',optimize=True)
        front(light,walls).save(folder/f'fort-front{i}.png',optimize=True)
    for name in BUILDINGS:
        frames=[building(name,i) for i in range(7)];b=[f.getbbox() for f in frames]
        x0,y0,x1,y1=min(q[0] for q in b),min(q[1] for q in b),max(q[2] for q in b),max(q[3] for q in b)
        sheet=Image.new('RGBA',((x1-x0)*7,y1-y0))
        for i,f in enumerate(frames):sheet.paste(f.crop((x0,y0,x1,y1)),(i*(x1-x0),0))
        sheet.save(folder/f'fort-{name}.png',optimize=True);boxes[name]=[x0,y0,x1-x0,y1-y0]
    return boxes
if __name__=='__main__':
    print(draw_all(Path(__file__).resolve().parents[2]/'dist/art'))
