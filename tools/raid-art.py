# Draws the raid bosses in dist/art. Run: python3 tools/raid-art.py (needs Pillow and numpy).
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
    def save(s,name):Image.fromarray(s.c).save(Path(__file__).parent.parent/'dist/art'/('raid-'+name+'.png'),optimize=True)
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
    a.outline();a.save('mask')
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
    a.outline();a.save('oracle')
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
    a.outline();a.save('sun')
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
    a.outline();a.save('reed')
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
    a.outline();a.outline((22,20,66));a.save('crystal')
PALEB=ramp('#30488c #5c88c4 #94c4ec #cceaff #ffffff')
if __name__=='__main__':
    for draw in (gatewright,sister,sun,reed,queen):draw()
