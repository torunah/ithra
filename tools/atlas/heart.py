# Run from the repository root with numpy, scipy and pillow installed.
import terrain as M0
from terrain import *
r=np.random.default_rng(11);M=M0.M=Map()
M.sky('2b2550 4d3568 84496f c4646a ee9a5e ffd27a',6,'5b3f6e 8a5577 c77c78','4a4a78 3d4468 303a56')
sun=[(x,y) for y in range(H0) for x in range(20,80) if (x-48)**2+(y-40)**2<130]
for x,y in sun:
    if y<54 and (y<42 or y%3):M.img[y,x]=(255,232,150)
land=mask([[(55,150),(90,60),(200,26),(330,30),(470,18),(610,16),(715,50),(738,140),(728,250),(690,300),(600,318),(520,322),(505,360),(520,420),(470,462),(330,470),(215,452),(160,400),(80,380),(45,280)],
 [(600,392),(650,380),(672,400),(640,418),(604,412)],[(655,335),(690,330),(700,346),(668,352)]],[],4,22)
riv=spline([(168,150),(190,185),(205,225),(262,252),(300,262),(306,300),(300,330),(240,345),(190,352),(120,372),(40,392)]);im=Image.new('L',(W,G));q=ImageDraw.Draw(im)
wob=noise(99,24,2);q.line([(x+(wob[int(min(G-1,y)),int(x)]-.5)*18,y) for x,y in riv],fill=255);dv=edt(np.asarray(im)==0);river=dv<4.2
q2=Image.new('L',(W,G));ImageDraw.Draw(q2).line([tuple(p) for p in spline([(468,262),(500,292),(540,330)])],fill=255);river|=edt(np.asarray(q2)==0)<4.2
moat=((xx-384)/98)**2+((yy-251)/46)**2;river|=(moat<1.0)&(moat>.76)&(yy>205)&~((abs(xx-384)<5)&(yy>246))
fen=(blob(415,72,86,38,3)+(noise(23,50,3)-.5)*.6);pool=(fen>.5)&(noise(24,20,3)+(noise(25,46,2)-.5)*.3>.49)
land0=land.copy();river&=land;land&=~river&~pool
di=edt(land0);nl=noise(4,60,4);inner=np.minimum(edt(land),5)/5
reach=(blob(365,408,165,74,4)+(noise(31,50,3)-.5)*.5>.42)&(yy>322);grove=blob(590,186,105,62,3)+(noise(32,50,3)-.5)*.6>.42
ash=blob(650,70,86,50,3)+(noise(33,50,3)-.5)*.6>.45;downs=blob(312,150,104,44,3)+(noise(34,40,3)-.5)*.45>.45
cold=blob(170,72,130,66,3)+(noise(35,50,3)-.5)*.5>.45
z=np.minimum(di,6)/6*12+np.clip(di/50,0,1)*nl*16*(1-.7*blob(415,72,90,44,4))*(1-.8*blob(384,240,110,60,4))
rr=ridged(37,72,5);mt=np.maximum.reduce([blob(150,64,64,30),.9*blob(222,56,66,28),.7*blob(95,115,34,42),.5*blob(318,44,40,14),.45*blob(520,34,50,14)])
z+=mt*(16+rr*84)*np.clip(di/14,0,1);z*=1
mesa=noise(41,58,3)+(noise(42,14,2)-.5)*.07;st=np.where(reach,(mesa>.5)*17.+(mesa>.6)*15+(mesa>.68)*12,0)*np.clip(di/10,0,1)
keepoff=np.hypot((xx-376)/60,(yy-392)/22)<1;st[keepoff]=0
z+=st
rad=np.hypot((xx-655)/74,(yy-50)/44)+(noise(61,30,3)-.5)*.2;cone=np.clip(1-rad,0,1)**1.2*112;cone=np.where(cone>62,np.maximum(62-(cone-62)*1.1,40),cone);z+=cone*(.85+.3*rr)
flat=np.hypot((xx-640)/36,(yy-84)/12);z=np.where(flat<1,20,z)
z=np.where(moat<.78,16,z);z*=land*inner**.5;dw=edt(~(river|pool));z=np.minimum(z,1+dw*np.where(fen>.35,.45,1.15))*1.;z0=z.copy();z=np.where(reach|(moat<.9),z,blur(z,.7))*land
l,sl=shade(z);n2=noise(12,40,4)
col=tone('24453a 33603d 4e7f42 75994a a3b45a',l*.72+(n2-.5)*.7+.06,1)
sel=lambda m,c:np.where(m[...,None],c,col)
stripe=((xx*.5+yy+np.floor(xx/46)*17)%7<2.5)
gold=tone('8a6428 b98a34 dcb04a f3d070 fbe59a',l*.8+(n2-.5)*.5+stripe*-.16,2)
patch=noise(51,26,2)>.44;col=sel(downs&patch,gold);col=sel(downs&~patch,tone('4e7f42 75994a a3b45a c4c76a',l*.8+(n2-.5)*.5,3))
col=sel(cold,tone('6f8dad a0bccf cfdfe8 f2f8fa',l*.95+(n2-.5)*.6,4));col=sel(fen>.5,tone('23402f 34563a 4c6d3f 6b8449',l*.75+(n2-.5)*.7,5))
col=sel(grove,tone('352a55 4e3a70 6a4c86 83609a',l*.75+(n2-.5)*.7,6));col=sel(ash,tone('211a26 372731 523642 6d4640',l*.8+(n2-.5)*.6,7))
red=tone('6b2f2c 94452f bf6336 dc8a4a f0b06a',l*.88+(n2-.5)*.4,8);col=sel(reach,red)
hard=((mt>.32)|(sl>1.2))&~reach&(moat>.9);col=sel(hard,tone('272c3f 414b63 66738a 93a0ac c3cbca',l,5))
col=sel((z>42+(n2-.5)*34)&(mt>.2)&(xx<360),tone('7f9ab8 b4c8d8 e0eaee fbfdfd',l*1.1,7))
strata=reach&(sl>1.4);col=sel(strata,tone('5b2830 86402f a9552f c9733c',l*.9,9))
vr=(rad<1)&land;col=sel(vr&(cone>8),tone('1d1820 33262d 513840 73504c 9a6b57',l*.95,9))
lv=hexc('8f2320 d8431f ff7a26 ffc14a fff0a0');lt=np.clip((.28-rad)/.28*4+(noise(88,10,2)-.5)*2.5+1,0,4);col=sel(rad<.25,lv[np.round(lt).astype(int)])
for pts in ([(648,62),(626,74),(606,92),(604,108)],[(664,62),(690,78),(706,98)]):
    im=Image.new('L',(W,G));ImageDraw.Draw(im).line([tuple(p) for p in spline(pts)],fill=255);d=edt(np.asarray(im)==0);col[d<3.4]=lv[0];col[d<2.2]=lv[2];col[d<1.1]=lv[4]
