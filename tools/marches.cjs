// Optional asset source. Run with Node and sharp from the repository root.
// Hand-pixelled masks, shared ink, three shades per material and luminous accents.
const sharp=require('sharp')
const palettes={
 coral:'783344 c85342 ff9760',jade:'225363 299e92 78e5ae',ice:'304573 479aca 9cf6fa',
 pearl:'625579 aaa3be fff4de',iron:'33405b 607d9a afc9c8',gold:'743f31 ca823b ffce62',
 plum:'492a65 8e53a5 ea95ef',moss:'395347 649245 c4d968',night:'272443 444171 696fc0'
}
function write(id,w,h,grid){
 const buf=Buffer.alloc(w*h*4)
 grid.forEach((c,i)=>{if(c)buf.writeUInt32BE(parseInt(c+'ff',16),4*i)})
 return sharp(buf,{raw:{width:w,height:h,channels:4}}).png().toFile('dist/art/'+id+'.png')
}
function sprite(id,p,q,mask){
 const colors=Object.fromEntries([...('abcxyz*oW')].map((k,i)=>[k,(palettes[p]+' '+palettes[q]+' ffe477 191529 fffff7').split(' ')[i]]))
 const rows=mask.split('/'),w=Math.max(...rows.map(r=>r.length))+2,h=rows.length+2,grid=[]
 rows.forEach((r,y)=>[...r].forEach((v,x)=>{
   if(!colors[v])return
   const i=(y+1)*w+x+1
   for(const j of [i-1,i+1,i-w,i+w])grid[j]??=colors.o
   grid[i]=colors[v]
 }))
 return write(id,w,h,grid)
}
sprite('reefCrab','coral','gold','..c...........c/.cb.c.......c.bc/cbbbb..*.*..bbbbc/.bba...a.a...abb/..aa.ccccccb.aa/...abbbzzbbbba/..babbbyybbbaba/.b.abbaaaabba.b/a.b..aaaaaa..b.a/..a..........a')
sprite('wireEel','jade','gold','.....z........c/..cczyz......cb/.cbbbbba....cb./bbobbbab....b../zyyya..ba...bc./.zzz...bb...abb/......cba....ab/.....cba.....bb/.....bbbbcccbb./......aaabbba')
sprite('saltGull','pearl','gold','.............cc/..........cccb/..cc....cccbb/.cocc..cccbc/zyyccccccba...cc/.zybcccccb..ccb/....bcccccccbc/.....abbbcbaa/.......ay.y/.......z..z')
sprite('pearlTurtle','jade','pearl','.......Wz/......Wzzy/.....zyyyy/....ccbxxxxc/.cc.bbzzybbbc/cobbaayxyyaabb/bbbbyyyzyyzyyyc/.aaabbbbbbbbba/..cbba....abbc/.bba........abb')
sprite('oarEater','plum','jade','.......cccc/.....ccbbbbb/....ccbbcbbbb/....cbbyzzbbba/...abbayyyabbb...c/..c.ao*aaa*oa...cb/.cb.bbaazaabb..cb..c/.ba.abbyyybba..bb.cb/c.bbabbaxabbabbba.ba/b..aabbbaabbbaa..cb/bbccbaabbaabbcccbb./.aaba.cba.abbaaaba/..cb.cbba..abbc..bc/.ba..ba......ab...a/.bb...bb....bb...bb/..ac...a....a...ca')
sprite('stoneRam','pearl','gold','..yzzzy/...yxyyz.ccccc/.ccyyxyccbcccbc/cobczzbcccccccbz/bbaccbbbcbbbbbby/.aabbaaabbbabba/...yb....by.ay/...ax...ax..ax')
sprite('boltBug','iron','gold','...z....z/...yz..zy/....yyyy/..ccaooacc/.cbbzbbzbbc/yaabzyyzbaay/.bbaz**zabb/y.abzyyzba.y/..ybaaaaby/.yx..zz..xy')
sprite('kiteMoth','plum','ice','cc....z.z....cc/cbc....y....cbc/.bzzc.aya.czzb/.bz*zbbybbz*zb/..byybbybbyyb/...aabzyzbaa/...cbbyyybbc/..czzbbybbzzc/..b*zb.y.bz*b/..abb.....bba/..ca.......ac/..a.........a')
sprite('cliffSiren','plum','pearl','.....ccc......z/....cbbbc...zz/.z..yoybb..zzy/.yz.yyyab.zzzy/..yzzbbabzzzy/...yzccbzzyx/....ybbbyyx/...yyabaaxy/..yx.bbbc.x/...cbbaaab../..ba.y..y.../....xx..xx')
sprite('hailWing','gold','pearl','.............zzz/...........zzzy/..zzz....zzzzy/.zoyyz..zzzyx/ccyyyz.zzyyxx./.bxyyzzzyyxx..bc/..xyyyzyyxbb..a/...zyyyybbbbba/..yyxyxbabbba./..yx.yx..aaab./.cb.cb...a..b./........bb..bb')
sprite('wakeLight','ice','gold','.....c/....cb.c/..c.bacb/.cb.bbb..b/.bbzzzzzbb/..zyxyxyz/...y*W*y/...y***y/...yx*xy/..zyyyyyz/....aba/.....b/....a')
sprite('roofFiend','iron','coral','c..........cc../bc.c...c.ccbb./baccbccbccbab./abb*abb*bbbab./.aabccbbbaab../..abbbbbbab../...bcbaabab...b/..bbabbabbb..ba/..ba.abbaabbaa./.cba.bab..ba/.aa.ccb..cca')
sprite('inkOoze','night','jade','....z....c/.......c/....cccbb/..ccbbbbbb/..bbyzbbbbb../.bba**aa**ab..y/.bbayyyyyaabb..b/bbaabaaaabbbbbb/aaabbaaaaabaabaa')
sprite('glassWyrm','ice','plum','....c..z..c/...bb.czcb./..cccbzyb....z/.co*bbbba...zy/bbbbbyaa...zbb/.aaazzba....bb../....zybbc....ba/.....zyabbc..ab/..cccczyabbc.bb/.cbbbbbzybbbbba/bbaa..aaaabba')
function fighter(id,p,q,head,tool,body='....ybbby/....abbba/....yzzzy/....babab/....aa.aa/...bbb.bbb'){
 const rows=(head+'/'+body).split('/')
 sprite(id,p,q,rows.map((r,i)=>(tool.split('/')[i]||'').padEnd(4,'.')+r.slice(3)).join('/'))
}
const spear='..z/.zzz/..y/..y/..x/..x/..yz/..x/..x/..x/..x'
fighter('wrecker','coral','gold','.....ccc/....cbbba/...bbbbbbb/....yoyya/....abbba',spear)
fighter('kiteGuard','iron','ice','.......zz/....ccyy/....bbbbb/....o**ob/....aacba',spear,'...cczyzccc/....bbybb.ba/....yyzyy..a/....babab/....ba.ab/...cba.abb')
fighter('tideBow','jade','pearl','.....cb/....cbba/....booba/....b**ba/....abbaa','...z/..yz/.y.z/y..z/y..z/zzzz/y..z/y..z/.y.z/..yz/...z','....ybbaa/....abayb/....yzyzy/....bbaab/...baa..bb/...aa...a')
fighter('deepDiver','gold','jade','.....yy/....cccc/..ycbbbbc/..ybbzyyba/..ybby*ybax/..yabyybaax','///.c/.b/.b/.bb/.bb/.a/.a','...ccbbbbbcc/..bbyyzyyybba/..baabbbaabba/....bbabbba/....aa..aa/...bbb..bbb')
fighter('vowKnight','night','gold','.......z/.....zzy/....cbbaa/....*o*oa/....byyba','...c/..cb/..cb/..cb/..cb/..cb/.zyyy/..y/..x','...ccybycczyz/....bbybbzyyyz/....zzaazyy*yy/....abbabyzzzy/....bb.bbayyy/...cba.abbaa')
sprite('skyBinder','ice','gold','........z.....z/..c....yz.....y/.cb....yzzzzzzzy/.cb....cbbbabb/.cb....b**ab**b/.cb....ccyxycc/.cb..zzcccbcbcczz/zzzzzzybbcccbbyyzz/.yy.bbbbybbbbybbbbc/.yycbbbbyyyyyyabbbc/.xbbaaabbbzzbbaabbba/...a..yyyzzzyyy..aa/......bbbbaabbb/......bbaa..abb/.....cyyb...byyc/....bbbaa...aabbb')
sprite('bellShade','night','jade','.......zzz/......y...y/.......yyy/....z.ccbcc.z/....ycbbaaaby/....bbo***obb/...bbbooboobbb/..zyabyyyyybayz/...bbbyzzybbba/...cbbyyzybbbc../.ccbabbyyybbabc/zbba.bbayaabb.bbz/yya.abbbabbbb..yy/.y..bbbyyabbb...y/...bbaayyyabbc/..caa.ay.ya.aab/..a...y...y...a')

