# Draws the raid bosses, the Bellvault, Saltwake, Galecrest, Drowned Vesper and regular Heartlands and Northroad enemies, seven rare creatures, the Amber Cellar, Sunless Court and Larkhold battle enemies and nine other bosses in dist/art. Run: python3 tools/creature-art.py (needs Pillow and numpy).
import math
from PIL import Image
import numpy as np
from pathlib import Path
W,H,PAD=72,68,2                                          # shapes use coordinates inside the margin
OUT=(18,15,32)
def rgb(s): s=s.lstrip('#');return tuple(int(s[i:i+2],16) for i in (0,2,4))
def ramp(s): return [rgb(x) for x in s.split()]          # dark -> light
yy,xx=np.mgrid[0:H,0:W].astype(float);xx+=.5-PAD;yy+=.5-PAD
def curve(p,n=8,closed=True):
    out=[];k=len(p)
    for i in range(k if closed else k-1):
        a,b,c,d=(p[(i+j-1)%k] if closed else p[min(max(i+j-1,0),k-1)] for j in range(4))
        for t in range(n):
            t/=n;out.append(tuple(.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t**3) for q in (0,1)))
    if not closed: out.append(p[-1])
    return out
def poly(p,smooth=False):
    if smooth:p=curve(p)
    m=np.zeros((H,W),bool);j=len(p)-1
    for i in range(len(p)):
        (xi,yi),(xj,yj)=p[i],p[j]
        if yi!=yj:m^=((yi>yy)!=(yj>yy))&(xx<(xj-xi)*(yy-yi)/(yj-yi)+xi)
        j=i
    return m
def oval(cx,cy,rx,ry,a=0):
    c,s=math.cos(math.radians(a)),math.sin(math.radians(a));u=(xx-cx)*c+(yy-cy)*s;v=-(xx-cx)*s+(yy-cy)*c
    return (u/rx)**2+(v/ry)**2<=1
def limb(pts,bend=True):                                  # (x,y,radius) chain
    m=np.zeros((H,W),bool)
    if bend:
        xy=curve([(a,b) for a,b,_ in pts],10,False);r=np.interp(np.linspace(0,len(pts)-1,len(xy)),range(len(pts)),[p[2] for p in pts])
        for (a,b),q in zip(xy,r):m|=(xx-a)**2+(yy-b)**2<=q*q
        return m
    for (a,b,r),(c,d,s) in zip(pts,pts[1:]):
        L=(c-a)**2+(d-b)**2 or 1;t=np.clip(((xx-a)*(c-a)+(yy-b)*(d-b))/L,0,1)
        m|=(xx-a-t*(c-a))**2+(yy-b-t*(d-b))**2<=(r+(s-r)*t)**2
    return m
def shift(m,dx,dy):
    o=np.zeros_like(m);h,w=m.shape
    o[max(dy,0):h+min(dy,0),max(dx,0):w+min(dx,0)]=m[max(-dy,0):h-max(dy,0),max(-dx,0):w-max(dx,0)];return o
def inside(m):
    d=np.zeros(m.shape);cur=m.copy();n=0
    while cur.any() and n<30:
        d+=cur;n+=1
        cur=cur&shift(cur,1,0)&shift(cur,-1,0)&shift(cur,0,1)&shift(cur,0,-1)
        if n%2:cur=cur&shift(cur,1,1)&shift(cur,-1,-1)&shift(cur,1,-1)&shift(cur,-1,1)
    return d
def blur(a,k=1):
    for _ in range(k):
        p=np.pad(a,1,mode='edge');a=(p[1:-1,1:-1]*2+p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])/6
    return a
class Art:
    def __init__(s):s.c=np.zeros((H,W,4),np.uint8)
    def part(s,m,r,round_=6,bias=0,edge=True,soft=2):
        """Lit from the upper left, in flat steps of one ramp."""
        d=np.minimum(inside(m),round_);h=blur(np.sqrt(np.maximum(0,1-(1-d/round_)**2))*round_,soft)
        gy,gx=np.gradient(h);n=np.sqrt(gx*gx+gy*gy+1);v=(.52*gx+.68*gy+.62)/n+bias
        k=len(r)-1;i=np.clip(np.floor((v+.25)/1.2*k+.5),0 if not edge else 1,k).astype(int)
        if edge:                                          # a dark seam where the part turns away from the light
            rim=m&~(shift(m,-1,0)&shift(m,0,-1));i[rim]=0
        s.c[m]=np.array([(*q,255) for q in r],np.uint8)[i[m]];return m
    def flat(s,m,col):s.c[m]=(*rgb(col),255);return m
    def px(s,col,*pts):
        for x,y in pts:
            x+=PAD;y+=PAD
            if 0<=x<W and 0<=y<H:s.c[y,x]=(*rgb(col),255)
    def stamp(s,x,y,rows,pal):
        for j,row in enumerate(rows.split('/')):
            for i,v in enumerate(row):
                if v!='.':s.px(pal[v],(x+i,y+j))
    def under(s,other):                                   # draw behind what is there
        o=other.c.copy();m=s.c[...,3]>0;o[m]=s.c[m];s.c=o
    def outline(s,col=OUT):
        a=s.c[...,3]>0;e=(shift(a,1,0)|shift(a,-1,0)|shift(a,0,1)|shift(a,0,-1))&~a;s.c[e]=(*col,255)
    def save(s,name):Image.fromarray(s.c).save(Path(__file__).parent.parent/'dist/art'/(name+'.png'),optimize=True)
IRON=ramp('#17111f #2b2030 #433244 #604a5a #866a72 #c09a8c')
EMBER=ramp('#4a1420 #8c2423 #cc4424 #f27c2c #ffbe4c #fff2a8')
def gatewright():
    a=Art()
    # far arm and legs
    a.part(limb([(47,24,6),(55,32,5),(54,42,5)]),IRON,5,-.12)
    a.part(oval(54,46,6,5.5),IRON,5,-.08)
    a.part(poly([(37,46),(50,46),(52,61),(38,61)]),IRON,5,-.1);a.part(poly([(20,46),(33,46),(32,61),(17,61)]),IRON,5)
    for x in (16,37):a.part(poly([(x,57),(x+15,57),(x+17,62),(x-1,62)]),IRON,3,.08)
    # body: a stone arch with a furnace behind the bars
    a.part(poly([(14,50),(13,26),(17,16),(26,10),(42,10),(51,17),(54,27),(52,50)],True),IRON,8)
    hole=poly([(22,49),(22,30),(26,24),(33,21),(40,24),(45,30),(45,49)])
    a.flat(hole,'#2a0d18');glow=hole&~shift(hole,0,1)
    f=oval(33.5,42,10,14)&hole;a.flat(f,'#8c2423');a.flat(oval(33.5,44,8.5,11)&hole,'#cc4424');a.flat(oval(33.5,46,6.5,8)&hole,'#f27c2c');a.flat(oval(33.5,48,4.5,5)&hole,'#ffbe4c');a.flat(oval(33.5,49,2.5,2.5)&hole,'#fff2a8')
    for x in (25,30,35,40):                             # portcullis
        m=((xx>x)&(xx<x+2)&hole);a.flat(m,'#3a2938');a.flat(m&(xx<x+1),'#80606a');a.px('#d8c0b0',(x,46));a.px('#3a2938',(x,50),(x+1,50),(x,51))
    for y in (31,39):m=(yy>y)&(yy<y+2)&hole;a.flat(m,'#5a4150');a.flat(m&(yy<y+1),'#a98a88')
    edge=(shift(hole,1,0)|shift(hole,-1,0)|shift(hole,0,-1))&~hole;a.flat(edge,'#c87a3a');a.px('#ffd98a',(33,20),(32,20),(34,20),(24,25),(22,29))
    # rivets
    for p in ((17,29),(16,37),(17,45),(49,30),(50,38),(49,46)):a.px('#d8c0b0',p);a.px('#1f1626',(p[0]+1,p[1]+1))
    # head: a low helm with chimney horns
    a.part(limb([(39,8,2.6),(43,4,2.4),(44,1,2)],False),IRON,3);a.part(limb([(21,8,2.8),(17,4,2.6),(16,1,2.2)],False),IRON,3)
    a.px('#ff9a3c',(15,1),(16,1),(17,0),(16,0),(43,0),(44,0),(43,1));a.px('#fff2a8',(16,0),(44,0))
    a.part(poly([(19,18),(20,9),(25,4),(33,4),(38,8),(39,18),(33,23),(24,23)],True),IRON,6,.1)
    a.flat(poly([(20,12),(37,12),(37,15),(20,15)]),'#1f0f1a');a.px('#ffbe4c',(22,13),(23,13),(24,13),(30,13),(31,13),(32,13));a.px('#fff2a8',(22,13),(30,13));a.px('#f27c2c',(24,14),(32,14),(23,14),(31,14))
    for x in (23,26,29,32,35):a.px('#1f1626',(x,18),(x,19),(x,20));a.px('#a98a88',(x-1,18))
    # shoulders
    a.part(oval(51,20,8,7),IRON,6,-.02);a.part(oval(12,21,9,8),IRON,6,.08)
    for p in ((12,15),(6,20),(17,19),(51,15),(56,19)):a.px('#ffbe4c',p);a.px('#8c2423',(p[0],p[1]+1))
    # near arm, lifted hammer
    a.part(limb([(10,26,5.5),(6,34,5),(9,41,5)]),IRON,5,.06)
    h=Art();h.part(limb([(9,56,1.6),(9,20,1.6)],False),ramp('#2a1622 #54303a #8a5444 #b87c54'),2)
    a.part(limb([(8,60,1.5),(9,28,1.5)],False),ramp('#2a1622 #54303a #8a5444 #b87c54'),2)
    a.part(poly([(0,50),(19,50),(20,62),(0,62)]),IRON,4,.12);a.flat(poly([(0,55),(20,55),(20,57),(0,57)]),'#cc4424');a.px('#ffbe4c',*[(x,55) for x in range(2,18,3)]);a.px('#fff2a8',(5,55),(11,55))
    a.part(oval(9,42,5.5,4.8),IRON,4,.1);a.px('#1f1626',(6,43),(6,44),(9,44),(9,45),(12,43),(12,44))
    a.outline();a.save('raid-mask')
ASH=ramp('#181230 #2a2050 #41347a #60509e #8a74c8 #c4b2f4')
PALE=ramp('#3c2c58 #6c5488 #a88cc0 #dcc8ea #fbf2ff')
def sister():
    a=Art()
    # back veil
    a.part(poly([(24,8),(40,6),(50,16),(54,32),(60,50),(55,56),(44,52),(26,54),(20,30)],True),ramp('#171228 #251c44 #37295f #4a3a7c'),7)
    # robe breaking up into smoke
    a.part(poly([(28,26),(41,26),(45,38),(50,52),(47,58),(42,54),(38,61),(33,55),(27,62),(23,55),(17,59),(20,44),(25,34)],True),ASH,7)
    for p in ([(33,30),(31,42),(25,54)],[(37,31),(38,42),(37,55)],[(40,33),(43,44),(46,53)]):
        c=curve(p,14,False);a.px('#33275a',*[(int(x),int(y)) for x,y in c]);a.px('#7a62b8',*[(int(x)-1,int(y)) for x,y in c[4:]])
    for pts in ([(21,55,3),(16,60,2.4),(9,59,1.6),(7,55,.8)],[(28,59,2.6),(26,63,2),(20,63,1)],[(48,55,3),(53,60,2.4),(60,58,1.6),(61,53,.8)],[(38,59,2.4),(42,63,1.8),(48,63,.9)],[(33,57,2),(33,62,1.2)]):a.part(limb(pts),ramp('#2a2050 #41347a #6a5ca0 #9c8ec8'),3,0,False)
    a.px('#ff8a48',(10,56),(24,60),(44,61),(58,55),(36,63));a.px('#c04838',(6,52),(18,57),(62,50),(50,63))
    # sash with ember moons
    a.part(poly([(27,35),(43,35),(43,39),(27,39)]),ramp('#5a1c3a #9c3048 #e05a50 #ff9c6c'),2);a.stamp(33,34,'.yy./ywwy/ywwy/.yy.',{'y':'#ffb050','w':'#fff0c0'})
    # arms: one raised, one with the censer
    a.part(limb([(41,28,3.4),(50,27,3.6),(55,18,2.6)]),ASH,4,-.05);a.part(poly([(47,24),(54,22),(58,30),(55,40),(50,34)],True),ASH,4,-.1)
    a.part(limb([(55,17,1.8),(56,12,1.5)],False),PALE,2);a.px('#fbf2ff',(54,10),(56,9),(58,10),(54,11),(56,10),(58,11))
    a.part(limb([(28,28,3.6),(20,31,3.8),(13,28,2.8)]),ASH,4,.06);a.part(poly([(20,29),(13,28),(12,34),(15,43),(20,38),(24,33)],True),ASH,4,.03)
    a.part(limb([(12,28,1.8),(9,27,1.6)],False),PALE,2,.1)
    for y in range(29,41,2):a.px('#ffd890',(8,y));a.px('#a8743c',(8,y+1))
    a.part(oval(8.5,46,4.6,4.6),ramp('#3a2030 #70443c #b87c48 #f0c070 #fff0c0'),4);a.flat(oval(8.5,46.5,2.4,2),'#ff7038');a.px('#ffe890',(8,46),(9,46));a.px('#ff9a50',(4,38),(12,36),(6,33),(14,40),(3,32),(10,24));a.px('#c04838',(2,27),(13,20),(5,22));a.px('#8a7cb0',(5,41),(6,40),(11,41),(12,39),(4,36),(13,37))
    # head, veil and crescent
    a.part(poly([(24,14),(28,7),(36,6),(42,11),(43,22),(41,28),(27,28),(24,22)],True),ASH,6,.06)
    a.part(poly([(26,13),(34,12),(36,18),(34,25),(30,27),(26,23)],True),PALE,5,.08)
    a.flat(poly([(25,15),(37,14),(37,18),(25,19)]),'#1e1734');a.px('#ff9ae0',(27,16),(28,16),(32,16),(33,16));a.px('#ffffff',(27,16),(32,16));a.px('#a04058',(29,23),(30,23),(31,23))
    a.px('#a88cc0',(28,20),(33,20),(27,21))
    moon=oval(33,3,13,8.5)&~oval(33,-1.5,11.5,8.5);a.part(moon,ramp('#5a4a3c #a88448 #e8c468 #fff2b8'),3,.1);a.stamp(32,8,'.p./pwp/.p.',{'p':'#ff7ad0','w':'#ffffff'})
    a.outline();a.save('raid-oracle')
GOLD=ramp('#4a2018 #8c4420 #cc7c28 #f4b23c #ffe07c #fffbd0')
BRONZE=ramp('#2c1420 #54242c #8a3c30 #c0643c #e89a58 #ffd49a')
def sun():
    a=Art()
    # corona behind the head
    for i in range(16):
        t=i*math.pi/8+.1;r=20 if i%2 else 27;c=(34,17);p=[(c[0]+math.cos(t+d)*q,c[1]+math.sin(t+d)*q) for d,q in ((-.2,12),(0,r),(.2,12))]
        a.part(poly(p),GOLD,3,.05)
    a.part(oval(34,17,14,14)&~oval(34,17,11,11),GOLD,3,.1)
    a.flat(oval(34,17,11,11),'#5c1c2a');a.flat(oval(34,18,9,9),'#3c1226')
    # cloak and legs
    a.part(poly([(20,28),(48,28),(57,46),(58,60),(48,57),(34,60),(20,57),(11,61),(12,45)],True),ramp('#2a0e24 #4c1630 #7c2438 #b03c3c'),7)
    a.part(limb([(39,46,4.6),(41,54,4),(41,59,3.6)],False),BRONZE,4,-.06);a.part(limb([(28,46,4.8),(26,54,4.2),(25,59,3.8)],False),BRONZE,4,.04)
    for x in (20,37):a.part(poly([(x,58),(x+9,58),(x+10,63),(x-2,63)]),GOLD,3)
    for x,y in ((26,53),(41,53)):a.part(oval(x,y,3.6,3),GOLD,3)
    # torso with the hollow sun
    a.part(poly([(20,29),(27,25),(41,25),(48,29),(46,40),(43,48),(25,48),(22,40)],True),BRONZE,7)
    a.part(poly([(24,45),(44,45),(46,51),(38,50),(34,56),(30,50),(22,51)]),GOLD,3)
    for i in range(12):
        t=i*math.pi/6;p=[(34+math.cos(t+d)*q,36+math.sin(t+d)*q) for d,q in ((-.25,6),(0,10),(.25,6))];a.flat(poly(p),'#ffd04c' if i%2 else '#ff8a30')
    a.part(oval(34,36,7.4,7.4),GOLD,2,.15);a.flat(oval(34,36,5.4,5.4),'#120818');a.flat(oval(34,36,5.4,5.4)&~oval(35,37,5.2,5.2),'#5c1c2a');a.px('#ff8a30',(31,33),(30,35));a.px('#fffbd0',(32,38),(36,34))
    # far arm holds a flame, near arm holds the sun spear
    a.part(limb([(49,32,4.2),(56,38,3.6),(59,31,3)]),BRONZE,4,-.05);a.part(oval(59,30,3.2,3),GOLD,3)
    a.stamp(55,17,'...o..../..oo.o../..oyoo../.oyyyo../.oywyoo./ooywwyo./oywwwyo./.oywwyo./..oyyo..',{'o':'#ff7a2c','y':'#ffc84c','w':'#fff8c8'})
    a.part(limb([(19,32,4.6),(11,38,4),(9,44,3.4)]),BRONZE,4,.06)
    a.part(limb([(8,63,1.2),(8,12,1.2)],False),ramp('#4a2018 #8c4420 #cc7c28 #ffe07c'),2)
    a.part(poly([(8.5,0),(12,9),(8.5,15),(5,9)]),GOLD,3,.1);a.part(poly([(1,8),(5,12),(5,16),(1,14)]),GOLD,2);a.part(poly([(16,8),(12,12),(12,16),(16,14)]),GOLD,2);a.px('#ff6a2c',(8,8),(8,9),(8,10),(9,9))
    a.part(oval(9,44,3.8,3.4),GOLD,3,.05)
    a.part(oval(18,29,7,5.8),GOLD,5,.05);a.part(oval(50,29,6.6,5.6),GOLD,5,-.05)
    for x in (13,17,21,47,51,55):a.px('#8c4420',(x,31),(x,32))
    a.part(poly([(12,26),(14,19),(17,25)]),GOLD,2);a.part(poly([(51,25),(55,18),(56,26)]),GOLD,2)
    # masked head and crown
    a.part(poly([(28,13),(40,13),(41,20),(38,26),(34,28),(30,26),(27,20)],True),GOLD,5,.02)
    a.flat(poly([(28,17),(33,18),(33,20),(28,19)]),'#2a0a18');a.flat(poly([(40,17),(35,18),(35,20),(40,19)]),'#2a0a18');a.px('#ffffff',(30,18),(37,18));a.px('#ff6a2c',(31,18),(29,18),(38,18),(36,18))
    a.px('#8c4420',(34,19),(34,20),(34,21),(32,24),(33,24),(34,24),(35,24),(36,24));a.px('#fffbd0',(33,20),(33,21))
    a.part(poly([(26,14),(25,5),(29,10),(31,2),(34,8),(37,2),(39,10),(43,5),(42,14)]),GOLD,3,.12);a.px('#e03c3c',(33,11),(34,11),(33,12),(34,12));a.px('#ff9a8a',(33,11));a.px('#ffffff',(25,5),(31,2),(37,2),(43,5))
    a.outline();a.save('raid-sun')
MOSS=ramp('#10262a #1c4040 #2e6450 #4e8e58 #84b860 #cce488')
BARK=ramp('#20181e #3e2c2c #62463a #8c6a4a #bc9a68')
def reed():
    a=Art()
    # reeds growing from the back
    for x,y,b,h in ((34,2,38,1),(42,0,42,1),(50,5,46,1),(56,12,50,1),(27,6,34,0),(61,20,54,0)):
        a.part(limb([(x,y,.8),((x+b)/2+1,(y+24)/2,.9),(b,26,1.1)]),MOSS,2,.05)
        if h:a.part(limb([(x,y+3,1.7),(x+.3,y+9,1.7)],False),ramp('#3a2020 #6c3c28 #a4643c #d89a5c'),2)
    # hump
    a.part(poly([(16,30),(22,18),(34,13),(48,16),(58,27),(62,42),(61,57),(48,61),(24,61),(14,54)],True),MOSS,10)
    for x,y in ((30,18),(38,16),(46,20),(54,28),(58,38),(40,24),(50,34),(58,48),(48,46),(35,20),(44,30)):a.stamp(x,y,'.l./lmd/md./d..',{'l':'#cce488','m':'#84b860','d':'#1c4040'})
    # hanging roots
    for x,y,n in ((52,44,12),(56,46,10),(46,48,8),(42,46,9),(60,42,9)):a.px('#3e2c2c',*[(x+(j//4)%2,y+j) for j in range(n)]);a.px('#8c6a4a',*[(x+(j//4)%2,y+j) for j in range(0,n,3)])
    # far arm
    a.part(limb([(46,42,5),(48,52,4.6),(44,59,4.4)]),MOSS,5,-.12)
    # antler roots
    for pts in ([(24,20,2.4),(20,12,2),(23,4,1.2)],[(20,13,1.5),(14,9,1.3),(12,4,.9)],[(21,9,1.2),(27,5,.9),(28,1,.7)],[(13,22,2.2),(7,16,1.8),(6,8,1.1)],[(7,16,1.3),(2,13,1),(1,8,.7)]):a.part(limb(pts),BARK,3,.05)
    a.px('#cce488',(12,3),(23,3),(28,0),(6,7),(1,7),(24,4));a.px('#84b860',(13,3),(5,8),(27,1))
    # head and jaw
    a.part(poly([(4,30),(8,22),(18,18),(28,21),(33,30),(32,42),(24,47),(10,47),(3,41)],True),MOSS,8,.06)
    a.flat(poly([(4,36),(14,34),(30,35),(30,42),(22,45),(9,45),(4,41)],True),'#160f1c');a.flat(poly([(8,42),(16,40),(26,41),(22,45),(10,45)],True),'#7c2c40');a.px('#c0586c',(12,42),(13,42),(17,41),(18,41))
    for x,y in ((5,36),(9,35),(14,34),(20,34),(25,35),(29,36)):a.stamp(x,y,'ww/wt/.t' if x%2 else 'wt/w./w.',{'w':'#fff4cc','t':'#bfae78'})
    for x,y in ((8,43),(13,43),(18,43),(23,42)):a.stamp(x,y-1,'w./wt/wt',{'w':'#fff4cc','t':'#bfae78'})
    a.part(poly([(3,41),(8,45),(16,47),(26,46),(32,41),(31,49),(22,53),(10,53),(4,48)],True),MOSS,4,.03)
    for x,y in ((7,51),(11,53),(16,53),(21,53),(26,50)):a.px('#4e8e58',(x,y),(x,y+1),(x,y+2));a.px('#84b860',(x,y),(x,y+3))
    for cx in (10,22):a.flat(oval(cx+.5,29,4,3.6),'#10262a');a.flat(oval(cx+.5,29,2.8,2.6),'#ffc83c');a.flat(oval(cx,28.5,1.6,1.4),'#fff4a0');a.px('#3a1a10',(cx-1,29),(cx-1,28),(cx-1,30))
    a.part(poly([(4,25),(15,27),(15,24),(8,21)]),MOSS,3,.12);a.part(poly([(17,27),(29,25),(26,20),(18,23)]),MOSS,3,.12)
    a.px('#10262a',(14,32),(18,32))
    # near arm with claws
    a.part(limb([(34,40,6),(33,51,5.4),(26,58,5)]),MOSS,5,.08)
    for x in (20,24,28):a.stamp(x,59,'.ww/wwt/wt./w..',{'w':'#fff4cc','t':'#a89868'})
    # water
    for x,y,w in ((8,62,14),(38,63,20),(30,62,10),(14,63,12)):a.px('#4aa8a8',*[(x+i,y) for i in range(w)]);a.px('#a8f0dc',*[(x+i,y) for i in range(2,w,5)])
    a.outline();a.save('raid-reed')
ICE=ramp('#1c2a5c #2c4c94 #4484cc #70c0ec #b4ecff #ffffff')
def crystal(a,x0,y0,x1,y1,w,tone=0):
    """Two flat faces with one bright edge. Tone 1 is the violet ice behind the queen."""
    dx,dy=x1-x0,y1-y0;L=math.hypot(dx,dy);nx,ny=-dy/L*w,dx/L*w;mx,my=x0+dx*.62,y0+dy*.62
    if nx>0:nx,ny=-nx,-ny
    q=['#1c1850','#3a2c80','#6448b8','#9478e4','#d0b8ff'] if tone else ['#2c4c94','#4484cc','#70c0ec','#b4ecff','#ffffff'];tone=0
    lit=poly([(x0,y0),(mx+nx,my+ny),(x1,y1)]);dark=poly([(x0,y0),(mx-nx,my-ny),(x1,y1)])
    a.flat(lit|dark,q[1]);a.flat(lit,q[3]);c=limb([(x0+dx*.15,y0+dy*.15,.45),(x1,y1,.55)],False)&(lit|dark);a.flat(c,q[4]);a.px(q[4],(int(x1),int(y1)))
def queen():
    a=Art()
    # shards behind
    for v in ((34,32,60,14,3.4,1),(34,34,64,30,3.2,1),(34,36,60,46,3,1),(34,32,50,4,3,1),(33,34,8,8,3,1),(33,36,3,24,3,1)):crystal(a,*v)
    # skirt of long crystals
    for v in ((40,38,54,57,5,1),(27,38,13,57,5,1),(37,38,47,62,5,0),(30,38,20,62,5,0),(34,38,34,64,6.5,0)):crystal(a,*v)
    a.part(poly([(26,37),(42,37),(46,45),(40,43),(37,49),(34,44),(30,49),(28,43),(21,45)]),ICE,4,.1)
    # hair
    a.part(poly([(25,12),(34,7),(43,12),(47,24),(50,38),(45,36),(42,28),(26,28),(23,37),(19,34),(22,22)],True),ramp('#28346c #44589c #6c8ccc #a8c8f0'),6)
    # body
    a.part(poly([(28,26),(40,26),(42,31),(38,38),(30,38),(26,31)],True),ICE,5,.02);a.stamp(32,29,'.mm./mwwm/mwwm/.mm.',{'m':'#e07cff','w':'#ffffff'})
    # arms
    a.part(limb([(41,29,2.6),(48,33,2.2),(53,27,1.9)]),PALEB,3,-.02);a.part(limb([(27,29,2.8),(19,33,2.4),(13,27,2)]),PALEB,3,.05)
    a.part(oval(42,28,4,3.2),ICE,3);a.part(oval(26.5,28,4.2,3.4),ICE,3,.1)
    for v in ((42,28,49,20,2,0),(26,28,18,20,2.2,0)):crystal(a,*v)
    for x,y in ((11,24),(13,23),(15,24),(53,23),(55,24)):a.px('#dff4ff',(x,y),(x,y+1))
    # face
    a.part(poly([(28,14),(34,11),(40,14),(40,21),(37,26),(34,28),(31,26),(28,21)],True),PALEB,5,.08)
    a.px('#1c2a5c',(30,18),(31,18),(32,18),(36,18),(37,18),(38,18));a.px('#e07cff',(31,19),(37,19));a.px('#ffffff',(30,19),(36,19));a.px('#2c4c94',(33,24),(34,24),(35,24));a.px('#7cb0dc',(34,21),(34,22));a.px('#70c0ec',(29,22),(39,22))
    a.part(poly([(28,17),(29,12),(34,10),(40,12),(40,17),(37,14),(33,15),(30,14)]),ramp('#28346c #44589c #6c8ccc #a8c8f0'),3)
    # crown
    for v in ((26,13,20,2,2.4,0),(42,13,48,2,2.4,0),(30,12,27,-2,2.6,0),(38,12,41,-2,2.6,0),(34,12,34,-5,3.2,0)):crystal(a,v[0],v[1]+1,v[2],v[3]+5,*v[4:])
    a.stamp(33,10,'mm/wm/mm',{'m':'#e07cff','w':'#ffffff'})
    # orbiting splinters and a gathered spell
    for v in ((5,40,9,34,1.8,0),(58,54,62,48,1.8,0),(3,52,6,47,1.4,0),(62,8,60,3,1.5,0),(12,14,14,9,1.4,0)):crystal(a,*v)
    a.stamp(8,17,'..m../.mwm./mwwwm/.mwm./..m..',{'m':'#c070ff','w':'#ffffff'});a.px('#e8c0ff',(6,15),(14,15),(7,23),(16,20),(5,19))
    a.outline();a.outline((22,20,66));a.save('raid-crystal')
PALEB=ramp('#30488c #5c88c4 #94c4ec #cceaff #ffffff')

# The Bellvault
BRASS=ramp('#2e1818 #5c3422 #94582c #cc8a3c #f2be5c #fff0b0')
WAX=ramp('#5a4a5c #8c7c88 #bcaeb0 #e0d6cc #f8f0dc #ffffff')
STEEL=ramp('#141a2c #26324c #3e5474 #62809c #98b4c0 #dceae8')
def drip(a,x,y,n,c1,c2):a.px(c1,*[(x,y+i) for i in range(n)],*[(x+1,y+i) for i in range(n-1)]);a.px(c2,(x,y+n-1),(x+1,y+n-1))
def sentinel():
    a=Art()
    # far arm, melted robe
    a.part(limb([(46,29,5),(53,36,4.4),(52,43,3.6)]),WAX,5,-.14)
    a.part(poly([(24,26),(44,26),(49,40),(53,53),(59,61),(50,63),(44,61),(36,63),(28,61),(20,63),(10,61),(17,52),(20,38)],True),WAX,8)
    for x,y,n in ((22,44,9),(27,50,8),(33,46,11),(40,49,9),(46,46,10),(30,40,6),(43,40,5)):
        a.px('#8c7c88',*[(x+2,y+i) for i in range(n)]);a.px('#f8f0dc',*[(x,y+i) for i in range(n)],*[(x+1,y+i) for i in range(n)]);a.px('#ffffff',(x,y+n-2),(x,y+n-1));a.px('#bcaeb0',(x+1,y+n),(x,y+n))
    # brass gorget, belt and plates
    a.part(poly([(24,37),(45,37),(46,43),(35,46),(23,43)]),BRASS,3);a.stamp(32,39,'.oo./oyyo/oyyo/.oo.',{'o':'#ff8a30','y':'#fff2a8'})
    a.part(oval(47,28,7,5.4),BRASS,5,-.05);drip(a,45,31,5,'#e0d6cc','#ffffff');drip(a,50,30,4,'#bcaeb0','#e0d6cc')
    # head: a thick candle with a burning wick
    a.part(poly([(25,15),(28,12),(42,12),(44,15),(44,29),(39,32),(29,32),(25,29)],True),WAX,6,.06)
    a.part(oval(34.5,13,9.4,3),WAX,2,.2);a.flat(oval(34.5,13,6,1.5),'#ffcf7c')
    for x,y,n in ((26,16,7),(31,15,4),(38,15,6),(42,16,9)):drip(a,x,y,n,'#ffffff','#e0d6cc')
    a.part(poly([(23,20),(45,20),(45,24),(41,26),(27,26),(23,24)]),BRASS,3,.06);a.flat(poly([(25,22),(40,22),(40,25),(25,25)]),'#2a1420')
    a.px('#ff9a3c',(27,23),(28,23),(29,23),(34,23),(35,23),(36,23));a.px('#fff2a8',(27,23),(34,23));a.px('#cc4424',(28,24),(35,24))
    a.px('#5c3422',(34,11),(34,10),(35,12))
    a.flat(poly([(34.5,-1),(38,4),(39,8),(36.5,11.5),(32.5,11.5),(30,8),(31.5,4)],True),'#f27c2c');a.flat(poly([(34.5,2),(37,6),(37,9),(35.5,11),(33,11),(32,8)],True),'#ffbe4c');a.flat(oval(34.5,8.5,1.8,2.4),'#fff8d0');a.px('#ff9a3c',(29,2),(40,1),(27,6))
    # near arm with a snuffer pike
    a.part(limb([(11,63,1.3),(11,16,1.3)],False),ramp('#2a1622 #54303a #8a5444 #b87c54'),2)
    a.part(limb([(23,29,5.4),(16,37,4.8),(12,42,4)]),WAX,5,.05);a.part(oval(12,43,4,3.6),BRASS,3,.08)
    a.part(oval(21,27,8,6),BRASS,5,.06);drip(a,17,30,6,'#f8f0dc','#ffffff');drip(a,22,31,4,'#ffffff','#e0d6cc')
    a.part(poly([(11,1),(14,8),(18,17),(4,17),(8,8)]),BRASS,4,.08);a.part(poly([(3,16),(19,16),(19,19),(3,19)]),BRASS,2);a.px('#ff8a30',(6,20),(11,20),(15,20))
    a.outline();a.save('wickGuard')
ROYAL=ramp('#220f34 #42205c #6c348c #9c58b8 #d08ce0 #f8d0ff')
SKIN=ramp('#5a3044 #a86868 #dca088 #f8d0ac #fff0d8')
def keeper():
    a=Art()
    # train and gown
    a.part(poly([(24,24),(46,24),(54,40),(61,58),(56,63),(30,63),(16,61),(20,42)],True),ramp('#160a26 #2c1444 #4a2468 #6c348c'),8)
    a.part(poly([(26,28),(42,28),(45,40),(52,55),(51,62),(17,62),(18,54),(24,40)],True),ROYAL,8)
    for p in ([(29,42),(25,52),(22,61)],[(40,42),(44,52),(47,61)],[(43,40),(50,55)]):a.px('#42205c',*[(int(x),int(y)) for x,y in curve(p,14,False)])
    # brass stole with keyholes and a ring of keys
    a.part(poly([(30,30),(38,30),(40,46),(41,61),(27,61),(29,46)]),BRASS,3,.02)
    for y in (42,52):a.stamp(32,y,'.kk./kkkk/.kk./.kk./kkkk',{'k':'#2e1818'})
    a.part(poly([(24,38),(44,38),(45,42),(23,42)]),ramp('#160a26 #2c1444 #4a2468 #6c348c'),2);a.stamp(43,42,'.oo./o..o/.oo./.o../.oo./.o../.oo.',{'o':'#f2be5c'});a.stamp(47,43,'oo./.o./.oo/.o./.oo',{'o':'#cc8a3c'})
    a.flat(poly([(16,59),(52,59),(52,61),(16,61)]),'#cc8a3c');a.px('#fff0b0',*[(x,59) for x in range(18,52,4)])
    # far arm on the hip
    a.part(limb([(43,30,4.2),(51,36,4),(46,41,2.6)]),ROYAL,4,-.1)
    # great key, held like a halberd
    a.part(limb([(10,63,1.8),(10,18,1.8)],False),BRASS,2,.05)
    a.part(oval(10,10,9,9),BRASS,3,.05);a.flat(oval(10,10,4.6,4.6),'#00ff00');a.c[(a.c[...,0]==0)&(a.c[...,1]==255)]=0
    a.part(oval(10,1.5,2.6,2.4),BRASS,2,.1);a.part(poly([(5,19),(15,19),(15,22),(5,22)]),BRASS,2)
    for y,w in ((50,8),(57,6)):a.part(poly([(1.5,y),(1.5+w,y),(1.5+w,y+4),(1.5,y+4)]),BRASS,2)
    a.part(limb([(27,31,4.6),(19,36,4.2),(12,36,2.8)]),ROYAL,4,.06);a.part(poly([(21,34),(14,34),(14,42),(20,47),(25,40)],True),ROYAL,4);a.part(oval(10.5,36,3,2.8),SKIN,2,.05)
    # high collar, face, hair and crown
    a.part(poly([(22,30),(20,17),(27,24),(42,24),(49,16),(47,30),(35,34)],True),ROYAL,4,.06);a.px('#f2be5c',(20,17),(21,20),(22,23),(48,17),(48,20),(47,23))
    a.part(poly([(25,12),(34,7),(44,11),(46,22),(42,28),(27,28),(24,20)],True),ramp('#3c3a4c #706c80 #a8a4b4 #dcd8e0'),5)
    a.part(poly([(26,15),(38,14),(39,22),(35,28),(30,28),(26,23)],True),SKIN,5,.05)
    a.px('#5a3044',(27,18),(28,18),(29,18),(33,18),(34,18),(35,18),(36,17),(26,17));a.px('#ffffff',(27,20),(33,20));a.px('#8c2fa8',(28,20),(34,20));a.px('#a86868',(30,22),(30,23),(29,23));a.px('#8c2c4c',(29,25),(30,25),(31,25),(32,25));a.px('#a86868',(27,23),(35,23))
    a.part(poly([(25,14),(24,4),(28,9),(31,2),(34,8),(38,2),(40,9),(44,4),(44,14)]),BRASS,3,.08);a.px('#f060e8',(34,11),(35,11),(28,12),(40,12));a.px('#ffffff',(34,11),(24,4),(31,2),(38,2),(44,4))
    a.outline();a.save('keyMatron')
NIGHT=ramp('#141030 #28224e #403a78 #6058a8 #8f86d8 #cac4ff')
def bat():
    a=Art()
    def wing(f,b):
        q=lambda p:[(34+(x-34)*f,y) for x,y in p]
        m=poly(q([(38,28),(45,14),(56,5),(67,8),(66,22),(67,38),(60,33),(56,43),(50,36),(44,44),(40,38)]))
        a.part(m,ramp('#2c1244 #54206c #843898 #b85cc0'),7,b)
        for e in ((67,37),(56,42),(44,43)):a.part(limb([((34+22*f),6,1.1),(34+(e[0]-34)*f,e[1],.8)],False),NIGHT,2,.05)
        a.part(limb([(34+5*f,28,2.6),(34+13*f,14,2),(34+22*f,5,1.6),(34+32*f,8,1)],False),NIGHT,2,.08)
        a.px('#fff4cc',(int(34+22*f),2),(int(34+22*f),3))
    wing(1,-.05);wing(-1,.06)
    # body and feet
    for x in (28,38):a.part(limb([(x+1,48,1.8),(x+1,56,1.4)],False),NIGHT,2);a.px('#fff4cc',(x-1,58),(x+1,59),(x+3,58),(x-1,57),(x+3,57))
    a.part(oval(34,40,11,13),NIGHT,8)
    for x,y in ((30,44),(36,47),(33,50),(39,43),(28,48)):a.stamp(x,y,'l.l/.l.',{'l':'#8f86d8'})
    # choir ruff
    for i in range(9):
        x=22+i*3;y=34+4.5*math.sin(i*math.pi/8);a.part(oval(x,y,2.8,3.4),WAX,3,.08)
    a.part(poly([(32,40),(36,40),(37,49),(34,52),(31,49)]),ramp('#5a1430 #9c2844 #dc5464 #ff9c94'),2)
    # head with great ears and a singing mouth
    for f,b in ((1,-.05),(-1,.08)):
        e=lambda p:[(34+(x-34)*f,y) for x,y in p]
        a.part(poly(e([(37,16),(41,3),(47,0),(48,10),(44,20)]),True),NIGHT,4,b);a.flat(poly(e([(41,14),(43,6),(46,4),(46,10),(43,17)])),'#c868b8')
    a.part(oval(34,22,12.5,11.5),NIGHT,8,.05)
    for x in (27,39):a.flat(oval(x+.5,18.5,3.4,3.2),'#141030');a.flat(oval(x+.5,18.5,2.5,2.3),'#ffd84c');a.px('#fff8d0',(x-1,17),(x,17));a.px('#3a1430',(x+1,18),(x+1,19),(x,19))
    a.flat(oval(34,28,4.8,4.2),'#22081c');a.flat(oval(34,30,3.2,1.8),'#e0587c');a.px('#ffffff',(31,25),(31,26),(36,25),(36,26));a.px('#28224e',(33,21),(35,21),(34,22));a.px('#cac4ff',(33,20),(34,20))
    # notes
    for x,y,c in ((6,48,'#f8b0ff'),(58,50,'#8fecff')):a.stamp(x,y,'..oo/..o./..o./ooo./ooo.',{'o':c})
    a.outline();a.save('choirBat')
def crawler():
    a=Art()
    # far legs
    for p in ([(30,46,2),(27,40,1.8),(22,56,1.2)],[(42,46,2),(46,38,1.8),(49,56,1.2)],[(52,44,2),(60,38,1.8),(64,56,1.2)]):a.part(limb(p,False),ramp('#1e1018 #3e2220 #643c28 #94582c'),2)
    # shell: a riveted boiler with a glass tank
    a.part(poly([(18,42),(19,28),(28,18),(42,14),(56,20),(64,32),(63,44),(52,51),(30,51)],True),BRASS,9)
    for x0,y0,x1,y1 in ((28,18,25,50),(55,20,56,49)):
        a.px('#5c3422',*[(int(x),int(y)) for x,y in curve([(x0,y0),((x0+x1)/2-1,(y0+y1)/2),(x1,y1)],16,False)]);a.px('#fff0b0',*[(int(x)+1,int(y)) for x,y in curve([(x0,y0+3),((x0+x1)/2-1,(y0+y1)/2)],8,False)][::3])
    a.part(oval(41,31,11.5,10.5),BRASS,3,.12);a.flat(oval(41,31,9,8),'#164a68');a.flat(oval(41,31,9,8)&(yy>28),'#2c8cb8');a.flat(oval(41,31,9,8)&(yy>33),'#1f6c98');a.px('#a8f4ff',*[(x,28) for x in range(33,50)]);a.px('#ffffff',(35,26),(36,25),(37,24),(35,27),(47,35),(46,36),(38,28),(44,28));a.px('#7cd8f0',(38,33),(43,31),(40,36),(45,33),(37,31))
    a.part(poly([(20,46),(62,46),(60,52),(48,54),(30,54),(22,52)]),ramp('#1e1018 #3e2220 #643c28 #94582c #cc8a3c'),4)
    for x in range(24,60,6):a.px('#fff0b0',(x,48));a.px('#2e1818',(x+1,49))
    # valve wheel and steam pipe on the back
    a.part(limb([(56,20,2.4),(59,12,2.2),(64,10,2.2)],False),BRASS,2);a.px('#e8f4f8',(67,8),(66,6),(68,5));
    a.part(limb([(36,15,1.4),(36,8,1.4)],False),BRASS,2);a.part(oval(36,7,7,3)&~oval(36,7,4.6,1.4),ramp('#5a1420 #a02c2c #e05c40 #ff9c70'),2,.1);a.px('#ff9c70',(36,6),(36,7),(33,7),(39,7))
    # near legs
    for p in ([(28,48,2.6),(20,42,2.3),(15,60,1.4)],[(40,51,2.6),(36,45,2.2),(33,61,1.4)],[(52,50,2.6),(56,44,2.3),(57,61,1.4)]):
        a.part(limb(p,False),BRASS,3,.04);a.part(oval(p[1][0],p[1][1],2.8,2.6),BRASS,2,.1)
    # head and shears
    a.part(oval(16,36,9,8.5),BRASS,6,.05);a.flat(poly([(8,33),(20,31),(20,36),(8,37)]),'#1e1018');a.px('#a8f4ff',(10,34),(11,34),(16,33),(17,33));a.px('#ffffff',(10,34),(16,33));a.px('#2c8cb8',(11,35),(17,34),(10,35),(16,34))
    a.part(limb([(17,29,1),(13,22,.9),(7,20,.9)]),BRASS,2);a.part(limb([(21,28,1),(20,20,.9),(15,15,.9)]),BRASS,2);a.px('#a8f4ff',(6,19),(7,19),(14,14),(15,14))
    a.part(poly([(11,42),(3,40),(-1,45),(0,53),(4,57),(4,49),(8,46)],True),STEEL,3,.1);a.part(poly([(16,44),(12,48),(11,56),(6,60),(15,58),(19,49)],True),STEEL,3,.05)
    a.outline();a.save('sluiceBug')
HOT=ramp('#5c1420 #a42c24 #e4582c #ff9a48 #ffe08c')
def unmaker():
    a=Art()
    # exhaust stacks
    for x,h,b in ((44,3,-.05),(52,7,-.1)):a.part(limb([(x,20,3.2),(x+2,h+2,3)],False),STEEL,3,b);a.part(poly([(x-2,h),(x+6,h),(x+6,h+3),(x-2,h+3)]),STEEL,2);a.px('#ff9a48',*[(x+i,h) for i in range(0,5)]);a.px('#ffe08c',(x+1,h),(x+2,h));a.px('#8a90a0',(x+2,h-2),(x+4,h-3))
    # legs
    a.part(limb([(44,46,5.6),(49,54,5),(48,59,4)],False),STEEL,5,-.1);a.part(poly([(42,57),(56,57),(58,63),(40,63)]),STEEL,3,-.05)
    a.part(limb([(27,46,5.8),(24,54,5.2),(24,59,4)],False),STEEL,5);a.part(poly([(17,57),(31,57),(32,63),(14,63)]),STEEL,3,.06)
    # far arm with a grinder
    a.part(limb([(52,24,6),(60,32,5),(59,42,4.6)]),STEEL,5,-.1);a.part(oval(58,47,8,8),HOT,3);a.part(oval(58,47,4.6,4.6),STEEL,3);a.px('#ffe08c',(58,39),(65,44),(64,53),(56,55),(51,50),(51,43))
    # torso: a press with a furnace core
    a.part(poly([(16,20),(24,12),(46,12),(55,20),(53,36),(47,49),(24,49),(18,36)],True),STEEL,8)
    a.part(poly([(24,24),(47,24),(49,30),(45,44),(27,44),(23,30)]),STEEL,3,.1);a.flat(oval(36,34,8.4,8.4),'#141a2c')
    for r,c in ((7.2,'#a42c24'),(5.8,'#e4582c'),(4.2,'#ff9a48'),(2.4,'#ffe08c')):a.flat(oval(36,34,r,r),c)
    for i in range(6):
        t=i*math.pi/3+.3;a.flat(limb([(36+math.cos(t)*3.6,34+math.sin(t)*3.6,.6),(36+math.cos(t)*8.4,34+math.sin(t)*8.4,.9)],False),'#26324c')
    for p in ((26,27),(45,27),(28,42),(43,42)):a.px('#dceae8',p);a.px('#141a2c',(p[0]+1,p[1]+1))
    for x in range(21,51,4):a.flat(poly([(x,46),(x+2,46),(x+1,49),(x-1,49)]),'#ffc84c')
    # head: a low anvil with one slit
    a.part(poly([(20,6),(43,5),(47,9),(44,13),(43,21),(25,21),(23,13),(14,10)]),STEEL,5,.1);a.flat(poly([(24,13),(40,13),(40,17),(24,17)]),'#141a2c');a.px('#ffe08c',*[(x,14) for x in range(26,38)]);a.px('#ff9a48',*[(x,15) for x in range(26,38)]);a.px('#ffffff',(28,14),(34,14))
    for x in (28,32,36,40):a.px('#141a2c',(x,18),(x,19),(x,20))
    # near shoulder, arm and glowing crusher jaw
    a.part(oval(54,20,7.5,6.5),STEEL,5,-.05);a.part(limb([(14,24,6.4),(7,33,5.6),(9,42,5)]),STEEL,6,.05);a.part(oval(15,19,9,7.6),STEEL,6,.08)
    for x,y in ((12,16),(18,15),(9,20)):a.px('#dceae8',(x,y));a.px('#141a2c',(x+1,y+1))
    for y in (30,33):a.px('#ff9a48',(3,y),(4,y),(5,y));
    a.part(poly([(2,41),(17,41),(19,47),(16,58),(12,60),(12,50),(7,50),(7,60),(2,58),(0,47)]),STEEL,4,.08);a.part(poly([(12,51),(16,50),(15,58),(12,60)]),HOT,2);a.part(poly([(2,50),(6,51),(7,60),(3,58)]),HOT,2,.1);a.px('#ffe08c',(5,58),(13,58),(9,54),(10,56))
    a.outline();a.save('unmaker')
SEA=ramp('#0c2c34 #14545a #1f8a84 #48c8a8 #9cf4cc #f0fff0')
def othren():
    a=Art()
    # chain and yoke
    a.part(poly([(20,3),(48,3),(50,8),(18,8)]),ramp('#20141a #40282a #6c4838 #9c7050'),3);a.part(oval(34,5,5.5,5.5)&~oval(34,5,2.6,2.6),BRASS,2,.05)
    for x in (20,46):
        for y in range(0,3):a.px('#98b4c0',(x+(y%2),y))
    # great bell
    a.part(poly([(28,8),(40,8),(47,14),(50,26),(53,40),(60,50),(62,56),(6,56),(8,50),(15,40),(18,26),(21,14)]),BRASS,10)
    a.part(poly([(5,53),(63,53),(65,59),(3,59)]),BRASS,3,.08)
    for y,l,r in ((16,21,47),(45,12,56)):a.px('#5c3422',*[(x,y+1) for x in range(l,r)]);a.px('#fff0b0',*[(x,y) for x in range(l,r) if x%3])
    # verdigris running down
    for x,y,n in ((22,18,7),(25,46,5),(46,18,9),(51,34,8),(15,42,7),(55,47,6),(42,46,5),(19,28,5)):a.px('#1f8a84',*[(x,y+i) for i in range(n)],*[(x+1,y+i) for i in range(n-2)]);a.px('#48c8a8',(x,y),(x,y+n-1),(x+1,y+1))
    # the crack, and the drowned voice looking out
    hole=poly([(33,18),(40,20),(46,28),(48,40),(44,51),(35,53),(25,51),(20,41),(22,29),(27,21)]);a.flat(hole,'#0a1420');e=(shift(hole,1,0)|shift(hole,-1,0)|shift(hole,0,1)|shift(hole,0,-1))&~hole;a.flat(e,'#5c3422');a.px('#fff0b0',(27,20),(26,21),(24,24),(22,28),(21,32),(33,17),(20,37))
    for p in ([(27,20),(24,13),(27,10)],[(45,27),(52,23),(51,17)],[(21,41),(14,38),(13,33)],[(47,43),(54,42),(57,36)]):a.px('#2e1818',*[(int(x),int(y)) for x,y in curve(p,8,False) if a.c[int(y)+PAD,int(x)+PAD,3]])
    a.part(poly([(28,24),(34,21),(40,24),(43,32),(42,42),(45,51),(36,53),(24,51),(26,42),(25,32)],True)&hole,SEA,6,.02)
    for x in (29,37):a.flat(oval(x+.5,31,2.6,3),'#062028');a.px('#f0fff0',(x,31),(x,30));a.px('#9cf4cc',(x+1,31),(x,32))
    a.flat(oval(34,42,3.8,6),'#062028');a.flat(oval(34,45,2.2,2.2),'#14545a');a.px('#0c2c34',(33,35),(34,35),(28,27),(29,27),(38,27),(39,27))
    a.part(poly([(26,26),(25,19),(29,22),(31,17),(34,21),(37,17),(39,22),(43,19),(42,26),(34,24)]),SEA,2,.15);a.px('#f0fff0',(25,19),(31,17),(37,17),(43,19))
    # hands gripping the broken edge
    for x,b,f in ((14,.08,1),(46,-.02,-1)):
        a.part(oval(x+4,45,5,3.8),SEA,3,b)
        for i in range(4):a.part(limb([(x+1+i*2,44,1.2),(x+i*2,50,1)],False),SEA,2,b+.05);a.px('#f0fff0',(x+i*2,51))
    # clapper and sound rings
    a.part(limb([(34,58,1.4),(34,60,1.6)],False),SEA,2);a.part(oval(34,61.5,4,3),SEA,3,.1)
    for x0,s in ((3,-1),(65,1)):
        for r,c in ((0,'#48c8a8'),(0,'#48c8a8')):a.px(c,(x0,20),(x0+s,21),(x0+s,22),(x0+s,23),(x0+s,24),(x0,25));a.px('#9cf4cc',(x0-3*s,21),(x0-2*s,22),(x0-2*s,23),(x0-3*s,24))
    a.outline();a.save('othren')
# Regional bosses and the Hollow Sun
PLUM=ramp('#220c30 #44185a #702c84 #9c48aa #cc78cc #f8bcec')
DEEP=ramp('#180824 #34124a #54206c #783890')
WOOD=ramp('#24121c #4c2a24 #7c4a30 #ac7442 #d8a468')
def oareater():
    a=Art()
    def oar(p,q,blade):
        a.part(limb([(*p,1.5),(*q,1.5)],False),WOOD,2,.04);a.part(poly(blade),WOOD,3,.08)
    # far arms
    for p in ([(44,40,5),(55,36,4),(60,26,3),(56,18,2)],[(45,46,5),(58,48,4),(66,42,3),(65,34,1.6)],[(26,46,5),(13,48,4),(4,42,3),(3,34,1.6)]):a.part(limb(p),DEEP,4)
    oar((57,30),(61,8),[(58,10),(59,0),(64,-1),(66,2),(64,11)])
    a.part(limb([(60,25,3),(57,19,2.4),(61,17,2),(63,20,1.4)]),DEEP,3,.1)
    # mantle
    a.part(poly([(35,-1),(46,2),(53,11),(52,23),(47,31),(46,40),(24,40),(23,31),(17,24),(16,12),(24,2)],True),PLUM,10,.02)
    for x,y,r in ((28,7,2.2),(34,4,1.4),(42,8,2),(47,15,1.5),(24,14,1.4)):a.flat(oval(x,y,r,r*.8),'#54206c');a.px('#f8bcec',(int(x-r),int(y-r)))
    # barnacles and a snagged net
    for x,y in ((44,3),(48,8),(20,9)):a.part(oval(x,y,2.4,2),ramp('#4c4854 #8c8890 #c8c4bc #f4f0e0'),2,.1);a.px('#34124a',(x,y))
    a.px('#d8a468',*[(int(x),int(y)) for x,y in curve([(17,18),(26,15),(35,14),(44,16),(52,18)],14,False)])
    # jade crest plate
    a.part(poly([(35,10),(40,15),(38,22),(35,25),(32,22),(30,15)],True),ramp('#0c2c34 #14645c #2ca488 #6ce4ac #d0ffe0'),3,.08)
    # brow and eyes
    for f in (-1,1):
        x=35+f*8.5;a.flat(oval(x,26,5.2,4),'#220c30');a.flat(oval(x,26.4,4,3),'#ffcf48');a.flat(oval(x-1,25.6,2.2,1.4),'#fff4b0');a.flat(poly([(x-3,26),(x+3,26),(x+3,27.6),(x-3,27.6)]),'#2a0c18')
        a.part(poly([(x+f*6,19),(x+f*6,23),(x-f*4,27),(x-f*5,23)]),PLUM,2,.05)
    # beak among the arms
    a.part(oval(35,40,9,8),DEEP,4);a.flat(oval(35,41,6,5.6),'#14041c');a.part(poly([(29,37),(35,34),(41,37),(38,41),(35,45),(32,41)]),ramp('#3c2418 #8c5c30 #d49c4c #ffdc90'),3,.05);a.part(poly([(31,44),(35,47),(39,44),(37,49),(33,49)]),ramp('#3c2418 #8c5c30 #d49c4c'),2);a.px('#f4d8a0',(27,45),(28,47),(42,45),(41,47))
    # broken oar between the teeth
    # near arms curl on the floor, suckers outward
    def arm(p,sk):
        a.part(limb(p),PLUM,5,.03)
        for x,y in sk:a.flat(oval(x+.5,y+.5,1.3,1.1),'#f8bcec');a.px('#9c48aa',(x,y))
    arm([(28,44,5.6),(18,54,5),(8,56,3.8),(4,50,2.8),(8,47,1.8)],((24,53),(19,58),(13,59),(7,58)))
    arm([(42,44,5.6),(52,54,5),(62,56,3.8),(66,50,2.8),(62,47,1.8)],((45,53),(51,58),(57,59),(63,57)))
    arm([(33,48,5),(28,57,4.2),(21,61,3),(16,60,1.6)],((31,58),(26,61)))
    arm([(38,48,5),(41,57,4.2),(48,61,3),(53,60,1.6)],((40,59),(44,61)))
    # raised near arm swings the great oar
    oar((13,40),(5,4),[(3,14),(0,3),(2,-1),(7,-2),(10,1),(9,13)]);a.px('#4c2a24',(4,3),(5,5),(5,8),(6,10));a.px('#f4d8a0',(3,1),(3,2),(4,5))
    arm([(23,38,5.4),(14,36,4.6),(8,30,3.6),(10,24,3),(14,25,1.8)],((18,40),(12,38)))
    a.outline();a.save('oarEater')
FROST=ramp('#10203c #1c4470 #2c74ac #58acdc #a4e0fc #f0ffff')
CROWN=ramp('#3c1c18 #74401c #b07428 #e8b040 #ffe07c #fffbd0')
FUR=ramp('#4c5c74 #8498ac #bcd0dc #e8f4f8 #ffffff')
SKY=ramp('#0c1430 #182c5c #28508c #4080b8')
def skybinder():
    a=Art()
    # storm cloak
    a.part(poly([(24,20),(46,20),(56,34),(64,42),(60,50),(63,60),(54,57),(48,63),(20,62),(12,57),(16,40)],True),SKY,8)
    for p in ([(52,36),(56,46),(54,55)],[(18,42),(18,52)]):a.px('#0c1430',*[(int(x),int(y)) for x,y in curve(p,10,False)])
    # legs and boots
    for x,b in ((27,.02),(43,-.08)):
        a.part(limb([(x,46,5),(x,55,4.4)],False),SKY,4,b+.12);a.part(poly([(x-6,54),(x+5,54),(x+6,62),(x-8,62)],True),FROST,4,b);a.part(poly([(x-6,53),(x+6,53),(x+6,56),(x-6,56)]),FUR,2,b)
    # far arm grips a chained thunderbolt
    a.part(limb([(47,29,6),(55,37,5),(59,32,4)]),FROST,5,-.1);a.part(poly([(54,30),(63,29),(64,34),(56,36)]),CROWN,2,-.03)
    bolt=poly([(64,-1),(53,11),(58,12),(54,20),(58,33),(60,20),(66,8),(60,8),(69,-1)]);a.flat(bolt,'#ffe04c');a.flat(bolt&shift(bolt,1,1)&shift(bolt,-1,0)&shift(bolt,0,-1),'#ffffff')
    a.stamp(53,20,'..ddddddd./.dhllllmmd/dhdddddlmd/dlhllmmdmd/dmddddddmd/dlhllmmdmd/.dddddddmd/.dlllmmdmd/..ddddddd.',{'d':'#8c5450','m':'#d09880','l':'#f4c8a4','h':'#ffe8d0'})
    a.px('#fff4a0',(50,8),(49,14),(67,14),(69,18),(51,3))
    # hauberk with a wind knot
    a.part(poly([(22,24),(48,24),(49,36),(46,48),(24,48),(21,36)],True),FROST,8)
    for y in (30,34,38):a.px('#1c4470',*[(x,y+(x%4>1)) for x in range(24,47)])
    a.part(poly([(25,45),(45,45),(47,54),(40,52),(35,57),(30,52),(23,54)]),FROST,3,.05);a.part(poly([(22,42),(48,42),(48,46),(22,46)]),CROWN,2);a.part(oval(35,44,4.4,4),CROWN,3,.05);a.stamp(33,42,'.ww./w..w/.ww.',{'w':'#2c74ac'})
    # fur mantle
    for x,y,r in ((22,24,5),(28,27,4.6),(48,24,5),(42,27,4.6),(35,28,4.6)):a.part(oval(x,y,r+1,r-.6),FUR,4,.0)
    # head: beard, face, horned crown
    a.part(oval(35,14,10,10),FUR,6,-.05)
    a.part(poly([(28,9),(42,9),(43,17),(35,21),(27,17)],True),ramp('#5a3040 #9c6460 #d09880 #f4c8a4 #ffe8d0'),4)
    a.part(poly([(25,14),(28,18),(35,17),(42,18),(45,14),(46,24),(41,32),(35,39),(29,32),(24,24)],True),FUR,5,.02)
    for p in ([(30,22),(32,30),(35,37)],[(40,22),(38,30)],[(35,22),(35,30)]):a.px('#8498ac',*[(int(x),int(y)) for x,y in curve(p,8,False)])
    a.part(poly([(33,31),(37,31),(37,34),(33,34)]),CROWN,2,.08)
    a.px('#5a3040',(33,20),(34,20),(35,20),(36,20));a.flat(poly([(27,17),(34,15),(35,16),(36,15),(43,17),(41,19),(36,18),(34,18),(29,19)]),'#ffffff')
    for x in (30,38):a.px('#f0ffff',(x,13),(x+1,13));a.px('#38b4ff',(x+1,13),(x,14),(x+1,14));a.px('#5a3040',(x-1,12),(x,12),(x+1,12),(x+2,12))
    a.px('#9c6460',(34,14),(35,15),(34,15),(35,14))
    a.part(poly([(24,4),(46,4),(46,10),(35,12),(24,10)]),CROWN,3,.05);a.part(oval(35,7.5,2.6,2.6),FROST,2,.2)
    for f in (-1,1):a.part(limb([(35+f*10,7,3.2),(35+f*16,5,2.6),(35+f*17,-1,1)]),FUR,3,.05 if f<0 else -.08)
    a.part(poly([(30,4),(33,-1),(35,2),(37,-1),(40,4)]),CROWN,2,.1)
    # near arm: sleeve, bent elbow, gold bracer, wrist
    HAND=ramp('#5a3040 #9c6460 #d09880 #f4c8a4 #ffe8d0')
    a.part(limb([(22,28,6),(21,35,5.4),(20,41,5)]),FROST,5,.03)
    a.part(limb([(14,43.5,3),(11,43.5,3)],False),HAND,3)
    a.part(limb([(21,42.5,4.8),(15.5,43.5,3.9)],False),CROWN,4,.05);a.px('#74401c',(18,40),(18,41),(18,42),(18,43),(18,44),(18,45),(18,46));a.px('#fffbd0',(16,41),(20,40))
    # the wide sword stands in the fist
    a.part(poly([(4,34),(3,6),(8,-1),(13,6),(12,34)]),ramp('#1c3c5c #4c8cb4 #8ccce8 #d4f8ff #ffffff'),3,.02);a.px('#4c8cb4',*[(8,y) for y in range(5,34)]);a.px('#ffe04c',(7,9),(9,10),(7,11),(9,13),(7,20),(9,21),(7,22),(9,24))
    a.part(limb([(8,38,1.7),(8,52,1.7)],False),WOOD,2);a.part(poly([(-1,33),(3,34),(13,34),(17,33),(16,38),(0,38)]),CROWN,2,.05);a.part(oval(8.2,52.5,3,2.8),CROWN,2,.08)
    # four fingers wrapped round the grip, thumb across the top
    pal={'d':'#8c5450','m':'#d09880','l':'#f4c8a4','h':'#ffe8d0'}
    a.stamp(3,38,'..dddddd../.dhhhllmd./dhhllllmmd/ddddddllmd/dhhllmdmmd/dddddddmmd/dhhllmddmd/ddddddddd./dhllmmdmd./.dddddddd./.dllmmdd../..ddddd...',pal)
    a.part(oval(22,26,7.4,5.6),CROWN,4,.05);a.px('#74401c',(19,27),(22,29),(25,28));a.px('#fffbd0',(18,24),(19,23))
    a.outline();a.save('skyBinder')
GLOOM=ramp('#0e0c24 #1e1c42 #343466 #54549a #8484cc #c4c8ff')
GLOW=ramp('#0c3434 #167064 #30b48c #7cf0b4 #e4ffe8')
def cantor():
    a=Art()
    # organ-pipe back, then ragged robe
    for x,h in ((16,20),(21,13),(49,13),(54,20)):a.part(limb([(x,h,2.4),(x,44,2.4)],False),BRASS,2,-.12);a.flat(poly([(x-1.6,h+6),(x+1.6,h+6),(x+1.6,h+8),(x-1.6,h+8)]),'#2e1818')
    a.part(poly([(28,20),(42,20),(51,32),(54,46),(62,60),(55,58),(51,64),(45,58),(40,64),(35,58),(29,64),(25,58),(18,63),(15,58),(8,60),(16,46),(19,32)],True),GLOOM,9)
    for p in ([(24,36),(20,48),(16,57)],[(47,36),(50,48),(54,57)],[(29,48),(27,58)],[(42,48),(44,57)]):a.px('#1e1c42',*[(int(x),int(y)) for x,y in curve(p,12,False)]);a.px('#54549a',*[(int(x)+1,int(y)) for x,y in curve(p,12,False)][::2])
    # spectral light inside the parted robe
    m=poly([(35,30),(41,36),(40,46),(43,57),(35,62),(28,57),(31,46),(29,36)],True);a.flat(m,'#0a0818')
    for y,w in ((37,3),(41,4),(45,4)):
        for f in (-1,1):a.px('#30b48c',*[(35+f*x,y+x//2) for x in range(1,w+1)]);a.px('#7cf0b4',(35+f*w,y+w//2))
    a.px('#e4ffe8',(35,35),(35,37),(35,39),(35,41),(35,43),(35,45));a.px('#30b48c',(35,36),(35,38),(35,40),(35,42),(35,44))
    a.flat(poly([(35,48),(38,53),(37.5,58),(35.5,60),(33,58),(32.5,54)],True),'#167064');a.flat(poly([(35,51),(37,55),(35.5,58.5),(33.5,56)],True),'#7cf0b4');a.px('#e4ffe8',(35,55),(35,56))
    # cold stole with bells
    for f in (-1,1):
        a.part(limb([(35+f*7,30,2.2),(35+f*9,44,2.2),(35+f*11,54,2.2)]),BRASS,2,.0 if f<0 else -.08);x=int(35+f*11);a.part(poly([(x-2,54),(x+3,54),(x+4,59),(x-3,59)]),BRASS,2,.08);a.px('#7cf0b4',(x,60))
    # far hand conducting
    a.part(limb([(45,29,5.4),(55,32,5),(60,26,4)]),GLOOM,5,-.1);a.part(poly([(54,25),(65,25),(66,36),(60,41),(56,34)],True),GLOOM,4,-.05)
    a.part(oval(60.5,22,3.4,3.2),GLOW,3)
    for x0,x1,y1 in ((58,56,14),(60,60,12),(62,64,14),(63,67,19)):a.part(limb([(x0,21,1.1),(x1,y1,.8)],False),GLOW,2,.1)
    # near hand holds an open hymnal
    a.part(limb([(25,29,5.6),(16,36,5),(12,38,4)]),GLOOM,5,.05);a.part(poly([(7,34),(17,33),(21,41),(15,49),(9,42)],True),GLOOM,4,.05)
    a.part(oval(9.5,35,3.6,2.8),GLOW,3)
    a.part(poly([(-1,24),(8,27),(17,23),(18,33),(8,37),(-1,33)]),WOOD,2);a.part(poly([(0,22),(8,25),(8,34),(0,31)]),ramp('#8c7c68 #d0c4a8 #f4ecd0 #ffffff'),2);a.part(poly([(8,25),(16,21),(17,31),(8,34)]),ramp('#8c7c68 #d0c4a8 #f4ecd0 #ffffff'),2,-.1)
    for y in (26,29):a.px('#167064',(2,y),(3,y),(5,y+1),(6,y+1),(10,y+1),(11,y),(13,y),(14,y-1))
    for x,y in ((3,13),(11,8),(6,2)):a.stamp(x,y,'.oo/.o./.o./oo./oo.',{'o':'#7cf0b4'})
    # hood and hollow face
    a.part(poly([(35,5),(44,8),(49,18),(47,29),(41,34),(29,34),(23,29),(21,18),(26,8)],True),GLOOM,7,.04)
    a.flat(poly([(35,11),(42,15),(43,24),(39,31),(31,31),(27,24),(28,15)],True),'#0a0818')
    a.part(poly([(35,13),(40,16),(41,22),(38,30),(32,30),(29,22),(30,16)],True),GLOW,5,-.02)
    for x in (31,37):a.flat(oval(x+1,19.5,1.9,2.1),'#0a0818');a.px('#fff0a0',(x+1,19),(x+1,20))
    a.flat(oval(35,26,2.2,3.2),'#0a0818');a.px('#167064',(31,22),(31,23),(31,25),(39,22),(39,23),(39,25))
    # bell halo
    a.part(oval(35,3,12,3.8)&~oval(35,3,9,1.7),GLOW,2,.1)
    for x in (22,46):a.part(poly([(x,4),(x+2,4),(x+4,9),(x-2,9)]),BRASS,2,.1);a.px('#7cf0b4',(x+1,10))
    a.outline();a.save('bellShade')
VIOLET=ramp('#28104c #50288c #7c50c4 #b088f0 #dcc0ff #ffffff')
ROSE=ramp('#4c1840 #943464 #dc6890 #ffa8b8 #ffe0dc')
VOID=ramp('#06040e #0e0a1e #1a1236 #2c1e54 #443078')
def hollow():
    a=Art();cx,cy=34,31
    P=lambda t,r:(cx+math.cos(t)*r,cy+math.sin(t)*r)
    # corona: twelve hour spears with flames between them
    for i in range(24):
        t=i*math.pi/12-math.pi/2
        if i%2:
            p=[P(t-.13,24),P(t-.02,27.5),P(t+.1,31),P(t+.1,26),P(t+.13,23)];m=poly(p,True);a.flat(m,'#943464');a.flat(m&shift(m,1,1),'#dc6890')
        else:
            r=36 if i%6==0 else 31;w=.11
            a.part(poly([P(t-w,22),P(t-w*.75,r-6),P(t,r),P(t+w*.75,r-6),P(t+w,22)]),VIOLET,2,.02)
    # clock rim
    a.part(oval(cx,cy,25,25)&~oval(cx,cy,19.5,19.5),ROSE,3,.02)
    for i in range(12):
        t=i*math.pi/6-math.pi/2;x,y=P(t,22.2);a.flat(oval(x,y,1.6,1.6) if i%3 else oval(x,y,2.4,2.4),'#4c1840');a.px('#ffcf5c',(int(x),int(y)));
        if i%3==0:a.px('#ffcf5c',(int(x)-1,int(y)),(int(x),int(y)-1),(int(x),int(y)))
    # the hollow itself, darker towards the middle
    a.flat(oval(cx,cy,20,20),'#06040e');a.part(oval(cx,cy,19,19),VOID,12,-.18,False)
    for t0 in range(5):
        for k in range(16):
            t=t0*math.pi*.4+k*.13;x,y=P(t,17.5-k*.55);a.px('#443078' if k<9 else '#2c1e54',(int(x),int(y)))
    # eyes
    for f in (-1,1):
        q=lambda p:[(cx+f*x,y) for x,y in p]
        a.flat(poly(q([(3,30),(6,24),(12,20),(17,22),(15,28),(9,32)]),True),'#943464');e=poly(q([(4,29),(7,25),(12,22),(15,23),(13,27),(9,30)]),True);a.flat(e,'#ffb02c');a.flat(e&shift(e,0,-1)&shift(e,1,0)&shift(e,-1,0),'#ffe684');a.flat(limb([(cx+f*9,23.6,.8),(cx+f*9,29,.8)],False),'#28104c')
    # mouth swallowing an hourglass of stolen hours
    a.flat(poly([(21,35),(27,37),(34,38),(41,37),(47,35),(44,44),(34,49),(24,44)],True),'#dc6890');a.flat(poly([(23,37),(28,38.5),(34,39),(40,38.5),(45,37),(42,43),(34,47),(26,43)],True),'#06040e')
    for x,y,n in ((25,38,2),(28,39,3),(39,39,3),(42,38,2),(31,40,1),(37,40,1)):a.px('#ffe0dc',*[(x,y+i) for i in range(n)],(x+1,y))
    for x,n in ((27,43),(30,45),(37,45),(40,43)):a.px('#ffe0dc',(x,n),(x,n-1),(x+1,n))
    a.part(poly([(29,41),(39,41),(39,43),(35.5,49),(39,55),(39,57),(29,57),(29,55),(32.5,49),(29,43)]),ramp('#28506c #68a8c8 #b8ecf8 #ffffff'),2);a.part(poly([(28,40),(40,40),(40,42),(28,42)]),CROWN,2);a.part(poly([(28,56),(40,56),(40,59),(28,59)]),CROWN,2);a.px('#ffb02c',(33,45),(34,45),(35,45),(34,46),(34,48),(34,50),(33,54),(34,54),(35,54),(32,55),(33,55),(34,55),(35,55),(36,55),(34,53))
    # two spectral hands: hour and minute
    for f in (-1,1):
        a.part(limb([(cx+f*31,47,2.2),(cx+f*26,51,3.4),(cx+f*20,54,3)]),VIOLET,3,.05 if f<0 else -.05)
        for k,(x,y) in enumerate(((11,51),(9,54),(10,57),(13,59))):a.part(limb([(cx+f*19,54,1.6),(cx+f*x,y,1)],False),VIOLET,2,.08)
    a.outline();a.save('hollowSun')

# Northern bosses and Ilse
def fist(a,x,y,cols,flip=False):                          # closed hand, 8 wide and 9 tall
    rows='.dddddd./dhhllmmd/dddddlmd/dhllmdmd/ddddddmd/dhllmdmd/dddddddd/.dllmmd./..dddd..'
    if flip:rows='/'.join(r[::-1] for r in rows.split('/'))
    a.stamp(x,y,rows,dict(zip('dmlh',cols.split())))
SNOW=ramp('#243c68 #4c78ac #8cb8dc #c4e4f4 #ecfaff #ffffff')
HORN=ramp('#54301c #8c5c28 #cc9438 #f4cc64 #fff0b0')
def stag():
    a=Art()
    # far legs
    for p in ([(30,42,4),(30,50,2.4),(35,60,1.9)],[(50,42,4.6),(53,50,2.6),(49,60,1.9)]):a.part(limb(p,False),SNOW,4,-.32)
    for x in (35,49):a.part(poly([(x-3,59),(x+4,59),(x+5,63),(x-4,63)]),HORN,2,-.2)
    # tail and body
    a.part(poly([(56,29),(63,24),(68,27),(64,33),(66,38),(58,38)],True),SNOW,4)
    a.part(poly([(20,30),(28,27),(42,29),(54,26),(61,31),(61,40),(54,45),(42,43),(31,46),(22,42)],True),SNOW,9,.02)
    for x,y in ((44,32),(49,30),(53,33),(47,36),(41,34)):a.px('#8cb8dc',(x,y),(x+1,y))
    # near legs with gold hooves
    for p,x in (([(25,41,5),(20,50,2.8),(21,60,2.2)],21),([(56,40,5.6),(61,49,3),(60,60,2.2)],60)):
        a.part(limb(p,False),SNOW,5,.02);a.part(poly([(x-3,58),(x+4,58),(x+5,63),(x-4,63)]),HORN,2,.05);a.px('#ffffff',(x-3,57),(x-1,56),(x+2,57),(x+4,56))
    # neck, frozen mane
    a.part(poly([(16,18),(26,17),(34,27),(33,40),(25,46),(18,40),(17,28)],True),SNOW,7,.04)
    for x,y,n in ((17,36,9),(20,39,10),(24,41,9),(28,41,7),(31,38,7)):
        a.flat(poly([(x-2,y-3),(x+2.4,y-3),(x+.4,y+n)]),'#8cb8dc');a.px('#ffffff',*[(x-1,y-3+i) for i in range(5)]);a.px('#4c78ac',(x+1,y),(x+1,y+1))
    # far antler, ears, head
    def antler(pts,b,r=1.6):
        for p in pts:a.part(limb([(x,y,r if i<len(p)-1 else .8) for i,(x,y) in enumerate(p)]),HORN,2,b)
    a.part(poly([(24,15),(33,11),(33,15),(26,20)],True),SNOW,3,-.1)
    a.part(poly([(12,12),(20,10),(26,14),(25,21),(18,24),(9,28),(3,27),(2,23),(8,19)],True),SNOW,6,.05)
    a.flat(poly([(2,23),(5,22),(5,26),(3,27)]),'#243c68');a.px('#4c78ac',(6,26),(7,26),(8,26),(9,25));a.flat(poly([(12,16),(17,15),(17,18),(13,18)]),'#243c68');a.px('#ffcf48',(13,16),(14,16),(15,16),(14,17),(15,17));a.px('#fff8d0',(14,16))
    a.px('#4c78ac',(11,14),(12,13),(13,13),(14,13),(15,13),(16,12));a.px('#5ce4ff',(18,19),(19,20),(20,20),(18,21))
    # ice wedged between the antlers with pollen shining inside
    ice=poly([(17,9),(12,2),(16,-1),(24,-2),(33,0),(35,5),(28,9),(22,12)]);a.part(ice,ramp('#3c80b8 #6cc4ec #a8f0ff #e8ffff'),4,.0)
    a.flat(oval(23.5,4,3.2,3),'#ffd860');a.flat(oval(23.5,4,1.6,1.5),'#fffbe0');a.px('#ffd860',(18,3),(29,3),(27,7),(20,7),(24,-1));a.px('#ffffff',(15,1),(16,0),(31,1),(32,2))
    antler([[(17,12),(11,9),(5,3),(4,-1)],[(12,9),(5,10),(0,7)],[(8,6),(2,4),(0,0)],[(13,10),(11,4),(12,-1)]],.05,1.7)
    antler([[(23,12),(31,11),(39,6),(42,-1)],[(31,11),(41,12),(47,8)],[(37,7),(45,5),(48,0)],[(29,11),(35,3),(35,-1)]],-.02,1.7)
    a.part(poly([(24,15),(29,18),(30,23),(25,21)],True),SNOW,2,-.05);a.px('#f0a8b8',(27,19),(28,20))
    for x,y in ((40,20),(52,19),(9,36),(66,16)):a.px('#c8f4ff',(x,y));
    a.outline();a.save('paleHart')
OAK=ramp('#20140f #46301e #70502c #a07840 #ccac64')
LEAF=ramp('#0f2820 #1f5038 #3c8444 #78b84c #bce46c')
APPLE=ramp('#500c20 #98202c #dc4434 #ff8c5c #ffd0a0')
def orchard():
    a=Art()
    # cloak of leaves behind
    a.part(poly([(20,22),(50,22),(60,34),(64,48),(58,60),(46,57),(35,62),(24,57),(12,60),(7,47),(12,33)],True),LEAF,8,-.12)
    for i,(x,y) in enumerate(((56,38),(59,47),(55,53),(12,40),(10,49),(17,54),(50,30),(17,32))):a.flat(oval(x,y,2.6,1.7,40 if i%2 else -40),'#3c8444');a.px('#78b84c',(x-1,y-1),(x,y-1))
    # root legs
    for p in ([(29,46,5),(25,55,4),(18,61,2.6),(12,62,1.4)],[(28,50,4),(28,58,3),(26,63,1.6)],[(42,46,5),(46,55,4),(53,61,2.6),(59,62,1.4)],[(42,50,4),(41,58,3),(44,63,1.6)]):a.part(limb(p),OAK,3,.03)
    # trunk body with a hollow full of fruit
    a.part(poly([(24,24),(46,24),(47,36),(45,50),(35,55),(25,50),(23,36)],True),OAK,8,.03)
    for p in ([(27,30),(26,38),(29,48)],[(43,30),(44,38),(41,48)]):a.px('#46301e',*[(int(x),int(y)) for x,y in curve(p,12,False)])
    a.flat(oval(35,43,6.4,6.6),'#20140f');a.part(oval(32.5,45,3.4,3.3),APPLE,3,.05);a.part(oval(38,45.4,3.2,3.1),APPLE,3);a.part(oval(35.2,41,3.3,3.2),ramp('#6c4410 #c08820 #f4c840 #fff098'),3,.05)
    # far arm offers an apple
    a.part(limb([(47,29,4.6),(57,33,3.6),(60,26,3)]),OAK,3,-.08)
    for q in ((56,20),(60,18.5),(64,20.5)):a.part(limb([(60,25,1.6),(*q,.9)],False),OAK,2)
    a.part(oval(60,16.5,4.8,4.6),APPLE,4,.04);a.px('#46301e',(60,11),(60,12),(61,10));a.flat(oval(63,10.5,2.4,1.4,-20),'#78b84c');a.px('#ffffff',(57,14),(58,14))
    # great pruning hook
    a.part(limb([(9,62,1.5),(10,12,1.5)],False),OAK,2,.08)
    m=poly([(8,13),(6,6),(10,1),(17,0),(24,3),(28,11),(23,7),(17,5),(13,8),(13,13)],True);a.part(m,ramp('#28384c #5c7c8c #a4c4c8 #e8f8f4'),3,.05);a.part(poly([(6,12),(14,12),(14,16),(6,16)]),HORN,2)
    a.part(limb([(23,29,5),(15,36,4),(10,37,3)]),OAK,4,.05);fist(a,6,33,'#46301e #70502c #a07840 #ccac64')
    # leafy shoulders
    for x,y,b in ((20,25,.05),(25,24,.05),(51,26,-.08),(45,24,-.05)):a.part(oval(x,y,6,4.4),LEAF,4,b)
    # face of old wood, moss beard
    a.part(poly([(26,12),(44,12),(46,21),(42,30),(35,33),(28,30),(24,21)],True),OAK,6,.06)
    a.part(poly([(26,23),(30,26),(35,25),(40,26),(44,23),(45,31),(40,35),(38,41),(35,38),(31,41),(30,35),(25,31)],True),LEAF,5,.03)
    a.px('#1f5038',(29,30),(30,32),(35,29),(35,31),(40,30),(39,33));a.px('#20140f',(33,27),(34,27),(35,27),(36,27),(37,27))
    for f in (-1,1):
        x=35+f*5;a.flat(oval(x,19,3.2,2.4),'#20140f');a.flat(oval(x,19.3,1.9,1.5),'#ffe45c');a.px('#ffffff',(int(x),18));a.part(limb([(35+f*1.6,17.6,1.2),(35+f*9,14.6,1.4)],False),OAK,2,.1)
    a.part(poly([(33.4,18),(36.6,18),(38,24),(32,24)],True),OAK,2,.12)
    # branch crown with blossom and fruit
    for p in ([(27,12,2.4),(22,5,1.8),(23,-1,1)],[(24,8,1.6),(17,7,1)],[(35,11,2.4),(34,4,1.8),(36,-2,1)],[(43,12,2.4),(48,5,1.8),(46,-1,1)],[(46,8,1.6),(53,8,1)]):a.part(limb(p),OAK,2,.08)
    a.part(poly([(24,10),(46,10),(46,14),(24,14)]),HORN,2,.05)
    for x,y in ((29,6),(41,6),(51,5)):a.part(oval(x,y,2.9,2.8),APPLE,3,.05);a.px('#ffffff',(x-1,y-1))
    for x,y in ((23,2),(18,7),(35,1),(46,2)):a.px('#ffd0e4',(x-1,y),(x+1,y),(x,y-1),(x,y+1));a.px('#ffe45c',(x,y))
    for x,y in ((26,4),(38,3),(49,9),(21,10)):a.flat(oval(x,y,2,1.2,30),'#78b84c')
    a.outline();a.save('orchardKing')
CRIM=ramp('#2c0c1c #5c1828 #983030 #d05038 #f48c58 #ffd0a0')
SOOT=ramp('#14121c #2c2834 #4c4654 #787080 #aca4ac')
def warden():
    a=Art()
    # smoking back chimneys and cape of chain
    for x,h in ((44,4),(51,9)):a.part(limb([(x,22,3),(x+1,h+2,2.8)],False),SOOT,3,-.05);a.part(poly([(x-3,h),(x+5,h),(x+5,h+3),(x-3,h+3)]),BRASS,2);a.px('#ff9a48',*[(x+i,h) for i in range(-1,4)])
    a.part(poly([(22,24),(48,24),(55,44),(57,58),(48,56),(41,60),(26,60),(20,56),(12,58),(15,42)],True),ramp('#180810 #34101c #58182a #7c2430'),7)
    # legs
    for x,b in ((27,.03),(43,-.07)):
        a.part(limb([(x,45,5.4),(x,56,4.4)],False),CRIM,5,b);a.part(oval(x,50,4.4,3.4),BRASS,3,b);a.part(poly([(x-6,56),(x+5,56),(x+7,63),(x-8,63)]),SOOT,3,b+.05);a.px('#f2be5c',*[(x+i,57) for i in range(-5,5)])
    # far arm holds the furnace key
    a.part(limb([(47,29,5.6),(56,36,4.6),(58,32,4)]),CRIM,5,-.1)
    a.part(limb([(58,40,1.3),(58,12,1.3)],False),BRASS,2,.05);a.part(oval(58,43,4.6,4.6)&~oval(58,43,2.2,2.2),BRASS,2,.05);a.part(poly([(59,11),(66,11),(66,14),(62,14),(62,16),(66,16),(66,20),(59,20)]),BRASS,2,.05)
    fist(a,54,26,'#2c2834 #4c4654 #787080 #aca4ac',True)
    # breastplate: furnace door number nine
    a.part(poly([(21,23),(49,23),(51,34),(46,48),(24,48),(19,34)],True),CRIM,9,.02)
    a.part(oval(35,36,10,10),BRASS,3,.05);a.flat(oval(35,36,7.6,7.6),'#2c0c1c');a.flat(oval(35,36,6.6,6.6),'#d8481c');a.flat(oval(35,37.5,5.4,4.8),'#ff8c2c');a.flat(oval(35,39,3.6,3),'#ffd860')
    a.stamp(32,31,'.kkkk./kk..kk/kk..kk/.kkkkk/....kk/kk..kk/.kkkk.'.replace('.','.'),{'k':'#2c0c1c'})
    for i in range(8):t=i*math.pi/4+.39;a.px('#fff0b0',(int(35+math.cos(t)*8.8),int(36+math.sin(t)*8.8)))
    a.part(poly([(23,46),(47,46),(48,50),(22,50)]),SOOT,2);a.part(poly([(30,49),(40,49),(38,59),(35,61),(32,59)]),CRIM,3,.05);a.px('#f2be5c',(35,51),(35,53),(35,55),(35,57))
    # piston arm with a hammer block
    a.part(limb([(19,29,5),(12,34,4.4)]),SOOT,4,.05)
    a.part(poly([(5,28),(19,28),(20,41),(4,41)]),BRASS,4,.05);a.px('#5c3422',*[(x,32) for x in range(5,19)],*[(x,37) for x in range(5,19)]);a.px('#fff0b0',(7,30),(17,30),(7,39),(17,39))
    for x in (8,15):a.part(limb([(x,41,1.5),(x,48,1.5)],False),STEEL,2,.1)
    a.part(poly([(-1,47),(23,47),(24,51),(23,61),(-1,61),(-2,51)]),SOOT,4,.1);a.flat(poly([(0,57),(22,57),(22,60),(0,60)]),'#d8481c');a.px('#ffd860',*[(x,58) for x in range(1,22)]);a.px('#ffd0a0',(3,50),(19,50));a.px('#ff9a48',(-1,63),(5,64),(18,63),(25,62))
    # shoulders
    a.part(oval(20,25,9,7),CRIM,6,.06);a.part(oval(50,25,8,6.4),CRIM,5,-.06)
    a.px('#f2be5c',*[(x,30) for x in range(14,27)],*[(x,30) for x in range(45,56)]);
    for x,y in ((14,19),(19,17)):a.part(poly([(x-2,y+3),(x-1,y-5),(x+3,y+2)]),BRASS,2,.05)
    # furnace helm
    a.part(poly([(27,8),(43,8),(46,16),(45,26),(39,30),(31,30),(25,26),(24,16)],True),CRIM,7,.05)
    a.part(poly([(24,13),(46,13),(46,17),(24,17)]),BRASS,2,.05);a.flat(poly([(26,17),(44,17),(43,21),(27,21)]),'#2c0c1c')
    a.px('#ffe08c',(28,18),(29,18),(30,18),(31,19),(38,19),(39,18),(40,18),(41,18));a.px('#ff8c2c',(28,19),(29,19),(30,19),(39,19),(40,19),(41,19));a.px('#ffffff',(29,18),(40,18))
    for x in (29,32,35,38,41):a.flat(poly([(x-.6,23),(x+1,23),(x+1,28),(x-.6,28)]),'#2c0c1c');a.px('#ff8c2c',(x,27),(x,26))
    a.part(poly([(33,13),(32,2),(35,-1),(38,2),(37,13)]),BRASS,2,.08)
    for x,y in ((31,3),(39,3)):a.flat(poly([(x-2,8),(x,y-3),(x+2.4,8)]),'#ff8c2c');a.px('#ffe08c',(x,6),(x,7),(x,5))
    a.outline();a.save('brassWarden')
ORCH=ramp('#24123c #4c2468 #844090 #b868ac #e49cc8 #ffd8ec')
DAWN=ramp('#50281c #985020 #dc9034 #ffc85c #ffeca0 #ffffff')
def regent():
    a=Art();P=lambda t,r:(34+math.cos(t)*r,15+math.sin(t)*r)
    # stopped sun behind the throne-straight back
    for i in range(20):
        t=i*math.pi/10-math.pi/2+math.pi/20;w=.1;a.flat(poly([P(t-w,14),P(t,22 if i%2 else 19.5),P(t+w,14)]),'#ffc85c' if i%2 else '#dc9034')
    a.flat(oval(34,15,16,16),'#985020');a.flat(oval(33.6,14.6,15.2,15.2),'#ffc85c');a.flat(oval(34,15,13.4,13.4),'#2c1440');a.flat(oval(34.6,15.8,12,12),'#3c1c58')
    for i in range(12):t=i*math.pi/6;x,y=P(t,11.4);a.px('#ffc85c',(int(x),int(y)))
    # long cape
    a.part(poly([(24,24),(44,24),(52,38),(60,56),(62,63),(8,63),(11,55),(17,38)],True),ORCH,8,-.05)
    for p in ([(20,40),(16,52),(14,61)],[(49,40),(53,52),(56,61)]):a.px('#4c2468',*[(int(x),int(y)) for x,y in curve(p,14,False)])
    a.px('#ffc85c',*[(x,62) for x in range(10,61)]);a.px('#ffeca0',*[(x,61) for x in range(11,60,4)])
    # white robe over gold greaves
    a.part(poly([(28,38),(41,38),(45,50),(47,62),(23,62),(25,50)],True),ramp('#6c5474 #a890a8 #dcc8cc #f8ece0 #ffffff'),7)
    a.part(poly([(31,38),(38,38),(39,60),(35,63),(30,60)]),ORCH,3,.05);a.stamp(33,46,'.o./ooo/.o./.o.',{'o':'#ffeca0'});a.stamp(33,53,'.o./ooo/.o./.o.',{'o':'#ffc85c'})
    # far arm with royal spear
    a.part(limb([(44,28,4.6),(53,34,4),(55,31,3.4)]),DAWN,4,-.08)
    a.part(limb([(56,62,1.3),(56,14,1.3)],False),DAWN,2,.02);tip=poly([(56.5,-1),(61.5,9),(58.5,15),(54.5,15),(51.5,9)]);a.flat(tip,'#dc9034');a.flat(tip&(xx<56.5),'#ffeca0');a.flat(tip&(xx>=56.5)&(xx<58.5),'#ffc85c');a.part(poly([(50,14),(62,14),(60,18),(52,18)]),ORCH,2)
    fist(a,52,27,'#985020 #dc9034 #ffc85c #ffeca0',True)
    # cuirass
    a.part(poly([(25,24),(43,24),(44,32),(40,41),(29,41),(24,32)],True),DAWN,7,.02);a.px('#985020',(34,27),(34,29),(34,31),(34,33),(34,35),(34,37),*[(x,36) for x in range(28,41)]);a.part(oval(34.5,30,3.2,3.2),ORCH,2,.15);a.px('#ffffff',(34,29))
    # collar and face
    a.part(poly([(23,27),(20,15),(28,23),(41,23),(49,15),(46,27),(34,31)],True),ORCH,3,.06);a.px('#ffc85c',(20,15),(21,18),(22,21),(49,15),(48,18),(47,21))
    a.part(poly([(28,10),(41,10),(43,19),(41,27),(38,23),(31,23),(27,27),(26,19)],True),ramp('#3c1c28 #703824 #b06c30 #e0a850'),4)
    a.part(poly([(29,11),(40,11),(41,19),(37,25),(33,25),(28,19)],True),DAWN,5,.1)
    a.flat(poly([(29,16),(33,17),(33,19),(30,19)]),'#4c2468');a.flat(poly([(40,16),(36,17),(36,19),(39,19)]),'#4c2468');a.px('#ffffff',(31,17),(38,17));a.px('#985020',(34,20),(35,20),(33,22),(34,22),(35,22),(36,22),(31,21),(38,21));a.px('#b868ac',(31,20),(31,22),(38,20),(38,22))
    # tall crown
    a.part(poly([(27,11),(25,3),(30,7),(34.5,0),(39,7),(44,3),(42,11)]),DAWN,3,.05);a.px('#b868ac',(34,7),(35,7),(34,8),(35,8),(29,8),(40,8));a.px('#ffffff',(25,4),(34,2),(43,4),(34,7))
    # solar blade in the near hand
    m=poly([(4,38),(5,31),(3,25),(5,19),(3,13),(5,6),(8.5,-1),(12,6),(14,13),(12,19),(14,25),(12,31),(13,38)]);a.flat(m,'#ff9a30');a.flat(m&shift(m,1,0)&shift(m,-1,0)&shift(m,0,1),'#ffd850');a.flat(limb([(8.5,6,.8),(8.5,37,2)],False),'#fffbe0');a.px('#ffb84c',(0,18),(17,14),(0,31),(1,5),(16,3))
    a.part(limb([(25,28,4.8),(20,38,4.2)]),DAWN,4,.05);a.part(limb([(20,40,4),(14,45,3.4)],False),DAWN,3,.0)
    a.part(limb([(8.5,41,1.4),(8.5,54,1.4)],False),ORCH,2);a.part(poly([(0,36),(3,39),(14,39),(17,36),(16,42),(1,42)]),DAWN,2);a.part(oval(8.7,54.5,2.6,2.4),DAWN,2,.05)
    fist(a,5,42,'#985020 #dc9034 #ffc85c #ffeca0')
    a.part(oval(25,26,5.6,4.4),DAWN,4,.08);a.part(oval(44.5,26,5,4),DAWN,4,-.04)
    a.outline();a.save('lastRegent')
NOCT=ramp('#0c0820 #1e1440 #3a2868 #5e4498 #9070c8 #c8b0f4')
BLUSH=ramp('#5c2048 #a84878 #f088ac #ffc0d0 #fff0f0')
def hours():
    a=Art()
    # orrery rings behind, tilted
    def ring(cx,cy,rx,ry,t,cut):
        m=oval(cx,cy,rx,ry,t);m=m&~(shift(m,1,0)&shift(m,-1,0)&shift(m,0,1)&shift(m,0,-1)&shift(m,0,2));a.flat(m&cut,'#94582c');a.flat(m&cut&~shift(m,0,1),'#f2be5c')
    allm=np.ones((H,W),bool);ring(34,31,35,13,-20,allm);ring(34,31,33,15,24,allm)
    # gown shaped like an hourglass, stars inside
    a.part(poly([(25,25),(43,25),(41,36),(46,46),(57,58),(58,63),(10,63),(11,58),(22,46),(27,36)],True),NOCT,9,.02)
    for x,y in ((20,56),(27,60),(48,59),(24,50),(45,51),(52,60),(15,61),(39,61)):a.px('#c8b0f4',(x,y))
    for x,y in ((18,59),(50,55)):a.px('#ffffff',(x,y));a.px('#9070c8',(x-1,y),(x+1,y),(x,y-1),(x,y+1))
    # clock face in the skirt
    a.part(oval(34,51,10,9.6),BRASS,3,.05);a.flat(oval(34,51,7.8,7.5),'#fff0f0');a.flat(oval(34.8,51.8,7.4,7),'#ffd0dc')
    for i in range(12):t=i*math.pi/6;a.px('#5c2048',(int(34+math.cos(t)*6.4),int(51+math.sin(t)*6.1)))
    a.flat(limb([(34,51,.7),(34,46,.6)],False),'#3a2868');a.flat(limb([(34,51,.8),(38,53,.6)],False),'#3a2868');a.px('#f088ac',(33,50),(34,50),(33,51),(34,51))
    a.part(poly([(27,35),(41,35),(41,39),(27,39)]),BRASS,2,.05);a.part(poly([(28,26),(40,26),(38,35),(30,35)]),BLUSH,3,-.1);a.px('#a84878',(34,28),(34,30),(34,32),(33,29),(35,29),(33,31),(35,31),(33,33),(35,33))
    # far arm raised, turning a small planet
    a.part(limb([(43,28,4.2),(52,32,3.8),(57,25,3.2)]),NOCT,4,-.04);a.part(poly([(52,28),(60,22),(63,30),(59,40),(53,35)],True),NOCT,4,-.05)
    a.part(limb([(57,22,2.2),(58,20,2)],False),SKIN,2);
    for q in ((55,15),(58,13.5),(61,15)):a.part(limb([(58,20,1.2),(*q,.8)],False),SKIN,2,.1)
    a.part(oval(58.5,7,5,5),BLUSH,4,.02);a.part(oval(58.5,7,8.6,2.2,-18)&~oval(58.5,6.6,6.6,1,-18),BRASS,2,.1)
    # near hand on the pendulum
    a.part(limb([(9,38,1),(9,55,1)],False),BRASS,2,.1);a.part(oval(9,57.5,6.4,6.2),BRASS,4,.05);a.flat(oval(9,57.5,3,2.9),'#3a2868');a.px('#ffc0d0',(8,56),(9,56));a.px('#fff0b0',(5,54),(6,53))
    a.part(limb([(9,34,1),(9,16,1)],False),BRASS,2,.1);a.part(poly([(9,7),(13,12),(9,17),(5,12)]),BLUSH,2,.05);a.px('#ffffff',(8,11),(9,10))
    a.part(limb([(25,28,4.4),(17,34,3.8),(12,35,2.6)]),NOCT,4,.06);a.part(poly([(21,30),(14,32),(14,38),(19,46),(24,38)],True),NOCT,4,.05)
    fist(a,5,31,'#a06060 #dca088 #f8d0ac #fff0d8')
    # long silver hair, face, veil
    a.part(poly([(26,8),(43,8),(47,20),(46,34),(42,38),(41,26),(28,26),(27,38),(23,34),(22,20)],True),ramp('#40385c #7870a0 #b4b0d4 #e4e4f8 #ffffff'),6)
    a.part(poly([(28,11),(41,11),(42,20),(37,27),(32,27),(27,20)],True),SKIN,5,.08)
    a.px('#40385c',(29,16),(30,15),(31,15),(32,16),(37,16),(38,15),(39,15),(40,16));a.px('#ffffff',(30,18),(38,18));a.px('#8c44c0',(31,18),(39,18),(31,17),(39,17));a.px('#5a3044',(29,17),(30,17),(38,17),(40,17));a.px('#a86868',(34,20),(34,21),(35,21));a.px('#b03468',(33,24),(34,24),(35,24),(36,24));a.px('#f088ac',(29,21),(40,21))
    a.part(poly([(26,8),(43,8),(43,13),(35,15),(26,13)],True),ramp('#40385c #7870a0 #b4b0d4 #e4e4f8 #ffffff'),3,.08)
    # crescent of clock hands as a crown
    a.part(poly([(25,8),(44,8),(44,11),(25,11)]),BRASS,2,.05)
    for x,h in ((26,4),(30,2),(34,-1),(39,2),(43,4)):a.px('#f2be5c',*[(x,y) for y in range(h,9)]);a.px('#cc8a3c',*[(x+1,y) for y in range(h+2,9)]);a.px('#fff0b0',(x,h),(x-1,h+2),(x+1,h+2))
    a.part(oval(34.5,8,2.8,2.8),BLUSH,2,.1);a.px('#ffffff',(34,7))
    # near side of the rings and their planets
    front=yy>31;ring(34,31,35,13,-20,front&((xx<20)|(xx>50)));
    for x,y,r,c in ((3,45,3.4,'#1c3c6c #3c80b8 #7cd0ec #e0ffff'),(64,46,3,'#5c2810 #b86428 #f0a848 #ffe8a0'),(17,17,2.6,'#1c4c3c #3c9c6c #90e0a0 #e8ffe0')):a.part(oval(x,y,r,r),ramp(c),2,.05)
    a.outline();a.save('starKeeper')

# Saltwake Strand
CRAB=ramp('#2c0f24 #5c1c34 #97303a #d0503c #f58450 #ffc08c')
RUST=ramp('#1c1620 #36303c #5a5058 #86746c #b89c80 #e4d0a4')
def anchorcrab():
    a=Art()
    # the anchor grown into its back
    a.part(oval(39,5,5.6,5.6)&~oval(39,5,2.8,2.8),RUST,2,.05)
    a.part(limb([(38,10,2.6),(35,34,2.8)],False),RUST,3,.04)
    a.part(limb([(27,13,2),(49,17,2)],False),RUST,2,.05);a.part(oval(27,13,2.8,2.8),RUST,2,.1);a.part(oval(49,17,2.8,2.8),RUST,2)
    a.part(limb([(17,27,2.4),(25,35,3),(37,38,3),(50,36,3),(58,27,2.4)]),RUST,3)
    a.part(poly([(12,29),(17,19),(23,27),(18,31)]),RUST,3,.08);a.part(poly([(53,28),(60,18),(64,29),(57,32)]),RUST,3,-.03)
    a.px('#c46a34',(37,15),(38,18),(36,24),(37,27),(30,14),(44,16),(57,25),(19,25));a.px('#8a4028',(38,16),(37,25),(45,17),(58,26))
    for p in ([(41,9),(47,11),(46,20),(52,24)],):
        for i,(x,y) in enumerate(curve(p,4,False)):a.part(oval(x,y,1.7,1.3),WOOD,1,.1 if i%2 else -.1)
    # far legs, then near legs
    for f in (-1,1):
        for i,(kx,ky,ex) in enumerate(((21,45,29),(25,50,31),(19,54,22))):
            c=lambda x:35+f*x
            a.part(limb([(c(15),48+i*2,3),(c(kx+3),ky-4+i*2,2.6),(c(ex),62-(i==0)*3,1.3)],False),CRAB,3,(-.02,.03,.06)[i]-(.05 if f>0 else 0));a.px('#2c0f24',(int(c(ex)),62-(i==0)*3))
    # shell
    a.part(poly([(12,46),(15,37),(24,31),(35,29),(47,31),(56,37),(59,46),(53,55),(42,59),(28,59),(17,55)],True),CRAB,10,.03)
    a.part(poly([(18,51),(26,49),(35,50),(45,49),(53,51),(47,58),(36,61),(24,58)],True),ramp('#5c1c34 #a8483c #e09058 #ffd098 #fff0cc'),5)
    for x in (27,31,39,43):a.px('#a8483c',*[(x,y) for y in range(53,59)])
    for x,y,r in ((23,37,2),(30,34,1.4),(46,37,2),(52,43,1.6),(18,44,1.4)):a.flat(oval(x,y,r,r*.8),'#97303a');a.px('#ffc08c',(int(x-r),int(y-r)))
    for x,y in ((40,34),(43,33),(42,36)):a.part(oval(x,y,2.2,1.8),ramp('#4c4854 #8c8890 #c8c4bc #f4f0e0'),1,.1);a.px('#34202c',(x,y))
    # mouth
    a.flat(poly([(30,49),(40,49),(39,53),(31,53)]),'#2c0f24');a.px('#ffd098',(31,49),(33,50),(35,49),(37,50),(39,49),(32,52),(36,52))
    # eyes on stalks
    for x,b in ((28,.05),(41,0)):
        a.part(oval(x,35,5,4.8),CRAB,3,b+.05);a.part(oval(x,34,4,4),ramp('#a87820 #ffd848 #fff4a0'),3,.1);a.flat(poly([(x-3,33),(x,33),(x,37),(x-3,37)]),'#1c0c18');a.px('#ffffff',(x-3,33))
        t=2.4 if x<35 else -2.4;a.part(poly([(x-5,30.5-t),(x+5,30.5+t),(x+5,33+t),(x-5,33-t)]),CRAB,2,.12)
    # claws: the near one is huge
    def claw(x,y,s,f,b):
        q=lambda p:[(x+f*u*s,y+v*s) for u,v in p]
        a.part(poly(q([(-7,6),(-10,-2),(-8,-10),(-2,-16),(-3,-8),(1,-3),(6,-4),(7,3),(2,9)]),True),CRAB,6,b)
        a.part(poly(q([(1,-3),(0,-9),(4,-15),(9,-16),(11,-8),(8,-1),(4,1)]),True),CRAB,4,b+.05)
        for u,v in ((-3,-10),(-2,-7),(1,-7),(2,-11)):a.px('#fff0cc',(int(x+f*u*s),int(y+v*s)))
    a.part(limb([(17,42,3.6),(9,43,3.8),(8,36,3.6)]),CRAB,4,.05);claw(8,29,1.0,1,.05)
    a.part(limb([(55,42,3.4),(63,43,3.2),(63,37,3)]),CRAB,4,-.04);claw(61,33,.78,-1,-.03)
    a.outline();a.save('reefCrab')
EEL=ramp('#0a2436 #12465a #1c7480 #2cac9c #74e4b4 #e0ffe0')
COPPER=ramp('#54201c #a04c28 #e08c3c #ffcc6c #fff4c0')
def wireeel():
    a=Art()
    # tail loop behind, then the coil on the ground, then the rearing neck
    tail=[(50,56,6),(61,50,5.4),(62,38,4.6),(56,29,3.6),(60,19,2.4),(66,12,1)]
    a.part(poly([(66,44),(69,34),(65,24),(62,30),(61,40)],True),ramp('#54201c #a04c28 #e08c3c'),2);a.part(poly([(60,24),(68,8),(68,19),(64,26)],True),ramp('#54201c #a04c28 #e08c3c #ffcc6c'),2)
    a.part(limb(tail),EEL,6,-.04)
    a.part(limb([(24,51,6.8),(20,56,6),(34,58,5.6),(48,57,6.2),(53,52,6)]),EEL,7,.02)
    a.part(limb([(30,56,1.6),(40,57,1.8),(49,55,1.4)]),ramp('#2cac9c #a8f0c0 #e8ffd8'),2,0,False)
    # fin along the back
    for x,y,h in ((41,17,7),(44,24,7),(43,32,6),(38,39,5)):a.part(poly([(x-3,y-4),(x+h,y-5),(x+h-3,y),(x+h-1,y+4),(x-3,y+5)]),COPPER,2,-.03)
    neck=[(24,54,7),(31,45,7.2),(38,35,7.2),(38,24,7.4),(32,16,8)]
    a.part(limb(neck),EEL,8,.04)
    a.part(limb([(19,52,2.2),(25,44,3),(31,34,3.2),(31,26,2.6)]),ramp('#2c9484 #90e4b4 #d8ffd0 #ffffe8'),3,0,False)
    for x,y in ((20,49),(23,45),(26,41),(29,37),(30,32),(30,28)):a.px('#2c9484',(x-1,y),(x,y),(x+1,y+1),(x+2,y+1))
    # wire wound round the body
    for p in ([(25,38),(31,42),(38,43),(42,39)],[(22,45),(27,50),(34,51),(38,48)],[(55,43),(60,45),(66,43)],[(38,54),(41,58),(41,63)]):
        c=[(int(x),int(y)) for x,y in curve(p,14,False)];a.px('#54201c',*[(x,y+1) for x,y in c]);a.px('#ffcc6c',*c);a.px('#fff4c0',*c[4::9])
    a.part(limb([(41,39,1),(48,41,.9),(50,47,.9),(46,49,.8)]),COPPER,1)
    # head: long jaws with needle teeth
    a.part(poly([(32,22),(24,24),(15,26),(8,30),(5,28),(8,23),(18,20),(30,16)]),ramp('#54201c #a04c28 #e08c3c #ffcc6c'),3,.05)
    a.flat(poly([(29,21),(9,25),(8,20),(26,14)]),'#3c0c24');a.flat(poly([(26,20),(13,23),(14,21),(25,18)]),'#d04868')
    a.part(poly([(2,13),(9,8),(20,5),(32,5),(42,10),(44,19),(37,26),(30,22),(24,16),(12,18),(4,20),(1,17)],True),EEL,7,.06)
    a.px('#e0ffe0',*[(x,y+j) for x,y,n in ((5,19,3),(9,18,2),(13,18,3),(17,17,2),(21,17,2)) for j in range(n)]);a.px('#ffffff',(10,24),(10,23),(15,23),(15,22),(20,22),(20,21))
    a.flat(oval(23.5,11,4,3.4),'#0a2436');a.flat(oval(23.5,11,3,2.4),'#ffe45c');a.px('#1c0c18',(22,10),(22,11),(22,12));a.px('#ffffff',(24,10));a.part(poly([(17,7),(29,5),(30,8),(18,10)]),EEL,1,.1);a.px('#0a2436',(5,13),(6,13))
    # copper coil crest
    for i,(x,h) in enumerate(((28,1),(33,-1),(38,2))):a.part(poly([(x-3,8),(x+1,h),(x+4,9)]),COPPER,2,.05)
    for x,y in ((38,17),(40,20),(37,22)):a.px('#0a2436',(x,y),(x,y+1),(x-1,y+2))
    # sparks
    for pts in ([(50,8),(53,11),(51,13),(55,17)],[(8,38),(11,41),(8,43),(12,47)],[(52,26),(50,30),(53,32)]):
        for (x,y),(u,v) in zip(pts,pts[1:]):
            n=max(abs(u-x),abs(v-y));c=[(round(x+(u-x)*t/n),round(y+(v-y)*t/n)) for t in range(n+1)];a.px('#7cf0ff',*[(p+1,q) for p,q in c]);a.px('#ffffff',*c)
    a.outline();a.save('wireEel')
GULL=ramp('#4c4668 #8c88ac #c4c4d8 #ecead8 #fffbec #ffffff')
SLATE=ramp('#1c1c34 #34365c #565c88 #868eb4 #b8c0d8')
BEAK=ramp('#6c2c1c #b45c20 #f0a030 #ffd860 #fff4b0')
def hookbill():
    a=Art()
    def wing(o,b,g):
        # long feathers, darker at the tips
        for i,(x,y,u,v) in enumerate(((44,34,68,24),(43,32,68,15),(42,30,66,6),(40,28,60,0),(38,27,53,-1))):
            a.part(limb([(x+o,y,4.4),((x+u)/2+o,(y+v)/2-1,4),(u+o,v+1,1.8)]),SLATE if i%5 else SLATE,4,b+(i-2)*.03)
            a.px('#1c1c34',(int(u+o),int(v)+1),(int(u+o)-1,int(v)+2))
        a.part(limb([(30+o,36,7),(40+o,27,6.5),(50+o,14,4.4)]),g,6,b+.05)
    wing(-15,-.08,SLATE)
    # tail
    for i,(u,v) in enumerate(((68,46),(67,51),(63,55))):a.part(limb([(48,45,4),(u,v,2)],False),GULL,3,-.1+i*.04);a.px('#34365c',(u,v),(u+1,v),(u,v+1))
    # legs with webbed feet
    for x,b in ((30,0),(40,-.06)):
        a.part(limb([(x,51,2.4),(x+1,60,1.4)],False),BEAK,2,b);a.part(poly([(x+3,59),(x-8,61),(x-6,63),(x-3,62),(x-2,64),(x+1,62),(x+4,63)]),BEAK,2,b)
    # body, neck and head
    a.part(poly([(16,28),(22,24),(30,30),(42,33),(54,41),(52,49),(42,55),(29,54),(19,47),(14,38)],True),GULL,10,.02)
    for x,y in ((22,44),(27,48),(33,50),(39,49),(25,40),(31,45)):a.px('#c4c4d8',(x,y),(x+1,y+1),(x+2,y+1),(x+3,y))
    a.part(oval(20,20,10.5,10),GULL,8,.05)
    a.part(poly([(24,10),(33,6),(30,12),(36,13),(29,17)]),GULL,2,-.02)
    # wing in front
    wing(0,.04,GULL)
    for x,y in ((36,36),(40,33),(44,29),(33,39)):a.px('#8c88ac',(x,y),(x+1,y+1),(x+2,y+1),(x+3,y))
    # an iron hook for a beak
    a.part(poly([(14,16),(5,15),(-1,20),(-1,29),(3,33),(6,30),(4,26),(7,23),(15,24)],True),BEAK,4,.05);a.part(poly([(15,24),(7,24),(9,28),(16,28)],True),BEAK,2,-.1)
    a.px('#6c2c1c',(8,18),(9,18),*[(x,23) for x in range(8,16)]);a.px('#e03c3c',(10,26),(11,26),(10,27))
    a.flat(oval(17,17.5,3.4,3.2),'#1c1c34');a.flat(oval(17,17.5,2.4,2.2),'#ffd848');a.px('#1c0c18',(15,17),(16,17),(16,18),(15,18));a.px('#ffffff',(17,16));a.part(poly([(12,12),(22,15),(22,17),(12,15)]),SLATE,1,.05)
    # a snapped line trails from the beak
    a.px('#d8a468',(1,34),(1,35),(2,36),(3,37),(3,38),(2,39),(2,40),(3,41));a.px('#7c4a30',(2,35),(3,36),(4,38),(3,40))
    a.outline();a.save('saltGull')
COAT=ramp('#2c0f20 #5c1a30 #96303a #cc4c3c #f07c50 #ffb484')
LINEN=ramp('#3c2c38 #746070 #b09c98 #dccfb8 #f8f0dc')
def wrecker():
    a=Art()
    # far leg, near leg, sea boots
    a.part(limb([(43,46,5),(46,53,4.4)],False),WOOD,4,-.1);a.part(limb([(30,46,5.2),(28,53,4.6)],False),WOOD,4)
    for x,b in ((40,-.06),(21,.04)):a.part(poly([(x,51),(x+12,51),(x+12,59),(x+13,63),(x-5,63),(x-4,59),(x,57)]),ramp('#17111f #2c2436 #4c4058 #7c6c84'),4,b);a.part(poly([(x-1,50),(x+13,50),(x+13,53),(x-1,53)]),ramp('#2c2436 #4c4058 #7c6c84 #ac9cac'),2,b)
    # coat tails and far arm with a coil of rope
    a.part(poly([(23,28),(48,28),(53,44),(56,56),(47,55),(43,48),(32,48),(27,56),(17,55),(20,42)],True),COAT,7,-.05)
    a.part(limb([(47,29,5.4),(55,37,4.8),(56,45,4)]),COAT,5,-.08);a.part(oval(56,48,3.6,3.4),SKIN,3,-.02)
    for r in (7,5):a.part(oval(58,53,r,r+1)&~oval(58,53,r-1.6,r-.6),WOOD,1,.08)
    # shirt, crossed belt, sash
    a.part(poly([(28,27),(43,27),(45,44),(28,45)],True),LINEN,6);
    for y in range(31,44,4):a.flat((yy>y)&(yy<y+2)&poly([(28,27),(43,27),(45,44),(28,45)],True)&(a.c[...,0]>100),'#5c7c94')
    a.part(poly([(28,28),(32,28),(45,41),(44,45)]),WOOD,2,.05);a.part(poly([(23,43),(48,43),(48,48),(23,48)]),ramp('#1c3c44 #2c6c6c #48a08c #8cd8b0'),3);a.part(poly([(32,42),(40,42),(40,49),(32,49)]),BRASS,2,.05);a.flat(poly([(34,44),(38,44),(38,47),(34,47)]),'#2e1818')
    # open coat fronts
    a.part(poly([(21,27),(29,26),(27,38),(28,55),(17,56),(19,42)]),COAT,5,.05);a.part(poly([(43,26),(50,28),(52,42),(56,56),(47,55),(46,40)]),COAT,5,-.04)
    a.px('#ffd860',(26,31),(26,36),(26,41),(46,32),(47,37))
    # harpoon with a barbed iron head
    a.part(limb([(11,64,1.4),(11,14,1.4)],False),WOOD,2,.05);a.part(poly([(11,-2),(15,6),(18,15),(12.5,11),(12.5,16),(9.5,16),(9.5,11),(4,15),(7,6)]),STEEL,3,.1);a.part(poly([(8,16),(14,16),(14,21),(8,21)]),WOOD,1,.1);a.px('#f4d8a0',(9,17),(11,18),(13,19),(9,20))
    c=[(int(x),int(y)) for x,y in curve([(12,20),(17,25),(14,31),(18,36)],12,False)];a.px('#d8a468',*c);a.px('#7c4a30',*[(x+1,y) for x,y in c])
    a.part(limb([(24,30,5.6),(17,38,5),(13,42,4)]),COAT,5,.06);a.part(poly([(15,36),(21,42),(18,46),(11,41)],True),COAT,2,.12);a.part(oval(11.5,44,4,3.8),SKIN,3,.05);a.px('#a86868',(9,43),(9,45),(12,44),(12,46))
    a.part(oval(24,28,6,4.6),COAT,4,.08)
    # head: scarred jaw, patch, beard
    a.part(poly([(25,12),(44,12),(45,22),(41,29),(34,31),(28,28),(25,21)],True),SKIN,6,.03);a.part(oval(46,20,2.4,3),SKIN,2,-.05);a.px('#ffd860',(46,23),(46,24),(47,24))
    a.part(poly([(25,22),(29,23),(33,22),(38,23),(45,19),(46,27),(41,33),(36,37),(31,34),(26,29)],True),ramp('#2a1622 #4c2a30 #7c4438 #ac6840'),4,.05);a.px('#3c0c18',*[(x,26) for x in range(29,35)]);a.px('#fff0d8',(30,26),(33,26))
    a.part(poly([(28,19),(32,18),(33,23),(28,24)],True),SKIN,2,.12)
    a.px('#ffffff',(28,18),(27,18));a.px('#1c0c18',(27,17),(27,18),(28,17),(29,17));a.flat(oval(36.5,18.5,3.4,2.8),'#1c0c18');a.px('#4c4058',(35,17),(36,17));a.px('#1c0c18',*[(40+i,17-i//2) for i in range(5)]);a.px('#a84850',(31,14),(31,15),(32,16))
    # wide storm hat
    a.part(poly([(25,12),(27,3),(33,-1),(41,0),(46,6),(47,13)],True),COAT,6,.05);a.part(poly([(25,8),(47,8),(48,12),(24,12)]),ramp('#17111f #2c2436 #4c4058'),2)
    a.part(poly([(14,15),(22,10),(36,12),(49,9),(58,14),(50,17),(36,16),(22,17)],True),COAT,3,.1);a.stamp(29,7,'.b.b/bbbb/.bb./b..b',{'b':'#f8f0dc'})
    a.outline();a.save('wrecker')
def chaindiver():
    a=Art()
    SUIT=ramp('#2c1a20 #54342c #885a38 #bc8848 #e4b868 #fce4a4')
    # air tank and hose
    a.part(limb([(56,24,6),(57,40,6)],False),EEL,5,-.05);a.part(poly([(51,28),(63,28),(63,31),(51,31)]),BRASS,2);a.part(poly([(51,39),(64,39),(64,42),(51,42)]),BRASS,2)
    a.part(limb([(56,18,2),(56,10,2),(48,8,2)]),RUST,2);
    for x,y in ((56,16),(56,12),(53,9)):a.px('#e4d0a4',(x-1,y),(x,y),(x+1,y))
    # legs in lead boots
    a.part(limb([(44,47,6.6),(46,54,6)],False),SUIT,5,-.1);a.part(limb([(27,47,6.8),(25,54,6.2)],False),SUIT,5,.02)
    for x,b in ((39,-.05),(16,.05)):a.part(poly([(x,56),(x+15,56),(x+17,63),(x-3,63)]),RUST,4,b);a.part(poly([(x-3,61),(x+17,61),(x+17,64),(x-3,64)]),STEEL,2,b);a.part(poly([(x,54),(x+15,54),(x+15,57),(x,57)]),BRASS,2,b)
    # far arm drags a chain behind
    a.part(limb([(50,30,6),(58,41,5.4),(58,48,4.6)]),SUIT,5,-.08);a.part(oval(58,50,4.6,4.4),WOOD,3,-.03)
    # body
    a.part(poly([(20,28),(50,28),(54,40),(51,52),(36,55),(20,52),(16,40)],True),SUIT,10)
    for p in ([(22,45),(27,48),(26,52)],[(44,46),(48,45),(50,41)]):a.px('#54342c',*[(int(x),int(y)) for x,y in curve(p,10,False)])
    a.part(poly([(16,44),(53,44),(52,50),(17,50)]),WOOD,3)
    for x in (19,27,41):a.part(poly([(x,42),(x+7,42),(x+7,51),(x,51)]),STEEL,2,.05)
    a.part(poly([(34,42),(40,42),(40,51),(34,51)]),BRASS,2,.1);a.px('#2e1818',(36,46),(37,46),(36,47),(37,47))
    # brass collar with bolts
    a.part(poly([(16,31),(22,25),(48,25),(54,31),(50,37),(36,41),(20,37)],True),BRASS,5,.02)
    for x,y in ((20,31),(26,35),(33,37),(41,36),(48,33)):a.px('#fff0b0',(x,y),(x+1,y));a.px('#2e1818',(x,y+1),(x+1,y+1))
    # round helmet
    a.part(oval(34.5,16,16,15.5),BRASS,10,.03);a.part(poly([(21,25),(48,25),(48,29),(21,29)]),BRASS,2,.05)
    a.part(oval(35,1,4,2.6),BRASS,2,.1);a.part(poly([(31,2),(39,2),(39,4),(31,4)]),BRASS,1)
    a.part(oval(48.5,17,3.4,5),BRASS,2,-.1);a.flat(oval(48.8,17,1.8,3.2),'#0a2436');a.px('#2cac9c',(48,16),(48,17))
    a.part(oval(28.5,17,11,10.6),BRASS,3,.1);a.flat(oval(28.5,17,8.6,8.2),'#0a2436')
    g=oval(28.5,17,7.8,7.4);a.flat(g,'#12465a');a.flat(g&(yy>17+(xx-28)*-.3),'#1c7480');a.flat(oval(28,19,5,4.4),'#2cac9c');a.flat(oval(27.5,19.5,3,2.6),'#0a2436')
    for x in (23,31):a.flat(oval(x+1,18.5,2,1.8),'#ffe45c');a.px('#ffffff',(x,18))                 # two lamps for eyes
    a.px('#e0ffe0',(23,12),(24,11),(25,11),(22,13),(33,23),(34,22));a.px('#ffffff',(24,12))
    for t in range(8):
        x,y=28.5+9.8*math.cos(t*math.pi/4+.4),17+9.4*math.sin(t*math.pi/4+.4);a.px('#fff0b0',(int(x),int(y)));a.px('#5c3422',(int(x)+1,int(y)+1))
    # near arm swings a chain with a hook
    a.part(limb([(20,33,6.6),(12,40,6),(9,44,5)]),SUIT,6,.05);a.part(poly([(5,41),(12,38),(16,44),(9,48)],True),BRASS,2,.05);a.part(oval(7.5,47,4.8,4.6),WOOD,3,.05)
    a.part(oval(20,31,7,5.6),SUIT,5,.06)
    for i,(x,y) in enumerate(((7,41),(6,36),(5,31),(4,26),(4,21),(5,16))):
        m=oval(x,y,2.4,3.2)&~oval(x,y,.9,1.7) if i%2 else oval(x,y,1.4,3.2);a.part(m,STEEL,1,.1)
    a.part(limb([(6,13,1.8),(7,5,1.8),(4,0,1.8),(-0,3,1.6),(0,7,1.2)]),STEEL,2,.1);a.part(poly([(-2,9),(0,4),(4,8)]),STEEL,1,.1)
    # bubbles
    for x,y,r in ((50,2,1.8),(56,-0,1.2),(62,5,2)):a.flat(oval(x+.5,y+.5,r+.5,r+.5),'#74e4b4');a.flat(oval(x+.5,y+.5,r-.5,r-.5),'#1c7480');a.px('#ffffff',(int(x),int(y)))
    a.outline();a.save('deepDiver')

# Galecrest Ridge
WOOL=ramp('#544c74 #8c86ac #c0bcd0 #e8e2d8 #fbf6ea #ffffff')
FLINT=ramp('#4c2018 #8c4824 #cc8430 #f4b850 #ffe08c #fff8d0')
HIDE=ramp('#2c2640 #4c4464 #746c8c #a49cb4 #d0c8d4')
def flintram():
    a=Art()
    # far legs, near legs, split hooves
    for x,b,y in ((30,-.12,44),(56,-.12,44)):
        a.part(limb([(x,y,4),(x+1,58,2.6)],False),HIDE,3,b);a.part(poly([(x-3,58),(x+4,58),(x+5,63),(x-4,63)]),FLINT,2,b)
    # wool body made of curls
    a.part(poly([(20,32),(28,23),(42,20),(56,23),(63,32),(63,43),(57,51),(42,53),(28,51),(20,44)],True),WOOL,10,-.05)
    for x,y,r in ((60,30,5),(62,38,5),(59,46,5),(51,50,5),(41,51,5),(31,49,5),(54,24,5.4),(44,21,5.4),(34,23,5.4),(56,37,5.6),(46,41,5.6),(36,42,5.6),(48,31,5.8),(38,32,5.8)):a.part(oval(x,y,r,r*.9),WOOL,5,.04)
    for x,y in ((56,37),(46,41),(36,42),(48,31),(38,32),(54,24),(44,21),(61,45)):a.px('#c0bcd0',(x-1,y),(x,y+1),(x+1,y+1),(x+2,y),(x+1,y-1))
    # knapped flint along the back
    for x,y,h,b in ((37,22,8,.08),(45,20,11,.05),(53,22,9,0),(60,27,7,-.05)):a.part(poly([(x-4,y+1),(x-2,y-h*.6),(x+1,y-h),(x+4,y-h*.4),(x+4,y+2)]),HIDE,2,b+.1);a.px('#ffffff',(x-1,int(y-h*.6)))
    a.part(oval(65,33,2.8,3.6),WOOL,3)
    for x,b in ((24,.05),(49,.05)):
        a.part(limb([(x,46,4.6),(x-1,58,3)],False),HIDE,3,b);a.part(poly([(x-5,57),(x+3,57),(x+4,63),(x-6,63)]),FLINT,2,b);a.px('#4c2018',(x-1,60),(x-1,61),(x-1,62))
    # neck ruff and lowered head
    for x,y,r in ((27,37,7),(22,42,5.4),(26,28,6)):a.part(oval(x,y,r,r),WOOL,6,.04)
    a.part(limb([(16,28,7.6),(10,37,6.2),(5,43,4.6)]),HIDE,7,.08)
    a.part(oval(4,44,4,3.2),HIDE,3,.16);a.px('#2c2640',(1,43),(2,44),(1,47),(2,48),(3,48),(4,48),(5,47))
    a.part(poly([(8,24),(18,20),(23,25),(18,29),(10,29)],True),WOOL,4,.08)
    a.flat(oval(9,33.5,3,2.4),'#2c2640');a.flat(oval(9,33.5,2.1,1.6),'#ffd848');a.px('#1c0c18',(8,33),(9,33));a.part(poly([(4,30),(13,31),(13,33),(4,32)]),HIDE,1,.1)
    # great curled horn
    a.part(limb([(15,21,4.6),(23,14,5.6),(33,17,5.8),(36,27,5.4),(30,35,4.6),(22,34,3.8),(19,28,2.8),(23,25,1.6)]),FLINT,5,.03)
    for p in (((22,9),(24,18)),((30,10),(28,20)),((38,17),(31,22)),((41,27),(31,27)),((34,38),(29,31)),((24,38),(23,31))):
        c=curve([p[0],p[1]],9,False);a.px('#8c4824',*[(int(x),int(y)) for x,y in c])
    # sparks off the brow
    for x,y in ((7,20),(3,25),(12,14)):a.px('#ffe08c',(x,y),(x-1,y),(x+1,y),(x,y-1),(x,y+1));a.px('#ffffff',(x,y))
    a.outline();a.save('stoneRam')
VIOL=ramp('#28103c #4c2068 #7c3c98 #ac60c4 #dc94e8 #fcd4ff')
FAIR=ramp('#5c4470 #9c84b0 #ccb8d4 #ece0ec #ffffff')
def cliffsiren():
    a=Art()
    def wing(f,b,o=0):
        q=lambda x:35+f*x+o
        for i,(u,v) in enumerate(((30,30),(32,21),(31,11),(28,2),(22,0))):a.part(limb([(q(10),30-i,4.4),(q(6+u*.55),(30+v)/2-2,4.2),(q(u),v+1,1.7)]),WOOL,4,b+i*.02);a.px('#7c3c98',(int(q(u)),int(v)+1),(int(q(u-1)),int(v)+2))
        a.part(limb([(q(7),31,5.4),(q(14),22,5.2),(q(20),10,3.6)]),WOOL,5,b+.08)
    wing(1,-.08);wing(-1,.06)
    # tail feathers and taloned legs
    for x,y in ((49,57),(54,52),(45,60)):a.part(limb([(38,42,4),(x,y,2.4)],False),VIOL,3,-.08);a.px('#fcd4ff',(x,y),(x+1,y+1))
    for x,b in ((29,.05),(40,-.05)):
        a.part(limb([(x,46,4.4),(x,53,3)],False),WOOL,3,b);a.part(limb([(x,53,1.8),(x,60,1.6)],False),BEAK,2,b);a.part(poly([(x+2,58),(x-5,60),(x-7,63),(x-3,62),(x-1,64),(x+1,62),(x+5,64),(x+4,60)]),BEAK,2,b)
    # feathered dress
    a.part(poly([(26,28),(43,28),(44,37),(48,47),(43,50),(39,51),(35,55),(31,51),(26,50),(21,47),(25,37)],True),VIOL,8)
    for y,l,r in ((36,27,43),(41,26,45),(46,25,46)):
        for x in range(l,r,4):a.px('#dc94e8',(x,y),(x+1,y+1),(x+2,y));a.px('#4c2068',(x,y+1),(x+1,y+2),(x+2,y+1))
    a.part(poly([(25,33),(44,33),(44,36),(25,36)]),CROWN,2);a.part(oval(34.5,34.5,2.8,2.6),SEA,2,.1)
    for x,y,r in ((27,28,4),(32,30,4),(38,30,4),(43,28,4)):a.part(oval(x,y,r,r*.8),WOOL,3,.05)
    # hair streaming behind, then the face
    a.part(poly([(24,14),(30,4),(41,3),(48,10),(56,8),(51,15),(60,20),(51,21),(54,29),(46,27),(42,31),(28,29),(23,23)],True),VIOL,7,-.03)
    a.part(poly([(25,12),(38,11),(41,18),(38,26),(32,29),(27,25),(24,19)],True),FAIR,5,.05)
    for x in (27,35):a.flat(poly([(x-1,15),(x+3,16),(x+3,18),(x-1,18)]),'#28103c');a.px('#7cf4e0',(x,16),(x+1,16),(x,17));a.px('#ffffff',(x,16))
    a.px('#4c2068',(25,13),(26,13),(27,14),(28,14),(34,14),(35,14),(36,13),(37,13));a.px('#9c84b0',(31,18),(31,19),(30,19))
    a.flat(oval(31.5,23.5,2.6,3),'#4c1038');a.flat(oval(31.5,25,1.6,1.2),'#e0587c');a.px('#ffffff',(30,21),(32,21))
    a.part(poly([(24,16),(25,8),(31,3),(40,4),(43,13),(43,24),(40,18),(38,11),(32,9),(27,11)],True),VIOL,4,.08)
    a.part(poly([(25,8),(29,6),(35,6),(41,9),(40,11),(34,9),(28,9)]),CROWN,2,.05)
    for x,h in ((29,1),(34,-1),(39,1)):a.part(poly([(x-2,7),(x,h),(x+2,8)]),WOOL,2,.08)
    # the cry
    for r in (0,4,8):a.px('#fcd4ff' if r else '#ffffff',*[(int(19-r-math.cos(t)*3),int(24+math.sin(t)*(4+r*.6))) for t in (-1,-.7,-.35,0,.35,.7,1)])
    a.outline();a.save('cliffSiren')
BLUE=ramp('#121a30 #22344c #3c5874 #5c84a4 #94b8c8 #d8f0f0')
def sparkbeetle():
    a=Art()
    # six jointed legs
    for f in (-1,1):
        for i,(kx,ky,ex,ey) in enumerate(((28,24,33,32),(31,38,34,48),(26,50,31,62))):
            q=lambda x:35+f*x;b=.04 if f<0 else -.08
            a.part(limb([(q(17),(32,40,48)[i],2.8),(q(kx),ky,2.4),(q(ex),ey,1.2)],False),FLINT,2,b);a.part(oval(q(kx),ky,2.6,2.4),BLUE,2,b+.05)
    # wing cases
    a.part(oval(35,40,22,22),BLUE,11,.02)
    a.part(poly([(33,20),(37,20),(38,62),(32,62)]),FLINT,2)
    for f in (-1,1):
        q=lambda x:35+f*x
        a.part(poly([(q(7),24),(q(12),26),(q(13),42),(q(9),57),(q(5),59),(q(7),42)],True),FLINT,3,.06 if f<0 else -.03)
        for y in (32,40,48):a.flat(oval(q(16.5),y,2.2,2.6),'#22344c');a.flat(oval(q(16.2),y-.3,1.3,1.6),'#7cf0ff');a.px('#ffffff',(int(q(16.2)),y-1))
    for y in (30,38,46,54):a.px('#4c2018',*[(x,y) for x in range(33,37)])
    # thorax and head
    a.part(poly([(17,24),(22,15),(35,12),(48,15),(53,24),(45,30),(35,31),(25,30)],True),BLUE,7,.05);
    a.part(oval(35,13,11,8.4),BLUE,6,.06)
    for x in (29,40):a.flat(oval(x+.5,14,3.8,3.4),'#121a30');a.flat(oval(x+.5,14,2.8,2.4),'#ffd848');a.px('#ffffff',(x-1,13));a.px('#3c0c18',(x,14),(x,15),(x+1,14),(x+1,15))
    for f in (-1,1):a.part(poly([(35+f*1,12),(35+f*10,7),(35+f*11,10),(35+f*2,14)]),BLUE,1,.12)
    for f,b in ((-1,.06),(1,-.03)):a.part(limb([(35+f*3,19,1.8),(35+f*5,23,1.6),(35+f*3,27,1.1)]),FLINT,2,b)
    # forked horns
    for f,b in ((-1,.06),(1,-.03)):
        q=lambda x:35+f*x
        a.part(limb([(q(5),6,2.8),(q(12),4,2.8),(q(14),-1,1.6)]),FLINT,3,b);a.part(limb([(q(12),5,2),(q(20),4,1.8),(q(22),0,1)]),FLINT,2,b)
    # arcs of lightning
    for pts in ([(22,0),(27,3),(30,0),(35,4),(39,0),(43,3),(48,0)],[(3,18),(6,21),(3,24),(7,28)],[(66,16),(63,20),(67,23),(64,26)]):
        c=[]
        for (x,y),(u,v) in zip(pts,pts[1:]):
            n=max(abs(u-x),abs(v-y));c+=[(round(x+(u-x)*t/n),round(y+(v-y)*t/n)) for t in range(n+1)]
        a.px('#7cf0ff',*[(x,y+1) for x,y in c]);a.px('#ffffff',*c)
    a.outline();a.save('boltBug')
GALE=ramp('#141c3c #24407c #3478b8 #5cb0e0 #a0e8fc #f0ffff')
def kiteguard():
    a=Art()
    # the kite on its back, with a bowed tail
    k=poly([(50,-1),(68,17),(54,42),(34,16)]);a.part(k,GALE,3,-.03)
    a.flat(k&(((xx>50)&(yy<17+(xx-50)*.0))|((xx<=50)&(yy>=16))),'#ecf4f4');e=k&~(shift(k,1,0)&shift(k,-1,0)&shift(k,0,1)&shift(k,0,-1));a.flat(e,'#8c5c30')
    for p in ([(50,0),(52,20),(54,41)],[(35,16),(51,16),(67,17)]):a.px('#8c5c30',*[(int(x),int(y)) for x,y in curve(p,16,False)])
    c=curve([(55,42),(62,47),(57,53),(64,60)],10,False);a.px('#e8d0a0',*[(int(x),int(y)) for x,y in c])
    for x,y,q in ((61,46,'#f07c50'),(58,53,'#ffd860'),(63,59,'#f07c50')):a.stamp(x-2,y-1,'o...o/oo.oo/o...o',{'o':q})
    # legs
    for x,b in ((38,-.08),(26,.04)):a.part(limb([(x,45,5),(x-1,55,4)],False),BLUE,4,b);a.part(poly([(x-6,54),(x+4,54),(x+5,63),(x-9,63),(x-8,59)]),FUR,3,b-.08);a.part(poly([(x-6,53),(x+5,53),(x+5,56),(x-6,56)]),BLUE,2,b)
    # far arm with a small round shield
    a.part(limb([(44,28,5),(51,35,4.4),(50,42,4)]),BLUE,4,-.08);a.part(oval(52,42,7.6,8),BLUE,3,-.02);a.part(oval(52,42,5.4,5.8),GALE,3);a.part(oval(52,42,2.2,2.2),CROWN,2,.1)
    # quilted coat, sash and scarf
    a.part(poly([(22,25),(45,25),(46,38),(50,53),(41,51),(35,55),(28,51),(18,53),(22,38)],True),BLUE,8,.03)
    for x,y in ((28,33),(34,33),(40,33),(31,37),(37,37),(26,48),(32,49),(39,48),(44,49)):a.px('#22344c',(x,y),(x+1,y+1),(x-1,y+1),(x,y+2));
    a.part(poly([(21,40),(47,40),(47,45),(21,45)]),GALE,3,.04);a.part(poly([(28,41),(33,41),(34,55),(29,58),(27,50)]),GALE,2,.08);a.part(oval(30.5,42.5,3,3),CROWN,2,.08)
    # wind lance
    a.part(limb([(11,64,1.4),(11,12,1.4)],False),ramp('#141c3c #2c4478 #4c74b0 #8cb4dc'),2,.05)
    a.part(poly([(11,-2),(15,5),(14,14),(8,14),(7,5)]),GALE,3,.12);a.part(poly([(1,9),(8,13),(8,17),(4,16)]),GALE,2,.12);a.part(poly([(21,9),(14,13),(14,17),(18,16)]),GALE,2,.02);a.part(poly([(7,14),(15,14),(15,18),(7,18)]),CROWN,2)
    c=curve([(13,18),(19,21),(16,26),(22,29)],10,False);a.px('#a0e8fc',*[(int(x),int(y)) for x,y in c],*[(int(x),int(y)+1) for x,y in c])
    a.part(limb([(24,29,5.6),(17,37,5),(13,42,4)]),BLUE,5,.06);a.part(poly([(12,36),(19,41),(16,46),(9,42)],True),FUR,2);a.part(oval(11.3,44,4,3.8),SKIN,3,.05);a.px('#a86868',(9,43),(9,45),(12,44),(12,46))
    a.part(oval(23,27,6.6,5),FUR,4);a.part(oval(45,27,5.6,4.6),FUR,4,-.08)
    # head in a hood and goggles, scarf flying
    a.part(poly([(42,24),(51,21),(58,25),(66,22),(61,29),(52,29),(43,30)],True),GALE,3,-.02)
    a.part(oval(34,15,11.5,12),BLUE,7,.04)
    a.part(poly([(25,12),(37,11),(40,18),(37,25),(28,25),(24,19)],True),SKIN,4,.03)
    a.part(poly([(22,22),(30,24),(40,22),(46,24),(43,31),(32,32),(24,29)],True),GALE,4,.06);a.px('#24407c',(28,27),(33,28),(38,27))
    a.part(poly([(22,14),(43,13),(43,17),(22,18)]),WOOD,1)
    for x in (27.5,36):a.part(oval(x,16,4.4,4.2),CROWN,2,.05);a.flat(oval(x,16,2.8,2.6),'#ffb43c');a.flat(oval(x-.6,15.4,1.6,1.2),'#ffeca0');a.px('#ffffff',(int(x)-1,14))
    a.part(poly([(23,12),(26,5),(35,2),(43,6),(46,13),(35,9)],True),BLUE,4,.1);a.part(poly([(38,5),(45,-1),(56,1),(49,4),(43,9)],True),GALE,3,.08);a.part(oval(39,6,2.4,2.4),CROWN,2,.1)
    a.outline();a.save('kiteGuard')
def hailgryphon():
    a=Art()
    LION=ramp('#4c2018 #8c4824 #c47c30 #e8a848 #fcd47c #fff0b8')
    ICE=ramp('#24407c #5ca4dc #a8e4fc #f4ffff')
    def wing(o,b):
        for i,(x,y,u,v) in enumerate(((44,34,64,24),(43,31,64,14),(41,28,62,5),(38,26,56,0),(35,25,48,0))):
            a.part(limb([(x+o,y,4.6),((x+u)/2+o,(y+v)/2-1,4.2),(u+o,v+2,2)]),WOOL,4,b+(i-2)*.03);a.part(poly([(u+o-3,v+3),(u+o+1,v),(u+o+3,v+4),(u+o,v+7)]),ICE,2,b+.05)
        a.part(limb([(30+o,35,6.6),(39+o,25,6.2),(47+o,13,4.4)]),WOOL,6,b+.08)
    wing(-14,-.12)
    # tail with a tuft, haunch and hind legs
    a.part(limb([(59,45,2.4),(65,42,2),(64,34,1.8)]),LION,2,-.05);a.part(poly([(64,37),(60,33),(63,26),(67,31),(67,35)],True),LION,3,.05)
    a.part(limb([(56,48,5),(60,54,3.6),(56,60,3)]),LION,4,-.12);a.part(oval(54,61.5,5,2.6),LION,2,-.08)
    a.part(poly([(26,34),(40,31),(56,34),(63,42),(60,50),(46,52),(28,51)],True),LION,9)
    a.part(limb([(50,46,7.4),(55,53,4.4),(49,59,3.2)]),LION,6,.03);a.part(oval(46.5,61.5,5.6,2.8),LION,2,.08);a.px('#4c2018',(43,62),(45,62),(47,62))
    # front talons
    for x,b in ((32,-.1),(22,.03)):
        a.part(limb([(x,44,5),(x-1,53,3)],False),WOOL,4,b);a.part(limb([(x-1,53,1.9),(x-1,60,1.7)],False),BEAK,2,b);a.part(poly([(x+2,58),(x-6,60),(x-9,63),(x-4,62),(x-2,64),(x,62),(x+3,64),(x+4,60)]),BEAK,2,b)
    # feathered chest and neck
    a.part(poly([(12,24),(20,17),(30,22),(38,33),(38,45),(29,51),(19,48),(13,38)],True),WOOL,8,.02)
    for x,y in ((18,32),(23,36),(28,40),(18,40),(23,44),(29,33),(32,45)):a.px('#8c86ac',(x,y),(x+1,y+1),(x+2,y+1),(x+3,y));a.px('#ffffff',(x+1,y),(x+2,y))
    # head
    a.part(oval(18,17,10,9.6),WOOL,7,.06)
    for p in ([(24,10),(33,4),(30,11)],[(26,14),(37,11),(31,18)],[(26,19),(36,20),(29,24)],[(20,8),(26,0),(26,9)]):a.part(poly(p),WOOL,2,.0);a.px('#5ca4dc',(int(p[1][0])-1,int(p[1][1])+1))
    a.part(poly([(12,12),(5,13),(-1,18),(-1,25),(1,29),(4,25),(9,23),(14,22)],True),BEAK,4,.05);a.part(poly([(13,22),(6,24),(8,27),(15,26)],True),BEAK,2,-.1);a.px('#6c2c1c',(4,17),(5,17),*[(x,22) for x in range(6,14)])
    a.flat(oval(15,15.5,3.4,3),'#24203c');a.flat(oval(15,15.5,2.4,2),'#7cf0ff');a.px('#1c0c18',(13,15),(14,15),(14,16));a.px('#ffffff',(15,14));a.part(poly([(9,10),(20,12),(21,14),(9,13)]),HIDE,1,.05)
    wing(0,.03)
    # hail
    for x,y,r in ((6,3,1.8),(3,36,1.6),(7,46,2.2),(58,57,0),(13,-0,1.2)):
        if r:a.part(oval(x+.5,y+.5,r+.4,r+.4),ICE,2,.1);a.px('#ffffff',(x,y))
    a.outline();a.save('hailWing')

# Drowned Vesper
def wakelantern():
    a=Art()
    # cold flames above and ghostly arms at the sides
    for p,b in (([(20,24),(14,14),(17,4),(23,11),(27,2),(31,9),(35,-1),(40,9),(45,3),(47,12),(54,6),(55,16),(49,25)],-.04),([(25,22),(23,14),(28,9),(32,14),(35,6),(39,14),(43,9),(46,16),(44,22)],.18)):a.part(poly(p,True),GALE,6,b,False)
    a.flat(poly([(30,21),(31,15),(35,11),(38,15),(39,21)],True),'#f0ffff')
    for f,b in ((-1,.06),(1,-.04)):
        q=lambda x:34.5+f*x
        a.part(limb([(q(14),33,3.6),(q(23),37,3.2),(q(29),29,2.6),(q(30),23,1.8)]),GALE,4,b)
        for u,v in ((25,18),(29,16),(33,19)):a.part(limb([(q(30),24,1.5),(q(u),v,.9)],False),GALE,2,b+.1)
    # tail of cold fire below
    a.part(poly([(25,50),(44,50),(42,56),(46,59),(39,59),(35,65),(33,60),(27,62),(29,56)],True),GALE,5,.0);a.part(poly([(31,51),(39,51),(37,57),(33,61),(33,56)],True),GALE,3,.2,False)
    # lantern body
    a.part(poly([(20,24),(49,24),(46,50),(23,50)]),BRASS,5)
    g=poly([(25,29),(44,29),(42,46),(27,46)]);a.flat(g,'#94582c');a.flat(g&oval(34.5,39,9,10),'#f2be5c');a.flat(g&oval(34.5,40,7,8),'#ffe88c');a.flat(g&oval(34.5,42,4.4,4.6),'#fffbe0')
    e=(shift(g,1,0)|shift(g,-1,0)|shift(g,0,1)|shift(g,0,-1))&~g;a.flat(e,'#2e1818')
    # a face in the glass
    for x in (29,37):a.flat(poly([(x,33.5),(x+4,33.5) if x>30 else (x+4,35.5),(x+4,38),(x+1,38)] if x<30 else [(x,35.5),(x+4,33.5),(x+3,38),(x,38)]),'#3c1414');a.px('#7cf0ff',(x+1,36),(x+2,36))
    a.flat(poly([(29,41),(40,41),(38,45),(31,45)]),'#3c1414');a.px('#fffbe0',(31,41),(33,41),(35,41),(37,41),(32,44),(36,44))
    # caps, ribs and a carrying ring
    a.part(poly([(16,22),(27,18),(42,18),(53,22),(51,27),(18,27)]),BRASS,4,.06);a.part(poly([(18,48),(51,48),(54,53),(15,53)]),BRASS,3,.05)
    for x,y in ((20,24),(27,22),(34,21),(41,22),(48,24),(20,50),(30,50),(39,50),(49,50)):a.px('#fff0b0',(x,y));a.px('#5c3422',(x+1,y+1))
    a.px('#48c8a8',(17,26),(18,28),(52,26),(51,28),(17,52),(52,54),(23,46),(22,45));a.px('#1f8a84',(18,27),(51,27),(23,47))
    for x,y in ((8,8),(60,10),(12,54),(57,53)):a.px('#5cb0e0',(x-1,y),(x+1,y),(x,y-1),(x,y+1));a.px('#ffffff',(x,y))
    a.outline();a.save('wakeLight')
BONE=ramp('#50485c #8c8490 #c0b8b4 #e8e0d0 #fffbec')
def drownedarcher():
    a=Art()
    # ragged cloak
    a.part(poly([(33,14),(48,14),(56,28),(60,44),(65,58),(58,56),(56,63),(50,57),(45,63),(39,57),(33,62),(28,56),(30,38)],True),SEA,8,-.14)
    # legs and quiver
    a.part(limb([(50,14,3),(58,26,3)],False),WOOD,3,-.05)
    for x,y in ((48,5),(52,4),(55,8)):a.part(limb([(x+1,y+8,.9),(x,y,.9)],False),WOOD,1);a.part(poly([(x-2,y-3),(x+2,y-4),(x+3,y+2),(x-1,y+3)]),FROST,1,.1)
    for x,b in ((47,-.1),(35,.02)):a.part(limb([(x,46,4.2),(x-1,56,3.4)],False),SEA,4,b-.05);a.part(poly([(x-6,55),(x+3,55),(x+4,63),(x-9,63),(x-7,59)]),WOOD,3,b)
    # bone plates over a soaked tunic
    a.part(poly([(32,24),(48,24),(50,38),(51,50),(43,48),(38,51),(31,48),(31,36)],True),SEA,7)
    for y in (30,34,38):
        a.part(limb([(33,y,1.3),(40,y+1.6,1.5),(47,y,1.3)]),BONE,2,.05)
    a.part(poly([(30,42),(50,42),(50,46),(30,46)]),BONE,2);a.px('#50485c',*[(x,44) for x in range(33,50,4)]);a.part(oval(39.5,44,3,3),BRASS,2,.05)
    # draw arm pulls the string back behind the cheek
    a.part(limb([(46,27,4.8),(55,31,4.2),(48,34,3.2)]),SEA,4,-.02);
    # bow and string
    a.part(limb([(18,-0,1.4),(9,10,2),(4,24,2.4),(3,30,2.6),(4,36,2.4),(9,50,2),(18,60,1.4)]),BONE,3,.06)
    for y in (12,20,40,48):a.px('#1f8a84',*[(x,y) for x in range(1,14) if a.c[y+PAD,x+PAD,3]])
    a.part(limb([(3,27,2.8),(3,33,2.8)],False),WOOD,2,.05)
    for p,q in (((18,0),(43,28)),((43,28),(18,60))):
        n=max(abs(q[0]-p[0]),abs(q[1]-p[1]));a.px('#d8f4e8',*[(round(p[0]+(q[0]-p[0])*t/n),round(p[1]+(q[1]-p[1])*t/n)) for t in range(n+1)])
    # bow arm along the arrow
    a.part(limb([(34,27,4.8),(22,31,4.2),(11,31,3.4)]),SEA,4,.06);a.part(poly([(17,28),(25,27),(26,34),(18,35)]),BONE,2,.05);a.part(oval(6.5,31,3.8,3.8),GLOW,3,.05)
    # arrow with a barbed cold tip, laid over the bow hand
    a.flat((yy>26)&(yy<27)&(xx>2)&(xx<44),'#f4d8a0');a.flat((yy>27)&(yy<28)&(xx>2)&(xx<44),'#7c4a30');a.part(poly([(-1,27),(6,23),(5,27),(6,31)]),FROST,2,.15)
    a.part(poly([(37,24),(42,24),(44,27),(42,30),(37,30),(39,27)]),FROST,1,.1)
    a.part(oval(44,30,3.8,3.6),GLOW,3,.08);a.px('#0c3434',(42,29),(42,31),(45,32))
    a.part(oval(34,25,5.4,4.4),BONE,3,.02);a.part(oval(47,25,5,4.2),BONE,3,-.08)
    # hood with a drowned face
    a.part(poly([(28,14),(32,4),(41,-1),(48,5),(53,13),(50,23),(41,27),(31,24)],True),SEA,7,.04);a.flat(poly([(28,12),(38,9),(42,15),(39,23),(31,23),(27,18)],True),'#062028')
    a.part(poly([(29,14),(37,12),(40,17),(37,22),(31,22)],True),GLOW,4,-.05)
    for x in (30,35):a.flat(oval(x+.5,17,2,1.9),'#062028');a.px('#ffe45c',(x,17));a.px('#ffffff',(x,16))
    a.px('#062028',(31,20),(32,21),(33,20),(34,21),(35,20))
    a.px('#9cf4cc',(52,18),(53,19),(54,45),(58,52),(29,57),(45,60));a.stamp(43,1,'g../.gg/..g',{'g':'#1f8a84'})
    a.outline();a.save('tideBow')
def roofgargoyle():
    a=Art();ROCK=ramp('#1a1e30 #343e56 #54667e #7c94a6 #a8bec4 #dce8e4')
    def wing(f,b):
        q=lambda x:34+f*x
        m=poly([(q(5),34),(q(9),20),(q(17),8),(q(27),1),(q(33),6),(q(34),18),(q(33),32),(q(27),26),(q(24),35),(q(18),29),(q(14),38)]);a.part(m,ROCK,6,b-.16)
        for u,v in ((33,31),(24,34),(15,36)):a.part(limb([(q(26),3,1.4),(q((26+u)/2+1),(3+v)/2,1.2),(q(u),v,.8)],False),ROCK,2,b+.05)
        a.part(limb([(q(6),32,3),(q(12),16,2.6),(q(26),2,1.9)]),ROCK,3,b+.06);a.part(poly([(q(24),3),(q(27),-2),(q(29),4)]),BONE,1,.1)
    wing(1,-.05);wing(-1,.05)
    # tail and crouched haunches
    a.part(limb([(46,54,3.4),(57,57,3),(64,50,2.6),(61,43,2)]),ROCK,3,-.05);a.part(poly([(58,45),(60,37),(65,41),(64,46)]),ROCK,2)
    for f,b in ((1,-.08),(-1,.05)):
        q=lambda x:34+f*x
        a.part(limb([(q(11),46,7),(q(17),52,5.6),(q(12),59,4)]),ROCK,6,b)
        a.part(poly([(q(6),57),(q(17),57),(q(20),63),(q(4),63)]),ROCK,3,b+.06)
        for x in (6,11,16):a.px('#fffbec',(int(q(x)),62),(int(q(x)),61))
    a.part(poly([(22,30),(46,30),(49,44),(43,56),(25,56),(19,44)],True),ROCK,9)
    for y in (40,45,50):a.px('#343e56',*[(x,y+abs(x-34)//5) for x in range(27,42)]);a.px('#a8bec4',*[(x,y+1+abs(x-34)//5) for x in range(28,38,2)])
    # long arms planted between the feet
    for f,b in ((1,-.06),(-1,.07)):
        q=lambda x:34+f*x
        a.part(limb([(q(12),32,5.4),(q(17),42,4.2),(q(9),52,3.6)]),ROCK,5,b);a.part(oval(q(7.5),56,4.6,3.6),ROCK,3,b+.05)
        for x in (5,8,11):a.px('#fffbec',(int(q(x)),59),(int(q(x)),60))
    # head: horns, heavy brow and a drain-spout mouth
    for f,b in ((1,-.03),(-1,.06)):
        q=lambda x:34+f*x
        a.part(poly([(q(9),20),(q(19),13),(q(17),21),(q(10),26)]),ROCK,3,b);a.part(limb([(q(8),14,3),(q(12),7,2.4),(q(9),1,1.4)]),BONE,3,b)
    a.part(poly([(23,14),(28,9),(40,9),(45,14),(46,25),(41,33),(27,33),(22,25)],True),ROCK,7,.06)
    a.part(poly([(22,17),(33,20),(35,20),(46,17),(46,21),(36,24),(32,24),(22,21)]),ROCK,2,.12)
    for x in (26,37):a.flat(poly([(x,21),(x+5,22) if x<30 else (x+5,20.6),(x+5,25),(x,25)]),'#1a1e30');a.px('#ffd848',(x+1,23),(x+2,23),(x+3,23));a.px('#fff8c0',(x+1+(x<30),23))
    a.flat(poly([(27,27),(41,27),(39,32),(29,32)]),'#101424');a.px('#fffbec',(28,27),(28,28),(31,27),(36,27),(39,27),(39,28),(33,31),(35,31))
    # lake water still runs out of it, moss in the seams
    a.px('#5cc8d8',*[(33,y) for y in range(30,40)],*[(34,y) for y in range(31,43)]);a.px('#e0ffff',(33,33),(34,36),(34,40),(33,38))
    a.px('#30b48c',(20,31),(21,32),(22,31),(47,33),(48,34),(15,18),(52,14),(27,55),(41,53),(42,54),(24,46),(52,57));a.px('#7cf0b4',(21,31),(47,34),(41,54))
    a.px('#1a1e30',(41,11),(40,12),(41,13),(40,14),(25,37),(26,38),(26,39),(44,38),(43,39))
    a.outline();a.save('roofFiend')
def inkslime():
    a=Art();INK=ramp('#0c0a22 #1e1a40 #342e62 #504a92 #7a78cc #c8ccff')
    # splashes thrown up
    for x,y,r in ((14,9,2.6),(46,4,2),(66,9,1.8),(5,25,1.8)):a.part(oval(x,y,r,r),INK,2,.1)
    # tentacle of ink and the spreading pool
    a.part(limb([(53,48,6),(61,45,4.8),(64,36,3.6),(60,28,2.8),(63,21,2),(66,17,1)]),INK,5,-.04)
    a.part(poly([(1,57),(10,52),(22,55),(46,54),(60,51),(68,57),(66,63),(50,64),(20,64),(3,63)],True),INK,4,-.06)
    # body
    a.part(poly([(8,50),(12,34),(20,22),(27,17),(31,9),(37,17),(47,21),(56,33),(61,49),(56,60),(35,62),(13,60)],True),INK,13,.03)
    for x,y,n in ((14,48,9),(24,52,8),(47,50,9),(55,46,8)):a.px('#7a78cc',*[(x,y+i) for i in range(n)]);a.px('#1e1a40',*[(x+1,y+i) for i in range(n+1)])
    a.flat(oval(23,28,4.4,2.6,-38),'#c8ccff');a.flat(oval(17,36,1.6,2.4,20),'#c8ccff')
    # things it swallowed: a quill, a page, a small bell
    a.part(poly([(44,33),(54,37),(51,47),(41,43)]),BONE,2,-.12);a.px('#50485c',*[(45+i,36+i//3) for i in range(6)],*[(44+i,39+i//3) for i in range(6)])
    a.part(limb([(39,30,.8),(49,16,.8)],False),BONE,1);a.part(poly([(44,20),(48,10),(55,5),(54,13),(48,20)],True),GLOW,3,.05);a.px('#0c3434',*[(47+i,18-int(i*1.6)) for i in range(6)])
    # face
    for x,r in ((22,5),(35,5)):a.flat(oval(x,37,r+.6,r),'#0c0a22');a.flat(oval(x,37.4,r-1,r-1.4),'#ffd848');a.flat(oval(x-1,36.4,1.8,1.2),'#fff8c0');a.flat(oval(x-1,38,1.4,2),'#0c0a22')
    a.part(poly([(15,30),(28,34),(28,37),(15,34)]),INK,2,.1);a.part(poly([(42,30),(30,34),(30,37),(42,34)]),INK,2,.05)
    m=poly([(16,46),(24,48),(34,48),(42,45),(39,55),(29,59),(20,55)],True);a.flat(m,'#0c0a22');a.flat(m&(yy>52),'#167064');a.flat(m&(yy>54)&oval(29,57,7,4),'#30b48c');a.px('#e4ffe8',(19,48),(23,49),(23,50),(28,49),(33,49),(33,50),(38,48));a.px('#7cf0b4',(27,55),(28,55))
    a.px('#7cf0b4',(12,58),(13,58),(58,57),(48,60));a.px('#ffffff',(12,8),(45,3),(65,8))
    a.outline();a.save('inkOoze')
def oathguard():
    a=Art();VOW=ramp('#100e26 #24214a #3f3c78 #625fae #8f90dc #ccd0ff')
    # torn cape
    a.part(poly([(24,22),(46,22),(56,36),(61,50),(66,61),(57,58),(51,63),(44,58),(26,60),(17,63),(18,44)],True),GLOOM,7,-.05)
    # legs
    for x,b in ((41,-.08),(27,.04)):a.part(limb([(x,45,5.2),(x,55,4.4)],False),VOW,4,b);a.part(oval(x-.5,49,4.2,3.6),BRASS,3,b);a.part(poly([(x-6,55),(x+5,55),(x+6,63),(x-9,63),(x-8,60)]),VOW,3,b+.05)
    # plate body and tabard with a bell
    a.part(poly([(21,24),(47,24),(48,36),(45,48),(23,48),(20,36)],True),VOW,8)
    a.part(poly([(27,28),(41,28),(42,46),(40,55),(34,58),(28,55),(26,46)]),ramp('#2a1424 #54243c #88384c #b85c58'),4,.02)
    a.part(poly([(33,32),(36,32),(39,36),(40,40),(29,40),(30,36)]),BRASS,2,.1);a.px('#f2be5c',(34,42),(35,42),(34,31),(35,31));a.px('#f2be5c',*[(x,53) for x in range(29,41,2)])
    a.part(poly([(21,43),(47,43),(47,46),(21,46)]),BRASS,2)
    # far shoulder and bell-shaped shield
    a.part(oval(47,27,7,6),VOW,5,-.05)
    sh=poly([(44,33),(48,28),(57,27),(65,29),(68,34),(67,46),(62,54),(56,58),(49,53),(45,45)],True);a.part(sh,BRASS,5,.02);a.part(poly([(48,34),(56,31),(64,34),(63,45),(56,53),(50,46)],True),VOW,3,.05);a.part(poly([(55,31),(58,31),(58,52),(55,52)]),BRASS,1,.05);a.part(poly([(49,38),(64,38),(64,41),(49,41)]),BRASS,1,.05);a.part(oval(56.5,39.5,3.4,3.4),GLOW,3,.1)
    # head: closed helm, gold wings, soaked plume
    a.part(poly([(37,8),(42,-1),(52,-1),(58,6),(55,14),(50,9),(46,16),(41,13)],True),GLOW,4,-.05)
    a.part(poly([(24,11),(29,4),(39,4),(45,10),(45,22),(40,28),(29,28),(23,22)],True),VOW,7,.06)
    a.part(poly([(22,13),(33,15),(45,13),(45,17),(33,19),(22,17)]),BRASS,2,.06);a.part(poly([(31,15),(35,15),(35,29),(33,31),(31,29)]),BRASS,2,.08)
    for x in (25,36):a.flat(poly([(x,19),(x+5,20),(x+5,23),(x,22)] if x<30 else [(x,20),(x+6,19),(x+6,22),(x,23)]),'#0c0a20');a.px('#7cf0b4',(x+1,20+(x<30)),(x+2,21),(x+3,21));a.px('#ffffff',(x+2,21))
    for x in (27,29,37,39):a.px('#100e26',(x,25),(x,26))
    a.part(poly([(24,13),(18,9),(14,1),(21,4),(26,9)],True),BRASS,3,.1);a.part(poly([(44,12),(48,8),(49,2),(44,5),(41,9)],True),BRASS,3)
    # sword arm; a tide-green blade
    a.part(poly([(8,37),(6,8),(10,-1),(14,8),(12,37)]),ramp('#24407c #5a78c0 #94b4ec #d4e8ff #ffffff'),3,.05);a.px('#30b48c',*[(10,y) for y in range(7,36) if y%6<4])
    a.part(limb([(22,30,5.4),(16,39,4.6),(12,44,4)]),VOW,5,.06);a.part(oval(20,26,8,6.4),VOW,6,.08);a.part(poly([(12,28),(20,31),(28,28),(28,31),(20,34),(12,31)]),BRASS,1,.08)
    a.part(limb([(10,40,1.6),(10,52,1.6)],False),WOOD,1);a.part(poly([(0,35),(10,37),(20,35),(20,39),(10,41),(0,39)]),BRASS,2,.08);a.part(oval(10,53,2.8,2.8),GLOW,2,.1);a.part(oval(11,45.5,4.6,4),VOW,3,.1);a.px('#100e26',(8,45),(8,47),(11,45),(11,47))
    a.px('#48c8a8',(22,38),(23,39),(44,37),(26,57),(41,58),(15,27));
    a.outline();a.save('vowKnight')

# The Heartlands: beasts
TIMBER=ramp('#1c2036 #333c54 #56667c #8094a0 #b0c4c4 #e4f0e4')
FOXY=ramp('#4c1424 #8c2824 #c84424 #ec642c #fc8c44 #ffc484')
CREAM=ramp('#7c5c5c #bca08c #ecd8b8 #fff6e0 #ffffff')
SOCK=ramp('#1c1020 #381c2c #58303c #84504c')
def timberwolf():
    a=Art()
    # raised tail, far legs
    a.part(limb([(56,31,4.4),(62,24,5),(65,15,4.2),(62,7,1.6)]),TIMBER,5,-.04)
    a.part(limb([(56,42,5),(61,49,3.4),(57,56,2.8)]),TIMBER,4,-.16);a.part(poly([(51,57),(60,56),(61,62),(50,62)]),TIMBER,2,-.1)
    a.part(limb([(33,42,4.6),(34,52,3.2),(33,57,2.8)]),TIMBER,4,-.16);a.part(poly([(27,57),(36,56),(37,62),(26,62)]),TIMBER,2,-.1)
    # lean body, darker saddle
    a.part(poly([(20,24),(32,20),(46,23),(58,26),(62,35),(57,44),(47,41),(37,47),(26,48),(18,38)],True),TIMBER,10)
    a.part(poly([(28,21),(32,16),(35,20),(40,17),(43,21),(48,19),(50,23),(57,25),(58,31),(49,29),(44,32),(39,28),(34,31)]),TIMBER,4,-.2,False)
    for x,y in ((38,37),(44,36),(50,36),(42,41),(54,33)):a.px('#333c54',(x,y),(x+1,y+1),(x+2,y+1))
    # near legs
    a.part(limb([(53,37,7),(57,47,4),(52,56,3)]),TIMBER,6,.03);a.part(poly([(45,57),(55,56),(56,63),(43,63),(43,60)]),TIMBER,3,.12);a.px('#1c2036',(46,62),(49,62),(46,61),(49,61))
    a.part(limb([(25,38,6),(23,49,3.8),(23,57,3.2)]),TIMBER,5,.05);a.part(poly([(16,57),(26,56),(27,63),(14,63),(14,60)]),TIMBER,3,.14);a.px('#1c2036',(17,62),(20,62),(17,61),(20,61))
    # shaggy ruff
    a.part(poly([(17,16),(28,13),(34,18),(33,24),(37,28),(32,32),(33,38),(27,38),(26,45),(20,41),(16,43),(14,34)]),TIMBER,7,.04)
    a.part(poly([(14,28),(22,28),(24,34),(22,37),(21,43),(17,39),(14,41),(12,34)]),CREAM,4)
    # ears and head
    a.part(poly([(24,16),(26,4),(32,11),(31,20)]),TIMBER,3,-.12);a.part(poly([(14,15),(16,2),(24,10),(24,18)]),TIMBER,3,.08);a.flat(poly([(17,13),(18,7),(21,12)]),'#84504c')
    a.part(poly([(12,14),(20,11),(28,15),(30,24),(25,31),(16,31),(10,26)],True),TIMBER,7,.06)
    a.part(poly([(13,18),(6,20),(0,22),(-1,26),(4,28),(13,28),(17,24)],True),TIMBER,4,.1)
    a.flat(poly([(2,28),(17,27),(16,31),(8,32),(4,31)]),'#5c1428');a.part(poly([(5,32),(8,31),(18,29),(20,32),(12,35),(6,35)],True),CREAM,2,-.05)
    a.px('#ffffff',(2,28),(2,29),(5,28),(5,29),(6,28),(9,28),(12,28),(7,31),(10,30),(14,29));a.part(oval(1,22.6,2.6,2),SOCK,1,-.1);a.px('#e4f0e4',(0,21))
    a.part(poly([(19,24),(25,24),(28,29),(23,34),(17,32)],True),CREAM,3,-.05)
    a.flat(poly([(12,18),(19,20),(17,22),(12,21)]),'#1c2036');a.px('#ffc83c',(13,20),(14,20),(15,20),(16,21));a.px('#ffffff',(13,20));a.part(poly([(10,16),(20,18),(20,20),(10,18)]),TIMBER,1,.02)
    a.outline();a.save('wolf')
def briarfox():
    a=Art()
    # great brush with a white tip
    a.part(poly([(48,38),(54,28),(58,16),(57,5),(62,-1),(67,8),(67,24),(63,37),(56,46),(48,46)],True),FOXY,8,-.02);a.part(poly([(57,14),(56,5),(61,-2),(67,7),(67,15),(64,12),(63,17),(60,12)]),CREAM,5,.03)
    # far legs
    for x,k in ((50,52),(27,28)):a.part(limb([(x,43,3.8),(k,51,2.4),(k-1,60,1.9)]),SOCK,3,-.05);a.part(oval(k-2.5,61.4,3.4,1.9),SOCK,1,-.05)
    a.part(poly([(20,32),(30,29),(42,31),(52,33),(56,40),(51,47),(43,45),(33,48),(23,48),(17,42)],True),FOXY,8)
    a.part(poly([(24,45),(34,45),(43,43),(40,47),(30,50)],True),CREAM,2,-.1)
    a.part(limb([(49,40,5.6),(51,47,3)]),FOXY,5,.05);a.part(limb([(51,48,2.7),(46,54,2.2),(45,60,2)]),SOCK,2,.08);a.part(oval(43,61.4,3.8,2),SOCK,1,.1)
    a.part(limb([(23,41,5),(21,48,3)]),FOXY,4,.05);a.part(limb([(21,49,2.7),(19,55,2.2),(19,60,2)]),SOCK,2,.08);a.part(oval(17,61.4,3.8,2),SOCK,1,.1)
    # bib
    a.part(poly([(13,30),(24,30),(27,37),(23,40),(22,46),(17,41),(13,43),(11,36)]),CREAM,4)
    # big black-backed ears and a sharp face
    a.part(poly([(25,16),(31,0),(35,14),(33,23)]),FOXY,3,-.1);a.flat(poly([(30,3),(31,0),(33,7),(31,7)]),'#1c1020')
    a.part(poly([(10,17),(12,-1),(22,12),(21,20)]),FOXY,3,.07);a.flat(poly([(11,5),(12,-1),(16,4),(14,6)]),'#1c1020');a.flat(poly([(14,14),(14,7),(19,13),(18,17)]),'#58303c')
    a.part(poly([(10,18),(20,12),(31,15),(36,24),(31,32),(20,34),(11,29)],True),FOXY,7,.05)
    a.part(poly([(13,22),(6,24),(-1,29),(1,32),(10,33),(17,30)],True),FOXY,3,.1)
    a.part(poly([(1,31),(10,28),(19,28),(24,24),(33,23),(37,28),(32,31),(30,36),(24,33),(16,36),(6,34)]),CREAM,4,.02)
    a.part(oval(0,29.5,2.4,2),SOCK,1);a.px('#ffffff',(-1,28));a.px('#381c2c',*[(x,33) for x in range(4,14)],(14,32),(15,31));a.px('#ffffff',(7,34),(11,34))
    a.flat(poly([(11,21),(18,23),(17,26),(12,25)]),'#1c1020');a.px('#ffd848',(12,23),(13,23),(14,24),(15,24));a.px('#ffffff',(12,23));a.px('#942c24',(11,20),(12,20),(13,20),(14,21),(15,21))
    a.outline();a.save('fox')
BRUIN=ramp('#200c18 #451c26 #6e3028 #964c30 #bc7040 #e4a068')
HONEY=ramp('#7c3818 #c87820 #f8b830 #ffe068 #fffcd0')
def honeybear():
    a=Art()
    for x,y in ((58,44),(33,44)):a.part(limb([(x,y,6.6),(x+1,55,5.4)],False),BRUIN,5,-.14);a.part(poly([(x-7,56),(x+6,56),(x+7,62),(x-8,62)],True),BRUIN,3,-.12)
    a.part(oval(67,33,3,3),BRUIN,2)
    # humped body
    a.part(poly([(16,22),(24,10),(36,5),(47,11),(59,16),(67,27),(67,42),(60,51),(44,49),(30,52),(18,44)],True),BRUIN,13)
    for x,y in ((46,32),(54,36),(48,41),(40,40),(60,30),(57,45)):a.px('#54242c',(x,y),(x+1,y+1),(x+2,y+2));a.px('#b46c3c',(x+1,y),(x+2,y+1))
    # honeycomb and honey running down the back
    a.part(poly([(25,11),(35,4),(47,9),(59,15),(65,24),(63,29),(61,23),(58,23),(58,32),(55,34),(54,24),(50,21),(49,29),(46,30),(45,20),(40,17),(38,23),(35,23),(34,16),(28,16)],True),HONEY,4,.05)
    for x,y in ((38,8),(44,11),(51,14),(47,16),(57,19)):a.px('#c87820',(x,y),(x+1,y),(x-1,y+1),(x+2,y+1),(x,y+2),(x+1,y+2));a.px('#7c3818',(x,y+1),(x+1,y+1))
    a.px('#fffcd0',(33,9),(34,8),(47,28),(56,32),(36,21))
    # near legs with pale claws
    for x in (53,23):
        a.part(limb([(x,41,8),(x,54,6.4)],False),BRUIN,7,.04);a.part(poly([(x-10,57),(x-3,54),(x+7,55),(x+8,63),(x-11,63)],True),BRUIN,3,.1)
        for i in range(4):a.px('#fff0d8',(x-10+i*3,62),(x-10+i*3,61))
    # head low and roaring
    a.part(oval(29,11,4.6,4.6),BRUIN,3,-.08);a.part(oval(13,10,4.8,4.8),BRUIN,3,.06);a.flat(oval(13.4,11,2.4,2.4),'#54242c')
    a.part(oval(20,23,13.6,13),BRUIN,9,.04)
    a.part(poly([(16,20),(6,20),(0,23),(0,28),(7,30),(17,29)],True),BRUIN,4,.16)
    a.flat(poly([(3,29),(17,28),(17,36),(8,38),(4,35)]),'#4c0c1c');a.part(poly([(6,33),(12,32),(16,34),(9,37)]),HOT,1,.0);a.part(poly([(3,36),(10,37),(18,33),(20,38),(11,42),(5,41)],True),BRUIN,3,.1)
    a.px('#fffcf0',(4,29),(4,30),(4,31),(7,29),(10,29),(13,28),(13,29),(13,30),(6,35),(6,34),(9,36),(12,35));a.part(oval(1.5,22.6,3.2,2.4),SOCK,1,-.1);a.px('#dcc0b8',(0,21),(1,21))
    a.flat(oval(13,18,2.3,2),'#28101c');a.px('#ffd848',(12,18),(13,18));a.px('#ffffff',(12,17));a.part(poly([(8,15),(17,16),(17,18),(9,17)]),BRUIN,1,.05)
    a.px('#f8b830',(5,42),(5,43),(5,44),(9,43));a.px('#fffcd0',(5,42))
    for x,y in ((6,6),(62,9),(50,2)):a.px('#f8b830',(x,y),(x+1,y),(x+2,y));a.px('#28101c',(x+1,y),(x+3,y));a.px('#e4f0e4',(x+1,y-1),(x+2,y-1),(x,y-2) if x>9 else (x+2,y-2))
    a.outline();a.save('bear')
HOG=ramp('#1a1020 #32222e #4e323a #6e4640 #90604c #b88868')
def bristleboar():
    a=Art()
    a.part(limb([(64,34,1.6),(68,29,1.4),(66,24,1.2)]),HOG,1);a.part(oval(66,23,2,2.6),HOG,1,-.1)
    for x in (56,31):a.part(limb([(x,46,5),(x+1,56,3)],False),HOG,4,-.14);a.part(poly([(x-4,57),(x+4,57),(x+5,62),(x-5,62)]),SOCK,2,-.1)
    a.part(poly([(16,24),(28,15),(44,15),(58,21),(66,32),(63,45),(50,50),(32,51),(19,46)],True),HOG,12)
    a.part(poly([(26,44),(42,46),(57,43),(48,50),(32,51)],True),HOG,2,.12,False)
    # ridge of dark bristles
    a.part(poly([(14,20),(15,9),(20,14),(22,4),(27,12),(31,2),(34,11),(39,3),(41,12),(47,6),(48,15),(54,11),(55,19),(61,17),(60,26),(64,28),(60,31),(50,24),(38,21),(26,23)]),ramp('#14101c #241c34 #3c3050 #5c4c70 #8c7c98'),4,.02)
    for x,y in ((44,30),(51,33),(46,38),(56,38),(40,35),(52,27),(38,42)):a.px('#38283c',(x,y),(x+1,y+1),(x+2,y+2));a.px('#ac8068',(x+1,y),(x+2,y+1))
    for x in (50,24):a.part(limb([(x,42,6.4),(x,56,3.4)],False),HOG,5,.05);a.part(poly([(x-5,56),(x+4,56),(x+5,63),(x-7,63)]),SOCK,2,.1);a.px('#1c1020',(x-2,62),(x-2,61),(x-2,60))
    # wedge head
    a.part(poly([(29,13),(36,8),(36,20),(30,25)]),HOG,3,-.05)
    a.part(poly([(14,22),(24,17),(33,24),(33,37),(25,45),(13,45),(6,42),(5,34)],True),HOG,8,.05)
    a.part(poly([(19,19),(20,8),(28,14),(28,24)]),HOG,3,.06);a.flat(poly([(22,18),(22,13),(25,16),(25,20)]),'#5c4048')
    a.part(limb([(12,36,6.6),(4,39,5.4)],False),HOG,5,.1);a.part(oval(0.6,39.4,3.2,5),BLUSH,2,-.12);a.px('#38283c',(0,37),(0,38),(0,41),(0,42),(2,38),(2,41))
    a.px('#1c1424',*[(x,44) for x in range(4,18)],(18,43),(19,42))
    a.part(limb([(9,44,2.6),(5,38,2.3),(5,31,1.8),(9,26,1)]),BONE,2,.12);a.part(limb([(17,43,2.3),(15,38,1.9),(16,33,.9)]),BONE,2,.1)
    a.flat(poly([(14,27),(20,28),(19,31),(14,30)]),'#1c1424');a.px('#ff5c38',(15,29),(16,29),(17,29));a.px('#ffd848',(15,28));a.part(poly([(12,24),(22,26),(22,28),(12,26)]),HOG,1,-.05)
    for x,y in ((2,57),(8,60),(62,59)):a.px('#ac8068',(x,y),(x+1,y),(x,y-1))
    a.outline();a.save('boar')
SAND=ramp('#401c1c #74381c #ac6024 #dc8c30 #f8bc48 #ffe88c')
def dustscorpion():
    a=Art()
    # tail arching over the back
    for i,(x,y,r) in enumerate(((58,45,6.6),(62,36,6),(62,26,5.6),(59,16,5.2),(53,10,5),(44,7,4.8))):a.part(oval(x,y,r,r),SAND,4,.02-.02*(i<2));a.px('#fff8b8',(x-2,y-2),(x-1,y-3));a.px('#7c4020',(x+1,y+2),(x+2,y+1),(x+2,y+2))
    a.part(oval(36,10,5.6,5.4),SAND,4,.06);a.part(limb([(33,12,2.6),(28,17,2),(28,23,.8)]),ramp('#28101c #5c2038 #a03c48 #e88468'),2,.05);a.px('#b8f060',(27,25),(27,26),(27,29));a.px('#ffffff',(27,25))
    # legs
    for i,(x,kx,ex) in enumerate(((55,65,66),(47,57,58),(39,49,50),(31,41,42))):a.part(limb([(x,50,2.6),(kx,51-i*.5,2.4)],False),SAND,2,-.04);a.part(limb([(kx,51-i*.5,2.3),(ex,63,1)],False),SAND,2,-.08)
    # segmented body
    for x,y,r,q in ((56,45,7.6,5.8),(49,44,8.4,6.8),(41,43,9,7.6),(33,43,9.4,8.4)):a.part(oval(x,y,r,q),SAND,6);a.px('#7c4020',*[(int(x-r+2),int(y+i)) for i in range(-3,5)])
    for x in (36,44,52):a.px('#fff8b8',(x,38),(x+1,38),(x+2,39));a.px('#7c4020',(x+1,43),(x+2,44))
    # head
    a.part(oval(24,45,9.6,8.6),SAND,6,.05)
    for x,y,r in ((20,43,2.6),(27,42,2.3)):a.flat(oval(x+.5,y+.5,r+.5,r),'#28101c');a.px('#ff5c38',(x,y),(x+1,y),(x,y+1));a.px('#ffffff',(x,y))
    a.part(poly([(16,40),(23,42),(23,44),(16,42)]),SAND,1,-.1);a.part(poly([(24,41),(31,38),(31,40),(25,43)]),SAND,1,-.1)
    a.part(limb([(17,51,2.4),(14,55,1.4)]),SAND,1,-.05);a.part(limb([(23,53,2.4),(21,57,1.4)]),SAND,1,.03)
    # two heavy claws
    a.part(limb([(24,38,3),(20,30,3),(14,25,3.4)]),SAND,3,-.05);a.part(poly([(17,28),(8,29),(0,24),(-1,15),(4,19),(9,20),(8,13),(4,7),(12,9),(19,17)],True),SAND,5,-.02)
    a.part(limb([(27,54,3.2),(22,60,3.2),(15,58,3.6)]),SAND,3,.04);a.part(poly([(20,53),(21,61),(13,64),(3,64),(-1,57),(6,58),(11,56),(3,52),(-1,45),(8,45),(16,48)],True),SAND,5,.06)
    a.px('#7c4020',(8,19),(6,19),(5,16),(9,57),(7,57),(4,56));a.px('#fff8b8',(5,9),(12,13),(2,47),(8,48))
    for x,y in ((3,36),(12,38),(33,61)):a.px('#bc7428',(x,y),(x+1,y))
    a.outline();a.save('scorpion')
SCALE=ramp('#14241c #2c4c28 #588034 #90b43c #ccdc64 #f4f8b0')
CREST=ramp('#4c0c28 #8c1838 #d83048 #ff6c5c #ffb898')
def redcrest():
    a=Art()
    # curling tail with a spiked fringe
    t=[(51,44,7),(59,48,5.6),(64,41,4.4),(64,31,3.4),(59,25,2.6),(55,28,1.8)]
    a.part(limb(t),SCALE,5,-.02)
    for x,y in ((60,48),(65,42),(65,33),(61,26)):a.px('#2c4c28',(x-2,y-1),(x-1,y),(x,y+1))
    # far legs
    a.part(limb([(47,48,5),(54,55,3.4),(50,60,2.8)]),SCALE,3,-.15);a.part(poly([(43,59),(53,59),(54,63),(41,63)]),SCALE,2,-.12)
    a.part(limb([(27,44,4.2),(31,53,3),(27,60,2.4)]),SCALE,3,-.15);a.part(poly([(20,59),(30,59),(31,63),(18,63)]),SCALE,2,-.12)
    # tall red crest down the spine
    c=[(18,17),(16,6),(23,10),(24,0),(30,7),(34,-1),(37,9),(44,4),(44,14),(51,12),(49,21),(57,21),(54,28),(60,32),(54,38),(36,32),(22,26)]
    a.part(poly(c),CREST,5)
    for p in ((24,3,27,20),(34,2,34,24),(43,7,40,26),(50,14,46,30),(56,22,51,34)):a.px('#8c1838',*[(round(p[0]+(p[2]-p[0])*t/12),round(p[1]+(p[3]-p[1])*t/12)) for t in range(13)])
    # body and pale belly
    a.part(poly([(16,26),(27,24),(40,27),(52,33),(58,43),(50,52),(36,53),(24,49),(16,40)],True),SCALE,9)
    a.part(poly([(15,34),(20,42),(28,48),(40,52),(48,52),(36,55),(24,51),(15,43)],True),CREAM,3,-.05);a.px('#bca08c',(20,46),(25,50),(30,52),(36,53),(42,53))
    for x,y in ((31,33),(38,34),(35,39),(43,38),(48,41),(42,44),(30,40),(51,36)):a.px('#2c4c28',(x,y),(x+1,y+1),(x+2,y));a.px('#f4f8b0',(x+1,y-1))
    # near legs
    a.part(limb([(47,45,6.6),(43,54,4),(45,59,3)]),SCALE,5,.05);a.part(poly([(36,58),(47,58),(48,63),(33,63)]),SCALE,2,.1)
    a.part(limb([(23,41,5),(15,49,3.6),(18,58,2.8)]),SCALE,4,.06);a.part(poly([(10,58),(20,58),(21,63),(7,63)]),SCALE,2,.1)
    for x in (34,38,42,8,12,16):a.px('#fff6e0',(x,63),(x-1,63))
    # head with an open beak-like mouth and a throat fan
    a.part(poly([(14,28),(24,30),(25,40),(19,46),(12,40)],True),CREST,4,.03);a.px('#8c1838',(17,33),(18,37),(18,41),(21,33),(22,38))
    a.part(poly([(12,12),(22,11),(29,18),(28,28),(18,32),(9,28)],True),SCALE,6,.05)
    a.part(poly([(16,14),(6,17),(-1,21),(0,25),(9,26),(17,25)],True),SCALE,4,.09);a.flat(poly([(1,25),(17,24),(17,30),(7,31)]),'#4c0c28');a.part(poly([(3,30),(9,30),(18,28),(20,32),(11,35),(4,33)],True),SCALE,2,.08)
    a.px('#ff6c5c',(-1,28),(0,28),(1,28),(2,28),(3,28),(4,28),(5,28),(6,28),(-1,27),(-1,29));a.px('#ffffff',(2,25),(5,25),(5,26),(8,25),(11,25),(14,25),(6,30),(10,29))
    a.flat(oval(15,17.5,3.4,3),'#14241c');a.flat(oval(15,17.5,2.4,2.1),'#ffc83c');a.px('#14241c',(14,16),(14,17),(14,18));a.px('#ffffff',(15,16));a.px('#2c4c28',(2,20),(3,20));a.part(poly([(9,14),(20,13),(21,15),(10,16)]),SCALE,1,.12)
    a.outline();a.save('drake')
# The Heartlands: brigands, kobolds and orcs
SCARF=ramp('#2c0818 #54101f #8c1c2a #bc3032 #e0584a #ff9c7c')
LEATHER=ramp('#20121c #44262a #704434 #a06c44 #cc9c64')
def roadbandit():
    a=Art()
    # torn half cloak and legs
    a.part(poly([(26,24),(46,23),(55,33),(58,47),(62,57),(54,54),(50,58),(45,53),(24,52)],True),SCARF,6,-.2)
    a.part(limb([(41,44,5),(46,52,4.2),(45,57,3.6)]),LINEN,4,-.2);a.part(limb([(28,44,5),(23,52,4.4),(24,57,3.8)]),LINEN,4,-.05)
    for x,b in ((43,-.08),(22,.04)):a.part(poly([(x-4,51),(x+6,51),(x+7,63),(x-10,63),(x-9,59),(x-4,57)]),LEATHER,3,b);a.part(poly([(x-5,50),(x+7,50),(x+7,53),(x-5,53)]),LEATHER,1,b+.2)
    # patched jerkin with bandolier
    a.part(poly([(22,25),(45,24),(47,36),(46,49),(36,47),(30,50),(21,48),(21,36)],True),SCARF,8,.0)
    a.part(poly([(24,26),(29,25),(47,42),(46,47)]),LEATHER,2,.05)
    for x,y in ((29,29),(35,35),(41,41)):a.part(poly([(x-1,y-1),(x+3,y+2),(x,y+6),(x-4,y+3)]),STEEL,1,.1)
    a.part(poly([(21,42),(47,42),(47,46),(21,46)]),LEATHER,2,.1);a.part(poly([(31,41),(37,41),(37,47),(31,47)]),CROWN,2);a.flat(poly([(33,43),(35,43),(35,45),(33,45)]),'#3c1c18')
    # a stolen purse
    a.part(poly([(40,45),(45,45),(48,52),(44,56),(39,54),(38,50)],True),LEATHER,3,.12);a.px('#ffe07c',(41,45),(42,44),(44,44),(43,51),(43,50),(42,50));a.px('#e8b040',(43,45),(45,45))
    # back arm on the hip, curved blade in front
    a.part(limb([(45,29,5.2),(54,36,4.4),(48,43,3.6)]),SCARF,4,-.08);a.part(oval(47,43.5,3.4,3),SKIN,2,-.08)
    a.part(poly([(12,39),(4,30),(1,18),(5,6),(8,3),(7,14),(10,25),(17,34)],True),STEEL,3,.12);a.px('#ffffff',(3,16),(3,19),(4,22),(5,25),(7,29))
    a.part(limb([(24,30,5.6),(18,38,4.6),(16,40,4)]),SCARF,5,.07);a.part(poly([(7,38),(16,31),(19,34),(10,42)]),CROWN,2,.05);a.part(limb([(15,39,2),(20,45,2)],False),LEATHER,1);a.part(oval(17,41,4,3.8),SKIN,3,.05);a.px('#a86868',(15,40),(16,42),(18,43));a.part(oval(20.6,46,2,2),CROWN,1)
    a.part(oval(26,27,6.4,5),LEATHER,4,.1);a.px('#dceae8',(23,25),(27,24),(30,27))
    # face between head-wrap and mask
    a.part(oval(33,15,12,12),SKIN,7,-.02);a.part(oval(45,17,2.6,3.4),SKIN,2,-.08);a.px('#ffe07c',(46,20),(46,21))
    for x in (25,35):a.flat(poly([(x,14),(x+5,14),(x+5,17),(x+1,17)]),'#24141c');a.px('#ffffff',(x+1,15),(x+1,16));a.px('#58acdc',(x+2,15),(x+2,16))
    a.px('#4c2a24',(24,12),(25,12),(26,13),(27,13),(28,13),(29,13),(34,13),(35,13),(36,12),(37,12),(38,12),(39,12));a.px('#a86868',(39,15),(40,16),(41,17),(39,16))
    a.part(poly([(20,18),(27,18),(31,16),(36,18),(45,17),(45,24),(39,30),(31,33),(24,29)],True),SCARF,6,.05)
    for x,y in ((27,22),(33,23),(39,22),(30,27),(36,27)):a.px('#ffc8a0',(x,y),(x+1,y),(x,y+1),(x+1,y+1))
    a.part(poly([(20,13),(21,5),(29,0),(39,1),(46,7),(46,13),(33,9)],True),SCARF,5,.02);a.part(poly([(20,10),(33,7),(46,10),(46,13),(33,10),(20,14)]),CROWN,1,.05)
    a.part(poly([(44,10),(50,7),(59,9),(54,12),(60,18),(50,16),(45,14)],True),SCARF,3)
    a.outline();a.save('bandit')
KOB=ramp('#2c1420 #5c2c28 #985030 #cc7c44 #f0ac68 #ffdca0')
def koboldminer():
    a=Art()
    # rat tail, sack of ore on its back
    a.part(limb([(44,50,4),(56,57,3),(65,54,2.2),(66,46,1.4)]),KOB,3,-.05)
    a.part(poly([(40,27),(52,22),(62,29),(65,41),(59,51),(46,50),(40,42)],True),LINEN,6,-.14)
    for x,y,r,q in ((47,22,4.4,SLATE),(54,21,4.8,COPPER),(60,26,4,SLATE)):a.part(poly([(x-r,y+2),(x-r+1,y-r+1),(x+1,y-r),(x+r,y-1),(x+r-1,y+r),(x-1,y+r)]),q,2,.05)
    a.px('#746070',(50,34),(51,35),(56,33),(57,39),(52,43),(48,46),(58,45))
    # digitigrade legs
    for x,b in ((42,-.1),(27,.04)):a.part(limb([(x,45,5.6),(x+3,53,3.6),(x-1,58,3)]),KOB,4,b);a.part(poly([(x-9,60),(x-3,56),(x+3,57),(x+4,63),(x-10,63)]),KOB,2,b+.05);a.px('#fff6e0',(x-9,62),(x-6,62),(x-3,62),(x-9,61),(x-6,61))
    # vest and apron
    a.part(poly([(22,28),(45,27),(48,40),(46,50),(34,53),(22,50),(20,40)],True),LEATHER,8,-.02);a.part(poly([(27,30),(40,30),(41,48),(34,53),(26,49)],True),KOB,5,.1)
    for y in (36,40,44):a.px('#985030',*[(x,y) for x in range(29,39)])
    a.part(poly([(21,45),(47,45),(47,49),(21,49)]),LEATHER,1,.15);a.part(poly([(24,48),(31,48),(31,55),(24,55)]),LEATHER,2,.05);a.px('#ffcc6c',(27,50),(28,50),(33,46),(34,46),(33,47),(34,47))
    # far arm holds a candle lamp
    a.part(limb([(45,32,4.4),(53,37,3.8),(56,42,3.2)]),KOB,4,-.05);a.part(oval(56,45,3.6,3),KOB,2,.05);a.part(poly([(52,48),(60,48),(61,58),(51,58)]),BRASS,2);a.flat(poly([(54,50),(58,50),(59,56),(53,56)]),'#ffe88c');a.px('#ffffff',(55,52),(56,52),(55,53),(56,53));a.px('#2e1818',(56,47),(55,46),(56,46))
    # pick over the shoulder
    a.part(limb([(8,8,1.8),(19,54,1.8)],False),WOOD,2,.05)
    a.part(poly([(-1,16),(2,9),(8,4),(14,2),(22,3),(28,7),(21,7),(14,8),(8,10),(3,13)],True),STEEL,3,.08);a.part(poly([(5,4),(12,2),(13,10),(7,11)]),IRON,2,.05)
    a.part(limb([(24,33,5),(19,40,4.2),(16,42,3.8)]),KOB,4,.06);a.part(oval(15.5,42,4.4,4),KOB,3,.08);a.px('#5c2c28',(13,41),(13,43),(16,43));a.px('#fff6e0',(12,39),(12,41),(12,44))
    # long-snouted head and ragged ears
    a.part(poly([(41,19),(52,8),(63,7),(57,13),(57,17),(46,25)],True),KOB,4,-.08);a.flat(poly([(46,18),(53,11),(58,10),(53,16),(47,21)]),'#985030')
    a.part(poly([(22,16),(16,7),(11,5),(15,14),(19,21)],True),KOB,3,.06)
    a.part(oval(33,20,12.6,11.6),KOB,8,.03)
    a.part(poly([(29,20),(20,20),(13,24),(12,28),(16,31),(28,32),(33,28)],True),KOB,4,.1);a.part(oval(13,24.6,2.4,2),SOCK,1);a.px('#2c1420',*[(x,29) for x in range(14,29)],(29,28),(30,27));a.px('#ffffff',(16,30),(16,31),(20,30),(24,30),(24,31),(28,29))
    for x in (24,34):a.flat(oval(x+.5,18.5,3,2.7),'#2c1420');a.flat(oval(x+.5,18.5,2,1.8),'#ff5c38');a.px('#ffe07c',(x,18));a.px('#ffffff',(x,17))
    a.part(poly([(20,14),(28,16),(28,18),(20,17)]),KOB,1,-.05);a.part(poly([(31,16),(39,14),(39,16),(31,18)]),KOB,1,-.05)
    # tin helmet with a lit candle
    a.part(poly([(20,14),(22,6),(29,2),(38,2),(45,7),(47,13),(34,10)],True),BRASS,5,.04);a.part(poly([(18,13),(34,9),(48,12),(48,15),(34,12),(18,16)]),BRASS,1,.12);a.px('#fff0b0',(26,6),(27,5),(37,6),(42,8))
    a.part(poly([(30,1),(34,1),(35,7),(29,7)]),WAX,2,.05);a.flat(poly([(32,-3),(35,0),(33.5,2),(30.5,2),(30,0)]),'#ffb43c');a.px('#fffbd0',(31,0),(32,0),(32,1));a.px('#ffe07c',(27,-1),(37,-1))
    a.outline();a.save('kobold')
ORC=ramp('#0e2424 #1c4834 #2f7440 #58a044 #9ccc58 #dcf094')
def orcraider():
    a=Art()
    # legs in fur boots
    for x,b in ((44,-.1),(24,.03)):a.part(limb([(x,44,6.4),(x,54,5)],False),LEATHER,5,b);a.part(poly([(x-7,52),(x+7,52),(x+8,63),(x-11,63),(x-10,58)],True),RUST,4,b);a.px('#e4d0a4',(x-6,53),(x-2,54),(x+3,53),(x-4,58),(x+2,59));a.part(poly([(x-7,56),(x+7,56),(x+7,58),(x-7,58)]),LEATHER,1,b)
    # far arm, fist raised and clenched with a spiked bracer
    a.part(limb([(49,26,6.6),(60,33,5.8),(60,44,5)]),ORC,6,-.1);a.part(poly([(54,36),(66,37),(65,43),(54,42)]),IRON,3,.05);a.px('#dceae8',(66,38),(67,38),(66,41),(67,41));a.part(oval(59.5,47.5,5.4,4.8),ORC,4,-.02);a.px('#1c4834',(56,49),(58,50),(60,50),(62,49))
    # broad bare chest, red war tabard
    a.part(poly([(16,25),(30,21),(50,24),(54,34),(50,47),(34,50),(19,47),(15,36)],True),ORC,10)
    a.px('#1c4834',*[(x,35) for x in range(22,32)],*[(x,35) for x in range(37,47)],*[(34,y) for y in range(28,44)],(30,40),(31,40),(37,40),(38,40))
    a.part(poly([(19,25),(25,23),(47,42),(45,48)]),LEATHER,2,.05);a.part(oval(34.5,35,4,4),STEEL,2,.05);a.px('#141a2c',(33,34),(35,34),(34,36))
    a.part(poly([(18,42),(51,42),(51,47),(18,47)]),LEATHER,2,.1);a.part(poly([(26,45),(42,45),(43,56),(38,60),(34,56),(30,61),(26,56)]),SCARF,4,.02)
    a.part(oval(34,45.5,5,4.4),BONE,3,.05);a.flat(oval(32,45,1.4,1.4),'#24141c');a.flat(oval(36,45,1.4,1.4),'#24141c');a.px('#24141c',(33,48),(35,48))
    # axe held up front
    a.part(limb([(12,4,1.9),(9,58,1.9)],False),WOOD,2,.05)
    a.part(poly([(13,6),(6,2),(0,2),(-1,12),(1,22),(6,20),(13,17)],True),STEEL,4,.05);a.px('#ffffff',*[(0,y) for y in range(6,17)]);a.part(poly([(13,8),(19,4),(20,11),(18,18),(13,15)]),STEEL,3);a.part(poly([(9,6),(15,6),(15,17),(9,17)]),IRON,2,.1);a.px('#bc2c30',(3,17),(4,18),(3,18),(2,16))
    a.part(limb([(21,28,7),(14,37,5.8),(11,42,5)]),ORC,6,.06);a.part(poly([(9,33),(18,37),(15,43),(6,39)]),LEATHER,2,.12);a.part(oval(10,45,5.2,4.8),ORC,4,.08);a.px('#1c4834',(7,44),(7,46),(11,45),(11,47))
    # plate on the leading shoulder
    a.part(oval(21,25,9,6.8),IRON,5,.12)
    for x,y in ((14,20),(20,17),(26,18)):a.part(poly([(x-2,y+3),(x-1,y-4),(x+3,y+3)]),BONE,1,.1)
    # head: jutting jaw, tusks, red mohawk
    a.part(poly([(29,5),(28,0),(33,3),(37,-1),(41,2),(48,1),(47,6),(53,8),(49,13),(51,19),(44,14)],True),SCARF,4,.04)
    a.part(poly([(46,14),(55,9),(61,9),(56,15),(48,21)],True),ORC,3,-.04);a.part(poly([(24,13),(17,8),(12,8),(17,15),(24,20)],True),ORC,3,.05);a.px('#ffe07c',(56,14),(56,15),(55,16))
    a.part(oval(35,14.5,12.6,11.6),ORC,8,.03);a.part(poly([(23,21),(33,18),(45,21),(45,28),(38,32),(28,32),(22,28)],True),ORC,5,.07)
    a.part(poly([(24,11),(33,14),(37,14),(46,11),(46,15),(37,17),(33,17),(24,15)]),ORC,2,.1)
    for x in (27,38):a.flat(poly([(x,15),(x+5,16) if x<30 else (x+5,15),(x+5,19),(x,19)]),'#0e2424');a.px('#ff5c38',(x+1,17),(x+2,17),(x+3,17));a.px('#ffd848',(x+2,17))
    a.px('#0e2424',(33,20),(36,20),(34,21),(35,21));a.flat(poly([(26,25),(42,25),(41,28),(27,28)]),'#24141c');a.px('#e8e0d0',(30,25),(33,25),(36,25),(38,25),(32,27),(35,27))
    for x in (26,41):a.part(poly([(x-2,29),(x-1,20),(x+2,23),(x+3,29)],True),BONE,2,.14)
    a.px('#9c1c30',(27,10),(28,11),(29,12),(42,17),(43,18),(43,19),(44,20))
    a.outline();a.save('raider')
def orcshaman():
    a=Art()
    T=ramp('#0c2028 #14403c #1f6650 #3c9468 #7cc48c')
    # heavy layered robe
    a.part(poly([(25,24),(46,24),(56,36),(58,48),(63,62),(49,63),(34,61),(17,63),(11,61),(17,46),(19,34)],True),T,10)
    for x,y in ((22,46),(47,44),(52,53)):a.px('#0c2028',*[(x+i//5,y+i) for i in range(14)])
    a.part(poly([(12,56),(24,58),(35,56),(48,58),(62,56),(64,62),(49,64),(34,62),(17,64),(10,62)],True),CROWN,2,.0)
    for x in range(16,60,6):a.px('#1f6650',(x,60),(x+1,59),(x+1,61),(x+2,60))
    a.part(poly([(29,30),(40,30),(43,57),(35,61),(27,57)]),LINEN,4,-.05)
    for y,c in ((38,'#bc2c30'),(46,'#2c74ac'),(53,'#bc2c30')):a.px(c,*[(x,y+abs(x-35)//2) for x in range(30,41)],*[(x,y+1+abs(x-35)//2) for x in range(30,41)])
    # fur mantle and strings of teeth
    a.part(poly([(16,31),(23,24),(35,27),(48,23),(56,31),(55,37),(49,34),(45,38),(40,34),(35,39),(30,34),(25,38),(21,34),(16,37)],True),RUST,4,.04)
    for i,x in enumerate(range(25,47,4)):a.px('#fffbec',(x,33+[0,2,3,3,2,0][i]),(x+1,33+[0,2,3,3,2,0][i]),(x,34+[0,2,3,3,2,0][i]))
    # raised off hand calling lightning
    a.part(limb([(51,31,5.6),(60,33,4.8),(62,24,4)]),T,5,-.05);a.part(poly([(57,23),(66,24),(66,28),(56,27)]),CROWN,1);a.part(oval(61.5,19.5,3.8,3.8),ORC,3,.05)
    for x,y in ((57,14),(60,12),(64,13),(66,17)):a.part(limb([(61.5,19,1.6),(x,y,1.2)],False),ORC,1,.05)
    a.px('#ffffff',(61,-1),(60,0),(60,1),(59,2),(60,3),(61,3),(61,4),(60,5),(60,6),(59,7),(59,8));a.px('#58acdc',(62,-1),(61,0),(61,1),(60,2),(62,3),(62,4),(61,5),(61,6),(60,7),(60,8),(56,4),(57,5),(56,6),(66,5),(65,6),(66,7),(65,8))
    # staff crowned with three blue prongs
    a.part(limb([(9,18,1.9),(11,63,1.9)],False),WOOD,2,.05);a.part(poly([(2,3),(5,8),(6,14),(9,16),(13,14),(14,8),(17,3),(18,11),(15,18),(9,21),(3,18),(0,11)],True),FROST,3,.05);a.part(poly([(9.5,0),(13,6),(12,12),(7,12),(6,6)]),FROST,3,.16);a.part(poly([(6,17),(13,17),(13,21),(6,21)]),CROWN,1)
    for y,c in ((26,'#e85040'),(30,'#ecfaff')):a.px(c,(12,y),(13,y+1),(13,y+2),(14,y+3),(13,y+4),(14,y+4))
    a.part(limb([(22,32,6),(17,39,5.2),(13,42,4.4)]),T,5,.06);a.part(poly([(15,36),(20,41),(16,46),(12,43)]),CROWN,1,.05);a.part(oval(11,42.5,4.6,4),ORC,3,.08);a.px('#1c4834',(8,42),(8,44),(12,43))
    # skull hood
    a.part(limb([(25,8,3.4),(18,7,3),(16,2,1.6)]),BONE,3,.02);a.part(limb([(45,8,3.4),(52,7,3),(54,2,1.6)]),BONE,3,-.05)
    a.part(oval(35,18,12,11.4),ORC,7,.02);a.part(poly([(22,16),(22,8),(28,2),(41,2),(48,8),(48,17),(45,27),(43,20),(35,17),(27,20),(25,27)],True),BONE,6,.04)
    for x in (29.5,40.5):a.flat(oval(x,10,3.4,3),'#24203c')
    a.px('#58acdc',(29,10),(40,10));a.px('#ffffff',(29,9),(40,9));a.px('#50485c',(34,13),(35,13),(34,14),(36,14),(35,4),(34,5),(35,6),(36,7),(27,16),(30,15),(40,15),(43,16));a.px('#fffbec',(28,18),(31,17),(34,17),(37,17),(40,17),(42,18),(28,19),(31,18),(34,18),(37,18),(40,18))
    for x in (30,38):a.flat(poly([(x-1,20),(x+3,20),(x+3,22),(x-1,22)]),'#0e2424');a.px('#7cf0ff',(x,21),(x+1,21))
    a.flat(poly([(30,26),(41,26),(39,28),(32,28)]),'#0e2424')
    for x in (30,39):a.part(poly([(x-1,28),(x-1,22),(x+2,25),(x+2,28)]),BONE,1,.15)
    a.outline();a.save('shaman')
# The Heartlands: fen, grove and keep
TROLL=ramp('#101c40 #1c3c70 #2c68a8 #4c9cd4 #90d0f0 #e0fcff')
def marshtroll():
    a=Art()
    R=ramp('#182018 #38442c #5c6c38 #8c9c4c #c8c878')
    # long hunched legs and big flat feet
    for x,b in ((45,-.12),(25,.03)):a.part(limb([(x,43,6),(x+4,51,4.6),(x,58,3.8)]),TROLL,5,b);a.part(poly([(x-11,60),(x-3,55),(x+5,56),(x+6,63),(x-12,63)],True),TROLL,3,b+.05);a.px('#e8e0d0',(x-11,62),(x-7,62),(x-3,62))
    # far arm hanging low with a net of catch
    a.part(limb([(50,26,6),(61,35,5),(60,46,4.2)]),TROLL,5,-.08);a.part(oval(60,48.5,4.6,4),TROLL,3)
    a.part(poly([(57,51),(63,51),(68,59),(62,63),(54,62),(53,57)],True),R,4,.0);a.px('#c8c878',(57,54),(59,56),(61,58),(63,60),(63,54),(61,56),(59,58),(57,60));a.part(poly([(60,57),(65,55),(67,58),(64,60)]),FROST,1,.05)
    # rounded back and pot belly
    a.part(poly([(18,24),(32,18),(48,20),(57,30),(54,44),(44,50),(26,50),(16,42)],True),TROLL,11);a.part(oval(33,39,11,9.6),TROLL,6,.1);a.px('#1c3c70',(33,42),(34,42),(33,43))
    # woven reed skirt and collar
    a.part(poly([(16,44),(53,43),(55,55),(51,52),(48,57),(44,52),(40,58),(35,53),(31,58),(27,53),(23,57),(20,52),(15,55)]),R,3,.05);a.part(poly([(16,43),(53,42),(53,46),(16,47)]),LEATHER,2,.12);a.part(oval(30,45,3,3),BONE,2)
    a.part(poly([(15,28),(24,23),(46,23),(56,29),(53,35),(48,31),(44,36),(38,32),(33,37),(28,32),(23,36),(19,31)]),R,3,.06)
    a.px('#fffbec',(26,37),(32,39),(38,37),(44,37),(26,38),(32,40),(38,38),(44,38))
    # barbed spear held upright
    a.part(limb([(9,8,1.7),(11,63,1.7)],False),WOOD,2,.06);a.part(poly([(9,-2),(13,6),(12,13),(16,11),(14,17),(5,17),(2,11),(6,13),(5,6)]),STEEL,3,.12);a.part(poly([(6,17),(13,17),(13,22),(6,22)]),LEATHER,1);a.px('#e85040',(13,22),(14,23),(14,24),(15,25),(14,26));a.px('#ffd860',(12,22),(12,23),(12,24))
    a.part(limb([(20,28,6.4),(13,37,5.2),(12,42,4.6)]),TROLL,5,.06);a.part(poly([(8,33),(17,36),(16,40),(7,38)]),R,2,.05);a.part(oval(10.6,44,5,4.6),TROLL,4,.08);a.px('#1c3c70',(7,43),(7,45),(11,44),(11,46))
    # drooping ears, long nose, tusks and a red crest
    a.part(poly([(23,12),(25,3),(29,7),(32,-2),(36,5),(41,-1),(42,7),(49,4),(47,12),(52,16),(44,17),(30,13)],True),CREST,4,.02)
    a.part(poly([(46,18),(57,13),(65,15),(59,20),(48,26)],True),TROLL,3,-.05);a.part(poly([(24,18),(15,14),(8,17),(15,21),(24,25)],True),TROLL,3,.05);a.px('#ffe07c',(63,17),(63,18),(62,19))
    a.part(oval(35,20,12.6,10.6),TROLL,8,.03);a.part(poly([(23,25),(35,23),(47,25),(44,33),(35,36),(26,33)],True),TROLL,5,.05)
    a.part(poly([(24,15),(33,18),(37,18),(46,15),(46,19),(37,21),(33,21),(24,19)]),TROLL,2,.1)
    for x in (26,38):a.flat(poly([(x,19),(x+6,20),(x+6,23),(x,23)]),'#101c40');a.px('#ffd848',*[(x+i,21) for i in range(1,5)]);a.px('#e85040',(x+2,21),(x+2,22))
    a.part(limb([(34,20,2),(32,25,2.4),(29,28,2.6)]),TROLL,3,.14)
    a.px('#101c40',*[(x,31) for x in range(28,43)],(27,30),(43,30))
    for x,k in ((27,-1),(42,1)):a.part(limb([(x,32,2.3),(x+k*3,28,2),(x+k*3,23,1)]),BONE,2,.12)
    a.outline();a.save('troll')
HEX=ramp('#180c2c #341c58 #583090 #8450c0 #b888e8 #ecd0ff')
BOG=ramp('#14281c #2c5028 #508438 #88bc48 #c8e474 #f8ffc0')
def bogwitch():
    a=Art()
    # wide ragged gown over the wet ground
    a.part(poly([(26,26),(44,26),(52,38),(56,50),(64,62),(55,60),(50,64),(43,60),(36,64),(28,60),(21,64),(16,60),(8,62),(16,48),(20,36)],True),HEX,10)
    for x,y in ((22,46),(29,50),(45,46),(50,50)):a.px('#180c2c',*[(x+(i//5)*(1 if x>35 else -1),y+i) for i in range(12)])
    a.px('#88bc48',(12,59),(13,60),(19,60),(28,58),(43,58),(56,58),(57,59),(30,59),(44,59));a.px('#508438',(13,61),(20,61),(29,60),(43,60),(57,60))
    # corset, belt of vials
    a.part(poly([(27,29),(42,29),(44,43),(35,47),(25,43)],True),ramp('#14281c #28442c #446840 #708c50'),4)
    for y in (32,36,40):a.px('#c8e474',(33,y),(34,y+1),(35,y+1),(36,y))
    a.part(poly([(22,42),(47,42),(48,46),(21,46)]),CROWN,2,.05)
    for x,q in ((26,GLOW),(41,CRIM)):a.part(oval(x,51,3.4,4),q,2,.1);a.part(poly([(x-1,45),(x+2,45),(x+2,48),(x-1,48)]),WOOD,1,.1);a.px('#ffffff',(x-2,49))
    # far hand curls out a green mist
    a.part(limb([(44,31,5),(54,37,4.6),(60,32,5)]),HEX,5,-.05);a.part(poly([(56,29),(66,31),(65,41),(60,46),(57,38)],True),HEX,3,-.08);a.part(oval(61,27,3.4,3.4),BOG,2,.05)
    for x,y in ((56,22),(60,20),(65,21)):a.part(limb([(61,26,1.4),(x,y,.9)],False),BOG,1,.08)
    for x,y,r in ((60,13,3),(65,8,2.2),(58,5,1.8),(64,1,1.2)):a.part(oval(x,y,r,r),BOG,2,.12)
    # knotted staff holding a green flame
    a.part(limb([(11,20,1.9),(9,34,1.8),(12,48,1.9),(10,63,1.8)]),WOOD,2,.05);a.part(limb([(10,22,1.9),(3,18,1.7),(3,10,1.2)]),WOOD,2,.05);a.part(limb([(11,22,1.9),(18,17,1.7),(17,9,1.2)]),WOOD,2,.0)
    a.part(poly([(10,-2),(15,7),(14,14),(10,17),(6,14),(5,8),(8,6)],True),BOG,4,.12);a.flat(oval(10,12,2,3),'#ffffff')
    a.part(limb([(26,31,5.4),(18,40,5),(14,41,5)]),HEX,5,.06);a.part(poly([(12,36),(20,39),(22,53),(16,48),(11,50),(10,43)],True),HEX,4,.02);a.part(oval(11,41,4,3.6),BOG,3,.05);a.px('#2c5028',(8,41),(8,43),(11,42))
    # stringy hair, hooked nose and one long grin
    a.part(poly([(23,14),(46,14),(50,26),(52,38),(47,34),(45,40),(41,33),(28,33),(25,40),(22,33),(18,37),(20,26)],True),ramp('#1c1c2c #3c3c4c #6c6c78 #a4a8a4'),4,.0)
    a.part(oval(34,22,10.6,10.6),BOG,7,.02);a.part(poly([(27,28),(40,28),(38,35),(32,38),(29,34)],True),BOG,3,.05)
    for x,y in ((26,18),(36,18)):a.flat(oval(x+2,y+2,2.8,2.4),'#14281c');a.flat(oval(x+2,y+2,1.9,1.5),'#ffe45c');a.px('#14281c',(x+1,y+1),(x+1,y+2))
    a.part(limb([(33,20,1.8),(30,25,2.2),(25,28,1.8)]),BOG,3,.14);a.px('#c84424',(26,26));a.px('#14281c',(27,29),(28,30),(29,31),(30,31),(31,32),(32,32),(33,32),(34,32),(35,31),(36,31),(37,30),(38,29),(39,28));a.px('#fffbec',(31,33),(35,32))
    # crooked hat
    a.part(poly([(23,13),(27,3),(35,-1),(45,-2),(54,3),(57,9),(50,6),(45,7),(46,14)],True),HEX,6,.03);a.px('#180c2c',(43,4),(42,5),(42,6),(30,5),(31,6))
    a.part(poly([(24,9),(34,6),(46,9),(46,13),(34,10),(23,13)]),BOG,2,-.02);a.part(poly([(33,6),(38,6),(38,11),(33,11)]),CROWN,1)
    a.part(poly([(10,17),(21,11),(35,9),(48,11),(60,16),(48,16),(35,14),(22,17)],True),HEX,3,.05);a.px('#c8e474',(20,15),(21,16),(48,14))
    a.outline();a.save('witch')
DUSK=ramp('#140c2c #2c1c58 #4c3490 #7450c4 #a888ec #e4d0ff')
ELF=ramp('#4c2c64 #8c60a8 #c89cdc #f0ccf4 #fff0ff')
def elfstalker():
    a=Art()
    # split cloak streaming back, quiver
    a.part(poly([(32,20),(46,20),(54,30),(66,40),(60,42),(68,53),(59,52),(60,61),(50,55),(43,60),(34,50),(28,36)],True),DUSK,8,-.14)
    a.part(limb([(47,16,3),(56,31,3)],False),LEATHER,3,.05)
    for x,y in ((43,5),(48,4),(52,8)):a.part(limb([(x+2,y+9,.9),(x,y,.9)],False),WOOD,1);a.part(poly([(x-3,y-3),(x+1,y-4),(x+3,y+3),(x-1,y+4)]),DUSK,1,.2)
    # low, lunging stance
    a.part(limb([(43,42,5.4),(52,49,4.2),(56,56,3.4)]),DUSK,4,-.05);a.part(poly([(51,54),(60,53),(64,60),(63,63),(51,63)]),LEATHER,3,-.05)
    a.part(limb([(33,42,5.6),(24,48,4.8),(24,56,3.8)]),DUSK,5,.04);a.part(poly([(20,50),(29,50),(29,63),(13,63),(14,59),(20,57)]),LEATHER,3,.05);a.part(poly([(19,49),(30,49),(30,52),(19,52)]),LEATHER,1,.2)
    a.part(poly([(28,24),(45,23),(48,35),(46,46),(35,48),(28,44),(27,34)],True),DUSK,7,.02);a.part(poly([(32,26),(41,26),(42,43),(36,46),(31,43)]),LEATHER,4,.02)
    a.px('#cc9c64',(36,30),(37,30),(36,34),(37,34),(36,38),(37,38));a.part(poly([(27,41),(47,40),(47,44),(27,45)]),LEATHER,1,.15);a.part(oval(34,43,2.6,2.4),CROWN,1)
    # tall recurve bow, drawn
    a.part(limb([(17,-1,1),(12,3,1.7),(9,12,2.1),(4,21,2.4),(3,29,2.5),(4,37,2.4),(9,46,2.1),(12,55,1.7),(17,59,1)]),CROWN,3,.0);a.part(limb([(3,26,2.8),(3,33,2.8)],False),LEATHER,2,.05)
    for y in (11,47):a.px('#58e0ff',(9,y),(9,y+1),(8,y))
    for p,q in (((16,0),(43,27)),((43,27),(16,59))):
        n=max(abs(q[0]-p[0]),abs(q[1]-p[1]));a.px('#e4d0ff',*[(round(p[0]+(q[0]-p[0])*t/n),round(p[1]+(q[1]-p[1])*t/n)) for t in range(n+1)])
    a.part(limb([(33,28,4.6),(21,31,4),(11,30,3.2)]),DUSK,4,.06);a.part(poly([(13,27),(23,28),(24,34),(14,33)]),LEATHER,2,.1);a.part(oval(6,30,3.6,3.6),ELF,3)
    a.flat((yy>26)&(yy<27)&(xx>2)&(xx<43),'#ecd8b8');a.flat((yy>27)&(yy<28)&(xx>2)&(xx<43),'#704434');a.part(poly([(-1,27),(5,24),(4,27),(5,31)]),FROST,1,.15)
    a.part(limb([(45,27,4.6),(56,28,4),(48,29,3.2)]),DUSK,4,-.02);a.part(oval(44,28.5,3.4,3.2),ELF,2,.02);a.px('#4c2c64',(42,28),(42,30));a.part(oval(47,25,5.4,4.2),LEATHER,3,.08)
    # hood, long ears and a masked face
    a.part(poly([(44,15),(55,6),(63,4),(57,12),(47,21)],True),ELF,3,-.05)
    a.part(poly([(25,15),(28,5),(37,0),(46,4),(50,13),(47,22),(39,26),(29,24)],True),DUSK,7,.04)
    a.part(poly([(25,14),(31,11),(38,11),(41,16),(38,22),(29,22),(25,19)],True),ELF,4,.0);a.part(poly([(24,18),(32,19),(41,17),(42,22),(36,27),(28,26)],True),DUSK,3,-.05)
    for x in (26,34):a.flat(poly([(x,14),(x+4,14),(x+4,17),(x,17)]),'#140c2c');a.px('#58e0ff',(x+1,15),(x+2,15),(x+1,16));a.px('#ffffff',(x+1,15))
    a.part(poly([(25,12),(29,5),(37,1),(44,5),(41,9),(33,9)],True),DUSK,3,.1);a.part(poly([(23,15),(17,9),(11,8),(16,14),(23,20)],True),ELF,2,.05);a.px('#ffe07c',(33,8),(32,9),(34,9),(33,10))
    a.outline();a.save('stalker')
MOON=ramp('#101838 #1c3470 #2c60ac #4c9cdc #90d8f8 #ecffff')
def elfspellblade():
    a=Art()
    GILT=ramp('#5c3014 #a86420 #e4a030 #ffd050 #ffee94 #ffffff')
    # hair down the back and coat tails
    a.part(poly([(38,8),(48,11),(55,22),(57,36),(61,47),(54,45),(51,50),(45,42),(40,30)],True),GILT,6,-.08)
    a.part(poly([(25,36),(47,36),(54,48),(62,60),(52,58),(47,63),(40,54),(32,54),(25,62),(20,58),(12,60),(20,48)],True),MOON,6,-.04)
    for x,b in ((41,-.05),(29,.05)):a.part(limb([(x,44,4.6),(x,56,3.4)],False),LINEN,4,b);a.part(poly([(x-5,51),(x+4,51),(x+5,63),(x-9,63),(x-8,59),(x-4,57)]),LEATHER,3,b)
    # fitted blue coat, silver breastplate with a moon
    a.part(poly([(24,25),(46,25),(47,35),(44,46),(26,46),(23,35)],True),MOON,8,.02);a.part(poly([(27,26),(43,26),(43,35),(35,40),(27,35)],True),STEEL,4,.1);a.flat(oval(35,31.5,4,4)&~oval(37,30.5,3.6,3.6),'#ffee94')
    a.part(poly([(24,42),(47,42),(47,45),(24,45)]),GILT,1);a.part(poly([(33,45),(38,45),(40,57),(35,61),(31,57)]),MOON,2,.12);a.px('#ffee94',(35,49),(35,50),(35,51),(34,50),(36,50),(35,56))
    # free hand weaving a spell
    a.part(limb([(46,29,5),(56,34,4.4),(60,28,3.8)]),MOON,4,-.05);a.part(poly([(56,29),(64,30),(64,33),(56,32)]),GILT,1);a.part(oval(60.5,25,3.4,3.4),ELF,2,.05)
    a.px('#ffffff',(60,16),(61,16),(60,17),(61,17));a.px('#58e0ff',*[(round(60.5+math.cos(t*.5236)*6.4),round(16.5+math.sin(t*.5236)*6.4)) for t in range(12)],(60,14),(61,14),(60,19),(61,19),(58,16),(58,17),(63,16),(63,17))
    # glowing blade
    a.part(poly([(10,-2),(14,5),(14,36),(7,36),(7,5)]),FROST,3,.18);a.flat((xx>10)&(xx<11)&(yy>4)&(yy<34),'#58acdc');a.px('#ffffff',*[(8,y) for y in range(6,34,2)])
    for y in (10,18,26):a.px('#2c60ac',(9,y),(11,y+1),(9,y+2),(11,y+3))
    a.part(poly([(0,33),(6,36),(15,36),(21,33),(19,39),(11,41),(2,39)],True),GILT,2,.05);a.part(limb([(10.5,41,1.6),(10.5,51,1.6)],False),LEATHER,1,.1);a.part(oval(10.5,53,2.6,2.6),MOON,2,.12)
    a.part(limb([(25,30,5.2),(19,39,4.6),(14,45,4)]),MOON,5,.06);a.part(poly([(13,39),(20,43),(17,48),(11,45)]),GILT,1,.05);a.part(oval(11,46,4,3.6),ELF,3,.05);a.px('#8c60a8',(8,46),(8,48),(11,47))
    a.part(oval(24,27,6.4,5),STEEL,4,.12);a.part(oval(46,27,5.4,4.4),STEEL,3)
    # long ears, calm glowing eyes, circlet
    a.part(poly([(43,15),(54,7),(63,5),(57,13),(46,21)],True),ELF,3,-.05);a.part(poly([(25,15),(18,8),(10,6),(16,14),(25,21)],True),ELF,3,.05)
    a.part(oval(34.5,16,10.4,11.4),ELF,7,.04)
    for x in (27,36):a.flat(poly([(x,15),(x+5,15),(x+4,19),(x+1,19)]),'#2c1c58');a.px('#58e0ff',(x+2,16),(x+3,16),(x+2,17),(x+3,17),(x+2,18));a.px('#ffffff',(x+2,16))
    a.px('#a86420',(27,13),(28,13),(29,13),(30,14),(36,14),(37,13),(38,13),(39,13));a.px('#8c60a8',(33,20),(34,21),(33,21));a.px('#a03c78',(32,24),(33,24),(34,24),(35,24),(36,23))
    a.part(poly([(22,24),(21,11),(26,2),(36,-1),(45,3),(49,12),(48,26),(44,29),(44,17),(39,8),(33,12),(27,10),(26,19),(26,29)],True),GILT,5,.0)
    a.px('#a86420',(30,3),(31,4),(38,2),(39,3),(40,5),(24,14),(24,18),(46,14),(46,18));a.part(poly([(24,10),(34,13),(45,10),(45,12),(34,15),(24,12)]),STEEL,1,.1);a.part(poly([(34,9),(37,13),(34,17),(31,13)]),FROST,1,.1)
    a.outline();a.save('spellblade')
def boneknight():
    a=Art()
    P=ramp('#14182c #2c3650 #4c5c7c #7888a4 #acbccc #e8f4f4')
    # tattered red cape
    a.part(poly([(20,24),(50,24),(58,38),(64,50),(60,61),(54,56),(49,62),(43,56),(27,56),(21,62),(16,55),(14,40)],True),SCARF,7,-.18)
    # bone legs in heavy greaves
    for x,b in ((43,-.1),(26,.03)):a.part(limb([(x,43,2.4),(x,52,2.2)],False),BONE,2,b);a.part(oval(x,43,4.4,4),P,3,b);a.part(poly([(x-5,49),(x+5,49),(x+6,63),(x-10,63),(x-9,59),(x-4,57)]),P,4,b);a.part(oval(x-.5,50,4.4,3.2),P,2,b+.12)
    # open breastplate over ribs
    a.part(poly([(18,24),(51,24),(53,34),(48,45),(21,45),(16,34)],True),P,9);a.flat(poly([(26,28),(43,28),(42,42),(34,45),(27,42)],True),'#0c0a1a')
    a.part(limb([(34.5,27,1.8),(34.5,46,1.6)],False),BONE,1,.05)
    for y in (30,34,38,42):a.part(limb([(28,y+2,1.1),(34,y,1.2),(41,y+2,1.1)]),BONE,1,.1)
    a.flat(oval(34.5,36,2.2,2.6),'#ff5c38');a.px('#ffe07c',(34,35),(34,36))
    a.part(poly([(19,43),(50,43),(50,47),(19,47)]),LEATHER,2,.1);a.part(poly([(29,46),(40,46),(41,57),(35,60),(28,57)]),P,3,-.05);a.part(poly([(31,42),(38,42),(38,48),(31,48)]),COPPER,2)
    # far arm, plate over bone
    a.part(limb([(51,32,2.2),(58,39,2),(56,46,2)],False),BONE,1,-.02);a.part(poly([(52,38),(63,38),(61,47),(53,47)]),P,3,-.05);a.part(oval(57,49.5,4,3.6),BONE,3,-.02);a.px('#50485c',(54,51),(56,52),(58,52))
    # notched greatsword
    a.part(poly([(10,-2),(16,5),(16,12),(14,13),(16,15),(16,25),(14,26),(16,28),(16,37),(4,37),(4,21),(6,20),(4,18),(4,5)]),P,4,.1);a.flat((xx>9)&(xx<11)&(yy>5)&(yy<35),'#2c3650')
    for y in (8,14,20,26,31):a.px('#e04438',(9,y),(10,y+1),(9,y+2),(10,y+3))
    a.part(poly([(-1,36),(21,36),(21,40),(-1,40)]),P,2,.05);a.part(oval(10,38,2.8,2.8),SCARF,1,.2);a.part(limb([(10,40,1.7),(10,54,1.7)],False),LEATHER,1,.1);a.part(oval(10,56,2.8,2.8),P,2,.1)
    a.part(limb([(21,30,2.4),(16,38,2.2),(13,45,2)],False),BONE,1,.08);a.part(poly([(11,37),(21,40),(18,48),(9,45)]),P,3,.06);a.part(oval(10.4,47,4.4,3.8),BONE,3,.05);a.px('#50485c',(7,46),(7,48),(10,47),(10,49))
    a.part(oval(19,26,9,7),P,5,.08);a.part(oval(51,27,8,6.4),P,5,-.04);a.part(poly([(14,20),(17,11),(21,19)]),P,2,.1);a.part(poly([(50,20),(55,12),(57,22)]),P,2);a.px('#2c3650',(14,28),(18,30),(23,29),(48,30),(53,30))
    # skull in a horned helm
    a.part(poly([(25,10),(35,7),(45,10),(47,20),(42,25),(41,31),(29,31),(28,25),(23,20)],True),BONE,6,.04)
    for x in (30,40):a.flat(oval(x,19,3.8,3.4),'#0c0a1a');a.px('#ff5c38',(x-1,18),(x,18),(x-1,19),(x,19),(x+1,19));a.px('#ffe07c',(x-1,18))
    a.flat(poly([(35,21),(37,25),(33,25)]),'#0c0a1a');a.flat(poly([(29,26),(41,26),(41,30),(29,30)]),'#50485c');a.px('#fffbec',*[(x,y) for x in (30,32,34,36,38,40) for y in (26,27,29)])
    a.part(limb([(25,11,3.6),(20,8,2.8),(20,1,1.4)]),BONE,3,.02);a.part(limb([(45,11,4),(54,9,3.2),(57,1,1.6)]),BONE,3,-.06)
    a.part(poly([(22,20),(22,9),(28,2),(35,0),(42,2),(48,9),(48,20),(45,15),(35,17),(25,15)],True),P,6,.04);a.part(poly([(33,0),(37,0),(37,24),(35,26),(33,24)]),P,2,.12);a.px('#2c3650',(26,12),(44,12),(29,14),(41,14));a.px('#ffffff',(28,5),(29,4),(27,6))
    a.outline();a.save('knight')
def ashlich():
    a=Art()
    # floating robe burning away into ash
    a.part(poly([(24,25),(46,25),(55,37),(58,49),(64,59),(55,57),(51,64),(44,58),(37,63),(30,58),(23,64),(19,57),(9,60),(15,48),(18,36)],True),SCARF,10,-.06)
    for x,y in ((21,45),(27,49),(45,47),(51,46)):a.px('#2c0818',*[(x+(i//4)*(1 if x>35 else -1),y+i) for i in range(12)])
    for x,y in ((10,58),(23,62),(37,61),(51,62),(62,58),(30,57),(44,57)):a.px('#ff9a48',(x,y),(x+1,y));a.px('#ffe08c',(x,y+1))
    a.part(poly([(29,30),(40,30),(43,50),(38,57),(35,52),(31,57),(27,50)]),SOOT,4);
    for y in (35,41,47):a.part(oval(34.8,y,2.4,2.2),HOT,2,.1)
    a.part(poly([(20,43),(28,45),(28,48),(19,46)]),CROWN,1);a.part(poly([(42,45),(51,43),(52,46),(42,48)]),CROWN,1)
    # gilded mantle
    a.part(poly([(14,32),(22,24),(35,27),(48,24),(57,32),(52,38),(43,33),(35,36),(27,33),(18,38)],True),CROWN,3,.0)
    for x,y in ((20,31),(27,30),(43,30),(50,31)):a.px('#bc3032',(x,y),(x+1,y),(x,y+1),(x+1,y+1));a.px('#ff9c7c',(x,y))
    # skeletal hand with a soul flame
    a.part(limb([(51,33,5),(59,38,5),(62,33,5)]),SCARF,5,-.05);a.part(poly([(56,31),(67,33),(66,44),(61,50),(57,41)],True),SCARF,3,-.12);a.part(oval(61.5,28.5,2.8,2.4),BONE,2)
    for x,y in ((56,24),(59,21),(64,21),(67,24)):a.part(limb([(61.5,28,1.1),(x,y,.8)],False),BONE,1,.1)
    a.part(poly([(61,3),(66,11),(65,17),(61,20),(57,17),(57,11),(60,10)],True),HOT,4,.15);a.flat(oval(61.3,15.5,2,3),'#ffffff')
    # staff with a burning crown
    a.part(limb([(10,20,1.9),(10,63,1.9)],False),IRON,2,.1);a.part(poly([(9,-2),(13,5),(17,3),(16,12),(13,17),(7,17),(3,12),(2,4),(6,7)],True),HOT,4,.08);a.flat(poly([(10,4),(12,10),(11,15),(8,15),(7,10)],True),'#fff2a8')
    a.part(poly([(1,12),(4,16),(9,18),(15,16),(18,12),(17,20),(13,23),(6,23),(2,20)],True),CROWN,3,.05);a.part(oval(10,32,2.6,2.2),CROWN,1);a.part(oval(10,53,2.6,2.2),CROWN,1)
    a.part(limb([(20,33,5.4),(15,42,5),(13,42,4.6)]),SCARF,5,.06);a.part(poly([(11,37),(20,40),(22,54),(17,49),(12,51),(9,44)],True),SCARF,4,.0);a.part(oval(10,42,3.6,3.4),BONE,3,.05);a.px('#50485c',(7,42),(7,44),(10,43))
    # skull under a tall crown and hood
    a.part(poly([(20,30),(20,15),(27,6),(43,6),(50,15),(51,30),(46,33),(24,33)],True),SCARF,6,-.04);a.flat(poly([(24,30),(24,14),(30,9),(41,9),(46,14),(46,30),(40,33),(30,33)],True),'#1c0610')
    a.part(poly([(25,14),(35,10),(45,14),(45,22),(41,26),(40,32),(30,32),(29,26),(25,22)],True),BONE,6,.02)
    for x in (30,40):a.flat(oval(x,19.5,3.6,3.4),'#1c0610');a.flat(oval(x,20,2.2,2),'#ff9a48');a.px('#ffffff',(x-1,19),(x,19))
    a.flat(poly([(35,22),(37,26),(33,26)]),'#1c0610');a.flat(poly([(30,27),(40,27),(40,31),(30,31)]),'#50485c');a.px('#fffbec',*[(x,y) for x in (30,32,34,36,38,40) for y in (27,28,30)]);a.px('#8c8490',(41,13),(42,14),(42,15),(43,16))
    a.part(poly([(22,13),(20,2),(26,6),(29,-1),(33,5),(35,-2),(38,5),(42,-1),(45,6),(51,2),(48,13),(35,10)]),CROWN,4,.02);a.part(poly([(22,10),(35,7),(49,10),(49,14),(35,11),(22,14)]),CROWN,1,.12);a.part(oval(35,6,2.4,2.6),HOT,1,.1);a.px('#bc3032',(27,8),(43,8));a.px('#ff9c7c',(26,8),(42,8))
    for x,y in ((4,34),(2,45),(53,8),(67,55),(5,55)):a.px('#f27c2c',(x,y));a.px('#787080',(x+1,y-2))
    a.outline();a.save('lich')

# The Northroad: Rimeglass Sound
FLOE=ramp('#16264c #2c4c80 #4c7cb0 #7cb0d8 #b8e0f0 #f8ffff')
SHELL=ramp('#141c40 #28407c #3c6cb0 #5ca0d8 #98d4f4 #e4fcff')
def icecrab():
    a=Art()
    # back crystals
    for p,b in (([(20,30),(13,14),(19,5),(27,16),(30,30)],-.05),([(48,30),(50,12),(57,6),(59,18),(54,32)],-.08),([(27,28),(30,6),(37,-2),(43,8),(44,28)],.04),([(40,28),(45,14),(50,17),(50,30)],-.02)):
        a.part(poly(p),FROST,4,b);x,y=p[2];a.px('#ffffff',(int(x),int(y)+3),(int(x)-1,int(y)+5),(int(x)-1,int(y)+6))
    # jointed legs
    for f,b in ((-1,.04),(1,-.1)):
        for u,v,s,t in ((25,38,33,50),(23,45,30,58),(18,50,22,63)):a.part(limb([(34+f*14,44,3),(34+f*u,v,2.8),(34+f*s,t,1)],False),SHELL,2,b);a.px('#e4fcff',(int(34+f*u),int(v)-1))
    # far claw, small; near claw, huge
    a.part(limb([(50,40,3.6),(60,36,3.4),(61,29,3)]),SHELL,3,-.08);a.part(poly([(56,31),(54,22),(58,15),(60,23),(63,24),(66,15),(68,23),(66,31),(61,34)],True),SHELL,4,-.05)
    # wide shell rimmed with frost
    a.part(poly([(11,40),(17,29),(30,24),(44,25),(55,32),(59,42),(52,52),(35,56),(18,52)],True),SHELL,10)
    a.part(poly([(11,42),(20,46),(35,48),(50,46),(59,42),(54,51),(35,56),(17,51)],True),FLOE,3,.05)
    for x,y in ((24,32),(33,29),(43,31),(49,37),(29,38),(39,36)):a.px('#28407c',(x,y),(x+1,y+1),(x+2,y+1));a.px('#e4fcff',(x,y-1),(x+1,y-1))
    for x in (18,24,45,51):a.part(poly([(x-2,51),(x+2,51),(x,57)]),FROST,1,.1)
    # stalk eyes under a heavy brow, mouth plates
    for x in (28,41):a.part(oval(x,43,4.4,4.2),SHELL,2,-.05);a.flat(oval(x,43.4,3,2.8),'#0c1030');a.flat(oval(x,43.6,2,1.9),'#ffd848');a.px('#ffffff',(x-1,42));a.px('#0c1030',(x-1,43),(x-1,44))
    a.part(poly([(22,39),(34,43),(34,45),(22,42)]),SHELL,1);a.part(poly([(47,39),(36,43),(36,45),(47,42)]),SHELL,1)
    a.flat(poly([(29,49),(41,49),(39,54),(31,54)]),'#0c1030');a.px('#e4fcff',(30,49),(33,49),(36,49),(39,49),(32,53),(35,53),(38,53))
    a.part(limb([(17,43,4.2),(8,42,4),(8,34,3.8)]),SHELL,4,.06)
    a.part(poly([(3,36),(-1,26),(0,14),(5,5),(8,13),(7,21),(11,22),(13,14),(19,9),(20,22),(16,33),(10,38)],True),SHELL,6,.04)
    a.px('#ffffff',(2,16),(2,18),(1,20),(6,18),(7,20),(12,18),(12,20));a.px('#28407c',(5,27),(6,28),(10,30))
    a.outline();a.save('iceClaw')
def floewolf():
    a=Art()
    # low, creeping body with the haunches high
    a.part(limb([(60,26,4),(66,30,4.4),(67,40,3.6),(62,46,1.6)]),FLOE,4,-.06);a.part(poly([(58,45),(61,54),(65,43)]),FROST,1,.05)
    a.part(limb([(57,34,6),(64,44,3.8),(60,53,3)]),FLOE,4,-.18);a.part(poly([(53,55),(62,53),(64,62),(51,62)]),FLOE,2,-.14)
    a.part(limb([(33,42,4.6),(38,51,3.4),(33,57,2.8)]),FLOE,4,-.18);a.part(poly([(27,56),(36,56),(37,62),(25,62)]),FLOE,2,-.14)
    a.part(poly([(18,34),(28,26),(42,21),(56,18),(64,26),(63,38),(54,44),(40,45),(27,48),(17,44)],True),FLOE,10)
    # ice plates bristling along the spine
    for x,y,h,l,b in ((30,28,13,-3,.08),(37,25,15,-1,.05),(44,23,14,2,.02),(51,21,12,4,0),(58,23,9,6,-.04)):a.part(poly([(x-4,y+2),(x-2+l,y-h*.6),(x+l+1,y-h),(x+4,y-1),(x+4,y+3)]),FROST,2,b);a.px('#ffffff',(int(x+l),int(y-h)+3))
    for x,y in ((40,33),(47,31),(44,38),(53,35)):a.px('#4c7cb0',(x,y),(x+1,y+1),(x+2,y+1));a.px('#f8ffff',(x+1,y-1))
    a.part(limb([(54,32,8),(58,46,4.6),(51,56,3.4)]),FLOE,6,.03);a.part(poly([(44,56),(54,55),(56,63),(41,63),(41,60)]),FLOE,3,.1)
    a.part(limb([(25,41,6.4),(18,50,4.4),(21,57,3.4)]),FLOE,5,.05);a.part(poly([(13,57),(24,56),(26,63),(10,63),(10,60)]),FLOE,3,.1)
    for x in (13,16,19,44,47,50):a.px('#16264c',(x,62),(x,61))
    # chest icicles, thrust-out head
    for x,h in ((17,56),(22,58),(27,55)):a.part(poly([(x-3,43),(x+3,43),(x,h)]),FROST,2,.03)
    a.part(poly([(22,22),(32,22),(36,32),(33,42),(24,46),(15,42),(14,32)],True),WOOL,7,-.04)
    a.part(poly([(23,24),(27,10),(33,18),(32,28)]),FLOE,3,-.08);a.part(poly([(13,23),(14,9),(23,17),(22,27)]),FLOE,3,.07);a.flat(poly([(16,21),(16,14),(20,19)]),'#4c7cb0')
    a.part(poly([(11,24),(20,20),(29,24),(30,34),(23,41),(14,40),(9,34)],True),FLOE,7,.07)
    a.part(poly([(13,27),(5,30),(-1,33),(-1,37),(5,38),(13,38),(17,33)],True),FLOE,4,.12);a.flat(poly([(1,38),(17,36),(17,41),(8,42),(4,41)]),'#182050');a.part(poly([(4,42),(9,41),(18,38),(21,41),(12,45),(5,45)],True),FLOE,2,.0)
    a.px('#ffffff',(1,38),(1,39),(1,40),(4,38),(5,38),(5,39),(8,38),(11,38),(11,39),(14,38),(6,41),(9,41),(13,40));a.part(oval(-.2,33.4,2.2,1.9),SHELL,1,-.2);a.px('#f8ffff',(-1,32))
    a.flat(poly([(12,27),(20,29),(18,32),(12,31)]),'#0c1030');a.px('#7cf4ff',(13,29),(14,29),(15,30),(16,30));a.px('#ffffff',(13,29));a.part(poly([(10,25),(21,27),(21,29),(10,27)]),FLOE,1,.05)
    a.px('#b8e0f0',(-1,47),(1,49),(3,48),(0,51));a.px('#f8ffff',(0,48),(2,47))
    a.outline();a.save('floeFang')
def frostkite():
    a=Art()
    # wings raised for the dive, one feather at a time
    for f,b in ((1,-.07),(-1,.05)):
        q=lambda x:35+f*x
        for i,(u,v) in enumerate(((22,40),(27,34),(31,26),(33,17),(33,7),(29,0))):
            a.part(limb([(q(7),30-i*.8,4),(q((u+8)*.55),(30+v)/2-1,3.8),(q(u),v,1.6)]),SHELL,3,b-.08+i*.02);a.part(poly([(q(u-3),v+1),(q(u+1),v-2),(q(u+2),v+3),(q(u-1),v+5)]),FROST,1,b+.12)
        a.part(limb([(q(6),29,5.4),(q(15),18,4.8),(q(25),5,3)]),FLOE,5,b+.06)
        for u,v in ((12,24),(17,17),(21,11)):a.px('#4c7cb0',(int(q(u)),v),(int(q(u+1)),v+1),(int(q(u)),v+2))
    # forked tail like a paper kite
    for x,y,b in ((26,63,.04),(44,63,-.06),(35,58,0)):a.part(limb([(35,44,4),((35+x)/2,(44+y)/2+1,3.4),(x,y-1,1.6)]),SHELL,3,b);a.part(poly([(x-2,y-3),(x+2,y-3),(x,y+1)]),FROST,1,.1)
    # tucked talons
    for x,b in ((28,.05),(42,-.04)):
        a.part(limb([(x,44,3.4),(x-1,50,1.8)],False),WOOL,2,b)
        for u in (-4,-1,2):a.part(limb([(x-1,50,1.4),(x+u-1,56,.8)],False),BEAK,1,b)
    a.part(poly([(25,28),(35,22),(45,28),(45,40),(39,49),(35,51),(31,49),(25,40)],True),WOOL,8)
    for x,y in ((30,34),(36,33),(41,35),(33,39),(38,40),(35,45)):a.px('#7cb0d8',(x,y),(x+1,y+1),(x+2,y))
    # crested head
    for p,b in (([(31,12),(28,0),(36,9)],.05),([(35,10),(38,-2),(41,11)],0),([(39,12),(47,3),(44,16)],-.05)):a.part(poly(p),FROST,2,b)
    a.part(oval(35,19,10,9.6),FLOE,7,.06);a.part(poly([(26,21),(35,24),(44,21),(42,28),(35,30),(28,28)],True),WOOL,3)
    for x in (30,40):a.flat(oval(x,18.4,3.4,2.9),'#0c1030');a.flat(oval(x,18.6,2.4,1.9),'#ffd848');a.px('#ffffff',(x-1,17));a.px('#0c1030',(x,18),(x,19))
    a.part(poly([(24,14),(34,18),(34,20),(24,16)]),FLOE,1,-.05);a.part(poly([(46,14),(36,18),(36,20),(46,16)]),FLOE,1,-.05)
    a.part(poly([(32,20),(38,20),(37,26),(34,30),(31,25)],True),BEAK,3,.05);a.px('#6c2c1c',(33,22),(37,22))
    for x,y in ((5,50),(64,49),(13,57),(58,57)):a.px('#b8e0f0',(x-1,y),(x+1,y),(x,y-1),(x,y+1));a.px('#ffffff',(x,y))
    a.outline();a.save('frostKite')
NAVY=ramp('#0a1028 #142048 #1e3470 #2c509c #4c7cc4 #94c0ec')
def bluecoat():
    a=Art()
    # greatcoat skirts, white breeches, boots deep in snow
    a.part(poly([(21,38),(49,38),(55,50),(58,60),(48,60),(44,50),(27,50),(23,60),(12,60),(16,48)],True),NAVY,6,-.1)
    for x,b in ((42,-.08),(27,.04)):a.part(limb([(x,45,5),(x,52,4.4)],False),WOOL,4,b);a.part(poly([(x-5,51),(x+5,51),(x+6,61),(x-9,61),(x-8,57),(x-4,55)]),SOCK,3,b+.05)
    a.part(poly([(8,60),(18,58),(29,60),(40,58),(52,60),(61,59),(64,63),(6,63)],True),FLOE,2,.15)
    a.part(poly([(20,24),(49,24),(52,36),(51,48),(42,51),(28,51),(18,48),(18,35)],True),NAVY,9)
    # white facings, brass buttons, crossed belts
    a.part(poly([(28,26),(42,26),(40,48),(30,48)]),NAVY,3,.1);a.part(poly([(20,28),(24,25),(49,43),(47,47)]),LINEN,2,.1);a.part(poly([(49,28),(45,25),(20,43),(22,47)]),LINEN,2,.1)
    a.part(poly([(31,33),(38,33),(38,40),(31,40)]),CROWN,2,.05);a.px('#74401c',(34,35),(35,35),(33,37),(36,37),(34,38),(35,38))
    a.part(poly([(18,45),(51,45),(51,49),(18,49)]),SOCK,1,.2);a.part(poly([(32,44),(37,44),(37,50),(32,50)]),CROWN,1)
    for y in (28,42,53):a.px('#ffe07c',(27,y),(42,y));a.px('#b07428',(27,y+1),(42,y+1))
    # far arm steady with a storm lantern
    a.part(limb([(49,29,5.6),(58,37,4.8),(58,44,4)]),NAVY,5,-.07);a.part(poly([(53,40),(63,40),(63,44),(53,44)]),FUR,2);a.part(oval(58,46.5,3.4,2.8),SOCK,2,.1)
    a.part(poly([(53,50),(64,50),(65,60),(52,60)]),STEEL,2);a.flat(poly([(55,52),(62,52),(63,58),(54,58)]),'#ffd848');a.px('#ffffff',(58,54),(59,54),(58,55),(59,55),(58,56));a.px('#141a2c',(57,49),(60,49),(58,48),(59,48))
    # ice axe
    a.part(limb([(11,8,1.9),(12,60,1.7)],False),WOOD,2,.05);a.part(poly([(10,60),(14,60),(12,65)]),STEEL,1);a.part(poly([(-1,16),(1,9),(6,4),(12,3),(20,5),(21,11),(13,9),(8,10),(3,14)],True),FROST,3,.08);a.part(poly([(9,2),(14,2),(14,12),(9,12)]),STEEL,2,.05)
    a.part(limb([(21,30,6),(16,38,5.2),(13,43,4.4)]),NAVY,5,.06);a.part(poly([(10,38),(19,41),(16,47),(8,43)]),FUR,2,.05);a.part(oval(11,46,4.2,3.8),SOCK,2,.12)
    a.part(oval(22,27,6,4.6),CROWN,3,.05);a.part(oval(48,27,5.4,4.4),CROWN,3,-.03)
    for x in (18,21,24,45,48,51):a.px('#ffe07c',(x,31),(x,32));a.px('#b07428',(x,33))
    # frostbitten face, iced beard, fur hat with a cockade
    a.part(oval(35,17,10.4,10),SKIN,6,.0);a.part(poly([(24,18),(30,21),(35,20),(40,21),(46,18),(46,27),(43,33),(40,31),(37,40),(33,33),(29,36),(25,27)]),FROST,4,.02);a.px('#8498ac',(29,26),(31,29),(35,31),(40,28),(42,25));a.flat(poly([(32,23),(38,23),(37,25),(33,25)]),'#5a3044')
    for x in (29,37):a.flat(poly([(x,15),(x+5,15),(x+5,18),(x,18)]),'#0c1030');a.px('#7cf4ff',(x+1,16),(x+2,16),(x+2,17));a.px('#ffffff',(x+1,16))
    a.part(oval(35,19.5,2,2),BLUSH,1,.0)
    a.part(poly([(22,14),(22,5),(28,-1),(42,-1),(48,5),(48,14),(35,10)],True),NAVY,5,.03);a.part(poly([(20,10),(35,7),(50,10),(50,15),(47,22),(45,14),(35,12),(25,14),(23,22),(20,15)],True),FUR,3,.0);a.part(oval(35,4,3.4,3.2),CROWN,2,.05);a.flat(oval(35,4,1.4,1.4),'#2c5090')
    a.outline();a.save('blueWatch')
def keelbreaker():
    a=Art()
    PLANK=ramp('#20141c #402c30 #6c4c40 #986c50 #c49868 #ecc890')
    # a broken ship's bow held overhead
    a.part(poly([(4,14),(0,3),(10,5),(30,8),(52,6),(62,1),(67,1),(64,10),(57,18),(40,22),(18,20)],True),PLANK,6,.02)
    for y in (0,5,10):a.px('#402c30',*[(x,int(y+6+math.sin((x-5)/60*3.14)*5)) for x in range(8+y//2,60-y//2)])
    for x in (14,25,37,49):a.px('#402c30',*[(x,y) for y in range(8,20)]);a.px('#ecc890',(x+1,10),(x+1,15));a.px('#20141c',(x+3,12),(x+3,16))
    a.part(limb([(3,2,2.2),(20,8,1.8),(52,7,1.8),(63,3,2)]),PLANK,2,.12);a.part(poly([(8,17),(12,24),(15,19)]),FROST,1,.1);a.part(poly([(52,18),(56,26),(59,16)]),FROST,1);a.part(poly([(28,21),(31,28),(34,21)]),FROST,1)
    # tree-trunk legs, hide wrap
    for x,b in ((46,-.1),(24,.03)):a.part(limb([(x,48,7),(x,57,6.4)],False),SHELL,6,b);a.part(poly([(x-9,57),(x+7,56),(x+9,63),(x-11,63)],True),SHELL,3,b+.06);a.px('#e4fcff',(x-10,62),(x-6,62),(x-2,62))
    # raised arms
    for f,b in ((1,-.09),(-1,.05)):
        q=lambda x:35+f*x
        a.part(limb([(q(15),36,7.4),(q(27),31,6.2),(q(23),20,5)]),SHELL,6,b);a.part(poly([(q(18),24),(q(29),25),(q(29),29),(q(19),28)]),PLANK,2,b+.1);a.part(oval(q(22.5),17,5.4,4.6),SHELL,3,b+.08)
        for x in (19,22,25):a.px('#141c40',(int(q(x)),16),(int(q(x)),17))
    a.part(poly([(15,34),(28,29),(42,29),(55,34),(54,46),(47,54),(35,56),(23,54),(16,46)],True),SHELL,11)
    for x,y in ((20,36),(25,33),(44,33),(49,37),(22,43),(48,44)):a.part(poly([(x-2,y+2),(x,y-3),(x+3,y+2)]),FROST,1,.05)
    a.part(poly([(16,48),(54,47),(55,55),(50,59),(44,55),(38,61),(32,56),(26,60),(20,55),(15,58)]),FUR,4,-.06);a.part(poly([(16,46),(54,45),(54,49),(16,50)]),PLANK,2,.08);a.part(oval(35,48,4,3.6),STEEL,2,.05);a.px('#141a2c',(35,47),(34,49),(35,49),(36,49))
    # squat head sunk between the shoulders, icicle beard
    a.part(oval(35,30,11,9.4),SHELL,7,.07);a.part(poly([(24,31),(30,34),(40,34),(46,31),(45,38),(42,45),(39,40),(36,49),(33,41),(29,45),(26,38)]),FROST,4,.0)
    a.part(poly([(24,26),(33,29),(37,29),(46,26),(46,29),(37,32),(33,32),(24,29)]),SHELL,1,.12)
    for x in (27,38):a.flat(poly([(x,29),(x+5,30) if x<30 else (x+5,29),(x+5,32),(x,32)]),'#0c1030');a.px('#ffd848',(x+1,31),(x+2,31),(x+3,31));a.px('#ffffff',(x+1,31))
    a.flat(poly([(30,36),(40,36),(39,38),(31,38)]),'#0c1030');a.px('#ffffff',(31,36),(34,36),(37,36))
    a.outline();a.save('keelGiant')
# The Briarwild
AMBER=ramp('#4c1c10 #8c3c10 #d07414 #f8ac28 #ffdc60 #fffcc8')
FERN=ramp('#0f2028 #1c4434 #30703c #5ca448 #a4d45c #e8f89c')
THORN=ramp('#28101c #54283c #8c4c4c #c48868 #f0d0a0')
def honeyslime():
    a=Art()
    # sticky pool
    a.part(poly([(0,58),(9,52),(22,55),(46,54),(60,51),(69,57),(66,63),(45,64),(18,64),(3,63)],True),AMBER,4,-.08)
    # comb crown
    a.part(poly([(18,20),(22,7),(31,1),(42,1),(51,8),(54,20),(44,26),(28,26)],True),HONEY,4,-.06)
    for x,y in ((26,8),(33,5),(40,6),(47,10),(22,14),(29,13),(36,12),(43,13),(49,17)):a.flat(poly([(x-2,y-1),(x,y-3),(x+3,y-1),(x+3,y+2),(x,y+4),(x-2,y+2)]),'#7c3818');a.px('#c87820',(x,y+1),(x+1,y+1),(x,y+2));a.px('#fffcd0',(x-1,y-2))
    # translucent body
    a.part(poly([(6,52),(9,37),(16,25),(24,19),(35,16),(47,19),(56,26),(62,38),(64,52),(56,60),(35,62),(13,60)],True),AMBER,14,.03)
    a.flat(oval(17,33,2.2,5.6,28),'#fffcc8');a.flat(oval(14,42,1.4,2.2),'#fffcc8');a.px('#fffcc8',(55,33),(56,34),(57,36))
    # drips of honey over the brow
    for x,y in ((22,28),(48,30),(54,37)):a.part(limb([(x,20,2.6),(x,y,2.2)],False),HONEY,2,.08)
    # caught inside: a leaf, a bee, a berry
    a.part(poly([(47,45),(52,40),(59,41),(56,47),(50,49)],True),FERN,2,-.05);a.px('#1c4434',*[(49+i,47-i//2) for i in range(7)])
    a.part(oval(17,51,3.4,2.6),HONEY,1);a.px('#28101c',(16,49),(16,50),(16,51),(16,52),(18,49),(18,50),(18,51),(18,52));a.px('#fffcd0',(17,47),(18,46),(19,47),(16,47));a.part(oval(50,54,2.4,2.4),APPLE,1)
    # sleepy, hungry face
    for x in (28,42):a.flat(oval(x,38,4.6,4.8),'#3c1410');a.flat(oval(x,38.8,3.4,3.3),'#c8f060');a.flat(oval(x-.6,39.4,1.5,2.4),'#3c1410');a.px('#ffffff',(x-2,36),(x-1,36))
    a.part(poly([(22,33),(33,34),(33,36),(22,35)]),AMBER,1,-.05);a.part(poly([(48,33),(37,34),(37,36),(48,35)]),AMBER,1,-.05)
    m=poly([(22,45),(30,48),(40,48),(48,45),(45,54),(35,58),(25,54)],True);a.flat(m,'#4c1410');a.flat(m&(yy>52),'#b03c28')
    for x in (26,33,42):a.flat(poly([(x,47),(x+3,47),(x+2,51 if x!=33 else 54),(x+1,51 if x!=33 else 54)]),'#ffdc60')
    # briar sprigs on top
    a.part(limb([(35,5,1.2),(37,1,.8)],False),THORN,1);a.part(poly([(37,3),(42,0),(46,2),(42,6)],True),FERN,1,.05);a.part(poly([(35,3),(30,0),(26,2),(31,6)],True),FERN,1,.1)
    a.outline();a.save('sapOoze')
def briarboar():
    a=Art()
    MOSSY=ramp('#101c20 #203830 #385440 #5c7850 #90a468 #d0d898')
    # thorn-cane tail, far legs
    a.part(limb([(62,30,1.8),(68,24,1.6),(65,17,1)]),THORN,1)
    for x,k in ((57,60),(34,30)):a.part(limb([(x,44,5.4),(k,53,3.8),(k,58,3)]),MOSSY,4,-.16);a.part(poly([(k-4,57),(k+4,57),(k+5,62),(k-5,62)]),SOCK,2,-.1)
    a.part(poly([(16,24),(27,12),(42,11),(56,18),(65,30),(62,43),(50,49),(33,50),(19,46)],True),MOSSY,12)
    # leaf mantle
    for x,y,s,b in ((60,28,7,-.08),(54,20,8,-.04),(56,34,6,-.06),(46,15,8,0),(48,26,7,-.02),(37,12,8,.03),(39,23,7,.02),(28,14,8,.06),(30,25,6,.04)):
        a.part(poly([(x-s,y+1),(x-s*.4,y-s*.6),(x+s*.5,y-s*.5),(x+s,y+3),(x+s*.3,y+s*.6),(x-s*.4,y+s*.6)],True),FERN,3,b);a.px('#1c4434',*[(int(x-s*.5+i),int(y+i*.3)) for i in range(int(s))])
    # briar canes with long thorns
    for c in ([(17,30),(28,33),(38,30),(50,38),(62,36)],[(30,48),(38,40),(48,45),(58,42)]):
        a.part(limb([(x,y,1.5) for x,y in c]),THORN,1,.05)
    for x,y,u,v in ((26,31,24,26),(34,30,36,25),(44,33,43,28),(54,36,56,31),(40,41,37,37),(52,44,53,48)):a.part(limb([(x,y,1.2),(u,v,.6)],False),THORN,1,.2)
    for x,y in ((44,10),(58,24),(36,34)):a.part(oval(x,y,3.4,3.2),ROSE,2,.05);a.px('#4c1840',(x,y),(x+1,y),(x,y+1));a.px('#ffe0dc',(x-1,y-2))
    a.part(limb([(52,41,6.6),(54,51,4.4),(50,57,3.4)]),MOSSY,5,.03);a.part(poly([(44,56),(54,56),(55,63),(42,63)]),SOCK,2,.1)
    a.part(limb([(25,42,6.2),(20,51,4.4),(22,57,3.4)]),MOSSY,5,.05);a.part(poly([(16,56),(26,56),(27,63),(14,63)]),SOCK,2,.1)
    # head driven down for the charge
    a.part(poly([(28,18),(35,10),(36,23),(31,28)]),MOSSY,3,-.05)
    a.part(poly([(13,25),(23,19),(32,26),(32,38),(25,47),(14,49),(6,46),(6,36)],True),MOSSY,8,.05);a.part(poly([(17,21),(17,9),(26,16),(27,26)]),MOSSY,3,.06);a.flat(poly([(20,20),(20,14),(23,17)]),'#8c4c4c')
    a.part(limb([(12,41,6.4),(4,46,5)],False),MOSSY,5,.1);a.part(oval(.8,47,3.2,4.4),BLUSH,2,-.2);a.px('#28101c',(0,45),(0,46),(0,48),(0,49),(2,46),(2,48));a.px('#101c20',*[(x,51) for x in range(5,17)],(17,50),(18,49))
    a.part(limb([(10,50,2.7),(4,42,2.4),(4,34,1.8),(9,29,1)]),THORN,2,.2);a.part(limb([(18,49,2.4),(16,42,2),(18,36,1)]),THORN,2,.18)
    a.flat(poly([(13,31),(20,33),(19,36),(13,35)]),'#101c20');a.px('#ffd848',(14,33),(15,33),(16,34),(17,34));a.px('#ffffff',(14,33));a.part(poly([(11,28),(22,31),(22,33),(11,30)]),MOSSY,1,-.05)
    a.outline();a.save('vineBoar')
def barkbeetle():
    a=Art()
    # legs
    for x,k,e,b in ((58,65,68,-.12),(46,54,57,-.1),(33,40,42,-.08)):a.part(limb([(x,48,2.8),(k,52,2.6),(e,63,1.2)],False),THORN,2,b)
    # ridged bark shell with the wood showing through
    a.part(poly([(24,42),(25,27),(33,15),(45,10),(57,14),(66,26),(68,41),(61,50),(42,53),(28,51)],True),OAK,13)
    for i,c in enumerate(([(30,22),(38,30),(42,42),(41,51)],[(39,13),(48,26),(52,40),(51,51)],[(51,12),(59,24),(62,36),(61,49)])):
        p=curve(c,10,False);a.px('#20140f',*[(int(x),int(y)) for x,y in p]);a.px('#ccac64',*[(int(x)-1,int(y)) for x,y in p[::2]])
    for x,y in ((35,35),(46,34),(56,30),(45,18),(57,42),(34,46)):a.flat(oval(x,y,2.6,3.2),'#46301e');a.flat(oval(x,y,1.2,1.6),'#20140f');a.px('#a07840',(x-2,y-2),(x-2,y-1),(x-1,y-3))
    # moss, shelf fungus and a green shoot
    a.part(poly([(33,14),(41,8),(51,9),(49,14),(43,13),(40,18),(36,16),(33,21)],True),FERN,3,.03);a.part(poly([(60,18),(67,22),(66,28),(62,25)],True),FERN,2)
    for x,y in ((63,33),(65,38)):a.part(poly([(x-3,y),(x+4,y-1),(x+5,y+2),(x-3,y+3)],True),COPPER,1,.05)
    a.part(limb([(46,9,1),(48,2,.8)],False),FERN,1);a.part(poly([(48,3),(54,-2),(57,2),(52,5)],True),FERN,1,.05);a.part(poly([(47,4),(41,-1),(39,3),(43,6)],True),FERN,1,.1)
    a.part(poly([(24,44),(42,49),(64,46),(58,52),(41,55),(27,53)],True),THORN,2,-.05)
    for x,k,e,b in ((53,60,60,.02),(41,46,45,.04),(28,31,29,.06)):a.part(limb([(x,50,2.8),(k,54,2.6),(e,63,1.2)],False),THORN,2,b)
    # collar and head with great antler jaws
    a.part(poly([(16,32),(23,24),(31,25),(33,38),(31,50),(22,51),(15,44)],True),OAK,6,.05);a.px('#20140f',(26,29),(27,34),(27,40),(26,45))
    a.part(oval(17,41,8.6,8.4),THORN,6,.02)
    a.part(limb([(15,34,1.2),(20,24,1),(16,17,1),(19,11,1.6)]),THORN,1,.1)
    a.part(limb([(12,37,3.6),(4,33,3.4),(0,24,3),(3,15,1.8),(7,12,1)]),OAK,3,.05);a.part(limb([(1,24,1.9),(7,21,1)],False),OAK,1,.08);a.part(limb([(3,31,1.8),(9,28,1)],False),OAK,1,.08)
    a.part(limb([(12,46,3.4),(4,50,3.2),(0,57,2.6),(4,62,1.2)]),OAK,3,.0);a.part(limb([(2,52,1.7),(8,55,1)],False),OAK,1,.05)
    a.flat(oval(17,39,3.6,3.2),'#20140f');a.flat(oval(17,39,2.6,2.2),'#ffd848');a.px('#20140f',(16,38),(16,39),(16,40));a.px('#ffffff',(17,37));a.part(poly([(11,34),(22,36),(22,38),(11,36)]),THORN,1)
    a.outline();a.save('barkBeetle')
def rootthief():
    a=Art()
    CLOAK=ramp('#0e1c20 #1c3830 #2e5c40 #4c8850 #88bc68')
    # sack of stolen roots
    a.part(poly([(41,24),(53,19),(64,26),(68,40),(62,52),(47,52),(39,42)],True),LINEN,7,-.1)
    for c,q in (([(50,22,3),(47,12,2.4),(51,4,1.4)],COPPER),([(56,22,3),(59,12,2.2),(56,5,1.2)],BLUSH),([(60,25,2.4),(66,17,1.8),(65,10,1)],COPPER)):a.part(limb(c),q,2)
    for x,y in ((52,3),(50,1),(57,4),(65,9)):a.part(poly([(x-3,y-3),(x,y-5),(x+3,y-3),(x,y+2)],True),FERN,1,.05)
    a.part(poly([(43,22),(63,22),(63,26),(43,26)]),THORN,1);a.px('#746070',(52,32),(53,34),(60,33),(61,37),(56,44),(50,46))
    # crouching legs in wrapped boots
    a.part(limb([(41,45,5),(48,52,4),(46,57,3.4)]),CLOAK,4,-.12);a.part(limb([(28,45,5),(21,51,4.2),(23,57,3.4)]),CLOAK,4,.03)
    for x,b in ((43,-.06),(19,.06)):a.part(poly([(x-3,56),(x+7,55),(x+8,63),(x-9,63),(x-9,59)],True),LEATHER,3,b);a.px('#cc9c64',(x,57),(x+3,57),(x+1,59),(x+4,59))
    # ragged leaf cloak
    a.part(poly([(22,24),(44,23),(50,36),(52,48),(47,46),(44,52),(39,47),(34,53),(29,47),(24,52),(20,46),(15,49),(17,36)],True),CLOAK,8)
    for x,y in ((24,34),(31,38),(39,34),(44,41),(26,43),(36,44)):a.part(poly([(x-3,y),(x,y-3),(x+4,y+1),(x,y+3)],True),FERN,1,-.05);a.px('#1c4434',(x-1,y),(x,y),(x+1,y))
    a.part(poly([(22,41),(46,41),(46,44),(22,44)]),LEATHER,1,.1);a.part(oval(34,42.5,2.6,2.4),CROWN,1)
    # far hand grips the sack strap
    a.part(limb([(42,30,4.6),(50,35,4),(46,28,3.4)]),CLOAK,4,-.04);a.part(oval(45,27,3.4,3.2),OAK,2,.1);a.px('#20140f',(44,27),(46,28))
    # sickle
    a.part(poly([(12,30),(4,27),(-1,18),(1,8),(9,2),(19,2),(24,7),(16,6),(8,10),(6,18),(9,25),(15,28)],True),STEEL,3,.1);a.px('#ffffff',(2,12),(1,15),(1,18),(3,22),(6,6),(11,4))
    a.part(limb([(13,28,2),(17,45,2)],False),WOOD,2,.05);a.part(poly([(10,27),(16,26),(17,31),(11,32)]),CROWN,1)
    a.part(limb([(25,31,5),(19,37,4.4),(17,38,3.8)]),CLOAK,4,.07);a.part(oval(16,38.5,4,3.8),OAK,3,.12);a.px('#20140f',(14,37),(14,39),(16,40))
    # drooping hood; only eyes and a rooty grin show
    a.part(poly([(20,24),(20,13),(26,5),(35,2),(45,4),(52,2),(53,8),(48,12),(48,22),(43,29),(28,30)],True),CLOAK,8,.04)
    a.part(limb([(47,5,1.8),(54,3.4,1.4),(58,8,1)]),CLOAK,2);a.part(poly([(56,7),(61,8),(61,14),(57,13)],True),FERN,1)
    a.flat(poly([(21,19),(25,12),(33,10),(40,13),(42,20),(38,27),(28,28),(23,25)],True),'#0a1014')
    a.part(poly([(24,20),(30,18),(38,19),(40,22),(36,27),(28,27)],True),OAK,3,-.05);a.part(limb([(30,19,1.8),(24,23,1.8),(21,24,1)]),OAK,2,.12)
    for x in (26,34):a.flat(oval(x+1,17,2.7,2.3),'#ffd848');a.px('#ffffff',(x,16));a.px('#28101c',(x+1,17),(x+1,18))
    a.px('#20140f',*[(x,24+(x%4==0)) for x in range(27,38)]);a.px('#ecd8b8',(28,25),(32,25),(36,25))
    a.outline();a.save('rootThief')
def thornowl():
    a=Art()
    # broad wings, every feather a leaf tipped with a thorn
    for f,b in ((1,-.08),(-1,.05)):
        q=lambda x:35+f*x
        for i,(u,v) in enumerate(((20,54),(26,49),(31,41),(33,32),(33,22),(30,13))):
            y=33-i*1.6;x=11
            a.part(poly([(q(x),y-3),(q((x+u)/2),(y+v)/2-6),(q(u),v),(q((x+u)/2-1),(y+v)/2+5),(q(x),y+5)],True),FERN,3,b-.05+i*.015)
            n=12;a.px('#1c4434',*[(int(q(x+(u-x)*t/n)),int(y+(v-y)*t/n)) for t in range(2,n)]);a.part(limb([(q(u-1),v-1,1.2),(q(u+1.4),v+1,.6)],False),THORN,1,.2)
        a.part(limb([(q(8),30,5.4),(q(18),19,4.8),(q(27),12,3)]),OAK,5,b+.04)
        for u,v in ((14,18),(20,12),(26,7)):a.part(limb([(q(u),v+3,1.4),(q(u+1),v-2,.6)],False),THORN,1,.15)
    # tail and gripping feet
    a.part(poly([(28,48),(42,48),(45,58),(40,56),(35,62),(30,56),(25,58)]),FERN,3,-.05)
    for x,b in ((28,.05),(42,-.03)):
        for u in (-4,0,4):a.part(limb([(x,55,1.8),(x+u,62,1)],False),BEAK,1,b)
    # barrel body, bark breast
    a.part(poly([(23,30),(35,25),(47,30),(49,43),(43,54),(35,57),(27,54),(21,43)],True),OAK,9)
    for y,l in ((37,(28,34,40)),(42,(25,31,37,43)),(47,(28,34,40)),(52,(31,37))):
        for x in l:a.px('#ccac64',(x-1,y-1),(x,y),(x+1,y),(x+2,y-1));a.px('#20140f',(x-1,y),(x,y+1),(x+1,y+1),(x+2,y))
    # huge head, leaf ear tufts, dished face
    a.part(poly([(19,14),(14,-1),(26,5),(29,12)],True),FERN,4,.05);a.part(poly([(51,14),(56,-1),(44,5),(41,12)],True),FERN,4,-.05)
    a.part(poly([(18,20),(21,10),(29,5),(41,5),(49,10),(52,20),(47,31),(35,35),(23,31)],True),OAK,9,.03)
    for x,b in ((27,.05),(43,.0)):
        a.part(oval(x,20,8.4,8.6),ramp('#46301e #8c6844 #ccac74 #f0dca8'),3,b);a.flat(oval(x,20.4,5.4,5.4),'#20140f');a.flat(oval(x,20.4,4.4,4.4),'#ffb428');a.flat(oval(x-.4,20,3.2,3.2),'#ffe45c');a.flat(oval(x,20.6,1.8,2),'#20140f');a.px('#ffffff',(x-2,18),(x-2,19),(x-1,18))
    a.part(poly([(17,10),(34,17),(34,20),(18,14)]),FERN,2,.05);a.part(poly([(53,10),(36,17),(36,20),(52,14)]),FERN,2,-.02)
    a.part(poly([(32,21),(38,21),(37,28),(34,33),(31,27)],True),BEAK,3,.03)
    a.part(poly([(20,31),(28,33),(35,37),(42,33),(50,31),(46,37),(41,36),(35,42),(29,36),(24,37)]),FERN,3)
    a.outline();a.save('thornOwl')
# Cinderstep Caldera
COAL=ramp('#0e0a14 #20161f #362733 #503a48 #725662 #a88a8c')
LAVA=ramp('#7c1420 #cc3018 #fc6c18 #ffb030 #ffe878 #fffde0')
def crack(a,*lines):                                      # molten seams: orange with a hot core
    for c in lines:
        p=[(int(x),int(y)) for x,y in curve(c,8,False)];a.px('#cc3018',*[(x,y+1) for x,y in p]);a.px('#fc6c18',*p);a.px('#ffe878',*p[len(p)//4:len(p)*3//4:2])
def slagbeetle():
    a=Art()
    for x,k,e in ((56,65,67),(44,54,56),(32,40,41)):a.part(limb([(x,48,3),(k,51,2.8),(e,63,1.3)],False),COAL,2,-.08)
    # dome of cooled slag
    a.part(poly([(19,46),(21,30),(30,18),(43,13),(56,18),(65,31),(67,45),(58,52),(40,54),(25,52)],True),COAL,13)
    for p,b in (([(24,30),(31,19),(40,20),(40,31),(31,37)],.04),([(43,17),(54,20),(57,30),(48,34),(42,29)],0),([(59,26),(65,36),(64,46),(57,42),(56,34)],-.05),([(33,40),(43,34),(53,37),(53,47),(41,50)],-.02),([(21,38),(29,40),(31,49),(23,48)],.03)):a.part(poly(p,True),COAL,3,b+.06)
    crack(a,[(23,35),(31,38),(41,32),(42,22),(45,15)],[(41,32),(50,36),(58,31),(61,24)],[(31,38),(33,47),(40,52)],[(55,37),(55,46),(61,51)])
    # vents puffing from its back
    for x,y in ((36,15),(50,15)):a.part(poly([(x-4,y+4),(x-3,y-3),(x+3,y-3),(x+4,y+4)]),COAL,2,.1);a.flat(oval(x+.5,y-2.6,2.4,1.2),'#ffb030')
    for x,y,r in ((36,6,3),(40,1,2.2),(51,7,2.6),(55,2,1.8)):a.part(oval(x,y,r,r*.85),SOOT,2,.08)
    # molten drip under the rim
    a.part(poly([(20,46),(40,51),(66,45),(63,51),(52,54),(49,58),(46,54),(38,55),(35,59),(32,54),(24,53)]),LAVA,3,-.05)
    for x,k,e in ((51,57,57),(39,42,41),(27,26,23)):a.part(limb([(x,50,3),(k,54,2.8),(e,63,1.3)],False),COAL,2,.05);a.px('#fc6c18',(k,53),(k+1,53))
    # iron head and spiral drill
    a.part(poly([(14,32),(22,27),(30,31),(31,45),(24,52),(15,49),(11,41)],True),COAL,6,.08)
    a.part(poly([(17,33),(17,47),(-2,42)]),BRASS,4,.05)
    for x in (3,7,11,15):h=(x+2)*.36;a.px('#2e1818',*[(int(x+t*2-1),int(41-h+t*2*h)) for t in np.linspace(0,1,14)]);a.px('#fff0b0',(x-1,int(41-h*.4)))
    a.part(poly([(15,30),(21,30),(21,49),(15,49)]),COAL,2,.12)
    a.flat(oval(23,36,3.2,2.8),'#120c18');a.flat(oval(23,36,2.2,1.9),'#ffe878');a.px('#ffffff',(22,35));a.px('#120c18',(22,36));a.part(poly([(18,31),(28,33),(28,35),(18,33)]),COAL,1,.12)
    a.px('#ffb030',(-1,48),(3,50),(1,52),(5,47));a.px('#ffe878',(0,46),(4,53))
    a.outline();a.save('slagBug')
def sootbat():
    a=Art()
    MEM=ramp('#2c1024 #54182c #8c2830 #c04434 #ec7844')
    for f,b in ((1,-.1),(-1,.05)):
        q=lambda x:35+f*x
        m=poly([(q(6),26),(q(13),13),(q(22),4),(q(32),10),(q(34),24),(q(31),40),(q(27),32),(q(23),43),(q(18),34),(q(13),45),(q(6),38)]);a.part(m,MEM,5,b-.08)
        for u,v in ((33,25),(31,38),(23,41),(13,43)):a.part(limb([(q(22),5,1.6),(q((22+u)/2+1),(5+v)/2,1.3),(q(u),v,.8)]),COAL,2,b+.05)
        a.part(limb([(q(7),28,3.2),(q(13),15,2.8),(q(22),5,2.2)]),COAL,3,b+.05);a.part(poly([(q(20),4),(q(22),-2),(q(25),4)]),BONE,1,.1)
        for u,v in ((28,20),(20,25),(14,33),(27,27)):a.px('#ffb030',(int(q(u)),v));a.px('#54182c',(int(q(u)),v+1),(int(q(u-1)),v))
    # dangling feet, furry body
    for x,b in ((30,.04),(40,-.05)):
        a.part(limb([(x,48,2.6),(x,55,1.6)],False),COAL,2,b)
        for u in (-3,0,3):a.part(limb([(x,55,1.2),(x+u,60,.7)],False),BONE,1,b)
    a.part(poly([(26,30),(35,26),(44,30),(45,41),(41,50),(38,48),(35,54),(32,48),(29,50),(25,41)]),SOOT,8,-.1)
    for x,y in ((30,38),(35,41),(39,37),(33,46)):a.px('#14121c',(x,y),(x+1,y+1),(x+2,y))
    a.part(oval(35,37,3.6,4.6),LAVA,3,.05);a.px('#fffde0',(34,36),(35,36),(34,37))
    # head: vast ears, ember eyes, shriek
    for f,b in ((1,-.06),(-1,.06)):
        q=lambda x:35+f*x
        a.part(poly([(q(3),13),(q(6),1),(q(14),-2),(q(15),8),(q(11),19)],True),SOOT,4,b-.06);a.flat(poly([(q(6),12),(q(8),4),(q(12),2),(q(12),9),(q(10),15)],True),'#8c2830')
    a.part(poly([(23,19),(27,12),(35,9),(43,12),(47,19),(45,28),(38,34),(32,34),(25,28)],True),SOOT,7,.0)
    for x in (29,41):a.flat(oval(x,18,3.7,3.1),'#14121c');a.flat(oval(x,18,2.7,2.1),'#fc6c18');a.flat(oval(x,18,1.5,1.2),'#ffe878');a.px('#ffffff',(x-1,17))
    a.part(poly([(33,19),(37,19),(38,23),(35,24),(32,23)]),COAL,1,.2);a.px('#120c18',(33,22),(36,22))
    a.flat(oval(35,28.5,5.6,4.6),'#2c0c18');a.flat(oval(35,30.6,3.6,1.9),'#e4582c');a.px('#fffbec',(31,25),(31,26),(32,25),(38,25),(38,26),(37,25),(33,32),(36,32))
    for x,y in ((5,49),(64,50),(11,56),(57,56),(52,51)):a.px('#fc6c18',(x,y));a.px('#64465a',(x+1,y-2),(x+2,y-3))
    a.outline();a.save('sootBat')
def magmahound():
    a=Art()
    # flame tail
    a.part(poly([(57,30),(60,20),(56,11),(63,14),(63,3),(69,14),(69,25),(64,36),(58,37)],True),LAVA,5,.0);a.flat(poly([(61,30),(62,21),(65,14),(66,24),(63,32)],True),'#ffe878')
    a.part(limb([(56,38,6),(63,47,4.4),(60,56,3.6)]),COAL,4,-.14);a.part(poly([(52,56),(63,55),(64,62),(50,62)]),COAL,2,-.05)
    a.part(limb([(33,42,5),(37,51,4),(34,57,3.4)]),COAL,4,-.14);a.part(poly([(27,56),(38,55),(39,62),(25,62)]),COAL,2,-.05)
    # heavy front, broken basalt hide
    a.part(poly([(15,28),(24,19),(38,18),(52,24),(62,30),(62,42),(52,47),(39,46),(29,52),(18,48)],True),COAL,11)
    for p,b in (([(29,18),(33,9),(38,18)],.05),([(38,19),(43,11),(47,22)],.02),([(48,23),(53,17),(56,27)],-.03)):a.part(poly(p),COAL,2,b+.12)
    crack(a,[(30,22),(37,27),(36,36),(42,44)],[(37,27),(46,29),(52,25)],[(46,29),(49,37),(58,41)],[(26,33),(31,42),(27,50)])
    a.part(limb([(52,37,7.4),(56,47,5),(50,57,4)]),COAL,6,.05);a.part(poly([(43,56),(54,55),(56,63),(40,63),(40,60)]),COAL,3,.14)
    a.part(limb([(24,40,7.6),(20,50,5.4),(20,57,4.6)]),COAL,6,.07);a.part(poly([(13,56),(25,55),(27,63),(10,63),(10,60)]),COAL,3,.16)
    crack(a,[(49,37),(55,45),(52,54)],[(21,42),(23,49),(19,56)])
    for x in (12,16,20,42,46,50):a.px('#ffb030',(x,62),(x,61))
    # mane of fire
    a.part(poly([(16,20),(19,7),(24,14),(28,1),(32,14),(39,8),(37,20),(43,24),(36,29),(36,38),(29,38),(22,34)],True),LAVA,6,-.02)
    # blunt mastiff head, molten jaws
    a.part(poly([(24,19),(31,10),(33,20),(30,27)]),COAL,3,-.05);a.part(poly([(12,18),(12,7),(21,14),(20,22)]),COAL,3,.1)
    a.part(poly([(9,20),(18,15),(28,18),(31,29),(26,38),(16,40),(8,34)],True),COAL,7,.08)
    a.part(poly([(12,23),(4,24),(-1,28),(-1,33),(5,34),(14,34),(18,28)],True),COAL,4,.14)
    a.flat(poly([(1,34),(19,32),(20,41),(9,42),(3,39)]),'#cc3018');a.flat(poly([(5,35),(18,34),(18,39),(9,40)]),'#ffb030');a.flat(poly([(9,36),(16,35),(16,38),(11,38)]),'#fffde0')
    a.part(poly([(2,40),(9,41),(20,36),(23,42),(14,47),(5,46)],True),COAL,3,.12)
    a.px('#fffbec',(1,34),(1,35),(1,36),(5,34),(5,35),(9,34),(13,34),(13,35),(4,40),(4,39),(8,40),(12,39));a.part(oval(-.2,28.6,2.2,2),COAL,1,-.2)
    a.flat(poly([(10,22),(19,24),(17,28),(10,27)]),'#120c18');a.px('#ffe878',(12,24),(13,24),(14,25),(15,25),(13,25));a.px('#ffffff',(12,24));a.part(poly([(8,19),(20,22),(20,24),(8,21)]),COAL,1,.12)
    a.px('#fc6c18',(4,48),(5,50),(2,53));a.px('#ffe878',(4,49),(8,49),(6,54))
    a.outline();a.save('magmaJaw')
def maskedsmith():
    a=Art()
    SKN=ramp('#381018 #742824 #a84c34 #d47c50 #f4b080')
    # legs in greaves
    for x,b in ((44,-.1),(26,.03)):a.part(limb([(x,46,6),(x,56,5)],False),COAL,5,b);a.part(poly([(x-6,52),(x+6,52),(x+7,63),(x-10,63),(x-9,58)]),IRON,4,b+.05);a.px('#c09a8c',(x-4,54),(x+3,54))
    # bare arms and shoulders
    a.part(limb([(50,28,7),(59,36,6),(58,45,5)]),SKN,6,-.08);a.part(poly([(53,38),(64,38),(64,45),(53,45)]),IRON,3,.02)
    a.part(poly([(18,26),(34,22),(51,26),(53,38),(48,50),(22,50),(17,38)],True),SKN,9)
    # scorched apron with a stove door in the chest
    a.part(poly([(25,27),(44,27),(49,44),(49,58),(35,61),(20,58),(20,44)],True),LEATHER,6,.02);a.part(poly([(24,24),(28,23),(31,30),(27,31)]),LEATHER,1,.1);a.part(poly([(42,23),(46,24),(42,31),(39,30)]),LEATHER,1)
    a.part(poly([(28,32),(41,32),(41,43),(28,43)]),IRON,2,.05);a.flat(poly([(30,34),(39,34),(39,41),(30,41)]),'#cc3018');a.flat(poly([(31,36),(38,36),(38,41),(31,41)]),'#ffb030');a.px('#fffde0',(33,39),(34,38),(34,39),(35,39),(34,40),(35,40));a.px('#2b2030',*[(x,y) for x in (32,35,38) for y in range(34,41)])
    a.part(poly([(19,46),(50,46),(50,49),(19,49)]),LEATHER,1,.15)
    a.part(limb([(43,50,1.2),(45,58,1.2)],False),STEEL,1);a.part(limb([(47,50,1.2),(45,58,1.2)],False),STEEL,1)
    crack(a,[(25,52),(29,55),(27,58)])
    # tongs with a glowing bar in the far fist
    a.part(oval(58,48.5,4.6,4.2),LEATHER,3,.02);a.part(limb([(58,48,1.4),(65,36,1.4)],False),IRON,1,.15);a.part(poly([(62,37),(66,38),(69,24),(65,23)]),LAVA,2,.1);a.px('#fffde0',(66,27),(66,29),(65,31))
    # great hammer
    a.part(limb([(11,14,2.1),(12,60,2.1)],False),WOOD,2,.05);a.part(poly([(-1,3),(22,3),(22,17),(-1,17)]),IRON,5,.1);a.part(poly([(-1,3),(3,3),(3,17),(-1,17)]),LAVA,2,.05);a.part(poly([(8,1),(15,1),(15,19),(8,19)]),BRASS,2);a.part(oval(12,60,2.6,2.6),BRASS,2)
    crack(a,[(3,8),(7,10)])
    a.part(limb([(21,29,7.2),(15,37,6),(13,43,5)]),SKN,6,.05);a.part(poly([(8,35),(20,37),(19,43),(7,42)]),IRON,3,.05);a.part(oval(11.6,46,5,4.4),LEATHER,3,.1);a.px('#20121c',(8,45),(8,47),(12,46),(12,48))
    # riveted mask, flame crest
    a.part(poly([(28,8),(25,-1),(31,3),(35,-3),(38,4),(44,-1),(42,8)],True),LAVA,4,.02)
    a.part(oval(35,17,12,12),IRON,7,-.02)
    a.part(poly([(24,10),(35,6),(46,10),(47,20),(42,29),(35,33),(28,29),(23,20)],True),BRASS,6,.04)
    for x in (26,37):a.flat(poly([(x,15),(x+7,17) if x<30 else (x+7,15),(x+7,20),(x+1,20)]),'#2e1008');a.px('#ffb030',*[(x+i,18) for i in range(2,6)]);a.px('#fffde0',(x+3,18),(x+4,18))
    a.part(poly([(34,8),(37,8),(37,24),(35.5,26),(34,24)]),BRASS,1,.15)
    a.px('#2e1818',*[(x,y) for x in (30,33,38,41) for y in (25,26,27)]);a.px('#fff0b0',(27,12),(43,12),(26,22),(44,22),(35,31))
    a.outline();a.save('ironMask')
def coaldrake():
    a=Art()
    MEM=ramp('#2c1024 #54182c #8c2830 #c04434 #ec7844')
    # far wing, near wing
    def wing(o,b):
        m=poly([(36+o,30),(37+o,14),(44+o,2),(52+o,1),(62+o,8),(66+o,20),(60+o,18),(58+o,29),(52+o,24),(48+o,35)]);a.part(m,MEM,5,b-.06)
        for u,v in ((64,18),(58,27),(49,32)):a.part(limb([(47+o,2,1.6),((47+u)/2+o+1,(2+v)/2,1.3),(u+o,v,.8)]),COAL,2,b+.05)
        a.part(limb([(39+o,31,3.2),(39+o,16,2.3),(47+o,2,1.7)]),COAL,3,b+.1);a.part(poly([(45+o,3),(46+o,-2),(50+o,3)]),BONE,1,.1)
    wing(-15,-.12)
    # tail
    a.part(limb([(52,46,6),(62,51,4.4),(67,45,3),(63,38,2)]),COAL,4,-.05);a.part(poly([(61,40),(58,32),(63,34),(67,31),(66,40)]),LAVA,2)
    a.part(limb([(50,44,6),(56,52,4),(52,58,3)]),COAL,4,-.12);a.part(poly([(45,57),(56,56),(57,62),(43,62)]),COAL,2,-.05)
    # body with a glowing belly
    a.part(poly([(20,32),(29,26),(42,28),(54,36),(56,46),(48,52),(34,54),(22,50),(17,41)],True),COAL,10,.02)
    a.part(poly([(16,33),(21,41),(27,49),(38,54),(30,57),(20,53),(14,43)],True),LAVA,4);a.px('#cc3018',(17,40),(18,40),(19,45),(20,45),(21,44),(24,50),(25,49),(26,49),(31,54),(32,53))
    for x,y in ((30,35),(37,34),(34,41),(42,39),(47,44),(40,46),(50,40)):a.px('#120c18',(x,y),(x+1,y+1),(x+2,y));a.px('#c09898',(x+1,y-1))
    wing(3,.03)
    a.part(limb([(44,44,7),(41,53,4.6),(43,58,3.4)]),COAL,5,.07);a.part(poly([(34,57),(46,57),(47,63),(31,63)]),COAL,2,.15)
    a.part(limb([(24,42,5),(17,50,3.8),(20,58,3)]),COAL,4,.08);a.part(poly([(12,57),(22,57),(23,63),(9,63)]),COAL,2,.15)
    for x in (10,14,18,32,36,40):a.px('#fffbec',(x,63),(x,62))
    # curved neck, horned head, breath of cinders
    a.part(limb([(25,36,7.4),(24,26,6.4),(20,19,6)]),COAL,6,.06)
    for x,y in ((31,30),(30,23),(28,16)):a.part(poly([(x-3,y-3),(x+4,y-1),(x-2,y+3)]),LAVA,1,.05)
    a.part(limb([(22,12,3),(29,6,2.4),(34,7,1.2)]),BONE,2,-.05);a.part(limb([(17,11,2.6),(21,3,2),(27,0,1)]),BONE,2,.05)
    a.part(poly([(11,12),(19,9),(26,14),(26,23),(19,28),(10,25)],True),COAL,6,.1);a.part(poly([(14,14),(7,15),(3,18),(3,22),(9,23),(15,22)],True),COAL,3,.16)
    a.flat(poly([(5,23),(18,22),(18,27),(9,28)]),'#cc3018');a.px('#ffe878',*[(x,25) for x in range(8,17)]);a.part(poly([(7,28),(12,27),(20,25),(22,29),(13,32),(8,31)],True),COAL,2,.12);a.px('#fffbec',(5,23),(5,24),(8,23),(11,23),(11,24),(9,27),(13,26))
    a.flat(poly([(11,15),(18,17),(17,20),(12,19)]),'#120c18');a.px('#ffe878',(13,17),(14,17),(15,18));a.px('#ffffff',(13,17));a.part(poly([(10,12),(20,15),(20,17),(10,14)]),COAL,1,.12)
    a.part(poly([(8,25),(4,24),(0,27),(1,31),(-1,35),(3,34),(4,39),(7,33),(9,28)],True),LAVA,3,.12);a.px('#fffde0',(4,27),(3,28),(2,29),(3,31));a.px('#fc6c18',(-1,41),(3,42),(1,46),(6,40))
    a.outline();a.save('coalDrake')
# Crown of Noon
GOLDEN=ramp('#5c2c14 #a05c1c #e09c2c #ffcc4c #ffec90 #ffffe8')
DUSKY=ramp('#28184c #4c2c7c #7848a8 #a870c8 #d8a4e4 #fce4ff')
def sunsprite():
    a=Art()
    # long and short rays
    for i in range(16):
        t=i*math.pi/8;l=33 if i%4==0 else 30 if i%2==0 else 25;w=.21 if i%2==0 else .16
        p=[(34+math.cos(t-w)*17,31+math.sin(t-w)*17),(34+math.cos(t)*l*(1.0),31+math.sin(t)*l*.96),(34+math.cos(t+w)*17,31+math.sin(t+w)*17)]
        a.part(poly(p),GOLDEN if i%2==0 else LAVA,2,.08-.1*(math.cos(t)>.3))
    # ring with noon marks
    a.part(oval(34,31,20,20),GOLDEN,4,.0);a.part(oval(34,31,16,16),DUSKY,8,-.06)
    for i in range(12):t=i*math.pi/6;a.px('#a05c1c',(int(34+math.cos(t)*18),int(31+math.sin(t)*18)));a.px('#ffffe8',(int(33.4+math.cos(t)*18),int(30.4+math.sin(t)*18)))
    # one great eye
    a.part(poly([(18,31),(25,22),(34,19),(43,22),(50,31),(43,39),(34,42),(25,39)],True),WOOL,5,.05)
    a.part(oval(33,31,9.4,9.8),GOLDEN,5,.02)
    for i in range(14):t=i*math.pi/7;a.px('#e09c2c',(int(33+math.cos(t)*7),int(31+math.sin(t)*7)),(int(33+math.cos(t)*6),int(31+math.sin(t)*6)))
    a.flat(poly([(33,22.5),(35.6,31),(33,39.5),(30.4,31)],True),'#28184c');a.flat(oval(29.6,26.6,2,1.8),'#ffffff');a.px('#ffffff',(37,35),(38,35))
    a.part(poly([(16,30),(24,19),(34,15),(44,19),(52,30),(43,23),(34,21),(25,23)],True),DUSKY,3,.08);a.part(poly([(18,33),(26,40),(34,43),(42,40),(50,33),(43,43),(34,46),(25,43)],True),DUSKY,2)
    # sparks wheeling round it
    for x,y in ((7,8),(61,9),(8,55),(60,54)):a.part(poly([(x,y-4),(x+1.4,y-1),(x+4,y),(x+1.4,y+1.4),(x,y+4),(x-1.4,y+1.4),(x-4,y),(x-1.4,y-1)]),GOLDEN,1,.15);a.px('#ffffff',(x-1,y-1),(x,y))
    a.outline();a.save('sunSprite')
GLASS=ramp('#3c3c74 #6c7cb4 #a4bcdc #d4ecf4 #ffffff')
def mirrorhawk():
    a=Art()
    # wings of polished plates, swept up and back
    def wing(pts,root,b):
        for i,(u,v) in enumerate(pts):
            x,y=root[0]+i*1.6,root[1]-i*.4;dx,dy=u-x,v-y;n=math.hypot(dx,dy);px,py=-dy/n*5,dx/n*5
            a.part(poly([(x-px*.7,y-py*.7),(x+dx*.6-px,y+dy*.6-py),(u,v),(x+dx*.6+px,y+dy*.6+py),(x+px*.7,y+py*.7)]),GLASS,3,b+(.12 if i%2 else -.08))
            a.px('#ffffff',*[(int(x+dx*t-px*.3),int(y+dy*t-py*.3)) for t in (.45,.5,.55,.6,.65)]);a.px('#d8a4e4',*[(int(x+dx*t+px*.5),int(y+dy*t+py*.5)) for t in (.5,.6,.7)])
            m=poly([(x+dx*.86-px*.9,y+dy*.86-py*.9),(u,v),(x+dx*.86+px*.9,y+dy*.86+py*.9)]);a.part(m,GOLDEN,1,.02)
    wing([(6,9),(9,1),(17,0),(26,4)],(29,27),-.14)
    # tail plates
    for u,v,b in ((66,50,-.06),(64,57,-.02),(57,61,.03)):a.part(poly([(48,40),((48+u)/2+2,(42+v)/2-4),(u,v),((48+u)/2-3,(42+v)/2+4)]),GLASS,3,b);a.part(poly([(u-4,v-3),(u,v),(u-5,v+1)]),GOLDEN,1)
    # talons reaching forward
    for x,y,b in ((37,46,-.08),(28,46,.04)):
        a.part(limb([(x+3,y-3,4.4),(x-2,y+5,2.6)],False),DUSKY,3,b);a.part(limb([(x-2,y+5,1.8),(x-7,y+9,1.7)],False),BEAK,1,b)
        for u,v in ((-13,8),(-13,12),(-9,15)):a.part(limb([(x-7,y+9,1.5),(x+u,y+v,.7)],False),BEAK,1,b)
    a.part(poly([(19,24),(28,22),(40,28),(50,37),(52,44),(43,47),(31,47),(21,40),(16,31)],True),DUSKY,9,.02)
    for x,y in ((25,32),(31,35),(29,40),(36,40),(42,42)):a.px('#fce4ff',(x,y),(x+1,y+1),(x+2,y+1),(x+3,y));a.px('#4c2c7c',(x+1,y+2),(x+2,y+2))
    a.part(poly([(20,36),(26,33),(32,37),(29,44),(23,42)]),GLASS,3,.08);a.px('#ffffff',(24,37),(25,36),(26,36))
    wing([(43,0),(53,1),(61,6),(66,14),(67,24)],(33,30),.02)
    a.part(limb([(29,31,5),(35,29,4.6),(40,24,2.6)]),DUSKY,4,.08)
    # sharp head with a gold brow
    a.part(oval(18,24,8.6,8),DUSKY,6,.06);a.part(poly([(20,16),(29,11),(26,18),(32,17),(26,23)]),DUSKY,2,-.02)
    a.part(poly([(13,21),(6,22),(1,26),(1,31),(3,33),(6,30),(12,30),(16,28)],True),BEAK,3,.06);a.px('#6c2c1c',(5,25),(6,25),*[(x,29) for x in range(7,14)])
    a.flat(oval(16.4,22.6,3,2.7),'#28184c');a.flat(oval(16.4,22.6,2,1.7),'#ffd848');a.px('#ffffff',(15,22));a.px('#28184c',(16,22),(16,23));a.part(poly([(9,16),(21,19),(22,21),(10,19)]),GOLDEN,1,.08)
    a.px('#ffffff',(8,42),(8,41),(8,43),(7,42),(9,42),(59,33),(59,32),(59,34),(58,33),(60,33))
    a.outline();a.save('mirrorBird')
def hourhound():
    a=Art()
    # curled tail ending in a clock hand
    a.part(limb([(57,31,3.4),(65,27,3),(65,18,2.6),(59,14,2)]),DUSKY,3,-.04);a.part(poly([(60,17),(54,14),(49,8),(56,10),(61,11)]),GOLDEN,2,.05)
    a.part(limb([(55,39,5.6),(62,47,3.8),(58,56,2.8)]),DUSKY,4,-.16);a.part(poly([(52,57),(61,56),(62,62),(50,62)]),GOLDEN,2,-.1)
    a.part(limb([(29,42,4.8),(34,51,3.4),(31,57,2.8)]),DUSKY,4,-.16);a.part(poly([(25,57),(34,56),(35,62),(23,62)]),GOLDEN,2,-.1)
    a.part(poly([(16,26),(27,22),(42,25),(57,27),(62,35),(57,44),(46,42),(35,48),(23,49),(15,40)],True),DUSKY,10)
    # hourglass set into the ribs
    a.part(poly([(32,24),(50,24),(50,28),(32,28)]),GOLDEN,2,.08);a.part(poly([(33,43),(49,43),(49,47),(33,47)]),GOLDEN,2)
    g=poly([(34,28),(48,28),(47,32),(42,35.5),(47,39),(48,43),(34,43),(35,39),(40,35.5),(35,32)]);a.flat(g,'#2c2050');a.flat(g&(yy>30)&(yy<35),'#ffcc4c');a.flat(g&(yy>39.5-(np.maximum(0,3-abs(xx-41)))),'#ffcc4c');a.px('#ffec90',(41,35),(41,36),(41,37),(41,38),(37,31),(38,31),(39,41),(40,41));a.px('#ffffff',(36,29),(36,30),(36,40),(36,41))
    for x in (33,48):a.part(limb([(x,28,1.1),(x,43,1.1)],False),GOLDEN,1,.05)
    a.part(limb([(53,35,6.6),(57,46,4.2),(51,56,3.2)]),DUSKY,5,.03);a.part(poly([(45,56),(54,56),(56,63),(42,63),(42,60)]),GOLDEN,3,.05)
    a.part(limb([(23,39,6.2),(17,48,4.2),(20,57,3.2)]),DUSKY,5,.06);a.part(poly([(14,56),(23,56),(25,63),(11,63),(11,60)]),GOLDEN,3,.08)
    for x in (14,17,45,48):a.px('#5c2c14',(x,62),(x,61))
    a.part(oval(54,37,3.6,3.6),GOLDEN,2,.05);a.px('#5c2c14',(53,37),(54,37),(53,36),(53,35))
    # gear collar
    for t in range(9):an=t*math.pi/4.5;a.part(oval(25+math.cos(an)*9.5,31+math.sin(an)*11.5,2.2,2.2),GOLDEN,1,-.05)
    a.part(oval(25,31,8.4,10.6),GOLDEN,3)
    # lean jackal head, tall ears
    a.part(poly([(22,18),(28,-1),(32,12),(29,23)]),DUSKY,3,-.08);a.part(poly([(12,17),(15,-2),(22,11),(20,21)]),DUSKY,3,.06);a.flat(poly([(15,14),(16,5),(19,13)]),'#ffcc4c')
    a.part(poly([(10,20),(17,15),(26,17),(30,26),(25,34),(16,35),(9,29)],True),DUSKY,7,.06)
    a.part(poly([(13,23),(5,25),(-1,28),(-1,32),(5,33),(13,33),(17,28)],True),DUSKY,3,.12);a.flat(poly([(1,33),(17,32),(17,36),(8,37),(4,36)]),'#4c1038');a.part(poly([(4,37),(9,36),(18,33),(21,37),(12,41),(5,40)],True),DUSKY,2,.05)
    a.px('#ffffff',(1,33),(1,34),(4,33),(4,34),(7,33),(10,33),(10,34),(13,33),(7,36),(11,35));a.part(oval(-.2,28.4,2,1.8),SOCK,1,-.1)
    a.flat(poly([(11,22),(19,24),(17,27),(11,26)]),'#28184c');a.px('#ffec90',(12,24),(13,24),(14,25),(15,25));a.px('#ffffff',(12,24));a.part(poly([(16,16),(19,15),(18,21),(16,24),(14,21)]),GOLDEN,1,.05)
    a.outline();a.save('hourBeast')
def dialsentry():
    a=Art()
    PLATE=ramp('#2c1c48 #58407c #8c70b0 #c0a8d8 #ece0f8 #ffffff')
    # short cape and legs
    a.part(poly([(22,24),(48,24),(57,40),(60,56),(52,54),(47,59),(26,56),(19,59),(16,44)],True),DUSKY,7,-.12)
    for x,b in ((43,-.08),(27,.04)):a.part(limb([(x,45,5.2),(x,55,4.4)],False),PLATE,4,b);a.part(oval(x-.5,50,4.2,3.6),GOLDEN,3,b);a.part(poly([(x-6,55),(x+5,55),(x+6,63),(x-9,63),(x-8,60)]),GOLDEN,3,b)
    a.part(poly([(20,25),(49,25),(51,37),(47,48),(23,48),(18,37)],True),PLATE,9);a.part(poly([(27,28),(42,28),(41,38),(35,43),(28,38)]),GOLDEN,3,.02)
    a.part(oval(34.6,33.6,3.6,3.6),LAVA,2,.1)
    a.part(poly([(20,45),(50,45),(50,48),(20,48)]),GOLDEN,1,.05);a.part(poly([(24,47),(46,47),(48,56),(40,54),(35,59),(30,54),(22,56)]),DUSKY,3,.06);a.px('#ffcc4c',(35,50),(35,51),(35,52),(34,51),(36,51))
    # sundial shield on the far arm
    a.part(oval(47,28,7,6),PLATE,5,-.04)
    a.part(oval(56,42,12,12.6),GOLDEN,4,.0);a.part(oval(56,42,9,9.6),PLATE,4,.04)
    for i in range(12):t=i*math.pi/6;a.px('#58407c' if i%3 else '#a05c1c',(int(56+math.cos(t)*7.4),int(42+math.sin(t)*8)))
    a.flat(poly([(56,42),(63,46),(61,49)]),'#8c70b0');a.part(poly([(55,43),(57,43),(60,33),(56,36)]),GOLDEN,1,.05);a.part(oval(56,43,2.2,2.2),GOLDEN,1,.1)
    # sun spear
    a.part(limb([(9,14,1.8),(10,63,1.8)],False),GOLDEN,2,-.02);a.part(poly([(9,-2),(13,6),(12,13),(6,13),(5,6)]),GOLDEN,3,.16)
    for u,v in ((-1,11),(1,17),(17,17),(19,11)):a.part(limb([(9,14,1.7),(u,v,.7)],False),GOLDEN,1,.08)
    a.part(oval(9,15,3.8,3.8),LAVA,2,.12)
    a.part(limb([(21,30,5.6),(15,38,4.8),(12,43,4.2)]),PLATE,5,.05);a.part(poly([(10,37),(19,41),(16,47),(8,44)]),GOLDEN,2,.05);a.part(oval(10,46,4.2,3.8),PLATE,3,.05);a.px('#58407c',(7,45),(7,47),(10,46),(10,48))
    a.part(oval(20,27,7.6,6.4),PLATE,5,.05);a.part(oval(20,27,3,2.6),GOLDEN,2)
    # helm topped by a gnomon
    a.part(poly([(24,12),(29,5),(40,5),(46,12),(46,23),(40,29),(29,29),(23,23)],True),PLATE,7,.05)
    a.part(poly([(33,8),(37,8),(52,-1),(47,-2),(35,1)]),GOLDEN,2,.04)
    for i in range(7):t=math.pi+i*math.pi/6;a.part(limb([(34.6+math.cos(t)*12,14+math.sin(t)*9,1.5),(34.6+math.cos(t)*16,14+math.sin(t)*13,.7)],False),GOLDEN,1,.02)
    a.part(poly([(22,12),(35,9),(47,12),(47,17),(35,15),(22,17)]),GOLDEN,2,.05);a.part(poly([(33,13),(37,13),(37,28),(35,30),(33,28)]),GOLDEN,2,.1)
    a.flat(poly([(25,19),(32,20),(32,23),(25,22)]),'#1c1030');a.flat(poly([(38,20),(45,19),(45,22),(38,23)]),'#1c1030');a.px('#ffec90',(28,21),(29,21),(30,21),(39,21),(40,21),(41,21));a.px('#ffffff',(29,21),(40,21))
    a.outline();a.save('dialSentry')
def gildedseraph():
    a=Art()
    IVORY=ramp('#6c4878 #a888b0 #dcc4d8 #f8ecec #ffffff')
    # six wings
    for f,b in ((1,-.09),(-1,.04)):
        q=lambda x:35+f*x
        for r,tips in (((8,30),((15,59),(21,57),(26,52))),((8,28),((28,46),(31,38),(32,30))),((7,26),((32,18),(30,9),(24,2)))):
            for i,(u,v) in enumerate(tips):
                a.part(limb([(q(r[0]),r[1],3.8),(q((r[0]+u)*.55),(r[1]+v)/2-1,4),(q(u),v,1.7)]),GOLDEN,3,b-.06+i*.05);a.part(poly([(q(u-2),v-1),(q(u+1),v-2),(q(u+1),v+2),(q(u-2),v+2)]),IVORY,1,.05)
            u,v=tips[1];a.part(limb([(q(r[0]),r[1],4),(q((r[0]+u)/2),(r[1]+v)/2,2.6)],False),IVORY,3,b)
    # floating gown
    a.part(poly([(28,27),(42,27),(44,38),(48,52),(43,57),(39,56),(35,64),(31,56),(27,57),(22,52),(26,38)],True),IVORY,8,.03)
    for x,y in ((29,44),(34,46),(40,44)):a.px('#a888b0',*[(x+(i//5)*(1 if x>35 else -1),y+i) for i in range(11)])
    a.part(poly([(32,30),(38,30),(39,52),(35,60),(31,52)]),DUSKY,3,.04);
    a.part(poly([(26,36),(44,36),(44,39),(26,39)]),GOLDEN,1,.05);a.part(poly([(26,27),(35,33),(44,27),(45,31),(35,37),(25,31)]),GOLDEN,2)
    # both hands rest on a burning sword of judgment
    a.part(poly([(32,40),(38,40),(38.5,56),(35,65),(31.5,56)]),LAVA,3,.02);a.flat((xx>34)&(xx<36)&(yy>41)&(yy<59),'#fffde0')
    a.part(poly([(26,37),(44,37),(46,35),(45,41),(25,41),(24,35)]),GOLDEN,2,.0);a.part(limb([(35,29,1.7),(35,37,1.7)],False),DUSKY,1);a.part(oval(35,39,2.8,2.6),LAVA,2,.1)
    for f,b in ((1,-.05),(-1,.05)):a.part(limb([(35+f*8,30,4),(35+f*10,36,3.6),(35+f*4,34.5,2.8)]),IVORY,3,b);a.part(oval(35+f*2,33.6,2.6,2.3),GOLDEN,2,.05)
    # veiled head, gold mask, halo
    h=oval(35,6.4,13,6.4)&~oval(35,6.4,10,3.8);a.part(h,GOLDEN,2,.1)
    for x,y in ((35,-1),(24,3),(46,3)):a.px('#ffffff',(x,y+1),(x+1,y+1))
    a.part(poly([(26,17),(29,9),(35,7),(41,9),(44,17),(45,27),(40,30),(30,30),(25,27)],True),IVORY,6,.0)
    a.part(poly([(28,15),(35,12),(42,15),(41,23),(35,28),(29,23)],True),GOLDEN,5,.04)
    a.px('#5c2c14',*[(x,19) for x in (30,31,32,37,38,39)],(29,18),(40,18),(34,24),(35,24),(33,24),(36,24),(34,21),(35,21));a.px('#ffffff',(31,18),(38,18));a.part(poly([(35,9),(37,12),(35,15),(33,12)]),LAVA,1,.1)
    a.outline();a.save('goldSeraph')

# Rare creatures of the outer zones
NACRE=ramp('#584c7c #9484b4 #ccb8d8 #f0dce8 #fff4ec #ffffff')
TIDE=ramp('#0c2838 #14505c #20847c #44bc98 #90ecb8 #e8ffe4')
CORAL=ramp('#54183c #a03454 #e86470 #ffa08c #ffdcc0')
def nacreback():
    a=Art()
    # tail and far flippers
    a.part(poly([(60,48),(69,46),(66,53),(58,55)],True),TIDE,2,-.08);a.part(limb([(54,50,5),(60,56,4),(58,61,2.6)]),TIDE,3,-.14);a.part(limb([(30,50,4.6),(34,57,3.8),(30,61,2.4)]),TIDE,3,-.14)
    # coral garden on the reef shell
    for c,b in (([(49,14,2),(52,6,1.8),(50,-1,1.4)],-.02),([(52,7,1.6),(57,3,1.2)],-.02),([(56,20,2),(62,12,1.6),(61,6,1.2)],-.06),([(62,13,1.4),(67,10,1)],-.06)):a.part(limb(c),CORAL,2,b)
    a.part(poly([(28,18),(24,9),(30,12),(31,3),(35,11),(40,6),(38,18)],True),TIDE,2,.05)
    # spiralled pearl shell
    a.part(poly([(16,44),(17,30),(25,18),(37,11),(49,13),(60,24),(65,40),(62,49),(42,53),(22,51)],True),NACRE,13,-.2)
    for p in ([(20,45),(26,33),(38,26),(50,30),(54,38),(48,43),(41,40),(43,36)],[(24,25),(36,18),(50,20),(60,34)]):
        q=curve(p,12,False);a.px('#9484b4',*[(int(x),int(y)) for x,y in q]);a.px('#ffffff',*[(int(x),int(y)-1) for x,y in q[::2]])
    for x,y,c in ((27,41,'#b8f0e4'),(33,33,'#ffc8dc'),(46,24,'#b8f0e4'),(56,43,'#ffc8dc'),(39,46,'#c4d4ff'),(31,22,'#c4d4ff')):a.px(c,(x,y),(x+1,y),(x+2,y+1),(x+1,y+1),(x+3,y+1))
    for x,y,r in ((44,38,3.6),(23,47,2.4),(32,49,2.4),(42,50,2.4),(52,49,2.4),(60,46,2.2)):a.part(oval(x,y,r,r),WAX,3,.0);a.part(oval(x+.6,y+1,r*.6,r*.5),NACRE,1,-.02);a.px('#ffffff',(int(x-r*.4),int(y-r*.5)))
    # near flippers with pale scales
    a.part(limb([(50,51,5.6),(46,57,4.8),(38,61,2.6)]),TIDE,4,.06);a.part(limb([(22,49,5.6),(15,56,4.8),(8,61,2.4)]),TIDE,4,.08)
    for x,y in ((48,54),(44,58),(18,53),(14,57)):a.px('#e8ffe4',(x,y),(x+1,y));a.px('#14505c',(x+1,y+1),(x+2,y+1))
    # wise beaked head
    a.part(limb([(20,42,6),(13,36,5.6)],False),TIDE,5,.02);a.part(poly([(6,24),(14,22),(20,28),(19,37),(11,40),(4,37),(-1,34),(1,29)],True),TIDE,6,.07);a.part(poly([(0,29),(4,27),(6,33),(4,37),(-1,35)],True),BEAK,2,.02)
    a.flat(oval(11,29,2.8,2.5),'#0c2030');a.flat(oval(11,29,1.8,1.6),'#ffd848');a.px('#ffffff',(10,28));a.px('#0c2838',(5,35),(6,35),(7,35),(8,34),(9,34),(10,33));a.part(poly([(6,24),(15,25),(15,27),(6,26)]),TIDE,1,.1)
    a.part(oval(13,23,2.2,1.6),NACRE,1,.1);a.outline();a.save('pearlTurtle')
def violetsail():
    a=Art()
    TEALB=ramp('#142c54 #24609c #40a4d8 #90e4f8 #f0ffff')
    for f,b in ((1,-.09),(-1,.04)):
        q=lambda x:35+f*x
        a.part(poly([(q(3),36),(q(14),37),(q(25),44),(q(27),54),(q(22),60),(q(21),65),(q(17),58),(q(11),55),(q(5),46)],True),ROYAL,7,b-.08)
        a.part(poly([(q(3),26),(q(9),13),(q(20),2),(q(33),-1),(q(34),12),(q(31),25),(q(26),36),(q(14),40),(q(4),38)],True),ROYAL,9,b)
        for u,v in ((31,2),(31,14),(27,27),(17,36)):a.px('#42205c',*[(int(q(6+(u-6)*t/14)),int(28+(v-28)*t/14)) for t in range(4,15)])
        for x,y,r in ((22,14,6.4),(17,49,4.6)):
            a.part(oval(q(x),y,r,r),TEALB,3,b);a.flat(oval(q(x),y,r*.62,r*.62),'#ffd848');a.flat(oval(q(x),y,r*.34,r*.42),'#220f34');a.px('#ffffff',(int(q(x))-1,int(y)-2))
        for u,v in ((31,5),(32,10),(31,17),(29,23),(26,31),(25,49),(24,55)):a.px('#f8d0ff',(int(q(u)),v),(int(q(u)),v+1));a.px('#ffffff',(int(q(u)),v))
        for x,y in ((12,22),(14,28),(11,32)):a.px('#90e4f8',(int(q(x)),y),(int(q(x+1)),y+1))
        # feathered antennae
        c=curve([(q(2),13),(q(6),5),(q(13),-1)],10,False);a.px('#40a4d8',*[(int(x),int(y)) for x,y in c],*[(int(x),int(y)-1) for x,y in c[::3]],*[(int(x)+f,int(y)+1) for x,y in c[::3]])
    # long banded body and fur collar
    a.part(poly([(31,28),(39,28),(40,42),(37,56),(35,61),(33,56),(30,42)],True),TEALB,5)
    for y in (37,42,47,52):a.px('#142c54',*[(x,y) for x in range(32,39)]);a.px('#f0ffff',(32,y+1),(33,y+1))
    a.part(poly([(25,25),(30,20),(40,20),(45,25),(43,30),(39,29),(35,34),(31,29),(27,30)],True),ROYAL,4,.14)
    a.part(oval(35,17,7,6.4),TEALB,5,.02)
    for x in (31,39):a.flat(oval(x,17,2.8,3.2),'#220f34');a.flat(oval(x,17,1.9,2.2),'#ffd848');a.px('#ffffff',(x-1,16))
    a.px('#142c54',(34,21),(35,21),(36,21));a.outline();a.save('kiteMoth')
PRISM=ramp('#1c2060 #28489c #307cc8 #48b4e4 #8ce4f4 #e0ffff')
def glimmercoil():
    a=Art()
    PINK=ramp('#542078 #a44cc0 #ec94e8 #ffd4f8 #ffffff')
    # tail rises behind, coils stack on the floor
    a.part(limb([(52,50,5),(62,43,4.4),(64,31,3.8),(59,22,2.8),(62,14,1.6)]),PRISM,4,-.06)
    for p in ([(62,17),(56,9),(63,3),(68,8),(66,16)],[(64,30),(69,24),(67,34)],[(62,24),(55,19),(58,27)]):a.part(poly(p),PINK,2)
    a.part(limb([(16,56,6),(35,60,6.4),(55,57,6),(60,50,5),(48,45,5.4),(30,47,6),(22,42,6)]),PRISM,6,-.16)
    a.part(limb([(9,58,3),(20,60,5.2),(36,61,5.6),(54,59,5)]),PRISM,5,-.08)
    # facets catch the light
    for x,y in ((16,58),(24,58),(33,59),(42,59),(51,57),(30,45),(38,43),(47,43),(58,49),(63,38)):a.part(poly([(x-3,y),(x,y-3),(x+3,y),(x,y+3)]),PRISM,1,.18);a.px('#ffffff',(x-1,y-1),(x,y-2));a.px('#ec94e8',(x+1,y+1))
    for x,y in ((28,40),(37,38),(46,37),(55,41)):a.part(poly([(x-3,y+2),(x+1,y-7),(x+4,y+2)]),PINK,2,-.02);a.px('#ffffff',(x,y-3))
    # raised neck, belly plates
    a.part(limb([(24,44,6.4),(29,34,6),(25,22,5.6),(18,16,5.4)]),PRISM,6,-.08)
    a.part(limb([(18,42,2.8),(23,34,2.8),(20,25,2.6)]),PINK,2,.08);a.px('#a44cc0',(17,40),(18,40),(20,37),(21,37),(22,33),(23,33),(21,29),(22,29),(19,25),(20,25))
    for x,y in ((36,33),(34,23),(28,13)):a.part(poly([(x-4,y+3),(x+4,y-4),(x,y+6)]),PINK,2)
    # crowned dragon head
    for p,b in (([(20,10),(27,-1),(26,12)],.0),([(15,9),(17,-2),(22,9)],.06),([(24,13),(34,5),(29,17)],-.04)):a.part(poly(p),PINK,2,b);a.px('#ffffff',(int(p[1][0]),int(p[1][1])+3))
    a.part(poly([(10,10),(19,8),(26,14),(25,22),(16,26),(9,23)],True),PRISM,6,-.06);a.part(poly([(13,12),(5,14),(-1,17),(0,21),(8,22),(15,21)],True),PRISM,3,-.02)
    a.flat(poly([(2,22),(17,21),(16,26),(8,26)]),'#381458');a.part(poly([(5,26),(10,26),(18,24),(20,28),(12,30),(6,29)],True),PRISM,2,-.04);a.px('#ffffff',(2,22),(2,23),(6,22),(9,22),(9,23),(13,22),(7,25),(12,25))
    a.flat(poly([(10,13),(17,15),(16,18),(11,17)]),'#1c2060');a.px('#ffd848',(12,15),(13,15),(14,16));a.px('#ffffff',(12,15))
    for x,y in ((6,36),(47,12),(9,48),(50,26)):a.px('#ec94e8',(x-1,y),(x+1,y));a.px('#90e8f4',(x,y-1),(x,y+1));a.px('#ffffff',(x,y))
    a.outline();a.save('glassWyrm')
def lanternleviathan():
    a=Art()
    ABYSS=ramp('#0a1430 #16284c #244878 #3c70a8 #6cacd4 #c0ecf8')
    # ragged ice-rimed fins and tail
    a.part(poly([(52,34),(62,22),(69,18),(66,31),(69,40),(66,50),(69,60),(58,54),(50,46)]),ABYSS,5,-.08);a.px('#c0ecf8',*[(int(x),int(y)) for p,q in (((54,36),(67,21)),((55,40),(67,39)),((55,45),(67,57))) for x,y in zip(np.linspace(p[0],q[0],10),np.linspace(p[1],q[1],10))])
    a.part(poly([(28,18),(33,5),(38,13),(44,6),(47,17),(55,14),(54,28),(40,24)]),FROST,3,-.05)
    a.part(poly([(38,54),(46,64),(50,56),(56,61),(52,48)]),ABYSS,3,-.08)
    # great round body
    a.part(poly([(4,34),(9,22),(21,15),(36,16),(50,24),(59,36),(55,49),(42,58),(24,59),(10,53)],True),ABYSS,14)
    for x,y in ((34,24),(42,30),(48,38),(40,42),(46,48),(52,42),(36,34)):a.px('#0a1430',(x,y),(x+1,y+1),(x+2,y+1),(x+3,y));a.px('#6cacd4',(x+1,y),(x+2,y))
    for x,y in ((30,20),(38,25),(45,31),(50,38),(44,53),(36,56)):a.flat(oval(x+.5,y+.5,1.6,1.6),'#30a4c8');a.px('#e0ffff',(x,y),(x+1,y),(x,y+1))
    a.part(poly([(36,42),(48,40),(53,46),(46,49),(38,50)],True),FROST,2,-.05);a.px('#2c74ac',(41,45),(42,45),(43,46),(45,44),(46,45),(47,46))
    # cavernous underbite
    m=poly([(-1,36),(10,33),(24,34),(33,40),(30,51),(18,56),(5,54),(0,46)],True);a.flat(m,'#0a0c20');a.flat(m&oval(15,51,10,5),'#5c1c4c')
    a.part(poly([(-1,46),(5,53),(18,56),(29,51),(34,43),(36,52),(26,61),(12,61),(2,56),(-2,50)],True),ABYSS,3,.08)
    for x,y,h in ((3,36,9),(8,34,12),(14,34,10),(20,35,12),(26,37,8)):a.part(poly([(x-2,y-1),(x+2,y-1),(x+.5,y+h)]),BONE,1,.12)
    for x,y,h in ((1,51,10),(6,54,13),(12,56,10),(18,56,12),(24,54,10),(29,51,8)):a.part(poly([(x-2,y+1),(x+2,y+1),(x-.5,y-h)]),BONE,1,.1)
    a.part(poly([(2,33),(10,30),(24,31),(34,38),(24,36),(10,35)],True),ABYSS,2,.12)
    a.flat(oval(17,25,5,4.6),'#0a1430');a.flat(oval(17,25,3.8,3.4),'#ffd848');a.flat(oval(16.4,25,1.6,2.6),'#0a1430');a.px('#ffffff',(18,23),(19,23));a.part(poly([(10,19),(24,22),(24,24),(10,21)]),ABYSS,1,.1)
    # lure
    a.part(limb([(27,16,1.8),(22,5,1.5),(11,3,1.3),(6,9,1.1)]),ABYSS,2,.15)
    a.part(poly([(1,8),(10,8),(11,18),(0,18)]),BRASS,2,.05);a.flat(poly([(2,10),(9,10),(9,16),(2,16)]),'#ffb43c');a.flat(oval(5.5,13,2.6,2.6),'#fff6b0');a.px('#ffffff',(5,12),(5,13))
    a.outline();a.save('lanternMaw')
def emberwing():
    a=Art()
    RESIN=ramp('#54200c #a04410 #e47c18 #ffb838 #ffe880 #fffce0')
    for f,b in ((1,-.09),(-1,.04)):
        q=lambda x:35+f*x
        a.part(poly([(q(4),38),(q(16),39),(q(27),45),(q(28),54),(q(20),60),(q(10),57),(q(4),48)],True),FERN,7,b-.04)
        a.part(poly([(q(3),28),(q(8),15),(q(17),7),(q(29),7),(q(35),16),(q(33),29),(q(24),39),(q(12),42),(q(4),38)],True),RESIN,9,b)
        # veins like leaded glass
        for c in ([(4,32),(14,24),(30,10)],[(5,34),(18,30),(33,23)],[(6,36),(17,36),(25,37)],[(14,24),(16,30),(15,37)],[(22,17),(25,26),(24,36)]):
            p=curve([(q(x),y) for x,y in c],8,False);a.px('#54200c',*[(int(x),int(y)) for x,y in p])
        a.part(oval(q(23),19.5,5,5),FERN,3,b+.05);a.flat(oval(q(23),19.5,2.8,2.8),'#fffce0');a.flat(oval(q(23),19.5,1.4,1.8),'#54200c')
        a.part(oval(q(18),50,3.8,3.8),RESIN,2,b);a.px('#fffce0',(int(q(18))-1,48))
        # amber drips
        for x,y,h in ((31,30,9),(26,37,7),(23,58,6),(14,59,5)):a.part(limb([(q(x),y,1.9),(q(x),y+h,1.4)],False),RESIN,1,b+.12);a.px('#fffce0',(int(q(x))-1,y+1))
        c=curve([(q(2),13),(q(7),6),(q(8),-1)],8,False);a.part(limb([(q(2),13,1),(q(7),6,1),(q(9),0,1.8)]),RESIN,1,b+.05)
    # stout furred body
    a.part(poly([(29,30),(41,30),(43,42),(40,54),(35,60),(30,54),(27,42)],True),HONEY,7,-.06)
    for y in (39,45,51):a.part(poly([(28,y),(35,y+2),(42,y),(41,y+3),(35,y+5),(29,y+3)]),BRUIN,1,-.0)
    a.part(poly([(24,27),(27,20),(43,20),(46,27),(44,33),(40,31),(38,36),(35,32),(32,36),(30,31),(26,33)]),WAX,5,.0)
    a.part(oval(35,17,8,7),HONEY,5,.0)
    for x in (30,40):a.flat(oval(x,17,3.4,3.8),'#28101c');a.flat(oval(x,17,2.4,2.8),'#84c440');a.px('#ffffff',(x-1,15),(x-1,16))
    a.px('#7c3818',(34,21),(35,22),(36,21));a.outline();a.save('resinWing')
def walkingkiln():
    a=Art()
    BRICK=ramp('#2c1018 #5c1e20 #94342c #c8543c #ec8858 #ffc48c')
    # stubby iron legs
    for x,b in ((49,-.12),(23,.02)):a.part(limb([(x,50,6),(x+(3 if x>30 else -3),57,5)],False),IRON,4,b);a.part(poly([(x-8,57),(x+8,57),(x+10,63),(x-10,63)],True),IRON,3,b+.08);a.px('#fc6c18',(x-6,62),(x,62),(x+6,62))
    # chimney
    a.part(poly([(44,2),(57,2),(57,22),(43,20)]),BRICK,4,-.06);a.part(poly([(42,0),(59,0),(59,5),(42,5)]),IRON,2,.05)
    for x,y,r in ((49,-1,2.8),(56,-1,2)):a.part(oval(x,y,r,1.8),SOOT,1,.1)
    a.flat(oval(50.5,1.2,4,1.2),'#ffb030')
    # brick dome
    a.part(poly([(13,53),(12,34),(17,20),(27,12),(41,11),(53,18),(60,33),(60,52),(48,57),(24,57)],True),BRICK,13)
    for j,y in enumerate(range(17,57,6)):
        for x in range(10,62):
            if a.c[y+PAD,x+PAD,3] and tuple(a.c[y+PAD,x+PAD,:3]) in BRICK and y>15:a.px('#5c1e20',(x,y))
        for x in range(14+(j%2)*5,60,10):
            for k in range(1,6):
                if y+k<56 and 14<x<59 and tuple(a.c[y+k+PAD,x+PAD,:3]) in BRICK:a.px('#5c1e20',(x,y+k))
    a.part(poly([(11,30),(60,30),(61,34),(10,34)]),IRON,2,.02);a.px('#c09a8c',(15,31),(24,31),(47,31),(56,31))
    # two peepholes, white hot, under iron brows
    for x in (26,44):a.flat(oval(x,24.5,4,3.4),'#2c1018');a.flat(oval(x,24.8,2.8,2.2),'#ffb030');a.flat(oval(x,25,1.6,1.3),'#fffde0')
    a.part(poly([(19,19),(32,22),(32,24),(19,22)]),IRON,1,.08);a.part(poly([(51,19),(38,22),(38,24),(51,22)]),IRON,1,.08)
    # furnace mouth
    m=poly([(21,53),(21,43),(27,37),(43,37),(49,43),(49,53)],True);a.part(m,IRON,2,.05);h=poly([(24,52),(24,43),(29,39.5),(41,39.5),(46,43),(46,52)],True);a.flat(h,'#7c1420');a.flat(h&(yy>41+2*np.sin(xx)),'#cc3018');a.flat(h&(yy>44+2.4*np.sin(xx*1.1+1)),'#fc6c18');a.flat(h&(yy>47+2.6*np.sin(xx*1.2+2)),'#ffb030');a.flat(h&(yy>50+2*np.sin(xx*1.3)),'#ffe878')
    for x in (28,34,40):a.part(poly([(x-1.6,39),(x+1.6,39),(x,45)]),IRON,1,.1);a.part(poly([(x+1,53),(x+5,53),(x+3,47)]),IRON,1,.1)
    # arms: a poker and a slab fist
    a.part(limb([(57,36,5),(65,41,4.4),(64,49,4)]),BRICK,4,-.05);a.part(oval(63.5,52,4.8,4.2),IRON,3)
    a.part(limb([(9,18,1.6),(7,56,1.6)],False),IRON,1,.12);a.part(limb([(9,18,1.8),(3,12,1.4),(1,17,1.2)]),LAVA,1,.1);a.part(limb([(9,18,1.6),(12,9,1.2)],False),LAVA,1,.1)
    a.part(limb([(15,36,5.4),(8,40,4.6),(8,45,4)]),BRICK,4,.06);a.part(oval(7.6,47,4.8,4.2),IRON,3,.08);a.px('#17111f',(5,46),(5,48),(8,47),(8,49))
    a.outline();a.save('kilnWalker')
def nightsherald():
    a=Art()
    SKYN=ramp('#0c0a28 #1a1648 #2c2470 #443a9c #7868cc #c4b4f8')
    # a cloak of night for wings: near one spread, far one lifted
    a.part(poly([(40,26),(48,10),(60,-1),(69,2),(66,14),(69,24),(62,32),(64,41),(54,42),(44,40)],True),SKYN,7,-.1)
    a.part(poly([(30,26),(22,10),(10,-1),(0,2),(3,14),(-1,25),(5,33),(3,43),(12,45),(17,52),(28,44)],True),SKYN,7,.0)
    for x,y in ((9,8),(16,17),(8,22),(14,30),(9,38),(20,38),(22,25),(56,8),(62,17),(54,20),(58,30),(50,33),(5,9),(64,8)):a.px('#c4b4f8',(x-1,y),(x+1,y),(x,y-1),(x,y+1));a.px('#ffffff',(x,y))
    for c in ([(9,8),(16,17),(8,22),(14,30)],[(14,30),(9,38),(20,38)],[(56,8),(62,17),(54,20),(58,30)]):
        for (x,y),(u,v) in zip(c,c[1:]):n=10;a.px('#7868cc',*[(round(x+(u-x)*t/n),round(y+(v-y)*t/n)) for t in (3,5,7)])
    for x,y in ((0,3),(-1,25),(3,43),(17,51),(68,3),(68,24),(63,40)):a.part(oval(x,y,1.8,1.8),GOLDEN,1,.05)
    # tail and talons gripping a golden horn
    a.part(poly([(28,48),(42,48),(46,60),(40,57),(35,65),(30,57),(24,60)]),SKYN,4,-.05)
    a.part(poly([(24,27),(35,23),(46,27),(47,40),(42,51),(35,54),(28,51),(23,40)],True),DUSKY,9)
    for x,y in ((29,35),(35,37),(41,35),(32,42),(38,42),(35,47)):a.px('#fce4ff',(x-1,y-1),(x,y),(x+1,y),(x+2,y-1));a.px('#4c2c7c',(x,y+1),(x+1,y+1))
    a.part(limb([(20,57,1.4),(33,58,2),(45,55,3)]),GOLDEN,2,.05);a.part(poly([(44,52),(53,46),(56,60),(46,59)],True),GOLDEN,3,.0);a.flat(oval(53.4,53,1.8,5),'#5c2c14')
    for x in (29,40):
        for u in (-3,0,3):a.part(limb([(x,52,1.6),(x+u,58,1)],False),BEAK,1,.05)
    # horned head with a moon for a face
    a.part(poly([(20,14),(18,1),(28,6),(30,12)],True),DUSKY,4,.05);a.part(poly([(50,14),(52,1),(42,6),(40,12)],True),DUSKY,4,-.05)
    a.part(poly([(19,18),(23,8),(31,4),(39,4),(47,8),(51,18),(46,28),(35,32),(24,28)],True),DUSKY,8,.0)
    a.part(oval(35,18,12,10.6),GOLDEN,5,.05);a.flat(oval(39,19,9,8.6),'#2c1c54')
    for x,y in ((43,14),(45,20),(40,25),(38,12)):a.px('#c4b4f8',(x,y))
    for x in (30,41):a.flat(oval(x,18,3.4,3.4),'#0c0a28');a.flat(oval(x,18,2.4,2.4),'#ffffe8' if x>35 else '#a870c8');a.flat(oval(x,18,1,1.6),'#0c0a28');a.px('#ffffff',(x-2,16))
    a.part(poly([(33,20),(37,20),(36,26),(35,28),(33,25)],True),BEAK,2,.05)
    a.part(poly([(21,9),(34,14),(34,17),(22,13)]),DUSKY,1,.1);a.part(poly([(49,9),(36,14),(36,17),(48,13)]),DUSKY,1,.05)
    a.outline();a.save('nightHerald')
# The cellar below the Briarwild
CASK=ramp('#28141c #50282c #84482c #b87038 #e4a050 #ffd890')
def caskhermit():
    a=Art()
    for x,k,e,b in ((56,62,66,-.1),(46,50,54,-.08),(36,39,42,-.06)):a.part(limb([(x,48,3),(k,52,2.6),(e,63,1.2)],False),COPPER,2,b)
    # upended cider cask
    a.part(poly([(25,14),(33,10),(58,10),(66,16),(69,30),(66,45),(58,51),(33,51),(25,46),(22,30)],True),CASK,11)
    for y in (17,24,31,38,45):a.px('#50282c',*[(x,y+(1 if x>60 or x<30 else 0)) for x in range(25,67)]);a.px('#e4a050',*[(x,y+2) for x in range(30,58,3)])
    for x in (30,57):a.part(poly([(x,9),(x+4,9),(x+5,30),(x+4,52),(x,52),(x+1,30)]),STEEL,2,.0);a.px('#dceae8',(x+2,14),(x+2,28),(x+2,44))
    a.part(oval(45,30,5,5),CASK,2,-.1);a.part(limb([(45,29,1.6),(45,36,1.4)],False),BRASS,1,.1);a.part(poly([(42,26),(49,26),(49,29),(42,29)]),BRASS,1,.1);a.px('#f8b830',(45,39),(45,41),(45,42));a.px('#ffe068',(45,40))
    a.part(poly([(48,9),(53,3),(60,4),(62,10)],True),FERN,2,-.02);a.part(limb([(38,10,1.2),(36,4,1)],False),OAK,1);a.part(oval(35,4,3.4,3.4),APPLE,2,.05)
    # dark opening and the crab inside
    a.flat(oval(26,33,7,14),'#180c18');a.part(poly([(15,30),(23,25),(30,30),(31,44),(24,51),(15,48)],True),COPPER,6,.0);a.px('#a04c28',(20,33),(24,36),(27,40),(22,42))
    for x,k in ((17,14),(24,24)):a.part(limb([(x,31,1.8),(k,22,1.6)],False),COPPER,1,.05);a.part(oval(k,19,3.8,3.8),BONE,2,.1);a.flat(oval(k-.6,19.4,2,2.2),'#180c18');a.px('#ffffff',(k-2,18))
    a.part(limb([(13,39,1.2),(20,41,1.4),(26,39,1.2)]),COPPER,1,.15);a.px('#54201c',*[(x,45) for x in range(17,26)],(16,44),(26,44))
    # huge claw forward, small one tucked
    a.part(limb([(26,48,3.6),(24,56,3.4),(17,59,3)]),COPPER,3,.0);a.part(poly([(18,56),(12,54),(8,58),(13,59),(9,62),(16,63),(20,61)],True),COPPER,3,.05)
    a.part(limb([(17,46,4.2),(9,48,4),(7,42,3.8)]),COPPER,4,.05);a.part(poly([(10,43),(3,42),(-2,34),(-1,25),(4,20),(5,28),(8,31),(11,26),(15,23),(16,33),(14,40)],True),COPPER,6,.05);a.px('#a04c28',(4,31),(5,33),(9,34),(11,31));a.px('#fff4c0',(1,27),(1,29),(0,31))
    a.outline();a.save('caskHermit')
def grindlepress():
    a=Art()
    # vines strangling the frame
    for f in (-1,1):
        q=lambda x:35+f*x
        a.part(limb([(q(30),62,2.4),(q(33),48,2.2),(q(27),36,2),(q(33),24,1.8),(q(28),12,1.4)]),FERN,2,-.03*f)
        for u,v in ((32,53),(29,41),(32,30),(27,18)):a.part(poly([(q(u-3),v),(q(u),v-3),(q(u+2),v),(q(u),v+3)],True),FERN,1,.1)
    # iron screw with crossbar
    a.part(poly([(31,2),(39,2),(39,38),(31,38)]),STEEL,3,.02)
    for y in range(6,38,4):a.px('#26324c',*[(31+i,y+i//3) for i in range(8)]);a.px('#dceae8',(32,y+2),(33,y+2),(34,y+2))
    a.part(poly([(14,-1),(56,-1),(56,4),(14,4)]),STEEL,2,.02)
    for x in (13,57):a.part(oval(x,1.6,4,3.4),APPLE,2,.0)
    # heavy oak frame
    a.part(poly([(5,12),(65,12),(65,20),(5,20)]),CASK,3,.05)
    for x,b in ((9,.05),(53,-.05)):a.part(poly([(x,20),(x+8,20),(x+8,60),(x,60)]),CASK,3,b);a.px('#28141c',(x+3,25),(x+4,31),(x+3,43),(x+4,50));a.px('#dceae8',(x+3,15),(x+4,15),(x+3,16),(x+4,16))
    a.part(poly([(3,57),(67,57),(69,64),(1,64)]),CASK,2,-.05)
    # pressing plate slams a slatted basket
    a.part(poly([(18,30),(52,30),(53,35),(17,35)]),IRON,2,.05)
    a.part(poly([(19,35),(51,35),(53,57),(17,57)]),CASK,7,.0)
    for x in range(21,52,5):a.px('#28141c',*[(x,y) for y in range(35,57)])
    for y in (36,53):a.part(poly([(17,y),(53,y),(53,y+3),(17,y+3)]),STEEL,1,.0)
    # a face in the slats
    for f in (-1,1):
        q=lambda x:35+f*x
        a.flat(poly([(q(3),42),(q(15),38),(q(14),46),(q(4),46)]),'#180c18');a.flat(poly([(q(5),43),(q(13),40.4),(q(12),45),(q(6),45)]),'#ffb030');a.flat(oval(q(8.6),43.2,1.6,1.4),'#fffde0')
    a.flat(poly([(23,48),(48,48),(46,53),(25,53)]),'#180c18');a.px('#ffd890',*[(x,48) for x in range(24,47,3)],*[(x,49) for x in range(24,47,3)],*[(x,52) for x in range(26,46,3)])
    # cider running out, apples in the tray
    a.part(poly([(28,56),(42,56),(46,61),(54,64),(16,64),(24,61)],True),AMBER,2,.08);a.px('#fffcc8',(31,58),(32,58),(28,62),(39,61))
    for x,y in ((10,60),(58,60),(50,60)):a.part(oval(x,y,3,2.8),APPLE,2,.05);a.px('#78b84c',(x,y-3),(x+1,y-4))
    a.outline();a.save('oldGrindle')
def resinwasp():
    a=Art()
    WASP=ramp('#542010 #a05014 #e89420 #ffc840 #ffec94 #ffffe0')
    WING=ramp('#706888 #a8a8c0 #d8dce0 #fff4d0 #ffffff')
    # wings swept back
    for p,b in (([(34,24),(38,8),(50,-1),(59,2),(56,14),(44,26)],-.08),([(30,24),(27,8),(32,-2),(41,-1),(43,10),(37,24)],.02)):
        a.part(poly(p,True),WING,3,b);c=curve([p[0],p[2]],10,False);a.px('#a8a8c0',*[(int(x),int(y)) for x,y in c])
    a.px('#706888',(46,12),(48,14),(50,11),(35,10),(37,13),(36,17))
    # legs trailing
    for x,k,e,b in ((40,45,43,-.05),(33,36,32,0),(27,26,20,.05)):a.part(limb([(x,38,1.8),(k,47,1.6),(e,55,.9)],False),BRUIN,1,b)
    # striped abdomen curling to a dripping sting
    for i,(x,y,r) in enumerate(((44,32,7),(50,36,8),(56,42,8),(59,49,6.6),(58,55,4.8),(54,59,3.2))):a.part(oval(x,y,r,r*.95),WASP if i%2 else BRUIN,5,-.02 if i%2 else -.04)
    a.part(poly([(56,59),(53,62),(44,64),(51,58)]),STEEL,1,.1);a.px('#fc6c18',(43,64),(42,63),(41,62));a.px('#ffe878',(42,64))
    # furred thorax with a bead of hot resin
    a.part(oval(32,31,9.6,9),WASP,7,.0);a.part(poly([(24,25),(30,20),(38,22),(41,28),(36,27),(33,31),(29,27),(25,31)]),BRUIN,3,.05);a.part(oval(32,35,3,3),LAVA,2,.1);a.px('#ffffff',(31,34))
    # head with great eyes and cutting jaws
    a.part(limb([(15,20,1.2),(11,10,1),(3,8,1)]),BRUIN,1,.1);a.part(limb([(20,19,1.2),(19,8,1),(12,2,1)]),BRUIN,1,.1)
    a.part(poly([(8,24),(15,18),(23,20),(27,28),(24,38),(15,41),(8,35)],True),WASP,6,.05)
    for x,y,r in ((11,28,3.6),(20,28,4.4)):a.flat(oval(x,y,r,r*1.15),'#28101c');a.flat(oval(x-.4,y,r*.7,r*.85),'#84c440');a.px('#e8ffb0',(int(x)-2,int(y)-2),(int(x)-1,int(y)-3));a.px('#30703c',(int(x),int(y)),(int(x)+1,int(y)+2))
    a.part(poly([(5,21),(14,24),(14,26),(6,24)]),BRUIN,1);a.part(poly([(26,21),(16,24),(16,26),(26,24)]),BRUIN,1)
    a.part(limb([(18,38,2),(14,44,1.8),(8,44,.9)]),BRUIN,1,.1);a.part(limb([(11,37,2),(6,41,1.7),(3,38,.8)]),BRUIN,1,.1)
    a.px('#ffb030',(6,48),(6,49));a.outline();a.save('resinWasp')
def embertaproot():
    a=Art()
    ROOT=ramp('#28101c #54242c #884434 #bc6c40 #e8a05c #ffd498')
    # root legs
    for c,b in (([(44,52,5),(54,57,3.6),(64,61,1.8)],-.1),([(26,52,5),(16,57,3.6),(5,61,1.8)],.05),([(38,54,5),(43,61,3),(49,64,1.4)],-.06),([(31,54,5),(27,61,3),(20,64,1.4)],.03)):a.part(limb(c),ROOT,3,b)
    # crown of leaves
    for p,b in (([(32,20),(20,16),(10,5),(22,6),(31,12)],.05),([(38,20),(50,16),(60,5),(48,6),(39,12)],-.06),([(30,20),(29,8),(35,-2),(41,8),(40,20)],0)):
        a.part(poly(p,True),FERN,4,b);t=p[2];c=curve([(35,20),t],10,False);a.px('#1c4434',*[(int(x),int(y)) for x,y in c]);a.px('#ffb030',(int(t[0]),int(t[1])+1));a.px('#ffe878',(int(t[0]),int(t[1])+2))
    # clawing arms
    for f,b in ((1,-.08),(-1,.05)):
        q=lambda x:35+f*x
        a.part(limb([(q(17),36,5),(q(26),35,4.2),(q(29),24,3.2)]),ROOT,4,b)
        for u,v in ((25,15),(30,13),(34,18)):a.part(limb([(q(29),24,2),(q(u),v,.9)],False),ROOT,1,b+.1)
    # swollen bulb
    a.part(poly([(14,38),(17,26),(27,19),(43,19),(53,26),(56,38),(51,51),(41,58),(35,60),(29,58),(19,51)],True),ROOT,12)
    for y,l,r in ((24,22,34),(24,40,49),(53,22,28),(54,42,48)):a.px('#54242c',*[(x,y+(x%5==0)) for x in range(l,r)])
    a.px('#54242c',*[(18+i//4,34+i) for i in range(12)],*[(52-i//4,34+i) for i in range(12)])
    # coals burning behind an iron grate
    m=poly([(21,38),(35,40),(49,38),(47,50),(40,55),(30,55),(23,50)],True);a.flat(m,'#200c14');a.flat(m&(yy>43+2.4*np.sin(xx*1.1)),'#cc3018');a.flat(m&(yy>46+2.4*np.sin(xx*1.2+1)),'#fc6c18');a.flat(m&(yy>49+2*np.sin(xx*1.4+2)),'#ffb030');a.flat(m&(yy>52+1.4*np.sin(xx)),'#ffe878')
    for x in (26,32,38,44):a.part(limb([(x,39,1.1),(x,54,1.1)],False),IRON,1,.12)
    e=(shift(m,1,0)|shift(m,-1,0)|shift(m,0,1)|shift(m,0,-1))&~m;a.flat(e,'#28101c')
    for x in (25,45):a.flat(oval(x,31,4.6,3.8),'#28101c');a.flat(oval(x,31.4,3.4,2.5),'#ffb030');a.flat(oval(x,31.6,1.8,1.5),'#fffde0')
    a.part(poly([(18,25),(32,30),(32,32),(18,28)]),ROOT,1,.1);a.part(poly([(52,25),(38,30),(38,32),(52,28)]),ROOT,1,.08)
    for x,y in ((8,44),(62,45),(12,50),(57,51)):a.px('#fc6c18',(x,y),(x,y-1));a.px('#ffe878',(x,y))
    a.outline();a.save('emberTaproot')
def graftermaster():
    a=Art()
    CLOAKG=ramp('#0f2028 #1c4030 #346838 #5c9444 #98c45c')
    # grafted branch arm behind
    a.part(limb([(22,34,4),(12,38,3.6),(6,28,3),(8,14,2.2)]),OAK,3,.05);a.part(limb([(6,28,2.2),(-1,20,1.6),(1,12,1.1)]),OAK,2,.05);a.part(limb([(7,20,1.8),(14,12,1.4),(15,5,1)]),OAK,1,.05);a.part(poly([(9,36),(14,33),(17,41),(12,43)]),LINEN,1,.1)
    for x,y in ((8,11),(1,9),(15,3),(-1,20),(14,14)):a.part(poly([(x-3,y),(x,y-4),(x+3,y),(x,y+3)],True),FERN,1,.1)
    a.part(oval(13,24,2.6,2.6),APPLE,1,.05)
    # long patched coat
    a.part(poly([(23,24),(46,24),(53,38),(56,52),(59,63),(35,61),(11,63),(15,50),(19,36)],True),CLOAKG,10)
    a.px('#0f2028',*[(20+i//6,40+i) for i in range(20)][::1],*[(50+i//7,40+i) for i in range(20)])
    a.part(poly([(26,30),(44,30),(47,57),(23,57)]),LEATHER,5,.05);a.part(poly([(27,44),(43,44),(42,53),(28,53)]),LEATHER,2,.12);a.px('#20121c',(31,46),(35,46),(39,46));a.part(limb([(32,45,1),(31,38,1)],False),STEEL,1);a.part(limb([(38,45,1),(40,38,1)],False),FERN,1,.1);a.part(poly([(38,38),(42,34),(43,39)]),FERN,1,.1)
    a.part(poly([(20,39),(50,39),(50,42),(20,42)]),LEATHER,1,.2);a.part(oval(35,40.5,2.8,2.6),CROWN,1)
    # giant shears held open
    a.part(limb([(46,30,5),(54,36,4.6),(55,41,4)]),CLOAKG,4,-.05)
    for p,b in (([(54,36),(50,18),(53,1),(57,16),(58,35)],.05),([(57,36),(60,18),(67,4),(66,20),(61,37)],-.02)):a.part(poly(p,True),STEEL,3,b)
    a.px('#ffffff',(53,8),(52,13),(52,18),(53,23),(66,9),(65,14),(63,20));a.part(limb([(56,38,1.8),(51,48,1.6),(52,57,1.6),(56,56,1.4),(56,47,1.4)]),APPLE,1,.02);a.part(limb([(59,38,1.8),(65,48,1.6),(65,57,1.6),(61,57,1.4),(60,47,1.4)]),APPLE,1,-.05);a.part(oval(57.5,38,2.8,2.8),CROWN,1,.1)
    a.part(oval(55,44,3.8,3.4),SKIN,2,-.02);a.px('#a86868',(53,44),(55,46))
    a.part(limb([(25,30,5),(20,37,4)]),CLOAKG,4,.06)
    # leaf ruff; face lost under the brim
    a.part(poly([(21,28),(27,22),(43,22),(49,28),(45,34),(40,31),(35,36),(30,31),(25,34)]),FERN,3)
    a.part(oval(35,20,9.6,9),SOCK,5,-.1);a.flat(oval(35,21,7.6,6.6),'#14101c')
    for x in (31,38):a.flat(oval(x+.5,20,2,1.8),'#ffb43c');a.px('#fffde0',(x,19),(x,20))
    a.px('#a86868',*[(x,25) for x in range(32,39)]);a.px('#f8d0ac',(32,24),(34,25),(36,25),(38,24))
    a.part(poly([(14,13),(24,9),(46,9),(57,13),(47,17),(35,18),(23,17)],True),CASK,3,.05);a.part(poly([(25,12),(26,3),(31,-1),(40,-1),(45,4),(46,12),(35,14)],True),CASK,5,.03);a.part(poly([(25,8),(46,8),(46,12),(35,14),(25,12)]),FERN,1);a.part(poly([(42,8),(46,-2),(50,1),(47,9)],True),FERN,2,.1)
    a.outline();a.save('theGrafter')
def firstkeeper():
    a=Art()
    ROOT=ramp('#28101c #54242c #884434 #bc6c40 #e8a05c #ffd498')
    # arch of living root
    for f,b in ((1,-.08),(-1,.04)):
        q=lambda x:35+f*x
        a.part(limb([(q(33),63,3),(q(24),57,4),(q(29),44,4.2),(q(30),26,4.2),(q(20),8,4),(q(0),5,3.4)]),ROOT,4,b);a.part(limb([(q(33),62,2),(q(20),60,3)],False),ROOT,2,b)
        a.part(limb([(q(26),13,1.6),(q(31),6,1.3),(q(29),0,1)]),ROOT,1,b);a.part(limb([(q(14),4,1.4),(q(16),-1,1)],False),ROOT,1,b)
        for u,v in ((29,0),(33,7),(15,-1),(33,34),(27,50)):a.part(poly([(q(u-3),v),(q(u),v-3),(q(u+2),v),(q(u),v+3)],True),FERN,1,b+.1)
        # hanging lanterns
        a.px('#2e1818',*[(int(q(24)),y) for y in range(14,20)]);a.part(poly([(q(20),19),(q(28),19),(q(29),30),(q(19),30)]),BRASS,2,b);a.flat(poly([(q(21.5),21),(q(26.5),21),(q(27),28),(q(21),28)]),'#ffc840');a.flat(oval(q(24),24.6,1.8,2.4),'#fffde0')
    # robe sunk in amber
    a.part(poly([(26,28),(44,28),(49,42),(53,55),(56,64),(14,64),(17,55),(21,42)],True),AMBER,10)
    for x,y in ((24,46),(30,52),(42,48),(47,56)):a.px('#8c3c10',*[(x+(i//6)*(1 if x>35 else -1),y+i) for i in range(10)])
    for x,y,q in ((28,42,FERN),(41,57,APPLE),(24,58,FERN)):a.part(oval(x,y,2.6,2.2),q,1,.0)
    a.flat(oval(22,53,1.4,5,14),'#fffcc8');a.px('#fffcc8',(26,45),(46,47),(47,49),(36,61),(37,61))
    a.part(poly([(32,30),(38,30),(40,46),(35,60),(30,46)]),FERN,3,.02);a.part(oval(35,40,3.6,3.6),HONEY,2,.05);a.px('#fffcd0',(34,38))
    # lifted hands in green sleeves
    for f,b in ((1,-.06),(-1,.06)):
        q=lambda x:35+f*x
        a.part(limb([(q(9),32,5),(q(15),41,4.6),(q(20),39,4.2)]),FERN,5,b-.04);a.part(oval(q(21.6),35.6,3,3),SKIN,2,b)
        for u in (18.6,21,23.6):a.part(limb([(q(21.6),35,1.1),(q(u+.6),31.4,.7)],False),SKIN,1,b+.1)
    # long white hair, calm old face
    a.part(poly([(24,14),(30,6),(40,6),(46,14),(48,28),(47,44),(42,38),(41,28),(29,28),(28,38),(23,44),(22,28)],True),WAX,6,.0)
    a.part(poly([(28,14),(35,11),(42,14),(42,22),(39,28),(35,30),(31,28),(28,22)],True),SKIN,5,.0)
    a.px('#5a3044',(30,18),(31,17),(32,18),(38,18),(39,17),(40,18),(34,26),(35,26),(36,26));a.flat(poly([(30,19),(33,19),(33,21),(30,21)]),'#ffb030');a.flat(poly([(37,19),(40,19),(40,21),(37,21)]),'#ffb030');a.px('#fffde0',(31,19),(38,19));a.px('#a86868',(35,21),(35,22),(34,23),(35,23),(29,23),(30,24),(41,23),(40,24))
    a.part(poly([(28,15),(30,9),(35,7),(40,9),(42,15),(39,13),(35,12),(31,13)],True),WAX,2,.08)
    a.part(poly([(24,11),(35,8),(46,11),(46,14),(35,11),(24,14)]),ROOT,1,.1);a.part(poly([(35,3),(38,8),(35,12),(32,8)]),LAVA,2,.1);a.px('#fffde0',(35,7),(35,8))
    for x in (27,43):a.part(poly([(x-2,11),(x,5),(x+2,11)]),FERN,1,.08)
    a.outline();a.save('maudrin')
# The Sunless Court's household
UMBRAL=ramp('#140c2c #2c1c54 #4c3488 #7854b8 #ac88e4 #ecd4ff')
VEIL=ramp('#4c1840 #94386c #d86490 #ff9cb0 #ffd8d8')
def umbralsentry():
    a=Art()
    # tall gate pike with an eclipse for a head
    a.part(limb([(60,16,1.6),(60,63,1.6)],False),GOLDEN,2,-.02);a.part(poly([(56,14),(60,-1),(64,14),(60,19)]),VEIL,2,.06);a.part(oval(60,18,6,6)&~oval(60,15,4.4,4.4),GOLDEN,2,.05);a.px('#ffffff',(59,5),(59,6),(59,8))
    # torn cape
    a.part(poly([(20,24),(48,24),(55,42),(58,60),(52,56),(48,62),(42,57),(35,62),(28,57),(22,62),(18,56),(12,60),(14,42)],True),VEIL,8,-.16)
    # armoured legs and tabard
    for x,b in ((41,-.1),(28,.02)):a.part(limb([(x,47,5.4),(x+(1 if x>35 else -1),57,4.4)],False),UMBRAL,4,b);a.part(poly([(x-6,56),(x+6,56),(x+7,63),(x-8,63)],True),UMBRAL,3,b+.06);a.px('#ffd848',(x-5,58),(x-3,58),(x-1,58),(x+1,58),(x+3,58))
    a.part(poly([(21,25),(49,25),(48,40),(44,48),(26,48),(22,40)],True),UMBRAL,9,.0)
    a.part(poly([(29,42),(41,42),(42,58),(35,63),(28,58)]),VEIL,3,.0);a.part(oval(35,50,3.8,3.8),GOLDEN,2,.0);a.flat(oval(35,50,2.4,2.4),'#140c2c')
    a.part(poly([(21,40),(49,40),(48,44),(22,44)]),GOLDEN,1,-.02)
    a.part(oval(35,33,5.4,5.4),GOLDEN,3,-.05);a.flat(oval(35,33,3.6,3.6),'#140c2c');a.px('#ff9cb0',(34,31),(35,31),(33,32))
    # sun-rayed shoulders, gauntlets
    for x,f,b in ((51,1,-.08),(19,-1,.04)):
        for u,v in ((6,-7),(9,-1)):a.part(poly([(x-4,25),(x+f*(u+2),23+v),(x+4,28)]),GOLDEN,1,b+.1)
        a.part(oval(x,27,6.6,5.6),UMBRAL,4,b);a.part(limb([(x-6,31),(x+6,31)] and [(x-5,31,1),(x+5,31,1)],False),GOLDEN,1,b)
    a.part(limb([(52,32,4.6),(57,39,4),(59,42,3.8)]),UMBRAL,4,-.05);a.part(oval(60,42,3.8,3.6),UMBRAL,2,.1)
    a.part(limb([(18,32,4.6),(13,40,4.2),(17,45,3.8)]),UMBRAL,4,.05)
    # crescent shield
    a.part(poly([(4,34),(14,31),(23,35),(24,46),(20,56),(13,61),(6,55),(2,45)],True),UMBRAL,5,.0);e=poly([(4,34),(14,31),(23,35),(24,46),(20,56),(13,61),(6,55),(2,45)],True);a.part(e&~(shift(e,2,0)&shift(e,-2,0)&shift(e,0,2)&shift(e,0,-2)),GOLDEN,1,.0);a.part(oval(13,45,6,7)&~oval(16,44,5,5.6),GOLDEN,2,.1)
    # closed helm, burning slit, half-sun crest
    for u,v in ((22,6),(28,0),(35,-2),(42,0),(48,6)):a.part(poly([(35+(u-35)*.45-2.4,11),(u,v),(35+(u-35)*.45+2.4,11)]),GOLDEN,1,.1)
    a.part(poly([(25,12),(29,6),(41,6),(45,12),(45,23),(40,28),(35,30),(30,28),(25,23)],True),UMBRAL,6,.05)
    a.flat(poly([(27,15),(43,15),(42,20),(37,19),(33,19),(28,20)]),'#0c0818');a.px('#ffd848',(29,17),(30,17),(31,17),(30,18),(39,17),(40,17),(41,17),(40,18));a.px('#ffffe8',(30,17),(40,17))
    a.part(poly([(33.6,6),(36.4,6),(36,28),(35,29),(34,28)]),GOLDEN,1,.02);a.px('#140c2c',(30,23),(30,25),(32,24),(38,24),(40,23),(40,25))
    a.outline();a.save('courtGuard')
def hourglassspider():
    a=Art()
    # eight jointed legs, far to near
    for f,b in ((1,-.1),(-1,.0)):
        q=lambda x:35+f*x
        for c in ([(8,34),(20,10),(26,4),(31,20)],[(9,37),(23,19),(29,16),(35,36)],[(9,40),(22,30),(28,32),(34,55)],[(8,43),(17,40),(21,46),(24,63)]):
            a.part(limb([(q(c[0][0]),c[0][1],2.6),(q(c[1][0]),c[1][1],2.4),(q(c[2][0]),c[2][1],2)],False),UMBRAL,2,b+.02);a.part(limb([(q(c[2][0]),c[2][1],2),(q(c[3][0]),c[3][1],.9)],False),UMBRAL,2,b+.08);a.part(oval(q(c[2][0]),c[2][1],2.5,2.5),GOLDEN,1,b+.05)
    # the abdomen is an hourglass in a gold frame
    a.part(poly([(24,1),(46,1),(48,6),(22,6)]),GOLDEN,3,.0)
    g=poly([(25,6),(45,6),(45,12),(38,20),(45,28),(45,35),(25,35),(25,28),(32,20),(25,12)]);a.part(g,FROST,4,-.12)
    a.flat(poly([(28,11),(42,11),(36,18.5),(34,18.5)]),'#ffd848');a.flat(poly([(28,11),(42,11),(41,12.6),(29,12.6)]),'#ffffb8');a.px('#ffd848',*[(35,y) for y in range(18,30)]);a.flat(poly([(27,34),(35,27),(43,34)]),'#ffd848');a.px('#ffffb8',(34,29),(33,30),(32,31),(31,32));a.px('#ffffff',(27,8),(27,9),(27,10),(27,30),(27,31),(43,8))
    for x in (22.5,47.5):a.part(limb([(x,5,1.2),(x,36,1.2)],False),GOLDEN,1,.0 if x<35 else -.1)
    # thorax and many-eyed head
    a.part(poly([(22,36),(28,31),(42,31),(48,36),(49,44),(43,51),(27,51),(21,44)],True),UMBRAL,8,.0);a.part(poly([(22,34),(48,34),(47,38),(23,38)]),GOLDEN,2,-.02)
    for x,y,r in ((29,44,3.8),(41,44,3.8),(24,41,1.8),(46,41,1.8),(33,40,1.6),(37,40,1.6)):a.flat(oval(x,y,r,r),'#0c0818');a.flat(oval(x,y,r*.66,r*.66),'#ff9cb0' if r<3 else '#ffd848');a.px('#ffffff',(int(x)-1,int(y)-1))
    a.flat(poly([(29,49),(41,49),(39,53),(31,53)]),'#0c0818')
    for x,f in ((30,1),(40,-1)):a.part(limb([(x,49,2.6),(x-f*1.4,55,2),(x+f*2,61,.8)]),VEIL,2,.0 if f>0 else -.08)
    a.px('#ffd848',(33,62),(33,63),(37,62));a.outline();a.save('courtWeaver')
def vigilmoth():
    a=Art()
    CINDERY=ramp('#241830 #443050 #705478 #a4849c #d8b8c0 #fff0e4')
    for f,b in ((1,-.09),(-1,.03)):
        q=lambda x:35+f*x
        a.part(poly([(q(4),36),(q(17),38),(q(25),47),(q(24),60),(q(19),56),(q(16),63),(q(11),57),(q(5),50)],True),UMBRAL,7,b)
        a.part(poly([(q(3),24),(q(12),10),(q(25),3),(q(35),5),(q(33),15),(q(35),24),(q(30),29),(q(31),36),(q(22),39),(q(13),41),(q(4),36)],True),CINDERY,9,b)
        # eclipse eyespots and burning hems
        a.part(oval(q(21),20,7,7),GOLDEN,2,b);a.flat(oval(q(21),20,5.2,5.2),'#140c2c');a.px('#ff9cb0',(int(q(21))-2,17),(int(q(21))-3,18));a.part(oval(q(15),49,4,4),GOLDEN,1,b);a.flat(oval(q(15),49,2.4,2.4),'#140c2c')
        for u,v in ((34,7),(32,14),(34,21),(31,27),(30,34),(23,38),(23,58),(16,61)):a.px('#fc6c18',(int(q(u)),v),(int(q(u-1)),v),(int(q(u)),v+1));a.px('#ffe878',(int(q(u)),v))
        for u,v in ((8,26),(11,30),(15,34),(22,33)):a.px('#241830',(int(q(u)),v),(int(q(u+1)),v),(int(q(u+2)),v-1))
        c=curve([(q(2),12),(q(6),4),(q(13),0)],10,False);a.px('#d8b8c0',*[(int(x),int(y)) for x,y in c],*[(int(x),int(y)-1) for x,y in c[::2]],*[(int(x),int(y)+1) for x,y in c[1::2]])
    # furred body wearing a mourning mantle
    a.part(poly([(29,30),(41,30),(43,42),(40,54),(35,61),(30,54),(27,42)],True),UMBRAL,6,-.05)
    for y in (41,46,51):a.px('#d8b8c0',*[(x,y+abs(x-35)//3) for x in range(30,41)])
    a.part(poly([(23,27),(27,20),(43,20),(47,27),(45,34),(41,31),(38,37),(35,33),(32,37),(29,31),(25,34)]),CINDERY,5,.12)
    a.part(oval(35,15.5,7.6,7),CINDERY,5,.02)
    for x in (30.6,39.4):a.flat(oval(x,16,3,3.6),'#140c2c');a.flat(oval(x,16,2,2.6),'#ff9cb0');a.px('#ffffff',(int(x)-1,14))
    # a candle held in folded forelegs
    a.part(limb([(29,34,1.8),(27,41,1.6),(33,45,1.4)],False),CINDERY,1,.05);a.part(limb([(41,34,1.8),(43,41,1.6),(37,45,1.4)],False),CINDERY,1,-.05);a.part(poly([(33,40),(37,40),(37,48),(33,48)]),WAX,2,.0);a.flat(oval(35,36.6,1.9,3),'#fc6c18');a.flat(oval(35,37.4,1.1,1.8),'#fffde0')
    for x,y in ((9,45),(61,43),(8,56),(63,54)):a.px('#fc6c18',(x,y));a.px('#a4849c',(x+1,y-2),(x+2,y+2))
    a.outline();a.save('ashMoth')
# The Unlit company that marches on Larkhold
UCOAT=ramp('#101828 #22304c #384c70 #5c7498 #90a8c0 #d0e0e4')
HOARFROST=ramp('#38485c #64808c #98b4b4 #ccdcd4 #f4fff4')
def coldlamp(a,x,y,s=1.,b=0):
    a.part(poly([(x-3*s,y),(x+3*s,y),(x+3.6*s,y+8*s),(x-3.6*s,y+8*s)]),IRON,2,b);a.flat(poly([(x-2*s,y+1.6*s),(x+2*s,y+1.6*s),(x+2.4*s,y+6.6*s),(x-2.4*s,y+6.6*s)]),'#38b4d8');a.flat(oval(x,y+4.2*s,1.4*s,2*s),'#e8ffff');a.part(limb([(x-2*s,y,.8),(x,y-3*s,.8),(x+2*s,y,.8)]),IRON,1,b+.05)
def coldface(a,x,y,r=7.4):
    a.flat(oval(x,y,r,r),'#0a1020')
    for u in (-3.2,3.2):a.flat(oval(x+u,y,2.2,1.8),'#1c6c98');a.flat(oval(x+u,y,1.4,1.1),'#6ce4fc');a.px('#ffffff',(int(x+u)-1,int(y)-1))
def coatbody(a,R,w=0,belt=LEATHER):
    for x,b in ((41,-.1),(29,.0)):a.part(limb([(x,50,4.6),(x,58,4)],False),SOOT,3,b);a.part(poly([(x-5,57),(x+5,57),(x+5,63),(x-8,63)],True),LEATHER,3,b)
    a.part(poly([(22-w,26),(48+w,26),(49+w,40),(55+w,58),(46,56),(41,59),(35,57),(29,59),(24,56),(15-w,58),(21-w,40)]),R,8);dark='#%02x%02x%02x'%tuple(int(v) for v in np.asarray(R[0])[:3]) if not isinstance(R[0],str) else R[0];a.px(dark,*[(35,y) for y in range(44,58)],*[(26-(y-44)//5,y) for y in range(45,57)],*[(44+(y-44)//5,y) for y in range(45,57)]);a.part(poly([(20-w,39),(50+w,39),(50+w,43),(20-w,43)]),belt,1,.0);a.part(poly([(32,38),(38,38),(38,44),(32,44)]),BRASS,1,.0)
def unlitpikeman():
    a=Art();a.part(limb([(9,10,1.7),(9,63,1.7)],False),OAK,2,.05);a.part(poly([(5,12),(9,-1),(13,12),(9,16)]),STEEL,2,.05);a.part(poly([(5,14),(-1,10),(0,17),(6,18)]),STEEL,1,.05);a.px('#c4f4fc',(8,4),(8,6),(8,8))
    a.part(limb([(46,30,5),(55,36,4.4),(58,42,3.8)]),UCOAT,4,-.08);coatbody(a,UCOAT)
    a.part(poly([(24,27),(29,27),(46,39),(42,39)]),LEATHER,1,.05)
    for y in (31,35,47,51):a.px('#f8b830',(37,y),(37,y+1));a.px('#fffcd0',(37,y))
    for x,y in ((24,48),(27,53),(45,49),(47,53)):a.px('#101828',(x,y),(x,y+1),(x+1,y+2),(x+1,y+3))
    a.part(limb([(24,30,5.2),(16,35,4.6),(11,38,4)]),UCOAT,4,.06);a.part(oval(9,38.6,3.8,3.8),HOARFROST,2,.0);a.px('#38485c',(7,38),(9,39),(8,41))
    a.part(oval(59,44,3.6,3.4),HOARFROST,2,-.08);coldlamp(a,59,50,1.05)
    # frozen scarf, faceless cold under a kettle helm
    a.part(poly([(24,25),(35,29),(46,25),(47,31),(35,35),(23,31)],True),HOARFROST,3,-.12);a.part(poly([(41,31),(47,31),(48,41),(45,39),(42,42)]),HOARFROST,2,-.15)
    a.part(oval(35,19,9.4,9.4),UCOAT,4,-.1);coldface(a,35,20)
    a.part(poly([(25,13),(28,4),(35,1),(42,4),(45,13)],True),STEEL,6,.0);a.part(poly([(19,14),(27,11),(43,11),(51,14),(49,17),(35,15.5),(21,17)],True),STEEL,2,.03);a.part(limb([(35,1,1),(35,12,1)],False),STEEL,1,.15)
    for x in (24,30,40,46):a.px('#c4f4fc',(x,17),(x,18));a.px('#ffffff',(x,17))
    a.outline();a.save('unlitSoldier')
def unlitwarhound():
    a=Art()
    a.part(limb([(56,33,3.4),(65,27,2.6),(67,15,1.4)]),UCOAT,3,-.05)
    for x,k,b in ((50,54,-.14),(27,24,-.14)):a.part(limb([(x,42,5),(k,51,3.4),(k-3,61,2.8)]),UCOAT,3,b);a.part(oval(k-4,62,4,2),SOOT,1,b)
    a.part(poly([(22,28),(34,24),(50,25),(60,32),(60,42),(52,47),(42,43),(32,48),(22,44)],True),UCOAT,9,-.04)
    # ribs gone cold, frost spines
    for i,x in enumerate((36,41,46)):
        c=curve([(x-1,29),(x+3,35),(x,42)],10,False);a.px('#d0e0e4',*[(int(u),int(v)) for u,v in c]);a.px('#101828',*[(int(u)+1,int(v)) for u,v in c])
    for x,y in ((31,25),(37,23),(43,23),(49,24),(55,28)):a.part(poly([(x-3,y+3),(x+3,y-6),(x+3,y+3)]),FROST,1,-.05)
    for x,k,b in ((56,60,.0),(32,30,.03)):a.part(limb([(x,41,6),(k,50,3.8),(k-3,61,3)]),UCOAT,4,b);a.part(oval(k-4.5,62,4.4,2.2),SOOT,2,b);a.px('#ccdcd4',(int(k)-8,62),(int(k)-6,63),(int(k)-4,63))
    a.part(limb([(30,36,8.4),(23,27,8)],False),UCOAT,6,.0)
    # iron collar and lamp
    a.part(poly([(16,33),(29,22),(33,26),(20,38)],True),IRON,2,.0);a.px('#dceae8',(20,34),(23,31),(27,27));coldlamp(a,20,41,1.05)
    a.part(poly([(24,15),(30,2),(31,18)]),UCOAT,2,-.08);a.part(poly([(15,14),(19,-1),(25,14)]),UCOAT,3,.03);a.px('#101828',(19,6),(19,8),(20,10),(20,12))
    a.part(poly([(12,14),(20,11),(29,15),(30,26),(23,33),(13,29),(10,21)],True),UCOAT,6,.03);a.part(poly([(14,18),(4,20),(-1,24),(0,28),(10,28),(18,27)],True),UCOAT,3,.06);a.px('#101828',(-1,24),(0,24),(-1,25),(0,25))
    a.flat(poly([(1,28),(18,26),(17,33),(8,32)]),'#0a1020');a.px('#6ce4fc',(12,30),(13,30),(14,30),(11,31));a.part(poly([(4,32),(10,32),(18,30),(20,34),(12,37),(5,35)],True),UCOAT,2,.05)
    for x in (2,6,10):a.px('#f4fff4',(x,28),(x,29),(x,30),(x+1,28))
    a.px('#f4fff4',(5,31),(8,31),(8,30),(12,31));a.flat(poly([(12,17),(20,20),(19,23),(12,21)]),'#0a1020');a.px('#6ce4fc',(14,19),(15,19),(16,20),(17,20),(15,20),(16,21));a.px('#ffffff',(15,19))
    for x,y in ((-1,33),(1,36),(0,39)):a.px('#c4f4fc',(x,y))
    a.outline();a.save('unlitHound')
def unlitbowman():
    a=Art()
    # quiver of pale bolts on the back
    a.part(poly([(48,20),(57,16),(62,38),(53,42)]),LEATHER,4,-.02)
    for x,y in ((49,10),(53,8),(57,9)):a.part(limb([(x,y,1),(x+2,y+10,1)],False),HOARFROST,1,.05);a.px('#6ce4fc',(x-1,y),(x,y-1),(x+1,y),(x-1,y+2),(x+1,y+2))
    a.part(limb([(46,31,5),(50,39,4.4),(41,41,3.8)]),UCOAT,4,-.08)
    coatbody(a,UCOAT,-1);a.part(poly([(24,29),(28,28),(47,47),(43,49)]),LEATHER,1,.05)
    a.part(poly([(20,25),(35,22),(50,25),(53,36),(47,34),(42,39),(35,35),(28,39),(23,34),(17,36)],True),UCOAT,5,-.06)
    a.part(poly([(24,8),(32,1),(42,3),(47,11),(48,22),(43,28),(35,30),(27,28),(22,20)],True),UCOAT,6,.03);a.part(poly([(40,3),(50,2),(47,10)],True),UCOAT,1,-.05);coldface(a,33,18,7.6);a.part(poly([(25,22),(33,24),(41,22),(40,28),(33,31),(26,28)],True),HOARFROST,3,-.12)
    # crossbow levelled at you, bolt of frost
    a.part(poly([(4,37),(41,37),(48,41),(47,46),(38,43),(4,42)]),OAK,3,.03);a.part(limb([(12,18,1.4),(6,27,1.9),(4,39,2.2),(6,51,1.9),(12,60,1.4)]),STEEL,2,.03)
    a.px('#f4fff4',*[(round(12+t*1.7),round(18+t*2.1)) for t in range(10)],*[(round(12+t*1.7),round(60-t*2.1)) for t in range(10)]);a.part(poly([(-1,39),(5,35),(5,43)]),FROST,1,.1);a.px('#c4f4fc',*[(x,38) for x in range(6,28)]);a.part(limb([(33,43,1),(33,49,1)],False),STEEL,1)
    a.part(limb([(23,31,5),(18,40,4.4),(23,46,4)]),UCOAT,4,.06);a.part(oval(24.5,44,3.6,3.4),HOARFROST,2,.0);a.part(oval(39,43.4,3.4,3.2),HOARFROST,2,-.06);a.px('#38485c',(24,44),(26,45),(39,44))
    coldlamp(a,46,48,.95);a.outline();a.save('unlitArcher')
def sergeantholt():
    a=Art()
    PLATEH=ramp('#1c2030 #3c4458 #687488 #98a4ac #ccd4d0 #ffffff')
    a.part(limb([(49,31,6),(57,38,5),(59,43,4.4)]),PLATEH,4,-.08);coatbody(a,UCOAT,2)
    a.part(poly([(22,26),(48,26),(50,38),(35,42),(20,38)],True),PLATEH,7,-.12);a.px('#3c4458',*[(35,y) for y in range(28,41)]);a.part(poly([(33,31),(35,28),(37,31),(37,35),(33,35)]),BRASS,1,.05)
    for x,b in ((50,-.06),(21,.05)):a.part(oval(x,28,7,5.6),PLATEH,4,b-.12);a.px('#c89010',(x-4,31),(x-2,32),(x,32),(x+2,32),(x+4,31))
    # hand bell: the last bell
    a.part(oval(59,43,4,3.8),LEATHER,2,.0);a.part(limb([(59,46,1.6),(59,50,1.6)],False),OAK,1,.1);a.part(poly([(56,50),(62,50),(65,59),(68,62),(50,62),(53,59)],True),BRASS,4,.0);a.part(oval(59,63.4,2.2,1.6),IRON,1,.1);a.px('#6ce4fc',(55,57),(56,54));a.px('#8c5820',*[(x,60) for x in range(53,66)])
    # tower shield with a snuffed lantern on it
    s=poly([(1,24),(14,21),(28,24),(28,58),(14,62),(1,58)],True);a.part(s,PLATEH,7,-.18);a.part(s&~(shift(s,3,0)&shift(s,-3,0)&shift(s,0,3)&shift(s,0,-3)),IRON,2,.05)
    for x,y in ((3,27),(25,27),(3,56),(25,56),(14,24),(14,59)):a.px('#dceae8',(x,y),(x+1,y),(x,y+1));a.px('#1c2030',(x+1,y+1))
    a.part(poly([(10,33),(19,33),(21,48),(8,48)]),BRASS,2,-.02);a.flat(poly([(12,35.5),(17,35.5),(18.4,45.5),(10.6,45.5)]),'#101828');a.part(limb([(11,33,1),(14.5,28,1),(18,33,1)]),BRASS,1,.05);a.px('#384c70',(14,42),(14,41),(15,40),(14,39));a.px('#1c2030',(6,51),(7,52),(8,52),(9,53),(21,30),(22,31),(22,32),(23,33),(5,36),(6,37))
    # frost-bearded face under a broad helm
    a.part(oval(35,17,9.6,9.6),UCOAT,4,-.1);coldface(a,35,17);a.part(poly([(26,20),(31,21),(35,19.6),(39,21),(44,20),(44,28),(40,32),(38,30),(35,36),(32,30),(30,32),(26,28)],True),HOARFROST,5,.0);a.px('#64808c',(31,26),(32,29),(35,25),(35,30),(38,27),(41,25));a.px('#0a1020',(34,23),(35,23),(36,23))
    a.part(poly([(25,12),(27,3),(35,-1),(43,3),(45,12)],True),PLATEH,6,-.14);a.part(poly([(18,13),(27,9.6),(43,9.6),(52,13),(50,16),(35,14),(20,16)],True),PLATEH,2,-.12);a.part(limb([(27,7,1),(35,8.6,1),(43,7,1)]),BRASS,1,.0)
    a.outline();a.save('unlitSergeant')
def ensignvale():
    a=Art()
    WINE=ramp('#241424 #4c2038 #7c3450 #ac5870 #d88c98 #ffd0cc')
    # standard with a crossed-out lantern, frayed by wind
    a.part(limb([(52,1,1.6),(52,63,1.6)],False),OAK,2,.0);a.part(poly([(49,4),(52,-1),(55,4),(52,8)]),BRASS,1,.05)
    a.part(poly([(53,6),(62,8),(70,5),(69,16),(66,20),(70,26),(67,35),(63,31),(60,37),(53,33)]),UCOAT,7,.0);a.part(poly([(53,6),(62,8),(70,5),(70,8),(62,11),(53,9)]),BRASS,1,-.05)
    a.part(poly([(58,15),(65,15),(66,26),(57,26)]),BRASS,2,.0);a.flat(poly([(60,17),(63,17),(64,24),(59,24)]),'#101828');a.px('#d88c98',*[(56+i,14+i) for i in range(12)],*[(57+i,14+i) for i in range(11)])
    a.part(limb([(46,31,5),(53,36,4),(52,41,3.8)]),WINE,4,-.08);coatbody(a,WINE,-1)
    a.part(poly([(23,28),(29,27),(48,39),(46,43)]),BRASS,2,-.02);a.px('#fffcd0',(28,30),(34,34),(40,37))
    a.part(poly([(20,42),(26,42),(24,55),(19,52),(17,55)]),BRASS,2,-.04)
    for x,y in ((26,48),(29,53),(43,49),(46,54)):a.px('#241424',(x,y),(x,y+1),(x+1,y+2))
    a.part(oval(52,41,3.8,3.6),HOARFROST,2,-.04);a.px('#38485c',(51,41),(53,42))
    # stolen warmth: one last ember between the fingers
    a.part(limb([(24,31,5),(15,35,4.4),(11,31,3.6)]),WINE,4,.05);a.part(oval(10,29,3.8,3.4),HOARFROST,2,.0)
    for u,v in ((5,24),(9,23),(14,24)):a.part(limb([(10,28,1.3),(u,v,.9)],False),HOARFROST,1,.05)
    a.flat(oval(9.6,16.5,4.4,5.4),'#cc3018');a.flat(poly([(6,17),(9,8),(13,16),(12,20),(7,20)],True),'#fc6c18');a.flat(oval(9.6,17.6,2.4,3),'#ffe878');a.px('#ffb030',(5,9),(14,10),(3,14),(12,6));a.px('#6ce4fc',(3,20),(16,20),(4,22),(15,22))
    # face, scarf, feathered cap helm
    a.part(poly([(24,25),(35,29),(46,25),(46,31),(35,35),(24,31)],True),HOARFROST,3,-.12);a.part(oval(35,18,9.4,9.6),UCOAT,4,-.12);coldface(a,35,19)
    a.part(poly([(25,18),(25,9),(30,3),(40,3),(45,9),(45,18),(42,14),(28,14)],True),STEEL,6,-.04);a.part(poly([(33.6,3),(36.4,3),(36,20),(35,22),(34,20)]),STEEL,1,.12)
    for p in (27,43):a.part(poly([(p-2,16),(p+2,16),(p+1.4,26),(p-1,26)]),STEEL,2,-.0)
    a.part(limb([(35,4,2.4),(40,-1,2.6),(46,2,2),(48,8,1)]),WINE,3,.05);a.outline();a.save('unlitEnsign')
def captainmerrow():
    a=Art()
    NAVAL=ramp('#0a1028 #162248 #24386c #38548c #5c7cb0 #98b8dc')
    # storm-torn greatcoat cape
    a.part(poly([(20,24),(50,24),(58,40),(63,58),(57,54),(52,62),(46,56),(35,62),(24,56),(18,62),(13,54),(8,58),(13,40)],True),SOOT,8,-.1)
    a.part(limb([(49,31,5.4),(57,37,4.6),(59,42,4)]),NAVAL,4,-.08);coatbody(a,NAVAL,1)
    # lapels, braid and buttons
    a.part(poly([(25,26),(35,30),(45,26),(41,39),(35,42),(29,39)]),HOARFROST,3,-.1);a.px('#0c1430',*[(35,y) for y in range(31,39)])
    for y in (30,34,47,51,55):
        for x in (26,43):a.px('#f8b830',(x,y),(x+1,y),(x,y+1),(x+1,y+1));a.px('#fffcd0',(x,y))
    a.px('#f8b830',*[(17+i//3,57-i) for i in range(12)],*[(53-i//3,57-i) for i in range(12)])
    for x,b in ((50,-.04),(20,.05)):
        a.part(oval(x,27,6.6,4),BRASS,2,b)
        for u in (-5,-3,-1,1,3,5):a.px('#c89010',(x+u,31),(x+u,32),(x+u,33));a.px('#ffe068',(x+u,31))
    a.part(oval(60,43,3.8,3.6),LEATHER,2,.0);coldlamp(a,60,50,1.35)
    # blade of ice
    a.part(poly([(6,38),(4,8),(8,-1),(12,8),(11,38)]),FROST,3,-.04);a.px('#ffffff',*[(7,y) for y in range(5,36,2)]);a.px('#4098cc',*[(9,y) for y in range(6,37)]);a.px('#c4f4fc',(1,12),(14,20),(2,27),(14,8));a.part(poly([(0,37),(17,37),(16,41),(1,41)],True),BRASS,2,.0);a.part(limb([(8.4,41,1.6),(8.4,52,1.6)],False),LEATHER,1,.05);a.part(oval(8.4,53,2.4,2.4),BRASS,1,.05)
    a.part(limb([(21,31,5.4),(14,38,4.8),(11,44,4)]),NAVAL,4,.05);a.part(poly([(10,38),(17,41),(15,47),(9,44)]),BRASS,1,-.04);a.part(oval(8.6,46,4,3.6),LEATHER,2,.05)
    # hollow face, frost beard, tricorne with a cold flame for a cockade
    a.part(oval(35,18,9.4,9.4),HOARFROST,4,-.18);coldface(a,35,17.6);a.part(poly([(26,19),(31,21.4),(35,20.4),(39,21.4),(44,19),(43,27),(39,30),(35,33),(31,30),(27,27)],True),HOARFROST,4,.02);a.px('#0a1020',(34,24),(35,24),(36,24));a.px('#64808c',(31,26),(33,29),(37,28),(40,25))
    a.part(poly([(25,12),(28,4),(35,2),(42,4),(45,12)],True),NAVAL,5,-.08);a.part(poly([(15,8),(24,9),(35,5),(46,9),(55,8),(50,15),(42,16),(35,14),(28,16),(20,15)],True),NAVAL,4,.0);c=curve([(15,8),(24,9),(35,5),(46,9),(55,8)],40,False);a.px('#f8b830',*[(int(x),int(y)) for x,y in c]);a.px('#fffcd0',*[(int(x),int(y)) for x,y in c[::4]])
    a.flat(poly([(32,9),(35,-1),(38.6,9),(35,13)],True),'#38b4d8');a.flat(poly([(33.4,9),(35,3),(37,9),(35,11.4)],True),'#e8ffff')
    a.outline();a.save('unlitCaptain')

if __name__=='__main__':
    for draw in (gatewright,sister,sun,reed,queen,sentinel,keeper,bat,crawler,unmaker,othren,oareater,skybinder,cantor,hollow,stag,orchard,warden,regent,hours,anchorcrab,wireeel,hookbill,wrecker,chaindiver,flintram,cliffsiren,sparkbeetle,kiteguard,hailgryphon,wakelantern,drownedarcher,roofgargoyle,inkslime,oathguard,timberwolf,briarfox,honeybear,bristleboar,dustscorpion,redcrest,roadbandit,koboldminer,orcraider,orcshaman,marshtroll,bogwitch,elfstalker,elfspellblade,boneknight,ashlich,icecrab,floewolf,frostkite,bluecoat,keelbreaker,honeyslime,briarboar,barkbeetle,rootthief,thornowl,slagbeetle,sootbat,magmahound,maskedsmith,coaldrake,sunsprite,mirrorhawk,hourhound,dialsentry,gildedseraph,nacreback,violetsail,glimmercoil,lanternleviathan,emberwing,walkingkiln,nightsherald,caskhermit,grindlepress,resinwasp,embertaproot,graftermaster,firstkeeper,umbralsentry,hourglassspider,vigilmoth,unlitpikeman,unlitwarhound,unlitbowman,sergeantholt,ensignvale,captainmerrow):draw()
