const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
let canvas,c,seed=2206,R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function size(w,h=w){canvas=createCanvas(w,h);c=canvas.getContext('2d');c.imageSmoothingEnabled=false}
function save(k){fs.writeFileSync('dist/art/'+k+'.png',canvas.toBuffer('image/png'))}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
function dot(x,y,col){rect(x,y,1,1,col)}
function line(x,y,X,Y,col,w=1){
 const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1)
 for(let i=0;i<=n;i++)rect(x+(X-x)*i/n,y+(Y-y)*i/n,w,w,col)
}
function disk(x,y,r,col){
 for(let i=-r;i<=r;i++){
 const w=Math.round(Math.sqrt(r*r-i*i));rect(x-w,y+i,2*w+1,1,col)}
}
// Fixed-resolution pixel scenery. Draw in order from sky to foreground.
const scenes={
  downs:'5285b0 ffd78a fff4ad ad7864 84604d 523338 312639 c88637 7e4c30 ffdf6b',
  pass:'572f61 ff9454 fff3ac b7523a 843335 512539 281b2d a24732 6e3030 ffaf4b',
  fen:'173754 69d896 d0ffc7 398482 295862 103947 0f212f 276864 163f4b 95f783',
  grove:'241552 e692f7 ddffff 8852b3 543684 302761 151433 684596 302356 6bfff9',
  keep:'2b1933 ff5228 ffda65 972032 622339 331b32 171427 603047 361e34 ff772f'
}
for(const [id,p] of Object.entries(scenes)){
 size(208,104)
 const [sky,haze,sun,far,mid,near,ink,ground,shade,light]=p.split(' ').map(v=>'#'+v)
 const g=c.createLinearGradient(0,0,0,61)
 g.addColorStop(0,sky);g.addColorStop(1,haze)
 rect(0,0,208,104,g)
 for(let i=0;i<90;i++)rect(208*R(),56*R(),R()*29,1+R()*3,R()<.6?haze+'32':sky+'25')
 const sx=id==='downs'?57:id==='fen'?136:104
 for(let r=34;r>10;r-=5)disk(sx,33,r,sun+'13')
 disk(sx,33,11,sun)
 if(id==='grove')disk(sx+4,29,9,'#b576da')
 for(let j=0;j<2;j++){
   let noise=0
   for(let x=0;x<208;x++){
     noise=.91*noise+R()*3-1.5
     const y=49+10*j+Math.sin(x*.07+j*4)*6+noise-(id==='pass'?Math.abs(x-104)*.3:0)
     rect(x,y,1,80,j?mid:far)
   }
 }
 function pine(x,y,h,col){
  rect(x,y-h,2,h,col)
  for(let i=0;i<h;i++){const w=(i%8*.45+i*.12)*(.6+R()*.4);rect(x-w,y-h+i,2*w+1,1,col)}
 }
 function tree(x,y,h,col,leaves){
   const tilt=x<100?1:-1
   line(x,y,x-tilt*4,y-h*.45,col,5)
   line(x-tilt*4,y-h*.45,x+tilt*6,y-h,col,4)
   for(let i=0;i<6;i++){
     const a=x+R()*48-20,b=y-h+R()*18-8
     line(x,y-h*.45,a,b,col,2)
     for(let j=0;j<10;j++)disk(a+R()*12-5,b+R()*7,Math.floor(R()*7)+2,leaves)
     if(id==='fen')for(let j=0;j<8;j++)rect(a+R()*13-5,b,1,R()*28,leaves)
   }
 }
 if(id==='downs'){
   for(let j=0;j<5;j++)tree(23+j*50,70,23+R()*8,near,mid)
   for(const [x,y] of [[104,37],[173,46]]){
    rect(x-6,y,13,28,'#ebac69');rect(x+2,y,6,28,'#a45239')
    for(let i=0;i<11;i++)rect(x-i,y-10+i,2*i+1,1,'#82363b')
    rect(x-2,y+10,3,5,near)
    for(const t of [-1,1])for(const u of [-1,1]){
     line(x,y,x+t*14,y+u*14,near)
     line(x+t*5,y+u*5,x+t*13,y+u*13,'#fff0bd',3)
    }
    disk(x,y,2,near)
   }
 }
 if(id==='pass'){
   for(const t of [0,155]){
    for(let x=t;x<t+55;x+=4){
     const y=47+R()*12
     rect(x,y,4,36,near);line(x,y,x+2,y-7,near,2);rect(x,y,1,30,far)
    }
    rect(t,57,55,3,ink)
    const x=t+25
    rect(x,18,2,42,ink);rect(x-6,21,15,20,'#b31524')
    for(let i=0;i<5;i++)rect(x-6+i,41+i,15-2*i,1,'#b31524')
    line(x-4,24,x+4,34,light,2);line(x+4,24,x-4,34,light,2)
   }
 }
 if(id==='grove'||id==='fen'){
   for(const x of [2,35,162,200])tree(x,65,41+R()*20,near,mid)
   if(id==='grove'){
     for(const x of [34,94,114,169]){
       rect(x-3,33,7,32,near);rect(x-3,34,2,30,far)
       for(let j=0;j<3;j++)rect(x-6+j,31+j*2,13-j*2,2,near)
       rect(x-4,59,9,6,near);rect(x,39,1,9,light)
     }
     for(let i=-12;i<=12;i++)rect(104+i,21+i*i/13,1,5,near)
   }
 }
 if(id==='keep'){
  rect(0,49,208,20,near)
  for(let i=0;i<208;i+=6)rect(i,46,3,5,near)
  for(const [x,y,w] of [[16,23,11],[46,38,10],[85,32,6],[104,15,8],[123,32,6],[163,27,9],[193,18,13]]){
   rect(x-w,y,2*w,65,near);rect(x,y,w,65,ink)
   for(let i=-w-2;i<=w+2;i++)rect(x+i,y-2*(w+2-Math.abs(i)),1,2*(w+2-Math.abs(i))+2,ink)
   for(let j=y+5;j<60;j+=10)for(let k=-1;k<=1;k++)rect(x+4*k,j,1,4,light)
  }
 }
 for(let x=0;x<208;x+=4)if(x<50||x>158)pine(x,68,8+R()*27,near)
 rect(0,65,208,39,ground)
 for(let i=0;i<550;i++)rect(R()*208,65+R()*39,1+R()*8,1,R()<.75?shade:light+'88')
 for(const x of [0,205]){
  if(['grove','fen'].includes(id))tree(x,80,74,ink,near)
  else pine(x,79,63,ink)
 }
 for(let x=0;x<208;x++){
  const y=95-14*Math.pow((x-104)/104,2)+R()*4
  rect(x,y,1,30,ink)
  if(R()<.5)line(x,y+3,x+R()*6-3,y-R()*8,ink)
  if(R()<.18)rect(x,y-R()*7,2,2,light)
 }
 if(['keep','grove','fen'].includes(id))for(let i=0;i<54;i++){
  const x=R()*208,y=R()*84;disk(x,y,2,light+'28');dot(x,y,light)
 }
 save(id)
}
// Enemy sprite layers share a silhouette palette with the three adventurers.
const colors={x:'110f20',k:'252036',d:'49263a',b:'7e4134',f:'c77345',o:'ffac56',y:'ffdf78',w:'fff7cb',
  u:'42506d',g:'778eae',a:'bdd9d9',s:'f9fcff',r:'a02039',e:'ee4039',t:'ff7850',n:'143e3f',m:'287655',
  l:'67b644',j:'bfea61',v:'3e2364',h:'6949b5',p:'b981ff',z:'ffc0f9',c:'57f7ff',q:'298cd1'}