// Layered skies, silhouettes, landmarks and reflections.
let seed=57
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function scene(id,palette){
 const grid=[],[sky,haze,sun,far,mid,rock,ink,light]=palette.split(' ')
 function box(x,y,w,h,c){
   for(let j=Math.max(0,y|0);j<Math.min(176,y+h);j++)
    for(let i=Math.max(0,x|0);i<Math.min(480,x+w);i++)grid[j*480+i]=c
 }
 for(let y=0;y<176;y++)box(0,y,480,1,y<34?sky:y<67?haze:y<115?sun:mid)
 for(let i=0;i<130;i++)box(random()*480,random()*88,random()*70,random()*4,random()<.5?haze:far)
 for(let y=-20;y<=20;y++){
   const r=Math.sqrt(400-y*y)
   box(322-r,59+y,2*r,1,light)
 }
 for(let n=0;n<3;n++)for(let x=0;x<480;x++){
   const height=25+n*22+Math.abs(50-((x+n*37)%100))*.66+16*Math.sin(x/27+n)+random()*5
   box(x,height,1,116-height,[far,mid,rock][n])
   if(height<40&&n===0&&id==='crag')box(x,height,1,6,light)
 }
 for(let x=0;x<480;x++){
   const y=114+(id==='crag'?46:0)+random()*4
   box(x,y,1,176-y,mid)
 }
 for(let i=0;i<500;i++)box(random()*480,118+random()*58,2+random()*16,1,random()<.7?rock:haze)
 if(id==='shoal'){
   for(const x of [70,200,382]){
     box(x,40,4,91,ink);box(x-24,54,51,3,ink)
     for(let i=0;i<44;i++)box(x-20+i/6,57+i,18-i/6,1,haze)
     for(let i=0;i<17;i++)box(x-49+i,111+i,98-i*2,1,ink)
     for(let i=0;i<7;i++)box(x-32+i*10,117,4,2,light)
   }
 }else{
   for(const x of [48,87,201,245,289,400,434]){
     const y=30+random()*49
     box(x-12,y,24,136-y,ink)
     box(x-12,y,4,133-y,rock)
     if(id==='nave'){
       for(let i=0;i<38;i++)box(x-i*.44,y-38+i,1+i*.88,1,ink)
       for(let i=-1;i<=1;i++)box(x+i*6-1,y+7,2,17,light)
     }else{
       box(x-15,y,30,4,light)
       box(x,y-25,2,26,ink)
       for(let i=0;i<10;i++)box(x+2,y-24+i,18-i,1,haze)
       for(let i=0;i<55;i++)box(x+i,y+4+Math.sin(i/17)*12,2,2,ink)
     }
   }
 }
 for(let x=0;x<480;x++){
   const y=153+Math.sin(x/26)*12+random()*7
   box(x,y,1,176-y,ink)
   if(random()<.2)box(x,y-6,2,7,rock)
 }
 write(id,480,176,grid)
}
scene('shoal','317584 87b29d e0bd88 619694 35787e 235166 122d40 fff2b0')
scene('crag','484573 957896 f3ad91 70638b 504973 353457 1c223c ffde9d')
scene('nave','1c2848 426078 80a6a4 36526b 30435e 242d47 131c33 95faca')
function atlas(){
 const grid=[]
 for(let y=0;y<240;y++)for(let x=0;x<360;x++){
   const delta=Math.hypot((x-173)*.64,y-109)+8*Math.sin(x/14)+6*Math.cos(y/8)+random()*6
   const ridge=Math.abs(y-80-32*Math.cos(x/37))+random()*10
   const lake=Math.hypot(x-289,y-125)+random()*8
   grid.push(delta>108||lake<50?random()<.045?'487579':'244e5a':
    delta>103||lake<54?'c9ae76':ridge<10?'ddd6ba':ridge<28?'797c71':
    random()<.45?'537155':'57775a')
 }
 for(const [x,y,a,b] of [[0,168,68,151],[68,151,162,53],[162,53,284,113]]){
   for(let i=0;i<100;i++)if(i%7<4){
     const n=Math.round(y+(b-y)*i/100+9*Math.sin(i*.063))*360+Math.round(x+(a-x)*i/100)
     grid[n]=grid[n+360]='efcd89'
   }
 }
 // eastAtlas.png is now drawn by tools/atlas/east.py.
}
atlas()

