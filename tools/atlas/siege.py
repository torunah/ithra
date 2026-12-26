"""Draws the fort battles of Larkhold for dist/art: six Unlit, the yard at night and the tower fire.

Enemies use a 40 by 40 grid at four times size, like the dungeon enemies.
Needs Python with pillow. Run from the repository root: python3 tools/atlas/siege.py
"""
import math,random
from pathlib import Path
from PIL import Image
import fort
def hx(s):return tuple(int(s[i:i+2],16) for i in (0,2,4))+(255,)
INK=hx('161628')
# Ash cloth, old steel, dead wood and the cold blue of a lantern without a fire.
A0,A1,A2=hx('343c54'),hx('56637c'),hx('8494a6')
S0,S1,S2=hx('4a4e62'),hx('8088a0'),hx('c4ccd8')
W0,W1=hx('4b3638'),hx('7c5c4c')
C0,C1,C2=hx('2a7c9c'),hx('6cd8e8'),hx('e4fcff')
R0,R1=hx('4c2c44'),hx('7c4058')
FACE=hx('1c2036');BONE=hx('b8c4c0');GOLD=hx('b89c60')
class Grid:
    def __init__(s,w=40,h=40):s.w,s.h,s.p=w,h,{}
    def px(s,x,y,c):
        x,y=int(x),int(y)
        if 0<=x<s.w and 0<=y<s.h:s.p[x,y]=c
    def rect(s,x,y,w,h,c):
        for j in range(h):
            for i in range(w):s.px(x+i,y+j,c)
    def rows(s,x,y,art,key):
        for j,row in enumerate(art.split('/')):
            for i,ch in enumerate(row):
                if ch in key:s.px(x+i,y+j,key[ch])
    def line(s,x0,y0,x1,y1,c,w=1):
        n=int(max(abs(x1-x0),abs(y1-y0)))*2+1
        for i in range(n+1):s.rect(round(x0+(x1-x0)*i/n),round(y0+(y1-y0)*i/n),w,w,c)
    # A cloth shape from rows of left and right edges, lit from the left.
    def cloth(s,y,edges,ramp,folds=()):
        for j,(a,b) in enumerate(edges):
            for x in range(a,b+1):
                t=(x-a)/max(1,b-a);s.px(x,y+j,ramp[2] if t<.2 else ramp[0] if t>.74 else ramp[1])
        for x,a,b in folds:
            for yy in range(a,b):
                if (x,yy) in s.p:s.px(x,yy,ramp[0])
    def ink(s):
        q=set(s.p)
        for x,y in q:
            for a,b in((1,0),(-1,0),(0,1),(0,-1)):
                if (x+a,y+b) not in q:s.px(x+a,y+b,INK)
        return s
    def save(s,file,k=4):
        im=Image.new('RGBA',(s.w,s.h))
        for (x,y),c in s.p.items():im.putpixel((x,y),c)
        im.resize((s.w*k,s.h*k),0).save(file,optimize=True)
ASH=(A0,A1,A2);WINE=(R0,R1,hx('a86878'));STEEL=(S0,S1,S2)
def eyes(g,x,y,gap=5):
    for i in (x,x+gap):g.rect(i,y,2,2,C1);g.px(i,y,C2)
def lantern(g,x,y,big=False):
    if big:
        g.rows(x,y,'...ss.../..s..s../.ssssss./.ScccmS./.ScwwmS./.ScwwmS./.ScccmS./.SmmmdS./.ssssss./..SSSS..',{'s':S1,'S':S0,'c':C1,'w':C2,'m':C1,'d':C0})
    else:g.rows(x,y,'..s../.sss./ScwcS/ScwcS/SmcmS/.sss.',{'s':S1,'S':S0,'c':C1,'w':C2,'m':C0})
def kettle(g,x,y,w=14):
    g.rect(x+3,y,w-6,1,S2);g.rect(x+2,y+1,w-4,2,S1);g.rect(x+2,y+1,3,2,S2);g.rect(x+w-5,y+1,3,2,S0);g.rect(x,y+3,w,1,S2);g.rect(x+w-4,y+3,4,1,S0);g.rect(x+1,y+4,w-2,1,S0)
def boots(g,x,y,gap=8):
    for i in (x,x+gap):g.rect(i,y,5,3,W0);g.rect(i,y,2,1,W1)
