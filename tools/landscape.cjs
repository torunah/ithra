// Optional source for the original backdrop. The game uses the included PNG.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
let seed=45390
const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const canvas=createCanvas(1920,560),c=canvas.getContext('2d')
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function disc(x,y,s,color){c.beginPath();c.arc(x,y,s,0,Math.PI*2);c.fillStyle=color;c.fill()}
function poly(pts,color){c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));c.fillStyle=color;c.fill()}
function glow(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'#ffb14200');disc(x,y,r,g)}
const g=c.createLinearGradient(0,0,0,380)
;['#13243c','#395574','#967891','#f8ab75','#ffdd93'].forEach((col,i)=>g.addColorStop(i/4,col))
box(0,0,1920,560,g)
for(let i=0;i<640;i++)disc(1920*r(),205*r(),.3+r()*1.3,'#ffefd693')
glow(1170,227,320,'#ffc075b0');glow(1170,227,140,'#ffdf8a99');disc(1170,227,55,'#fff2bc')
for(let j=0;j<93;j++){
 const x=r()*1920,y=r()*247+10
 for(let k=0;k<32;k++){
 const dx=r()*175,dy=r()*20*Math.sin(dx/175*Math.PI)
 box(x+dx,y-dy,30+r()*40,1+r()*4,y<125?'#8394a31f':'#ffc49036')
 }}
function ridge(pts,col,jitter=2,bottom=411){
 let v=0
 for(let i=1;i<pts.length;i++){
 const [a,b]=pts[i-1],[x,y]=pts[i]
 for(let j=a;j<x;j++){
 v=v*.95+jitter*(r()-.5)
 let h=b+(y-b)*(j-a)/(x-a)+v
 box(j,h,1,bottom-h,col)
 }}}
ridge([[0,145],[525,195],[707,97],[780,176],[827,137],[964,254],[1035,205],[1120,281],[1204,316],[1374,159],[1453,215],[1543,117],[1630,180],[1731,84],[1920,186]],'#76647c',4.6)
ridge([[0,161],[578,127],[671,228],[824,179],[947,298],[1002,262],[1128,354],[1321,247],[1409,310],[1575,195],[1648,258],[1773,142],[1920,246]],'#4d4e69',3)
function pine(x,y,h,col){
 box(x-h*.014,y-h,.028*h,h,col)
 for(let t=0;t<h*.96;t+=1.2+r()*h*.033){
 const w=(h*.012+t*.22)*(.46+r()*.54)
 for(let d of [-1,1]){
 const z=w*(.6+r()*.55)
 poly([[x,y-h+t-h*.051],[x+d*z,y-h+t+z*.43],[x+d*z*.54,y-h+t+z*.28],[x+d*z*.87,y-h+t+z*.55],[x,y-h+t+h*.09]],col)
 }}}
