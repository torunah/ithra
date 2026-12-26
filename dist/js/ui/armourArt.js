import { icon } from './common.js'

// Armour is painted onto the hero cell by cell. Every cell of a body belongs to one slot,
// so a helmet, a chest and boots from three different sets can be worn together.
export const armourSlots=['head','shoulders','back','chest','hands','legs','feet']
export const armourKey=worn=>armourSlots.map(slot=>worn?.[slot]||'').join('.')

// Letters are the inks of the bodies in heroArt.js, from light to dark.
const plateInk=(m,g,c)=>({g:m[0],f:m[1],e:m[2],i:m[3],m:m[3],j:g[0],d:g[1],h:g[2],l:g[2],c:c[0],b:c[1],a:c[2]})
const leafInk=(g,s,l,t)=>({e:g[0],c:g[1],b:g[2],a:g[3],d:g[4],m:s[0],l:s[1],i:s[2],j:s[3],p:s[2],o:l[0],n:l[1],q:l[1],h:l[2],r:t[0],t:t[1],s:t[2]})
const robeInk=(c,g,t)=>({b:c[0],a:c[1],c:c[2],d:c[3],e:c[4],g:g[0],h:g[1],m:g[2],n:g[3],l:t[0],j:t[1],o:t[2]})
const armColors=(sleeve,cuff,hand)=>({sleeve,cuff,hand})

function cellSlot(role,x,y,v){
  if(role==='vanguard'){
    if(y<=12&&(x>=5||y<6))return 'head'
    if('abc'.includes(v))return 'back'
    if(y<=17&&(x<=6||x>=16))return 'shoulders'
    if(y>=18&&y<=21&&x>=4&&x<=8)return 'hands'
    return y>=26?'feet':y>=22?'legs':'chest'
  }
  if(role==='ranger'){
    if(y<=11)return 'head'
    if(y>=26)return 'feet'
    if('rst'.includes(v))return 'hands'
    if(y>=15&&x<=7)return 'back'
    return y>=22?'legs':'chest'
  }
  if(y<=14)return 'head'
  if(y>=29)return 'feet'
  if('ljo'.includes(v))return 'hands'
  if(x<=5&&y>=16)return 'back'
  return y>=24?'legs':'chest'
}
// Eyes keep their glow under any helmet. A set can pick its own.
const eyeCell={vanguard:(x,y,v)=>y>=7&&y<=11&&x>=9&&'abc'.includes(v),ranger:(x,y,v)=>y>=6&&y<=9&&x>=11&&'ce'.includes(v),arcanist:(x,y,v)=>y>=11&&y<=14&&x>=8&&'bi'.includes(v)}