col=sel(moat<.78,tone('9a8a72 b8a888 d0c2a0',l*.8+(n2-.5)*.6,10));col=sel((di<3)&~hard&~reach&(yy>120),tone('c7a673 e6d096',l,3))
w=ocean(land0,'3f9b9a 2c7f8a 1f6677 1b5266 17435a 14384f','e9f4e4 8fcac0',7);iw=hexc('7cc3cc 3f93ac 2c7494');ed_=edt(~land)
w[river]=iw[np.clip(np.round(ed_/1.7-.4+(noise(9,9,2)-.5)),0,2).astype(int)][river];sw=hexc('7f9a62 3f6f60 2c5558 234a52');w[pool]=sw[np.clip(np.round(ed_/2.6+(noise(9,14,2,ys=.4)-.5)*1.4),0,3).astype(int)][pool]
rd=np.full((G,W),99.)
for pts in ([(150,306),(200,302),(250,290),(290,262),(330,250)],[(384,292),(372,320),(388,345),(376,372),(376,392)],[(384,215),(362,196),(312,170),(262,150),(215,122),(188,108)],[(312,170),(370,146),(400,120),(408,92)],[(440,232),(500,232),(548,216),(584,196),(610,150),(628,118),(640,94)]):
    rd=np.minimum(rd,road(pts,z,col))
