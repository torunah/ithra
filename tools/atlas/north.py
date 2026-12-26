# Run from the repository root with numpy, scipy and pillow installed.
import terrain as M0
from terrain import *
r=np.random.default_rng(8);M=M0.M=Map()
M.sky('16223f 24406a 3f6d92 7fa6ae e3c58a ffe3a0',5,'2f5a80 6d95a8 d9c79c','55718c 43607c 334c66')
for y in range(H0-8):
    for x in range(0,470):
        v=np.sin(x/23+np.sin(x/61)*2)*9+20
        if 0<y-v+9<16 and 1:
            k=(y-v+9)/16;M.img[y,x]=M.img[y,x]*(1-(.45*(1-k))*min(1,x/90,(470-x)/160))+np.array([80,225,170])*.45*(1-k)*min(1,x/90,(470-x)/160)
land=mask([[(60,150),(130,70),(260,40),(390,18),(520,30),(650,24),(735,90),(745,210),(725,320),(690,410),(560,445),(420,462),(300,440),(190,452),(90,410),(40,300)]],[],12,24)
inlet=((xx-70)/82)**2+((yy-342)/24)**2+(noise(8,26,3)-.5)*.6<1
river=np.abs(yy-(215+np.sin(xx/22)*13+(xx-60)*.16))<4.5+(noise(3,30,2)-.5)*4;river&=(xx<205)
land&=~inlet&~river
di=edt(land);nb=(noise(21,80,4)-.5)*110;bx=xx+nb+(yy-220)*.12
cold=bx<205;wild=(bx>=205)&(xx+nb*.8-(yy-150)*.05<430)&(yy+nb*.2<430);seam=(noise(91,70,4)-.5)*190;ash=(blob(468,315,150,130,3)+(noise(23,60,3)-.5)*.5>.42)&~cold;gold=~cold&~ash&(xx+seam-(yy-220)*.25>462);wild=~cold&~ash&~gold
nl=noise(4,60,4);z=np.minimum(di,6)/6*12+np.clip(di/50,0,1)*nl*16
rr=ridged(33,66,5);mt=np.maximum.reduce([blob(95,150,62,52),.85*blob(175,95,55,34),.55*blob(190,395,34,30),.5*blob(345,40,60,22),.62*blob(500,95,44,34),.7*blob(715,170,36,60)])
z+=mt*(16+rr*100)*np.clip(di/16,0,1)
# Caldera
rad=np.hypot((xx-468)/92,(yy-268)/62);rn=rad+(noise(61,30,3)-.5)*.22;cone=np.clip(1-rn,0,1)**1.25*150;cone=np.where(cone>78,np.maximum(78-(cone-78)*1.1,48),cone);z+=cone*(.85+.3*rr)
lava=(cone>0)&(rad<.36)&(z<78+0);lava=(rad<.26)
# Dial of the noon city
dr=np.hypot((xx-614)/84,(yy-98)/42);dial=dr<1;z=np.where(dr<1.12,np.where(dial,40,34),z);z*=land
z=np.where(dr<1.2,z,blur(z,.7))*land
l,sl=shade(z);n2=noise(12,40,4)
snow=tone('5f7fa3 8caac4 b9d0dd dce9ee f7fbfb',l*.95+(n2-.5)*.5,1)
wildc=tone('24453a 33603d 4e7f42 75994a a3b45a',l*.72+(n2-.5)*.7+.05,2)
ashc=tone('2a2029 43303a 624349 83574f a8705a',l*.8+(n2-.5)*.6,3)
goldc=tone('705a3a 98794a c09c58 dcbd72 f1dc9a',l*.75+(n2-.5)*.6+.05,4)
col=np.where(cold[...,None],snow,np.where(wild[...,None],wildc,np.where(ash[...,None],ashc,goldc)))
rock=tone('272c3f 414b63 66738a 93a0ac c3cbca',l,5);warm=tone('30252c 4d393b 75534b 9f7659 c9a072',l,6)
hard=((mt>.36)|(sl>1.2))&(dr>1.1);col=np.where(hard[...,None],np.where((cold|wild)[...,None],rock,warm),col)
col=np.where(((z>62+(n2-.5)*36)&(mt>.2)&(cold|(z>84))&(rad>1))[...,None],tone('7f9ab8 b4c8d8 e0eaee fbfdfd',l*1.1,7),col)
vr=(rad<1)&land;col=np.where((vr&(cone>10))[...,None],tone('1d1820 33262d 513840 73504c 9a6b57',l*.95,9),col)
lv=hexc('8f2320 d8431f ff7a26 ffc14a fff0a0');lt=np.clip((.30-rad)/.30*4+(noise(88,10,2)-.5)*2.5+1,0,4);col=np.where((rad<.27)[...,None],lv[np.round(lt).astype(int)],col)
for pts in ([(462,285),(448,306),(440,330),(420,352),(415,385)],[(480,286),(500,308),(520,322),(545,352)],[(470,288),(478,312),(470,336)]):
    im=Image.new('L',(W,G));q=ImageDraw.Draw(im);q.line([(x+np.sin(y/5)*2,y) for x,y in spline(pts)],fill=255);d=edt(np.asarray(im)==0);col[d<4]=lv[0];col[d<2.6]=lv[2];col[d<1.2]=lv[4]