def soldier():
    g=Grid();boots(g,13,35);g.cloth(18,[(13,26),(12,27),(11,28),(11,28),(11,28),(11,28),(11,28),(11,28),(12,28),(12,28),(11,28),(11,29),(11,29),(10,29),(10,29),(10,29),(11,28)],ASH,((16,26,35),(21,28,35),(25,26,35)))
    g.rect(12,26,17,2,W0);g.rect(18,26,3,2,GOLD)
    g.rect(14,10,12,8,FACE);g.rect(13,16,14,3,A0);kettle(g,12,5,16);eyes(g,16,12)
    g.rect(15,20,7,5,S0);g.rect(15,20,6,1,S1) # breastplate, long out of polish
    g.line(5,3,5,38,W1);g.rows(3,0,'..s../.sSs./.sSs./..s..',{'s':S2,'S':S1})
    g.line(12,20,6,24,A1,3);g.rect(4,23,3,3,BONE)
    g.line(27,20,32,23,A0,3);g.rect(32,22,3,3,BONE);lantern(g,31,25)
    return g.ink()
def archer():
    g=Grid();boots(g,14,35,7);g.cloth(14,[(15,25),(14,26),(13,27),(12,28),(12,28),(12,28),(12,28),(12,28),(12,28),(12,28),(13,27),(13,27),(12,28),(12,28),(12,28),(11,29),(11,29),(11,28),(12,29),(12,27),(13,26)],ASH,((17,25,35),(22,24,35)))
    # hood
    g.cloth(4,[(17,22),(15,24),(14,25),(13,26),(13,27),(13,27),(13,27),(13,27),(14,27),(14,26),(15,26)],ASH);g.rect(14,8,9,7,FACE);eyes(g,15,10)
    g.rect(13,26,15,1,W0);g.line(14,16,26,25,W0);g.rect(28,14,4,10,W0);g.rect(28,14,2,10,W1)
    for x in(28,30,32):g.line(x,14,x,10,BONE);g.px(x,9,C1)
    # crossbow held to the left
    g.line(14,20,8,22,A1,3);g.rect(3,21,15,2,W1);g.rect(3,23,13,1,W0)
    g.line(4,14,1,21,S1,2);g.line(1,22,4,30,S0,2);g.line(5,15,11,22,BONE);g.line(5,30,11,23,BONE);g.rect(0,21,3,1,C2);g.rect(12,20,3,4,BONE)
    lantern(g,22,28)
    return g.ink()
def hound():
    g=Grid()
    for x,y in((12,30),(17,31),(27,31),(32,29)):g.line(x,y-5,x-1,36,A1 if x in(12,32) else A0,3);g.rect(x-3,36,5,2,A0)
    for y in range(17,31):
        for x in range(10,37):
            u,v=(x-23)/13.5,(y-23.5)/(6.5+1.2*math.sin(x*.3))
            if u*u+v*v<=1:g.px(x,y,A2 if v<-.45 else A0 if v>.4 else A1)
    for x in(18,22,26):g.line(x,22,x+1,27,A2)     # ribs
    for x in range(12,32,3):g.line(x,18,x+2,14,A0,2)  # hackles
    g.line(34,21,38,13,A1,2);g.line(37,12,39,9,A2)
    g.cloth(11,[(9,15),(6,17),(4,18),(3,18),(2,18),(1,18),(1,18),(2,18),(5,17),(6,17)],ASH);g.line(13,11,14,5,A1,3);g.line(16,12,18,7,A0,2)
    g.rect(1,17,3,2,INK);g.rect(3,20,8,1,INK);g.rect(5,21,7,2,A0)
    for x in(4,6,8):g.px(x,20,C2)
    g.rect(8,14,3,2,C1);g.px(8,14,C2)
    g.rect(13,21,6,2,W0);lantern(g,12,24)
    return g.ink()