z*=land
M0.G=G
rd=clear(rd,[(384,238,104),(138,282,40),(306,148,54),(184,98,22),(584,182,20),(376,392,40)])
M.terrain(z,col,~land,w)
def at(spr,x,g,tol=6):M.put(spr,x,g,z[g,x] if land[g,x] else 0,tol)
base=land&(di>7)&(sl<1.4);pine=('1c3b38','2a5a45','4c8455');leaf=('2c5a3a','4b8746','86b457');leaf2=('3a5a34','6b8f44','a9bf5e')
grn=base&~reach&~grove&~ash&~downs&~cold&(fen<.5)&(mt<.35)
scatter(np.clip((blob(130,270,120,110,3)-.3)*2,0,.9),lambda:conifer(r,pine),34000,5,r,z,grn,rd)
scatter(np.clip((noise(56,46,3)-.47)*9,0,1),lambda:tree(r,(leaf,leaf,leaf2)[r.integers(3)]),30000,6,r,z,grn,rd)
scatter(np.full((G,W),.6),lambda:conifer(r,('33566a','5f8aa0','eef6f8')),9000,6,r,z,base&cold&(mt<.6),rd)
scatter(np.clip((noise(58,40,3)-.40)*9,0,1),lambda:tree(r,(('4a2468','8a3fa8','cf7be0'),('5a2a78','a34fc0','e59af0'),('3a2260','6c3796','a868cc'))[r.integers(3)],None,r.integers(10,15)),26000,7,r,z,base&grove,rd)
scatter(np.full((G,W),.05),lambda:tree(r,leaf2),9000,9,r,z,base&downs,rd)
def dead(c='4a3638',moss=None):
    im,q=canvas(13,16);c=rgb(c);q.line((6,15,6,4),fill=c,width=2);q.line((6,8,1,3),fill=c);q.line((6,6,11,1),fill=c);q.line((6,10,11,6),fill=c);q.line((6,4,4,0),fill=c)
    if moss:
        for x,y in ((1,3),(11,1),(11,6),(4,0),(8,5)):q.line((x,y,x,y+4),fill=rgb(moss))
    return outline(im,'14131f')
scatter(np.full((G,W),.11),lambda:dead('5a4a3c','8aa05a'),5000,8,r,z,land&(fen>.55)&(sl<1.4),rd)
scatter(np.full((G,W),.08),dead,6000,9,r,z,base&ash&(rad>1),rd);scatter(np.full((G,W),.05),lambda:dead('6a3a2c'),9000,12,r,z,base&reach,rd)
def reeds():
    im,q=canvas(7,8)
    for x,h in ((1,3),(3,0),(5,2)):q.line((x,h,x,7),fill=rgb('8fa34e'));q.point((x,h),fill=rgb('b5713c'))
    return outline(im)
for g,x in r.integers((40,340),(110,490),(500,2)):
    if pool[g,x] and ed_[g,x]<3.5 and r.random()<.35:M.put(reeds(),x,g,0,6)