# Dial face
a=np.degrees(np.arctan2((yy-98)/42,(xx-614)/84));face=hexc('caa04e e4c06c f7e1a0');fc=face[1+((a//15).astype(int)%2)*0+(l>.6)*0]*1.;ring=(dr>.86);fc=np.where(((a%30)<2.4)[...,None]&(dr>.3)[...,None],hexc('7d5630')[0],fc);fc=np.where((ring|((dr>.52)&(dr<.56)))[...,None],face[2],fc);fc=np.where((np.abs(dr-.84)<.02)[...,None],hexc('7d5630')[0],fc)
sh=(a>8)&(a<24)&(dr<.8);fc=np.where(sh[...,None],fc*.6,fc);col=np.where(dial[...,None],fc,col);col=np.where(((dr>=1)&(dr<1.12))[...,None],hexc('8a6238')[0],col)
w=ocean(land,'4fa3ab 34808f 266679 1f5068 1a4059 16344c','eef6ec 93c8c4',17)
rgood=river|inlet;ice=hexc('d9eef2 a9d6e2 7fbbd0 5b9cba');q_=np.clip((noise(66,16,3)-.3)*7,0,3);w[inlet]=ice[np.round(q_).astype(int)][inlet];w[river]=ice[np.round(q_).astype(int)][river]
floe=(noise(71,16,3)>.6)&(~land)&(xx<210)&(edt(~land)>5)&(edt(~land)<46);w[floe]=hexc('eaf5f7')[0]
rd=road([(135,352),(170,318),(215,268),(240,220),(280,190)],z,col);rd=np.minimum(rd,road([(280,190),(330,215),(360,262),(365,310),(400,360),(468,372)],z,col));rd=np.minimum(rd,road([(468,372),(540,385),(600,340),(622,270),(606,215),(614,165)],z,col))
rd=clear(rd,[(276,142,56),(180,335,40),(138,322,12),(468,350,20),(570,172,26),(660,170,26)])
M.terrain(z,col,~land,w)
def at(spr,x,g,tol=5):M.put(spr,x,g,z[g,x] if land[g,x] else 0,tol)
base=land&(di>7)&(sl<1.3)&(dr>1.2)&(rad>1)
scatter(np.clip((noise(55,46,3)-.46)*9,0,.9),lambda:conifer(r,('33566a','5f8aa0','eef6f8')),26000,6,r,z,base&cold&(mt<.4),rd)
orchard=wild&base&(mt<.4)
A=('5a2f2c','a5502f','e2893a');B=('28503a','447a3f','83aa4b');C=('6b3a28','c0722e','f2b94a')
scatter(np.clip((noise(57,44,3)-.44)*8,0,1),lambda:tree(r,(A,B,C,B)[r.integers(4)],('e8432f',None)[r.integers(2)],r.integers(9,15)),34000,7,r,z,orchard,rd)
def dead():
    im,q=canvas(9,12);c=rgb('4a3638');q.line((4,11,4,3),fill=c);q.line((4,6,1,2),fill=c);q.line((4,5,7,1),fill=c);q.line((4,8,7,5),fill=c);return outline(im,'1a1318')
scatter(np.full((G,W),.06),dead,9000,9,r,z,base&ash,rd)
scatter(np.clip((noise(58,40,3)-.52)*7,0,.8),lambda:tree(r,('6d5a2c','a3893c','d9c25c')),16000,7,r,z,base&gold&(mt<.4),rd)
# Amber Orchard: one tree that outgrew the village
def giant():
    im,q=canvas(92,84);T=rgb('6a4433');D=rgb('43292a');L=rgb('a06c44')
    for x0,x1 in ((40,6),(42,22),(48,70),(50,86),(45,46)):
        for t in np.linspace(0,1,60):
            X=x0+(x1-x0)*t;Y=62+20*t-13*np.sin(t*3.1);q.ellipse((X-2.6+t,Y-2,X+2.6-t,Y+2),fill=T if t<.6 else D)
    q.polygon((36,66,40,34,53,34,57,66),fill=T);q.polygon((49,34,53,34,57,66,50,66),fill=D);q.line((40,36,38,64),fill=L,width=2);q.ellipse((43,48,49,56),fill=rgb('ffb440'));q.ellipse((44,49,47,53),fill=rgb('fff0a0'))
    a=np.asarray(im).copy();gy,gx=np.mgrid[0:84,0:92];rr_=np.random.default_rng(3)
    for cx,cy,rx,ry in sorted([(46,15,20,14),(20,27,18,13),(72,27,18,13),(33,36,17,10),(60,37,17,10),(46,29,15,11),(8,38,8,6),(84,38,8,6)],key=lambda t:t[1]):
        e=((gx-cx)/rx)**2+((gy-cy)/ry)**2+rr_.normal(0,.05,gx.shape)<1;k=((gx-cx)/rx*.7+(gy-cy)/ry)+rr_.normal(0,.13,gx.shape)
        for th,c in ((-9,'ffe07a'),(-.95,'f6b244'),(-.45,'dd7f34'),(.1,'b0532f'),(.5,'7d3830'),(.85,'4d262c')):a[e&(k>th)]=rgb(c)
    for _ in range(26):
        y=int(rr_.integers(10,42));x=int(rr_.integers(8,82))
        if a[y,x,3]:a[y:y+2,x:x+2]=rgb('ff5a3c');a[y,x]=rgb('ffc0a0')
    return outline(Image.fromarray(a))
at(giant(),276,122,40)
for x,g in ((222,138),(238,152),(316,150),(332,138),(300,160),(252,164)):at(house('b0492f','e6d3a6'),x,g,8)
# Wickhaven
for x,g in ((150,324),(166,332),(184,326),(200,338),(172,346),(190,352)):at(house('3f6fa0','dfe8ea'),x,g)
at(tower(8,30,'d9e4ea','3f6fa0',11),138,322);im,q=canvas(9,9);q.ellipse((0,0,8,8),fill=rgb('ffd873'));q.ellipse((2,2,6,6),fill=rgb('fff8d8'));M.put(np.asarray(im),138,322,z[322,138]+30,30)
M.put(ship('dbeaf2'),74,350)
# Nine Chimneys
for i,(x,g,h) in enumerate(((398,318,18),(414,336,22),(434,352,20),(520,338,22),(540,322,20),(558,342,18),(500,356,20),(384,342,16),(574,322,15))):
    at(tower(6,h,'7b4a44','3a2a30',2,1,True),x,g,10)
    if i!=6:continue
    for k in range(9):
        im,q=canvas(9,9);s=2+k*.4;q.ellipse((4-s,4-s,4+s,4+s),fill=rgb('ff9a3c' if k<2 else '6a5560' if k%2 else '8a727a'));M.put(np.asarray(im),x+k*2,g,z[g,x]+h+2+k*4,90)
for k in range(16):
    s=3+k*.55;im,q=canvas(26,26);q.ellipse((13-s,13-s,13+s,13+s),fill=rgb('4a3844'));q.ellipse((12-s,12-s,11+s,11+s),fill=rgb('6c5564'));q.ellipse((12-s,12-s,12+s*.25,12+s*.1),fill=rgb('93798a'));M.put(np.asarray(im),468+np.sin(k/2)*5+k*1.6,268,62+k*4.6,120)
# Last Meridian
gn,q=canvas(40,60);q.polygon((4,57,20,0,22,57),fill=rgb('ffe9a8'));q.polygon((20,0,36,57,22,57),fill=rgb('b98538'));q.line((20,1,22,57),fill=rgb('fffbe4'));q.ellipse((17,24,23,30),fill=rgb('fff8d8'))
at(outline(gn),614,104,30)
for i in range(22):
    t=np.radians(i*360/22+6);x=int(614+np.cos(t)*76);g=int(98+np.sin(t)*37)
    if 60<i*360/22+6<120:continue
    big=i%3==0;at(tower(7 if big else 6,(17 if big else 9)+i%4,'f2e3bd','d6453d' if i%2 else '2f8a8a',8 if big else 6,1),x,g,14)
for x,g in ((566,168),(584,176),(650,172),(668,164)):at(house('c9553a','f2e3bd'),x,g)
for x,g,c in ((34,455,'efe3c8'),(744,60,'efe3c8')):M.put(ship(c),x,g)
M.finish(200).save('dist/art/northAtlas.png',optimize=True)