def ensign():
    g=Grid();boots(g,14,35);g.cloth(17,[(14,26),(12,28),(11,29),(11,29),(11,29),(12,28),(12,28),(12,28),(13,27),(12,28),(12,28),(11,29),(11,29),(10,30),(10,30),(10,30),(9,30),(10,29)],WINE,((15,27,35),(20,26,35),(25,27,35)))
    g.rect(12,25,17,2,W0);g.rect(18,25,4,2,GOLD);g.line(14,18,26,24,GOLD,2)
    g.rect(15,8,11,9,FACE);g.rect(14,15,13,3,R0);eyes(g,16,11)
    g.rect(14,4,13,4,S1);g.rect(14,4,4,4,S2);g.rect(23,4,4,4,S0);g.rect(13,8,2,7,S1);g.rect(26,8,2,7,S0);g.rect(19,2,3,2,R1);g.rect(20,8,1,4,S1)
    # the garrison standard, a lark on torn blue cloth
    g.line(33,1,33,38,W1);g.rect(32,0,3,2,GOLD)
    for y in range(3,24):
        edge=39-(1 if y%5<2 else 0);bottom=0
        for x in range(34,edge+1):g.px(x,y,A2 if x<36 else A1 if y%7 else A0)
    for x,y in((35,24),(36,24),(36,25),(39,24),(38,22)):g.px(x,y,A0)
    g.rows(34,8,'...gg./.gggG/gggGG/..GG./..g..',{'g':GOLD,'G':hx('80683c')})
    g.line(27,19,32,22,R1,3);g.rect(32,21,3,3,BONE)
    g.line(12,19,8,24,R1,3);g.rect(6,24,3,3,BONE);lantern(g,3,26,False)
    return g.ink()
def sergeant():
    g=Grid();boots(g,14,35,9);g.cloth(15,[(12,30),(10,32),(9,33),(9,33),(9,33),(10,33),(11,32),(11,32),(12,31),(12,31),(12,31),(12,31),(11,32),(11,32),(11,32),(11,32),(11,32),(11,32),(12,31),(12,31)],ASH,((24,27,35),(28,26,35)))
    g.rect(15,16,13,10,S1);g.rect(15,16,4,10,S2);g.rect(24,16,4,10,S0);g.rect(12,26,20,2,W0);g.rect(20,26,4,2,GOLD)
    for x in(9,29):g.rect(x,14,5,5,S1);g.rect(x,14,5,1,S2);g.rect(x+3,16,2,3,S0)
    g.rect(16,6,12,9,FACE);kettle(g,13,1,18);eyes(g,18,8);g.rect(17,12,10,3,BONE);g.rect(19,14,6,2,BONE);g.rect(20,12,4,1,A1) # grey beard
    # tower shield on the left, a hand bell on the right
    g.rect(1,14,13,20,W0);g.rect(2,15,11,18,A0);g.rect(2,15,3,18,A1);g.rect(6,15,3,18,S1);g.rect(2,22,11,3,S1);g.rect(6,22,3,3,GOLD);g.rect(1,14,13,1,S2);g.rect(2,34,11,1,S0)
    for x,y in((4,18),(11,19),(10,29),(3,28)):g.px(x,y,INK)
    g.line(32,18,35,22,A0,3);g.rect(34,22,4,3,BONE);g.rect(35,25,2,2,W1);g.rows(32,27,'..GggG./.GggggG/.GggggG/GgggggG/...cc..',{'g':GOLD,'G':hx('80683c'),'c':C1})
    return g.ink()
def captain():
    g=Grid();boots(g,13,36,10)
    # a long coat with a high collar
    g.cloth(13,[(12,28),(10,30),(9,31),(9,31),(9,31),(10,31),(11,30),(11,30),(12,29),(12,29),(12,29),(11,30),(11,30),(10,31),(10,31),(9,32),(9,32),(8,33),(8,33),(7,33),(7,34),(6,34),(7,33)],(hx('26304c'),hx('3c4c70'),hx('6478a0')),((14,25,36),(26,25,36),(30,29,36)))
    g.rect(18,15,5,21,A0);g.rect(18,15,1,21,A1)
    for y in range(16,30,4):g.rect(16,y,2,2,GOLD);g.rect(23,y,2,2,GOLD)
    g.rect(11,24,19,2,W0);g.rect(9,13,5,3,GOLD);g.rect(27,13,5,3,GOLD)
    for x in(9,11,28,30):g.px(x,16,GOLD)
    g.rect(13,10,3,6,hx('3c4c70'));g.rect(25,10,3,6,hx('26304c'))
    g.rect(15,6,11,9,FACE);eyes(g,17,9,5);g.rect(17,13,7,2,BONE)
    # tall helm with a dark lamp where the crest was
    g.rect(14,3,13,4,S1);g.rect(14,3,4,4,S2);g.rect(23,3,4,4,S0);g.rect(13,6,15,1,GOLD);g.rect(19,0,3,3,C1);g.px(20,1,C2);g.rect(18,2,5,1,S0)
    # sword of blue frost
    g.line(11,17,7,22,hx('3c4c70'),3);g.rect(5,22,4,3,BONE);g.rect(2,21,9,1,GOLD);g.rect(5,4,3,17,C1);g.rect(5,4,1,17,C2);g.rect(7,6,1,15,C0);g.px(6,3,C2);g.rect(6,25,2,3,W1)
    g.line(29,17,33,20,hx('26304c'),3);g.rect(33,20,3,3,BONE);g.rect(34,23,1,2,S1);lantern(g,31,24,True)
    return g.ink()