def orb(c,s=5):
    im,q=canvas(s,s);q.ellipse((0,0,s-1,s-1),fill=rgb(c));q.point((s//2,s//2),fill=rgb('ffffff'));return np.asarray(im)
for x,g in ((370,72),(398,58),(450,66),(470,84),(356,92)):M.put(orb('9dffb0'),x,g,12,60)
# Ruined arch for fen and reach
def arch(c,h=20,w=24):
    im,q=canvas(w,h);A=rgb(c);D=tuple(int(v*.62) for v in A[:3])+(255,);L=tuple(min(255,int(v*1.2)) for v in A[:3])+(255,)
    q.rectangle((0,4,w-1,h-1),fill=A);q.rectangle((0,2,w-5,4),fill=L);q.ellipse((6,8,w-7,h+10),fill=(0,0,0,0));q.rectangle((w-4,4,w-1,h-1),fill=D);q.rectangle((5,h//2+3,6,h-1),fill=D);q.line((3,9,5,9),fill=D);q.line((w-9,6,w-6,6),fill=D)
    return outline(im)
at(arch('8b9a86',18,22),440,60);at(arch('c8a27c',24,30),452,366);at(arch('c8a27c',16,18),300,398)
# Ironjaw gate
def gate():
    im,q=canvas(46,38);A=rgb('8b93a5');D=rgb('4e566c');L=rgb('c3cad6')
    q.polygon((8,37,8,12,23,2,38,12,38,37),fill=A);q.polygon((23,2,38,12,38,37,30,37,30,12),fill=D);q.line((8,12,23,2),fill=L);q.line((23,2,38,12),fill=L)
    q.pieslice((14,12,32,34),180,360,fill=rgb('1a1424'));q.rectangle((14,23,32,37),fill=rgb('1a1424'));q.pieslice((17,16,29,34),180,360,fill=rgb('e2702a'));q.rectangle((17,25,29,37),fill=rgb('e2702a'));q.rectangle((20,24,26,37),fill=rgb('ffc85a'))
    for x in (0,37):
        q.rectangle((x+1,20,x+7,37),fill=A);q.rectangle((x+5,20,x+7,37),fill=D);q.ellipse((x+1,12,x+7,20),fill=L);q.point([(x+3,16),(x+5,16)],fill=rgb('ff9a3c'));q.line((x+4,24,x+4,37),fill=L)
    return outline(im)
at(gate(),184,94,60)
# Amber Downs
def mill():
    im,q=canvas(34,40);q.polygon((11,39,13,17,21,17,23,39),fill=rgb('efe0bd'));q.polygon((18,17,21,17,23,39,18,39),fill=rgb('b59f7c'));q.polygon((11,17,17,10,23,17),fill=rgb('b5553f'));q.rectangle((15,32,18,39),fill=rgb('5c3a2a'))
    for a in (20,110,200,290):
        t=np.radians(a);X,Y=17+np.cos(t)*15,16+np.sin(t)*15;nx,ny=-np.sin(t)*4,np.cos(t)*4;q.polygon((17+np.cos(t)*4,16+np.sin(t)*4,X,Y,X+nx,Y+ny,17+np.cos(t)*4+nx,16+np.sin(t)*4+ny),fill=rgb('f7ecd0'));q.line((17,16,X,Y),fill=rgb('6b412f'))
    q.ellipse((15,14,19,18),fill=rgb('d9982f'));return outline(im)
at(mill(),300,132,40)
for x,g in ((266,134),(250,144),(334,136),(350,144),(236,158),(364,156)):at(house('b5553f','efe0bd'),x,g)
# Highmere
def keepart():
    im,q=canvas(1,1);return im
wl=lambda n:outline(_wall(n))
def _wall(n):
    im,q=canvas(n,13);q.rectangle((0,3,n-1,12),fill=rgb('cfc3a6'));q.rectangle((0,9,n-1,12),fill=rgb('a39478'))
    for x in range(0,n,4):q.rectangle((x,0,x+1,3),fill=rgb('e8dfc6'))
    for x in range(2,n,7):q.line((x,6,x+2,6),fill=rgb('a39478'))
    return im
for i in range(16):
    t=np.radians(i*360/16+11);x=int(384+np.cos(t)*80);g=int(249+np.sin(t)*33);at(tower(7,12,'d9ceb0','5b78a8',7,1),x,g,14)
for i in range(16):
    t=np.radians(i*360/16);x=int(384+np.cos(t)*78);g=int(249+np.sin(t)*32)
    at(outline(_wall(int(max(10,abs(np.sin(t))*32)))),x,g-1,14)
for x,g in ((330,238),(346,230),(344,250),(362,256),(406,256),(424,250),(424,230),(440,240),(374,264),(394,264),(330,250),(436,254)):at(house('c4513a','ece0c2'),x,g,10)
def castle():
    im,q=canvas(64,52);A=rgb('efe6cf');D=rgb('a99c84');R=rgb('4a6fa8');RD=rgb('2f4a7a')
    for x,w_,top,b in ((8,9,26,50),(46,9,26,50),(17,10,18,50),(37,10,18,50),(26,12,11,50)):
        q.rectangle((x,top,x+w_,b),fill=A);q.rectangle((x+int(w_*.62),top,x+w_,b),fill=D);q.polygon((x-1,top,x+w_/2,top-11,x+w_+1,top),fill=R);q.polygon((x+w_/2,top-11,x+w_+1,top,x+w_/2+1,top),fill=RD);q.rectangle((x+w_//2,top+5,x+w_//2+1,top+8),fill=rgb('ffd873'))
    q.rectangle((8,38,55,51),fill=A);q.rectangle((44,38,55,51),fill=D)
    for x in range(8,56,5):q.rectangle((x,36,x+2,38),fill=A)
    q.pieslice((26,38,38,58),180,360,fill=rgb('4a3028'));q.rectangle((29,45,35,51),fill=rgb('ffc85a'));return outline(im)
at(castle(),384,252,40)
# Hearthwick
for x,g in ((96,270),(112,262),(130,272),(148,262),(166,270),(184,264),(108,282),(174,284)):at(house('b5553f' if x%4 else 'c9803a','e3d2ac'),x,g)
at(tower(9,18,'e9e0cb','b5553f',14),130,258,8)
# Kilnrest
for x,g in ((346,388),(362,380),(394,380),(410,388)):at(house('2f8a8a','f4e2c0'),x,g)
# Starfall crystals
def crystal(h):
    im,q=canvas(22,h);c=11
    for dx,k,w_ in ((-7,.55,4),(6,.62,4),(0,1,6)):
        t=h-h*k;q.polygon((c+dx-w_/2,t+5,c+dx,t,c+dx+w_/2,t+5,c+dx+w_/2,h-1,c+dx-w_/2,h-1),fill=rgb('b77cf5'));q.polygon((c+dx-w_/2,t+5,c+dx,t,c+dx,h-1,c+dx-w_/2,h-1),fill=rgb('ecd2ff'))
    return outline(im,'2a1748')
at(crystal(40),584,166,60)
for x,g,h in ((560,172,20),(612,176,22),(640,196,18),(530,204,18),(664,214,16)):at(crystal(h),x,g,30)
at(arch('b7a8d0',18,22),566,184,10);at(arch('b7a8d0',16,18),604,186,10)
# Cinderwatch
for x,h,g in ((612,20,82),(626,28,78),(640,38,76),(654,28,78),(668,20,82)):at(tower(9,h,'4d4252','2a2230',9,2),x,g,60)
at(outline(_wall(1).resize((1,1))),640,84) if 0 else None
im,q=canvas(62,14);q.rectangle((0,3,61,13),fill=rgb('4d4252'));q.rectangle((40,3,61,13),fill=rgb('352b3a'))
for x in range(0,62,5):q.rectangle((x,0,x+2,3),fill=rgb('5f5264'))
q.pieslice((25,5,36,20),180,360,fill=rgb('ff8a2c'));at(outline(im),640,88,60)
for k in range(13):
    s=4+k*.7;im,q=canvas(30,30);q.ellipse((15-s,15-s,15+s,15+s),fill=rgb('4a3844'));q.ellipse((14-s,14-s,13+s,13+s),fill=rgb('6c5564'));q.ellipse((14-s,14-s,14+s*.25,14+s*.1),fill=rgb('93798a'));M.put(np.asarray(im),658+k*3.4,50,40+k*3.4,120)
# Sea
at(tower(7,24,'e9e0cb','c84a3c',9),636,392);at(arch('a9a48e',14,18),618,398)
for x,g,c in ((560,368,'efe3c8'),(585,452,'d9cdb8'),(30,440,'efe3c8'),(742,330,'efe3c8')):M.put(ship(c),x,g)
M.finish(220).save('dist/art/heartAtlas.png',optimize=True)