// Bellvault
sprite('wickGuard','pearl','gold','......z/.....zy/.....yz/....cccc/....bbcb/....*ao*/...zbbbby...z/..zyyzzzyy..z/..yabbcbaayzy/..a.bccbb...x/...cbbabba..x/..cbaabaabc.x/.bba.acbbabb')
sprite('keyMatron','plum','gold','...z...z....zzz/...yyzyy...zy.yz/..ccbbbba..zy.yz/..bo**oob...yyy/.cbbzyzbbc...z./.bbyyyzybb...y/cbazbybbabyzzy/ba.bcycba....y/...bbzybb....yy/..cbboobbc...y/.cbbayzabbc..yy/abbaaayaaaba')
sprite('choirBat','night','plum','c.............c/bbc..z...z..cbb/babb.ycccy.bbab/bzybcb*o*bcbyzb/.byybbbbbbbyyb/.aaaybzzzbyaaa/..a..baaab..a/.....a...a')
sprite('sluiceBug','gold','ice','...c.c...c.c/..cb.bcccb.bc/.cbbayzzzyabbc/.abbaayzyaabba/..a.cbbbbbca./..cbbaazaabbc/.baaayzyzyaaab/..cbbaazaabbc/.baa.bbbbb.aab/a...aa...aa...a')
sprite('unmaker','iron','coral','..cc........cc/..bba.cccc.abb/...abbbbbbbba/zz..aa****aa..zz/yyzccabyybacczyy/bbbbaaccccaabbbb/bcba.bbyybb.abcb/aba..byzzyb..aba/zzya.abyyaa.ayzz/byyb.bbaabb.byyb/....bba..abb/...cbaa..aabc')
sprite('othren','gold','jade','........z/.....z.zyz.z/.....bycccyb/......bbybb/...c.cbbabbc.c/..cbcb*aoa*bcbc/..abbbaoooabbba/...aabyzzzybaa/..z.cabyzybac.z/.zy.cbbbybbbc.yz/.y.cbbyyyyybbc.y/z.cbbyaaaaaybbc.z/ycbbaazyyyz aabby/.cbbayyyyyyyabbc/ccbbbbbbabbbbbbcc/aaabbbbbybbbbbaaa/.......zyz/........y'.replace(' ',''))
sprite('pell','jade','gold','...z..z.....c/..cyccy....cb/.cbbbbb..ccbb/cbWobbbcbyyab/bbbbybbcbya...c/.aayyybbba...bc/...zyybbbbaabb/...abbaaabbaa/..zz....zz')
function vault(){
 const grid=[]
 for(let y=0;y<176;y++)for(let x=0;x<480;x++){
   const h=Math.abs(x%96-48),r=Math.hypot(h,Math.min(0,y-74))
   let c=y>141?(y%9===0?'101726':random()<.02?'427276':'1c3641'):
    r>40?'141329':r>32?'695040':r>28?'342238':h%11<2?'172030':y<86?'386e80':'50afa0'
   if(y<141&&y>62&&h>34)c=h>42?'19182d':'47354a'
   if(h===40&&y<98)c='c29255'
   if(h<4&&y>95&&y<121)c='fff2b0'
   if(y>=132&&y<142)c=y%5?'292031':'8e6849'
   grid.push(c)
 }
 write('vaultHall',480,176,grid)
}
vault()
