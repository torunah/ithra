# Run from the repository root with numpy, scipy and pillow installed.
import terrain as M0
from terrain import *
r=np.random.default_rng(5);M=M0.M=Map()
M.sky('1c2440 2f3a5c 54597a 8d7488 d99a7c f3c98c',3,'3a4262 59617f 8d8596','4d5b78 3a4a62 2f4050')
land=mask([[(70,150),(120,60),(250,34),(400,22),(560,34),(690,70),(735,190),(740,300),(690,400),(560,440),(420,430),(330,470),(200,440),(95,400),(60,330),(95,250)],
 [(30,440),(60,425),(75,450),(40,465)],[(705,455),(745,445),(750,475),(710,480)]],[],2,24)
lake=((xx-602)/98)**2+((yy-236)/52)**2+(noise(8,30,3)-.5)*.5<1
bay=((xx-60)/90)**2+((yy-318)/46)**2+(noise(18,30,3)-.5)*.5<1
land&=~lake&~bay
di=edt(land);nl=noise(4,60,4)
beach=blob(130,320,150,95,4)
z=np.minimum(di,7)/7*(12-9*np.clip(beach*1.3,0,1))+np.clip(di/50,0,1)*nl*16*(1-beach*.8)
rim=np.exp(-((np.sqrt(((xx-602)/98)**2+((yy-236)/52)**2)-1.28)/.16)**2)*(yy<250)*14;z+=rim*land
ridge=spline([(120,175),(200,120),(290,75),(380,70),(450,105),(500,120)]);im=Image.new('L',(W,G));ImageDraw.Draw(im).line([tuple(p) for p in ridge],fill=255);dr=edt(np.asarray(im)==0)
mt=np.exp(-(dr/34)**2)+.55*blob(690,120,46,40)+.6*blob(600,72,60,26)
rr=ridged(31,74,5);z+=mt*(14+rr*70)*np.clip(di/16,0,1)
for cx,cg,h,w in ((318,92,20,9),(352,84,22,10),(392,90,24,9),(262,104,22,10),(436,104,24,9)):
    z+=np.maximum(0,1-np.hypot((xx-cx)/w,(yy-cg)/(w*.8)))**.8*h
