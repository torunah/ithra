// Northroad pixel tiles. Run with node tools/north-art.mjs (ImageMagick convert).
import {execFileSync} from 'node:child_process'
let w,h,a,seed=801
function begin(x,y){w=x;h=y;a=new Array(w*h).fill('')}
function save(key,scale){
  const buf=Buffer.alloc(w*h*4)
  a.forEach((v,i)=>{if(v)buf.writeUInt32BE(parseInt(v+'ff',16),4*i)})
  execFileSync('convert',['-size',w+'x'+h,'-depth','8','rgba:-','-scale',scale+'%','-strip','dist/art/'+key+'.png'],{input:buf})
}
const rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n)
function dot(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<w&&y<h)a[x+y*w]=c}
function rect(x,y,b,l,c){for(let j=0;j<l;j++)for(let i=0;i<b;i++)dot(x+i,y+j,c)}
function line(x,y,u,v,c,r=1){
  const n=Math.max(Math.abs(x-u),Math.abs(y-v),1)
  for(let i=0;i<=n;i++)rect(x+(u-x)*i/n,y+(v-y)*i/n,r,r,c)
}
function oval(x,y,b,l,c){for(let j=-l;j<=l;j++)for(let i=-b;i<=b;i++)if(i*i/b/b+j*j/l/l<=1)dot(x+i,y+j,c)}
function tri(x,y,b,l,c){for(let j=0;j<l;j++)line(x-b*j/l,y+j,x+b*j/l,y+j,c)}
const dark='17142a',gold='ffcb67',white='fff7cb'
const zones=[
 ['rime','233756 416592 64b7dc b2faff f4fff7','iceClaw floeFang frostKite blueWatch keelGiant paleHart lanternMaw','crab wolf bird helm giant stag fish'],
 ['briarwild','1b303a 275953 609553 bad65a ffd96d','sapOoze vineBoar barkBeetle rootThief thornOwl orchardKing resinWing','blob boar bug hood owl tree moth'],
 ['cinder','3a1c37 713343 c14b39 ff8544 ffe473','slagBug sootBat magmaJaw ironMask coalDrake brassWarden kilnWalker','bug bat wolf helm drake giant furnace'],
 ['zenith','392b60 715599 ba76ad feb86d fff7ae','sunSprite mirrorBird hourBeast dialSentry goldSeraph lastRegent nightHerald','star bird wolf helm angel crown owl'],
 ['court','1f1b3c 453469 7b60ac bd94ff ffb8d0','courtGuard courtWeaver starKeeper ashMoth hollowSun','helm spider crown moth sun']
]
for(const [zone,palette,names,types] of zones){
 const [ink,shade,mid,lit,glow]=palette.split(' ')
 begin(240,110)
 for(let y=0;y<110;y++)rect(0,y,240,1,[ink,shade,mid,lit,mid,shade,ink][Math.floor(y/16)])
 for(let i=0;i<80;i++)rect(rand(240),rand(44),1+rand(4),1,glow)
 oval(157,35,21,21,glow)
 if(zone==='court')oval(157,35,19,19,dark)
 for(let layer=0;layer<3;layer++){
  const c=[mid,shade,ink][layer]
  for(let x=-15;x<265;x+=8+rand(16)){
   const top=25+layer*16+rand(20)
   tri(x,top,32,55,c)
   if(zone==='rime'){tri(x,top,7,10,glow);line(x,top,x-18,top+31,lit)}
   if(zone==='briarwild'){rect(x,top-5,4,50,c);oval(x,top,16,13,c);oval(x-6,top-7,9,6,[lit,mid,shade][layer])}
   if(zone==='cinder'){line(x,top,x+7,top+22,lit);line(x+7,top+22,x,top+31,glow)}
   if(zone==='zenith'||zone==='court'){rect(x-4,top-4,9,48,c);tri(x,top-19,6,16,c);rect(x-2,top,2,7,gold)}
  }
 }
 rect(0,81,240,29,ink)
 for(let i=0;i<340;i++)rect(rand(240),81+rand(29),rand(10),1,i%12?shade:mid)
 for(const x of [0,14,223,236]){rect(x,12+rand(24),9,75,dark);tri(x+4,3,14,37,dark)}
 save(zone,400)
 names.split(' ').forEach((key,index)=>{
  const t=types.split(' ')[index],eye=zone==='cinder'?white:gold
  begin(40,40)
  const sides=fn=>[-1,1].forEach(fn)
  const face=(x,y)=>{rect(x-6,y-2,13,5,ink);sides(s=>{rect(x+s*4-1,y,3,2,eye);dot(x+s*4,y,white)})}
  const orb=(x,y,b,l)=>{oval(x,y,b,l,shade);oval(x-1,y-2,b-2,l-2,mid);oval(x-3,y-4,2,1,lit)}
  const wings=()=>sides(s=>{
    for(let i=0;i<6;i++)line(20+s*4,20+i,20+s*(18-i),4+i*4,i%2?shade:lit,2)
  })
  if(['wolf','boar','stag','drake'].includes(t)){
   if(t==='drake')wings()
   for(const x of [9,14,24,29]){line(x,23,x-2,34,ink,3);rect(x-3,33,5,2,lit)}
   line(28,21,36,13,mid,3);orb(21,22,13,8);orb(11,17,8,8)
   tri(9,4,4,10,lit);tri(15,6,3,8,mid);rect(2,18,10,5,shade);rect(2,18,3,3,ink);rect(7,15,4,2,eye)
   if(t==='boar'){oval(21,17,10,6,ink);line(7,23,2,15,white,2)}
   if(t==='stag')sides(s=>{line(13,13,14+s*10,3,gold,2);line(14+s*6,7,14+s*6,1,white)})
  }else if(['crab','bug','spider','blob','fish'].includes(t)){
   if(t==='fish'){tri(32,9,6,19,lit);line(13,14,18,4,lit);oval(18,4,3,3,eye)}
   if(!['blob','fish'].includes(t))sides(s=>{
    for(let i=0;i<4;i++){line(20,19,20+s*(17-i),9+5*i,lit,2);line(20+s*(17-i),9+5*i,20+s*18,16+5*i,shade,2)}
    if(t==='crab'){orb(20+s*14,11,5,6);rect(20+s*14,4,2,6,'')}
   })
   orb(t==='fish'?15:20,t==='blob'?26:21,12,10)
   if(t==='bug'){line(20,12,20,29,ink,2);line(20,18,25,4,glow,2)}
   if(t==='blob')oval(20,33,16,3,mid)
   face(t==='fish'?12:20,24)
  }else if(['moth','owl','bat','bird','angel'].includes(t)){
   wings()
   if(t==='moth')sides(s=>{orb(20+s*11,14,7,9);orb(20+s*9,26,6,6);oval(20+s*11,14,3,3,eye)})
   orb(20,23,6,10);orb(20,14,t==='owl'?10:7,7)
   if(t==='bat'||t==='owl')sides(s=>tri(20+s*6,2,4,10,mid))
   face(20,15)
   if(t==='bird'||t==='owl')rect(19,18,3,4,gold)
   if(t==='angel'){oval(20,4,8,3,gold);oval(20,4,6,2,'')}
  }else if(['sun','star'].includes(t)){
   for(let i=0;i<16;i++){const u=Math.PI*i/8,r=i%2?14:18;line(20,20,20+Math.cos(u)*r,20+Math.sin(u)*r,lit,2)}
   oval(20,20,12,12,glow);oval(20,20,10,10,t==='sun'?dark:mid);oval(20,20,7,3,eye);rect(19,17,3,7,ink)
  }else{
   const b=['giant','tree','furnace'].includes(t)?12:8
   sides(s=>{rect(18+s*5,27,5,9,shade);rect(17+s*5,34,7,3,lit);orb(20+s*b,23,5,7)})
   orb(20,24,b,9);rect(17,21,6,7,gold);rect(18,22,4,4,glow)
   if(t==='helm'||t==='crown'){line(33,6,33,35,gold,2);tri(34,1,4,9,glow)}
   if(t==='tree')sides(s=>{line(20,16,20+s*14,5,shade,3);oval(20+s*10,7,8,6,lit)})
   if(t==='furnace'){rect(11,4,6,18,ink);rect(24,7,6,17,ink)}
   orb(20,14,9,8);face(20,15)
   if(t==='hood')tri(20,2,11,12,ink)
   if(t==='helm'){rect(11,10,18,3,lit);rect(19,7,3,13,gold)}
   if(t==='crown'){for(const x of [12,16,20,24,28])tri(x,x===20?1:4,3,8,gold);rect(11,9,19,3,gold);rect(19,8,3,4,white)}
  }
  const pixels=a.slice()
  pixels.forEach((v,i)=>{if(v)for(const j of [i-1,i+1,i-w,i+w])if(j>=0&&j<a.length&&!pixels[j])a[j]=dark})
  save(key,400)
 })
}
begin(240,160)
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const r=Math.hypot((x-120)*.68,y-80)+Math.sin(x/11)*7+Math.sin(y/8)*6+rand(4)
 dot(x,y,r>73?'224358':r>70?'468181':r>66?'d6b778':x<65?'73999e':x<125?'50795b':x<170?'97644d':'937558')
}
for(let i=0;i<165;i++){
 const x=30+rand(180),y=32+rand(95)
 if(x<65||x>115){tri(x,y,6,9,'483e45');tri(x,y,3,4,'efcf9b')}
 else {tri(x,y,5,10,'203d39');tri(x,y,3,5,'80a253')}
}
for(const [x,y,u,v] of [[43,102,86,43],[86,43,146,109],[146,109,192,42]]){
 line(x,y,u,v,'483533',4);line(x+1,y+1,u+1,v+1,gold,2)
}
save('northAtlas',400)