// Shapes are [slot, x, y, rows]. pal gives their inks. cut removes the plume before a new crest goes on.
const plume=[[0,0,20,4],[0,5,6,5]]
const armourLooks={
'Iron Vow':{ink:plateInk(['#c9d6e4','#a3b6cd','#7e93b0','#4d5a78'],['#ffe2a0','#e8b04c','#a8742c'],['#d8574a','#a03038','#6b2230']),
  pal:{c:'#e8685a',b:'#b8363c',a:'#7c2232',l:'#c9d6e4',m:'#8fa4c0',d:'#5a6a8a',h:'#e8b04c',t:'#a8742c'},cut:plume,
  add:[['head',8,3,'.llllhmm./lllllhmmm'],['head',11,1,'.cba/ccba/cbba/.cb'],['shoulders',1,13,'.llllm/llllmmd/hhhhhht/.lmmmd']],
  arm:armColors(['#a3b6cd','#6d82a2','#444f6c'],'#e8b04c',['#5a4030','#8a6446']),pad:[-2,-2,'.lll/llmmm/hhhht']},
'Gatewarden':{ink:plateInk(['#ffd0a0','#e88a58','#b85a3c','#6a2c2c'],['#fff4d0','#f4d498','#b88c58'],['#8a5a48','#64382f','#432424']),
  pal:{h:'#fff0c8',t:'#d8b078',l:'#f09a62',m:'#c0603e',d:'#7c3630',x:'#4a2024'},eyes:{a:'#ffb020',b:'#ffd866',c:'#fff4a0'},cut:plume,
  add:[['head',7,1,'hh..hhh..tt/hh..hhh..tt/hhhhhhhhttt/.llllhmmmm.'],['shoulders',-1,11,'hh.hh.tt/hhhhhhtt/llllmmmd/llllmmmd/hhhhhttt/.lllmmd'],
    ['chest',8,17,'..hhhh../.hxhxht./.hxhxht./.hhhhht./.hxhxht.'],['feet',4,26,'hhhhhht'],['feet',15,26,'hhhhht']],
  arm:armColors(['#e88a58','#a84e38','#6a2c2c'],'#fff0c8',['#8a4a33','#d87848']),pad:[-3,-3,'hh.hh.t/hhhhhtt/llllmmd/.llmmd']},
'Heartwood':{ink:plateInk(['#dcbc94','#ac8054','#7c5636','#452e26'],['#ffe4a8','#e8a848','#a86c2c'],['#8ac858','#4e8a40','#2c5434']),
  pal:{a:'#a4e068',b:'#5cae48',c:'#2f6a3a',l:'#c49a6c',m:'#8a6040',d:'#5a3c2c',h:'#e8a848',t:'#a86c2c'},eyes:{a:'#6ac048',b:'#a4f068',c:'#e8ffb0'},cut:plume,
  add:[['head',5,-2,'.aa...a..../aab..ab..aa./.abm.am.aab./..bmmammab../...lmllmb.../..hhhhhhhtt./...llllhmmmm'],['shoulders',-1,12,'.lllmm../lhhhhmm./lhllhmmd/lhlhhmmd/llhhmmmd/.lmmmdd.'],
    ['chest',9,16,'..aa/.aab/aabb/.bbc/..c.'],['feet',4,26,'hhhhhht'],['feet',15,26,'hhhhht']],
  arm:armColors(['#ac8054','#7c5636','#452e26'],'#e8a848',['#5a3c2c','#c49a6c']),pad:[-2,-3,'..aab/.lllm/lhhmd/.lmmd']},
'Eventide':{ink:plateInk(['#a8a4d8','#6f68b4','#4b4590','#2c2760'],['#fffbe8','#ffeeb8','#c8a868'],['#8a5ac8','#5a3496','#36205f']),
  pal:{h:'#fff4cc',t:'#d0b070',l:'#8d86cc',m:'#544d9c',d:'#352f70',c:'#d9b8ff',e:'#8f5bea',x:'#140f2c',w:'#ffffff'},eyes:{a:'#b27cff',b:'#d9b8ff',c:'#ffffff'},cut:plume,
  add:[['head',4,-2,'.h...........h./hh...........ht/hh...........ht/hhh.........htt/.hhh..hhh..htt./..hhhhhehhhtt..'],['head',8,4,'lllhmmmm'],
    ['shoulders',-3,10,'h......./hh....../hhh...../.hhllll./..hlllmmm/..hhhhhht/..llmmmmd/..hhhhhtt/...lmmmd'],['chest',8,15,'..hhhh../.hcxxch./hcxxxxch/hcxwxxct/.hcxxct./..hhtt..'],
    ['legs',4,25,'hhhhhht'],['feet',4,28,'hhhhht'],['feet',15,26,'hhhhht'],['feet',16,28,'hhhht']],
  arm:armColors(['#8d86cc','#4b4590','#2c2760'],'#fff4cc',['#544d9c','#a8a4d8']),pad:[-3,-5,'......h/.....hh/.hhhhht/hlllmmt/hhhhhtt/.llmmd']},
'Ashen Warlord':{ink:plateInk(['#ff9a78','#d84a3c','#9a2c34','#541a28'],['#fff0b0','#ffc858','#c87a30'],['#6a5860','#44363e','#2a2028']),
  pal:{o:'#ff6a30',r:'#c83428',y:'#ffd050',w:'#fff6c0',l:'#f06a50',m:'#a83038',d:'#5c1c2a',h:'#ffc858',t:'#c87a30'},eyes:{a:'#ffb020',b:'#ffe060',c:'#ffffff'},cut:plume,
  add:[['head',7,-3,'...o....r../..oo...or../.r.oo.ooo.r/.ooyo.oyo.or/.oyyyooyyoo./rooywyywyoor/.hhhhhhhhtt./..lllhmmmm..'],['shoulders',-3,10,'.o....../oo..o.../oyo.oo../.yyooyo./.hhhhhht/.llllmmd/.hhhhhtt/..lmmmd'],
    ['chest',9,15,'..h../.hyh./hywyh/.hyh./..h..'],['legs',4,25,'hhhhhht'],['legs',15,25,'hhhht'],['feet',4,28,'hhhhht'],['feet',16,28,'hhhht']],
  arm:armColors(['#d84a3c','#9a2c34','#541a28'],'#ffc858',['#44363e','#f06a50']),pad:[-3,-4,'..o..o/.oyooy/hhhhht/lllmmd/.hhtt']},
'Thornwatch':{ink:leafInk(['#b8d89a','#7cb070','#4e8a58','#2f6244','#1f4234'],['#ffd08a','#d88a48','#a85e34','#6e3a28'],['#f4dcb0','#a87040','#6a4028'],['#a89878','#7a6a54','#4c4038']),
  pal:{w:'#d8ff9a',l:'#9ae070',m:'#58a850',h:'#d88a48',t:'#8a5030',r:'#6e3a28'},eyes:{e:'#a8ff8a',c:'#a8ff8a'},
  add:[['head',13,-4,'....ww/..wwwl/.wwllm/.wllm./wllm../.lm...'],['shoulders',1,14,'..hhhh./.hhtthh/hhttttr/.htttr.']],
  arm:armColors(['#6aa868','#3f7450','#254a38'],'#d88a48',['#6a4028','#a87040'])},
'Reedstalker':{ink:leafInk(['#c8fff0','#5fe0d0','#2f9ea4','#1d6a7c','#123f54'],['#fff0b8','#ffc058','#d88838','#8a5028'],['#fff4d8','#c88a4a','#744a30'],['#a8d8d8','#5a8a98','#2c5064']),
  pal:{w:'#d8fff4',l:'#6ff0dc',m:'#2fa8ac',d:'#1d6a7c',h:'#ffc058',b:'#8a5028'},eyes:{e:'#8ffff0',c:'#8ffff0'},
  add:[['head',3,-6,'..b......b..../..b...l..b..../..b...l..b..w./...l..l.l..w../.w.l.wl.l.wl../..wl.wllllwl.../..wllwlllwl..../...hhhhhhhhhh..'],
    ['shoulders',-1,14,'.wllllm./wllmllmm/llmmlmmd/lmmdmmdd/.md.md.d'],['chest',8,21,'hhhhhhhh']],
  arm:armColors(['#4fc8c0','#2a7e8a','#16485c'],'#ffc058',['#744a30','#c88a4a']),pad:[-2,-1,'wllll/lmlmm/.d.dd']},
'Waspwing':{ink:leafInk(['#e4d4bc','#ac9680','#7a6654','#50423c','#302828'],['#fff0b8','#ffcc50','#e09a30','#8a5424'],['#ffe8b0','#9a6844','#5a3c30'],['#ffe8b0','#c89048','#6a4a34']),
  pal:{w:'#f2fbff',g:'#b8dce8',s:'#84a8bc',h:'#ffcc50',t:'#e09a30',b:'#3a2c2c'},eyes:{e:'#c8ff5a',c:'#c8ff5a'},
  add:[['head',5,-5,'hh.........hh/..h.......h../..t.......t../...t.....t.../....t...t..../....bb.bb....'],['chest',-6,9,'.wwgg...../wwgsggg.../wggsggsgg./.wggsggsgg/..wgggsggg/....wwgggg'],
    ['shoulders',-1,14,'.hhhhht./hbhhbhht/hbhhbhht/.bhhbht.'],['chest',8,17,'hhhhhhht/bbbbbbbb/hhhhhhht'],['feet',8,27,'hhhhht'],['feet',16,27,'hhhhht']],
  arm:armColors(['#ac9680','#7a6654','#50423c'],'#ffcc50',['#3a2c2c','#f2fbff']),pad:[-2,-1,'hbhbh/tbtbt']},
'Longshadow':{ink:leafInk(['#d8d0ff','#8f86c8','#5c5494','#3c3568','#221e40'],['#ffffff','#c8bcff','#8f80e0','#54469c'],['#ffe8b0','#a06a40','#5c3a2c'],['#b8b0d8','#6c6494','#38325c']),
  pal:{w:'#f4f0ff',h:'#c8bcff',t:'#8f80e0',l:'#7d74b8',m:'#4a427c',g:'#ffd866',x:'#171330'},eyes:{e:'#ffd866',c:'#ffd866'},
  add:[['head',2,-5,'w..............w/wh............ht/wh............ht/whh..........htt/.whh........htt./..wwhhhgghhhtt../....hhhhhttt....'],
    ['shoulders',-3,12,'....hhhh..../..hhllllh.../.hllllmmmh../hwllmwmmwmh./.wlmmwmmwmm./hmmwmmwmmw../.w.mw.mw.m../...w..w..w..'],['chest',9,20,'xxxgxxxx']],
  arm:armColors(['#8f86c8','#4a427c','#2a2550'],'#c8bcff',['#5c3a2c','#a06a40']),pad:[-3,-2,'.hhhh./hllmmt/wlmwmm/.w.w.w']},
'Kestrel':{ink:leafInk(['#d0ffe8','#5ee0ac','#2c9c80','#1c6a60','#124440'],['#fff8dc','#ffd890','#e0a050','#94602c'],['#fff4d8','#c08848','#6e4a30'],['#ffe0a0','#b88848','#6a4a34']),
  pal:{w:'#fff8dc',h:'#ffd890',t:'#e0a050',b:'#94602c',l:'#5ee0ac',m:'#2c9c80',d:'#1c6a60'},eyes:{e:'#ffe070',c:'#ffe070'},
  add:[['head',-2,-3,'ww........../www........./.wwww......./..hwwww...../..hhhwwww..../....hhhwwt.../......hhht...'],['head',13,2,'whhh.../whhhhht/..hhttb'],
    ['shoulders',-5,11,'ww........./wwwll....../.wwwlllm.../h.wwllllmm./.hhwwllmmmm/..h.hwllmm./....h.hlm../......h...'],['chest',8,21,'hhhhhhhh'],['legs',8,24,'hhhhh'],['legs',15,24,'hhhh']],
  arm:armColors(['#5ee0ac','#2c9c80','#124440'],'#ffd890',['#6e4a30','#c08848']),pad:[-4,-2,'www.../hwwll./.hwlmm/..h.hm']},
'Astral Loom':{ink:robeInk(['#dff8ff','#a884dc','#8662c0','#5e4498','#3a2c68'],['#d8fcff','#6fdcf4','#3a98c4','#2a5a80'],['#a8b4cc','#5a6a90','#38405e']),
  pal:{w:'#ffffff',c:'#8fecff',s:'#4ab4dc'},eyes:{b:'#8fecff'},add:[['head',7,4,'...c.../..cwc../.cwwwc./..cwc../...s...']],
  arm:armColors(['#a884dc','#5e4498','#3a2c68'],'#6fdcf4',['#38405e','#5a6a90'])},
'Canticle':{ink:robeInk(['#eafff8','#e0b4ff','#b884ee','#7e56bc','#4c3282'],['#f0fff8','#a4f4dc','#58b8a4','#2f7a74'],['#c8e4e0','#6a9aa0','#3c5a6c']),
  pal:{w:'#f4fffa',c:'#a4f4dc',s:'#58b8a4',l:'#e0b4ff',m:'#9a6cd4',d:'#5c3c94',h:'#ffe08a'},cut:[[0,0,22,3]],
  add:[['head',8,-2,'...ww.../..wccs../..wccs../.lwccsd./.lwhhsd./llwhhsdd/llwccsdd'],['head',7,5,'.lmwccsdd'],['shoulders',0,14,'wwwwww../cclllmms/.llmmmd./ccccsss.'],
    ['chest',10,20,'wccs/wccs/whhs/wccs'],['legs',10,24,'wccs/wccs/wccs/wccs/wccs']],
  arm:armColors(['#e0b4ff','#7e56bc','#4c3282'],'#a4f4dc',['#3c5a6c','#6a9aa0']),pad:[-3,-1,'.wwww/ccsss']},
'Resinbound':{ink:robeInk(['#f0f4d0','#a4c094','#6e9874','#466e58','#2a463c'],['#fff0b0','#ffc048','#d88828','#8a5424'],['#f0dcb0','#a88860','#5c4a3c']),
  pal:{w:'#fff8d0',h:'#ffc048',t:'#d88828',b:'#8a5424'},eyes:{b:'#ffc048'},
  add:[['head',8,-3,'..h../.hh../.hwh./hwhht/hhhtt/.htt.'],['head',3,5,'..h.....h....h/..hh...hhh..hh/...hhhhhwhhht./....tthhhhtt..'],
    ['shoulders',-1,13,'.hhhhhh./hwwhhhht/hhhhhhtt/.h.hh.t./.h..h.b./....h...'],['chest',9,17,'.hhhh./hwwhht/hwhhtt/.hhtt./..tt..'],['legs',9,24,'.h.h/.h.t/.t..']],
  arm:armColors(['#a4c094','#6e9874','#2a463c'],'#ffc048',['#a88860','#f0dcb0']),pad:[-3,-1,'hwhhh/hhhtt/.h.t']},
'Starless':{ink:robeInk(['#ffd0e4','#8a80c4','#645a9e','#443c78','#28234e'],['#fffbe0','#ffe89a','#cda858','#7e6236'],['#c8c0e0','#6a6294','#3a3460']),
  pal:{w:'#fffbe0',h:'#ffe89a',t:'#cda858',p:'#ff9ac0',q:'#d85a90',l:'#8a80c4',m:'#544a8c',x:'#15112c'},eyes:{b:'#ff9ac0'},
  add:[['head',2,-5,'.....hhhhhhh...../...hhh.....htt.../..hh.........tt../..hh.........tt../...hhh.....ttt.../.....hhhhttt.....'],['head',9,5,'.wp/wppq/.pq'],
    ['shoulders',-2,12,'w........./hw......../hhw......./hhlhhhhh../.hlllmmmh./..hllmpmmh/..hllmmmht/.hhhhhhhtt/.p..p..p..'],['chest',9,19,'.hhhh./hxxxxt/hxpqxt/hxxxxt/.httt.']],
  arm:armColors(['#8a80c4','#443c78','#28234e'],'#ffe89a',['#3a3460','#6a6294']),pad:[-3,-2,'.hhhh/hlmmt/.p.p.']},
'Emberglass':{ink:robeInk(['#ffe0ff','#f08ad8','#b050b4','#7a3a90','#482660'],['#e8fdff','#8ae8ff','#48a8d8','#2c6a98'],['#c8d8f0','#7a88b8','#443c68']),
  pal:{w:'#ffffff',p:'#ffa8ec',q:'#d858c0',v:'#8a3494',c:'#8ae8ff',s:'#48a8d8',l:'#f08ad8',m:'#a84cb0',d:'#6a3080'},eyes:{b:'#ff8ae0'},
  add:[['head',8,-3,'..w../.wpq./.ppq./.ppq./..q..'],['head',1,2,'.p..../.pp.../.wpq../..wpq./..ppqv/...pqv'],['head',16,2,'...p/..pq/.wpq/.pqv/wpq./pqv.'],
    ['shoulders',-2,9,'.p....../.pp..p../.wpq.pq./..wpqpq./..ppqqv./cccccccs/.llllmmd/..ccccs.'],['chest',10,17,'.cc./cwcs/ccss/.ss.'],['legs',8,25,'.c...c../cwc.cwc./.c...c..']],
  arm:armColors(['#f08ad8','#7a3a90','#482660'],'#8ae8ff',['#443c68','#c8d8f0']),pad:[-3,-4,'..p.../.wpq.p/.ppqpq/cccccs/.llmd']}
}

