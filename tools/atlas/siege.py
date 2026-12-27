"""Draws the fort battles of Larkhold for dist/art: the yard at night and the tower fire.

The six Unlit are drawn by tools/creature-art.py.
Needs Python with pillow. Run from the repository root: python3 tools/atlas/siege.py
"""
import math,random
from pathlib import Path
from PIL import Image
import fort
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
    yard().save(folder/'fort-night.png',optimize=True)
    flame().save(folder/'fort-fire.png',optimize=True)
if __name__=='__main__':main(Path(__file__).resolve().parents[2]/'dist/art')
