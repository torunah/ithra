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

// Layered skies, silhouettes, landmarks and reflections.
let seed=57
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
// shoal.png, crag.png and nave.png are finished pictures now. See Zone and dungeon scenes in ARCHITECTURE.md.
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
sprite('pell','jade','gold','...z..z.....c/..cyccy....cb/.cbbbbb..ccbb/cbWobbbcbyyab/bbbbybbcbya...c/.aayyybbba...bc/...zyybbbbaabb/...abbaaabbaa/..zz....zz')
// vaultHall.png is a finished picture now. See Zone and dungeon scenes in ARCHITECTURE.md.