// Everything else takes the two main colours of its own icon.
const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16))
const hex=parts=>'#'+parts.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('')
const blend=(from,to,share)=>{const a=rgb(from),b=rgb(to);return hex(a.map((v,i)=>v*(1-share)+b[i]*share))}
const iconInks=new Map()
export function iconColors(name){
  if(iconInks.has(name))return iconInks.get(name)
  // Shades of one hue count together. Lively colours outweigh shadow, so a red cloak never turns brown.
  const groups=[]
  for(const [,color,path] of icon(name,40).matchAll(/<path fill="(#[0-9a-f]{6})" d="([^"]+)"/gi)){
    const parts=rgb(color),top=Math.max(...parts),low=Math.min(...parts),size=(path.match(/M\d+ \d+h1/g)||[]).length||1
    if(top<62)continue
    const [r,g,b]=parts,span=top-low,gray=span<top*.16
    const hue=gray?0:60*(top===r?((g-b)/span+6)%6:top===g?(b-r)/span+2:(r-g)/span+4)
    const weight=size*(.35+(top?span/top:0))*(top/255)
    const near=groups.find(q=>q.gray===gray&&(gray||Math.min(Math.abs(q.hue-hue),360-Math.abs(q.hue-hue))<26))
    if(near){near.size+=weight;near.sum=near.sum.map((v,i)=>v+parts[i]*weight)}
    else groups.push({hue,gray,size:weight,sum:parts.map(v=>v*weight)})
  }
  groups.sort((a,b)=>b.size-a.size)
  const flat=q=>{
    const mean=q.sum.map(v=>v/q.size),middle=(mean[0]+mean[1]+mean[2])/3
    return hex(mean.map(v=>middle+(v-middle)*1.3))
  }
  const main=groups[0]?flat(groups[0]):'#98a0a9',trim=groups[1]?flat(groups[1]):blend(main,'#ffffff',.5)
  const pair=[main,trim]
  iconInks.set(name,pair)
  return pair
}
const shades=(color,...steps)=>steps.map(n=>n>0?blend(color,'#ffffff',n):blend(color,'#17122c',-n))
const plainPads={vanguard:null,ranger:['shoulders',0,14,'.lllll./llllmmd/tttttts/.lmmmd.'],arcanist:['shoulders',0,14,'.lllll./llllmmd/tttttts/.t.t.t.']}
function plainLook(role,slot,name){
  const [main,trim]=iconColors(name),m=shades(main,.38,.16,-.12,-.42),t=shades(trim,.35,0,-.3,-.55)
  const ink=role==='vanguard'?plateInk(slot==='back'?t:m,t,slot==='back'?shades(main,.12,-.15,-.4):shades(trim,-.1,-.32,-.55))
    :role==='ranger'?leafInk(shades(main,.42,.16,-.12,-.36,-.6),slot==='head'?t:shades(trim,.35,0,-.25,-.5),slot==='feet'?m:t,m)
    :robeInk(shades(main,.42,.16,-.08,-.34,-.6),t,m)
  const [light,mid,dark]=shades(main,.2,-.12,-.45)
  return {ink,pal:{l:light,m:mid,d:dark,t:t[1],s:t[2]},add:slot==='shoulders'&&plainPads[role]?[plainPads[role]]:[],pad:slot==='shoulders'?[-2,-2,'.lll/llmmd/tttts']:null,
    arm:armColors(shades(main,.16,-.12,-.42),t[1],shades(main,-.25,.1))}
}
function stampShape(tile,x0,y0,pal,put){
  tile.split('/').forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=='.')put(x+x0,y+y0,pal[v])}))
}
// base is [x,y,letter,color] for every cell of the bare body.
export function dressBody(d,role,worn,base,arm){
  const look={}
  for(const slot of armourSlots){
    const id=worn?.[slot],item=d.items[id]
    if(item)look[slot]=Object.hasOwn(armourLooks,item.set)&&item.role===role?armourLooks[item.set]:plainLook(role,slot,item.icon)
  }
  // A chest piece is a whole suit until other armour covers the rest.
  if(look.chest)for(const slot of ['shoulders','back','legs'])look[slot]??=look.chest
  const cut=(x,y)=>look.head?.cut?.some(([left,top,right,bottom])=>x>=left&&x<=right&&y>=top&&y<=bottom)
  const cells=new Map()
  for(const [x,y,v,color] of base){
    if(cut(x,y))continue
    const own=look[cellSlot(role,x,y,v)],eye=eyeCell[role](x,y,v)
    cells.set(x+','+y,[x,y,eye?look.head?.eyes?.[v]||color:v!=='k'&&own?.ink[v]||color])
  }
  for(const slot of ['back','legs','feet','chest','head','shoulders','hands'])for(const [part,x,y,tile] of look[slot]?.add||[])
    if(part===slot)stampShape(tile,x,y,look[slot].pal,(i,j,color)=>cells.set(i+','+j,[i,j,color]))
  const pad=[],over=look.shoulders
  if(over?.pad)stampShape(over.pad[2],over.pad[0],over.pad[1],over.pal,(x,y,color)=>pad.push([x,y,color]))
  return {cells:[...cells.values()],pad,arm:{sleeve:(look.chest?.arm||arm).sleeve,cuff:(look.hands?.arm||arm).cuff,hand:(look.hands?.arm||arm).hand}}
}