function tower(x,y,w,roof,flag){
 const base='#1b263b',side='#805766',light='#eba35a'
 box(x,y,w,355-y,base);box(x,y,w*.2,355-y,side)
 box(x-3,y,w+6,5,'#17263b')
 poly([[x-8,y],[x+w*.21,y-roof*.34],[x+w*.48,y-roof],[x+w*.74,y-roof*.34],[x+w+8,y]],'#172238')
 poly([[x-8,y],[x+w*.21,y-roof*.34],[x+w*.48,y-roof],[x+w*.18,y]],'#945967')
 for(let j=y+10;j<320;j+=22)for(let k=x+6;k<x+w-4;k+=9){
 let color=r()<.5?light:'#0f1b2f'
 box(k,j,3,7,color);disc(k+1.5,j,1.5,color)
 if(color===light)glow(k+1,j+4,10,'#ffc74b75')
 }
 if(flag){
 let a=x+w*.48,b=y-roof
 box(a,b-29,2,34,'#1c2231')
 poly([[a+2,b-27],[a+22,b-24],[a+44,b-28],[a+34,b-20],[a+46,b-15],[a+24,b-9],[a+2,b-13]],'#9c3840')
 }
}
tower(1489,198,28,58,false);tower(1416,184,22,44,false)
tower(1440,136,39,68,true);tower(1467,175,27,64,false);tower(1395,234,25,48,false)
tower(1511,219,35,57,true)
box(1402,249,172,78,'#202f43')
for(let x=1412;x<1566;x+=14){box(x,241,8,9,'#202f43');box(x,262,3,11,'#ffd880')}
tower(1434,236,36,48,false);tower(1358,265,24,44,false)
ridge([[0,218],[620,220],[805,298],[991,332],[1072,386],[1230,359],[1302,309],[1385,298],[1496,277],[1585,291],[1722,223],[1920,189]],'#28374a',4)
for(let i=0;i<950;i++){
 let x=r()*1920,y=388-Math.abs(x-1100)*.20+Math.sin(x/47)*17
 pine(x,y,(r()*.6+.22)*Math.abs(x-1100)*.22+7,'#223449')
}
const water=c.createLinearGradient(0,375,0,560);water.addColorStop(0,'#9b7480');water.addColorStop(.38,'#555976');water.addColorStop(1,'#1c3e52')
box(0,374,1920,200,water)
for(let i=0;i<7200;i++){
 let y=r()*190,x=r()*1920
 box(x,y+375,4+r()*38,1+r()*2,Math.abs(1160-x)<(65+y*.86)*r()?'#ffc0789e':'#ffb38417')
}
for(let i=0;i<5;i++){
 let x=1183+i*97,y=351-i*5
 box(x,y,99,16,'#18273a');box(x,y-3,99,3,'#ac7556')
 for(let j=0;j<98;j++){
 const v=Math.abs(j-49)
 box(x+j,y+15,1,v>37?49:38-Math.sqrt(38*38-v*v),'#18273a')
 }
 box(x,y-6,9,65,'#192637');box(x+1,y-22,3,16,'#1c2335')
 glow(x+3,y-24,28,'#ffb44cb3');box(x,y-29,6,9,'#fff4ac')
}
for(let d of [-1,1]){
 if(d===-1){for(let j=0;j<275;j++){let y=362+Math.sin(j*.023)*17+r()*5;box(917+j,y,2,420-y,"#162a37");if(r()<.1)pine(917+j,y,10+r()*25,"#162a37")}}
 let m=d===1?1380:1000
 for(let i=0;i<1020;i++){
 let x=m+d*i,y=440-i*.23+Math.sin(i*.021)*11
 box(x,y,2,6+i*.24,'#162a37')
 if(r()<.37)pine(x,y+8,(r()+.4)*(8+i*.27),'#162a37')
 }
 for(let i=0;i<1020;i++){
 let x=(d===1?1435:980)+d*i,y=543-145*Math.sin(Math.min(1,i/630)*1.6)+Math.cos(i/73)*10
 box(x,y,2,590-y,'#0c1a26')
 if(r()<.3)pine(x,y+6,(r()+.17)*(8+i*.32),'#0c1a26')
 }
}
for(let [x,h] of [[748,380],[840,228],[694,475],[1670,296],[1838,491],[1890,597]])pine(x,552,h,'#091620')
for(let i=0;i<115;i++){
 let x=r()*1920,y=280+270*r()
 if(x>950&&x<1540)continue
 glow(x,y,r()*7+3,'#efaa3355');disc(x,y,r()*2,'#ffd678')
}
for(let i=0;i<11;i++){
 const x=880+r()*440,y=78+r()*110,w=3+r()*7
 poly([[x-w,y],[x-w*.3,y+1],[x,y+3],[x+w*.5,y-1],[x+w,y-2],[x,y+6]],'#192840')
}
for(let i=0;i<235000;i++)box(1920*r(),560*r(),1,1,r()<.5?'#ffebb410':'#061b4013')
fs.writeFileSync('dist/art/vale.png',canvas.toBuffer('image/png'))