z*=land;z=blur(z,.7)*land
l,sl=shade(z);n2=noise(12,40,4)
grass=tone('2a4a3a 37603f 4c7a45 6b9450 93ac5d b9c274',l*.72+(n2-.5)*.7+.08,1)
gold=tone('54503a 7a6c42 a08a4e c2a75e dcc57c',l*.72+(n2-.5)*.6+.1,2)
col=np.where((noise(41,70,3)>.57)[...,None],gold,grass)
sand=tone('a5855c c7a673 dfc48b f0dca6 fbf0c8',l*.8+(n2-.5)*.4,3);col=np.where((beach+(n2-.5)*.5>.52)[...,None]|(di<3)[...,None],sand,col)
flats=tone('b9c0ba d5d9cc ebebdc fbfaee',l*.9+(n2-.5)*.4,3);fl=blob(190,372,60,24,4)+(noise(77,18,3)-.5)*.9;col=np.where((fl>.6)[...,None],flats,col)
rock=tone('232a3a 38425a 556078 7a8496 a3a9ac c9c8bd',l*1.02,5);col=np.where(((mt>.33)|(sl>1.15)&(beach<.5))[...,None],rock,col)
snow=tone('6f87a6 a3b8cc d3e0e6 f6fafa',l*1.1,6);col=np.where(((z>62+(n2-.5)*40)&(sl<4))[...,None],snow,col)
w=ocean(land,'3f9b9a 2c7f8a 1f6677 1b5266 17435a 14384f','e9f4e4 8fcac0',7)
lk=hexc('7fb5b4 4d8d9c 346f88 2a5877 234a6a');t=np.clip(edt(lake)/9+(noise(9,30,3,ys=.4)-.5)*1.5,0,4);w[lake]=lk[np.round(t).astype(int)][lake];w[lake&(edt(lake)<2)]=hexc('d8e8d8')[0]
rd=road([(150,340),(205,325),(250,280),(262,230),(300,190),(330,160)],z,col);rd2=road([(330,160),(390,176),(450,190),(500,212),(520,250),(540,300),(606,312)],z,col);rd3=road([(205,325),(262,344),(330,350),(420,330),(540,300)],z,col);rd=clear(np.minimum(np.minimum(rd,rd2),rd3),[(345,172,50),(404,166,16),(588,322,34),(640,322,34),(436,358,28),(530,240,18)])
M.terrain(z,col,~land,w)
pine=('1c3b38','2a5a45','4c8455');leaf=('2c5a3a','4b8746','86b457');leaf2=('3a5a34','6b8f44','a9bf5e')
ok=land&(di>7)&(mt<.35)&(sl<1.3)&(beach<.45)&(fl<.4)
f=noise(55,60,3);scatter(np.clip((f-.47)*9,0,1),lambda:conifer(r,pine),30000,5,r,z,ok&(yy<330),rd)
scatter(np.clip((noise(56,50,3)-.5)*9,0,1),lambda:tree(r,(leaf,leaf,leaf2)[r.integers(3)]),26000,6,r,z,ok,rd)
scatter(np.full((G,W),.03),lambda:tree(r,leaf2),20000,7,r,z,ok,rd)
scatter(np.clip(mt*1.2-.2,0,.5),lambda:conifer(r,('22384a','30505a','5a8078')),2600,6,r,z,land&(mt>.2)&(mt<.55)&(sl<1.6),rd)
def at(spr,x,g,tol=5):M.put(spr,x,g,z[g,x] if land[g,x] else 0,tol)
# Keelwick and the wrecks
for x,g in ((116,256),(134,250),(152,257),(170,250),(188,258),(126,268),(144,270),(180,271)):at(house('3f7f86' if (x//2)%2 else 'b5553f','e3d2ac'),x,g)
at(tower(7,24,'e9e0cb','c84a3c',9),104,262)
for x,g,fx in ((60,312,0),(34,338,1),(78,342,0),(52,372,1),(100,440,0)):
    w_=ship(wreck=True);at(w_[:,::-1] if fx else w_,x,g)
for x in range(60,102,7):at(outline(tower(1,4,'7a5638','7a5638',0,0)),x,323) if 0 else None
# wind harps on the spires
def harp():
    im,q=canvas(13,20);q.arc((1,1,11,27),180,360,fill=rgb('ffdf86'));q.line((1,13,1,19),fill=rgb('f0dca0'));q.line((11,13,11,19),fill=rgb('c79a55'))
    for x in (4,6,8):q.line((x,3,x,18),fill=rgb('4fe6ea'))
    return outline(im)
for x,g in ((318,92),(352,84),(392,90),(262,104),(436,104)):at(harp(),x,g,40)
for x,g in ((300,160),(316,152),(334,166),(352,158),(368,168),(384,160)):at(house('5b6fa8','cfd2cc'),x,g,8)
at(tower(7,18,'c9cbd0','5b6fa8',9),404,160,8)
# drowned city
for x,g,wd,h,k in ((545,232,8,20,0),(562,206,9,30,1),(588,196,11,44,1),(624,200,9,34,1),(642,222,8,22,0),(662,240,7,16,1),(578,240,7,13,0),(628,246,8,15,0),(530,252,7,10,0),(650,262,6,10,1)):
    M.put(tower(wd,h,'8fa3ac','54758c' if k else '8fa3ac',12 if k else 3,2,not k),x,g,0,6)
for x,g in ((556,246),(604,236),(610,256),(640,240),(584,262),(560,266),(672,256)):
    im,q=canvas(12,7);q.polygon((0,6,5,0,11,6),fill=rgb('3f6478'));q.polygon((0,6,5,0,6,6),fill=rgb('6f97a4'));M.put(outline(im),x,g,0,6)
for x,g in ((572,250),(596,250),(622,262),(548,258),(654,250)):
    im,q=canvas(3,6);q.rectangle((0,0,2,2),fill=rgb('ffd873'));q.point((1,1),fill=rgb('fffbe0'));q.line((1,3,1,5),fill=rgb('e2a65a'));M.put(outline(im),x,g,0,6)
for x,g in ((560,318),(580,322),(642,320),(660,314),(676,304)):at(house('8a6a9c','d7cdb4'),x,g)
for x,g in ((420,350),(436,358),(452,348)):at(house('b5553f'),x,g)
for x,g,c in ((34,240,'efe3c8'),(728,86,'efe3c8'),(250,488,'d9cdb8')):M.put(ship(c),x,g)
M.finish(200).save('dist/art/eastAtlas.png',optimize=True)