function ink(x,y,raw){
 raw.split('/').forEach((row,v)=>[...row].forEach((a,u)=>{if(colors[a])dot(x+u,y+v,'#'+colors[a])}))
}
const heads={
 bandit:'    xxxxxxxx/  xxrreeeerrxx/ xreeeterrrrrdx/xreetrrrrxxxxxxx/xrrrrxxxxffffbxx/xddxxkkxyxkxyxkx/ xkkbfffoofffbx/ xrrreeeerrrrrx/  xreeerrrrrdx/   xdddddddxx',
 kobold:'        xx/       xoyx/       xywx/        xx/       xwwx/       xyox/    xxxxyoxxxx/xx xfooyyyyofx xx/xffxofffffffbxxfx/ xbxfyxxfbxxfbfx/  xxbbexffexbbx/ xfffbbfffbbbx/xxxbbbooffbbx/xkkffbbfbwwx/ xxxxwwxxxx',
 raider:'       xrrxx/      xreerxx/     xretexxxx/    xxllllllmmxx/x  xljjjlllmmlmx  x/xlxlljjllllmmmlmxlx/ xmlmmxxlllmxxmmmx/  xmmkyexmxeykmmx/  xwlllmjjlmlmlwx/  xwajllmmlllmawx/  xmwwxxxxxxxwwmx/   xmllmmmmmllmx/    xxxxxxxxxxx',
 shaman:' x              x/xax   xxxxxx   xax/xawxxxagwwgaxxxwax/ xawwaawwaaaawwax/  xagwwwaawwaagx/  xgwxkkawkkxagx/   xgxxxggxxxgx/   xwxcyxxcyxwx/   xmlmllllmmmx/   xwlmmllmmwax/    xawxxxxwax/     xmllllmx/     xxxxxxxx',
 troll:'      xx    x/     xetx xxex/  x  xetexetx/  xexxeeteeexx/   xrrrereeex/xxxgccqqqqggxxx/xgqqxggqqqqggqqx/ xxquxxqqqxxuqgx/  xgqeyxqxyeqqx/ xwgggqcqgggggwx/ xwagqcqqggggawx/  xawqggxxxgawx/   xgwwqqqgwwx/    xgqqqgggx/     xxxxxxx',
 witch:'          xxxxxx/         xplhhvx/        xhvhxxx/      xxphhhvx/     xphhhhvvx/    xphvvhvvvxx/   xyljjjjllmmx/ xxpphhhhhvvhvvxx/xhhvvvkkxxxxvvvhhx/ xxxxxjjxkjjxxxxxx/   xmlxxkkxxlmx/   xjlmkxkkmlmx/  xllmmjjjmmllx/  xmxxlmmmlxxmx/  xx xxxxxxx xx',
 stalker:'    xxxxxxxxx/  xxhpppphhhxx/ xhpzzphhhhhhvx/xhphhvvvvvvvhhx/xxvvkkkkkkkkvvxx/xaaxpkccxxcckpax/ xxzgxxxxgxxzxx/  xpzvvvvvvvpx/  xhpzhvvhhphx/ xhhpzhhhhhpphx/xhhphxxxxxxxvhhx',
 spellblade:'     xxxxxxx/   xxywwyyyyoxx/  xywyyoooyyyoox/ xyyoyyocoyyyoox/xyyoyooocoooyyox/xyopppzoqzpppyyx/xozpccxpppxccpyx/xxppzzzppzzzppyxx/ xypzzzzzzzzpyxx/ xyoppzzzzzppyx/xyyoxppppppxyyox/xyox xxxxxxxxyox',
 knight:' x             x/xgx   xxxxxx  xgx/xgaxxxguuuugxxagx/ xaggggguuugggax/  xuuuaaggauuux/  xgaggauuggugx/  xgguuuuuuuugx/  xaxkkkggkkkax/  xgxerrxxreexx/  xxwaxawwwawx/   xawwxaxwwax/   xggxxxxgggx/    xawawawax/     xxxxxxx',
 lich:'  x     x     x/  xyx  xyx  xyx/  xoyxxowoxxyox/   xyoyeeeyoyx/   xyooeyeooyx/  xrryyoooyyrrx/ xrewwwwwaawarrx/xrrwakkkwwkkkagrx/xrrawxeyxxyeaggrx/xrrxwaaaaxaaagxrx/xrdxgaaxxxaagxxdx/xdxxxaawawaaaxxdx/xx  xxxxxxxx   xx'
}
const mail=[
 '     xxxxxxxxx/  xxxABBBCCCCCxxx/ xAAAABByyBBBAABBx/xABBBBByoBBCBBBCCx/xBCCCCBCooBCCCCCkx/ xxkkxAABoyBBxxkxx/ xgugxBBBCooCxugux/ xgugxdddddddxugux/ xffxboxxyyxxxbffx/ xbbxABBCooCCxxbbx/  xxxBBCCxxCCBxxx/    xuggx  xggux/    xugux  xugux/   xbbbdx  xdbbbx/  xbbdddx  xdddbbx/  xxxxxxx  xxxxxxx',
 ' x  xxxxxxxx  x/xaxxyyBBCBByxxax/xgaayyABBCyygaax/xuuggooABooguugx/xxguxBAyoBBxugxx/xlllxxBByoBxxlllx/xlmmxBBCCyCCxmlmx/xyggxbbbyybbxggyx/xgggxkouggokxgggx/xllmxCCByyBCxmllx/xmmxxABBCBBCxxmmx/ xx xBBCxxCBx xx/   xggux  xuggx/   xugux  xugux/  xbbbbx  xbbbbx/ xbddddx  xddddbx/ xxxxxxx  xxxxxxx',
 '    xxxxxxxxx/  xxABByyyBBBx/ xAABByowoyBBAxx/xABBCBBoyoBBCBBBx/xBBCxABCyBBCxBCCx/xCCxxBBBBBBCxxCCx/xBBxxooyyyoboxBBx/xCCxBByowoyBCxCCx/xyoxBBByoyBCCxyox/xggxABBByBBCCxggx/ xxABBCByBCBCCxx/  xBBCBCyCCBCCx/ xABBCBCyCCBBCCx/ xBCBBCCyCCBBCCx/xooooooyyyoooooox/xxkxxkxxxxxxkxxkx'
]
const fighters={
 bandit:[0,'ter','knife'],kobold:[0,'fbd','pick'],raider:[1,'ter','axe'],shaman:[2,'jmn','storm'],
 troll:[1,'ofy','spear'],witch:[2,'phv','hex'],stalker:[0,'phv','bow'],spellblade:[0,'cqu','sword'],
 knight:[1,'agu','blade'],lich:[2,'erd','pyre']
}
const weapons={
 knife:'x/xsx/xasx/ xasx/ xgax/  xgax/  xgax/  xugxx/ xxxoyx/ xoyox/  xxfx/   xbx/    xx',
 pick:'     xxxx/  xxxsaagxxx/ xsaaggggugx/xaguxxbxxxxx/xux  xfx/xx   xfx/     xfx/     xbx/     xbx/     xbx/     xbx/     xxx',
 axe:'    x   xx/  xxax xax/ xsagxxagx/xagguyyugx/xaguxbxxux/xggxxfx xx/xux xfx/xx  xfx/    xbx/    xbx/    xbx/    xbx/    xbx/    xxx',
 spear:'   x/  xax/ xsagx/ xsagx/xssagux/ xuaux/  xyx/  xbx/  xfx/  xfx/  xfx/  xbx/  xbx/  xbx/  xbx/  xbx/  xbx/  xbx/  xbx/  xbx/  xbx/  xbx/  xxx',
 bow:'     xx/    xyx/   xyox/  xyoxx/ xyox x/xyo x x/xyx   x/xox   x/xxxxxxxxxx/xox   x/xyx   x/ xyox x/  xyoxx/   xyox/    xyx/     xx',
 sword:'  x/ xcx/xscqx/xscqx/xscqx/xscqx/xscqx/xscqx/xcqqx/xqqhx/xxqhxx/xoycyox/ xxoxx/  xbx/  xbx/  xyx/  xxx',
 blade:'  xx/ xgax/xuaggx/xugagx/xugugx/xurugx/xugugx/xurugx/xugugx/xurugx/xxugxx/xgggggx/ xueux/  xbx/  xbx/  xbx/  xxx'
}
for(const [id,[body,trim,weapon]] of Object.entries(fighters)){
 const head=heads[id],h=head.split('/').length
 size(31,h+16)
 const tint=raw=>raw.replace(/[ABC]/g,ch=>trim['ABC'.indexOf(ch)])
 let armour=tint(mail[body])
 if(id==='knight')armour=armour.replaceAll('l','g').replaceAll('m','u')
 if(id==='troll')armour=armour.replaceAll('l','q').replaceAll('m','g')
 ink(10,h-1,armour)
 ink(10,0,head)
 if(['stalker','spellblade'].includes(id)){
   ink(5,3,'xx/xpxx/ xzzpx/  xzppx/   xxxx')
   ink(24,3,'    xx/  xxpx/ xppzx/xppzx/xxxx')
 }
 // A bent arm joins the shoulder and the weapon grip.
 ink(6,h+4,'     xxx/   xxggux/ xxgggux/ xgguux/  xxxx')
 if(['storm','hex','pyre'].includes(weapon)){
  const glow={storm:'scq',hex:'wjl',pyre:'wye'}[weapon]
  ink(1,1,'   x/ x xAx x/xBxAAAxBx/xBxABCxBx/xBCABCBCx/ xBCBCCx/  xyyyx/   xox/   xfx/   xfx/   xbx/   xbx/   xbx/   xox/   xbx/   xbx/   xbx/   xbx/   xbx/   xbx/   xbx/   xbx/   xbx/   xbx/   xxx'.replace(/[ABC]/g,ch=>glow['ABC'.indexOf(ch)]))
 }else{
   const w=weapons[weapon],y=h+8-({knife:9,pick:11,axe:13,spear:15,bow:8,sword:13,blade:13}[weapon])
   ink(weapon==='pick'?0:2,y,w)

 }
 const grip=({pick:6,axe:7,knife:6,spear:5,bow:3,sword:4,blade:4})[weapon]||4
 ink(grip-2,h+6,' xxx/xagguux/xgguux/ xux/  x')
 if(['axe','pick','storm','hex','pyre'].includes(weapon))ink(grip-1,h+10,'xbx/xox/ x')
 save(id)
}
const materials={
 cloth:'   xxxxx/  xwwwwax/ xwwaagaax/xwaagwwwax/xagwwaaagx/ xaaagggx/  xgggux/   xxx',
 ore:'    xxx/  xxywyx/ xywyyoxx/xyooofywyx/xfbyyoyyox/xbyyyyofx/ xfoofbx/  xxxxx',
 scrap:'     xxx/    xagx/  xxauxxx/ xaggxagx/xauguagx/xuuagux/ xxgux/  xxx',
 rune:'   xxx/  xgagx/ xggccux/xagcgguux/xgggccuux/xgggcugux/ xugcuux/  xxxxx',
 reed:'       xx/      xyx/     xofxx/    xofxyx/   xofxyx/  xofxox/ xofxox/xofxox/ x x',
 moss:'      xx/  xx xjx/ xjlxjlxx/xjlllmjlx/xllmjllmx/ xmlmlmx/  xmmmx/   xxx',
 silk:'  xxxxx/ xzppppx/xzphhphhx/xppzphhhx/xphhpzhvx/xvhphhpvx/ xvhphvx/  xxxxx',
 shard:'     xx/    xscx/   xsccx/  xsccqx/ xscqqx/ xcqqqx/xccqqx/ xqhx/ xxx',
 bone:'     xx/    xwaxx/    xawax/   xwaxx/  xwax/xxwax/xwaxx/xxwax/  xx',
 ember:'     x/    xex/ x xetx/xexeytxx/xetywyex/xoyywoex/ xooofx/  xxxx'
}
for(const [id,shape] of Object.entries(materials)){size(11);ink(1,1,shape);save(id)}