ENEMIES=dict(unlitSoldier=soldier,unlitArcher=archer,unlitHound=hound,unlitEnsign=ensign,unlitSergeant=sergeant,unlitCaptain=captain)
# The yard after dark, with cold lanterns waiting among the trees.
def yard():
    im=fort.scene(1,2).convert('RGBA')
    fort.LEVEL=2
    for name,(fn,x,ground,_) in fort.BUILDINGS.items():
        im.alpha_composite(fort.building(name,4))
    px=im.load();w,h=im.size;r=random.Random(4)
    for y in range(h):
        for x in range(w):
            R,G,B,_=px[x,y];v=(R*.3+G*.5+B*.2)/255
            lit=R>240 and G>195 and 90<B<200 and y>40
            if lit:px[x,y]=(255,196,96,255);continue
            k=v**1.15;px[x,y]=(int(12+k*88),int(16+k*112),int(40+k*138),255)
    def dot(x,y,k,a=1.):
        if 0<=x<w and 0<=y<h:px[x,y]=tuple(round(q*(1-a)+e*a) for q,e in zip(px[x,y][:3],k))+(255,)
    for y in range(12,38):  # cover the day sun, then hang a thin moon
        for x in range(276,308):
            if (x-292)**2+(y-24)**2<=121:px[x,y]=px[270,y]
    for y in range(-9,10):
        for x in range(-9,10):
            if x*x+y*y<=64 and (x+4)**2+(y+2)**2>52:dot(270+x,22+y,(216,232,240))
    for _ in range(46):
        x,y=r.randint(0,w-1),r.randint(0,46)
        if px[x,y][2]>110:dot(x,y,(200,220,240),.8)
    lamps=[(38,72),(54,77),(119,76),(126,83),(218,70),(224,80),(296,64),(312,71),(330,78)]
    for x,y in lamps:
        for j in range(-9,10):
            for i in range(-9,10):
                q=math.hypot(i,j)
                if q<9:dot(x+i,y+j,(96,216,236),(1-q/9)*.45)
        for i,j in((0,0),(1,0),(0,1),(1,1)):dot(x+i,y+j,(228,252,255))
    # keep the open yard, where the fight stands
    return im.crop((20,8,340,155)).resize((960,441),0).crop((0,0,960,440)).convert('RGB').quantize(96,dither=0)
def flame(size=(13,11)):
    w,h=size;sheet=Image.new('RGBA',(w*6,h));ramp=[(200,64,40),(240,128,48),(255,200,88),(255,246,200)]
    for f in range(6):
        for y in range(h):
            t=(h-1-y)/(h-1)   # 0 at the foot
            sway=math.sin(f/6*math.tau+t*4)*1.3*t
            wide=(1-t)**.75*5.4*(1+.12*math.sin(f/6*math.tau*2+t*7))*(1 if t>.12 else .72+t*2.3)
            top=.86+.12*math.sin(f/6*math.tau+1)
            if t>top:continue
            for x in range(w):
                q=abs(x+.5-w/2-sway)/max(.4,wide)
                if q<1:
                    k=3 if q<.34 and t<.42 else 2 if q<.6 and t<.62 else 1 if q<.86 else 0
                    sheet.putpixel((f*w+x,y),ramp[k]+(255,))
        sheet.putpixel((f*w+4+(f*5)%6,(9-f*2)%5),ramp[2]+(255,))
    return sheet
def main(folder):
    for name,fn in ENEMIES.items():fn().save(folder/f'{name}.png')
    yard().save(folder/'fort-night.png',optimize=True)
    flame().save(folder/'fort-fire.png',optimize=True)
if __name__=='__main__':main(Path(__file__).resolve().parents[2]/'dist/art')
