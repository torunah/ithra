import { compileTile } from './fishSprite.js'
import { blendInk } from './bowArt.js'
import { relicInk } from './relicArt.js'

// Weapons are drawn flat with the hilt on the left, then turned onto the diagonal.
// Each row is half a step across the blade. The row holding the grip is the center line.
// Ink letters match relicArt.js: l m d x body, h t u trim, c e f gem, w edge, r grip.
const armTiles={
  short:'.....h/.....h/.....hllllll/.r...tlllllll/ttrrrtwwwwwwww/.r...tmmmmmmm/.....ummmmmm/.....u/.....u',
  dagger:'......h/......h/......hllll/..r...tlllllll/.ttrrrtwwwwwww/..r...tmmmmmm/......ummm/......u/......u',
  dirk:'.....h/......h/..r...tllllllll/.htrrrtwwwwwwwww/..r...tmmmmmmmm/......u/.....u',
  great:'...hh/....h/....h.lllllll/....hlllllllll/.r..tlllllllllll/trrrtwwwwwwwwwww/.r..tmmmmmmmmmm/....ummmmmmmmm/....u.mmmmmmm/....u/...uu',
  thorny:'.....h....l/......h..l...l/......hllllll/..r...tllllllll/.ttrrrtwwwwwwwww/..r...tmmmmmmm/......ummmmm/......u...m..m/.....u.....m',
  sun:'....h/..h..h/...h.h.llllll/....hhlllllllll/.r..htllllllllll/trrrtewwwwwwwwww/.r..utmmmmmmmmm/....uummmmmmmm/...u.u.mmmmmm/..u..u/....u',
  tusk:'....h......lll/....h....lllll/....h..lllll/.r..tllllmm/trrrtllmmm/.r..tmmmm/....ullmm/....u..lllm/....u....mm',
  flame:'....h....e/....h..eee..ee/....h.eecee.eee/.r..teecccecccee/trrrtccwwwcwwwcce/.r..teecccecccee/....u.eefee.eef/....u..eff..ff/....u....f',
  rapier:'...hh/..h..h/.h...h/.r...hlllllllll/trrrrtwwwwwwwwww/.r...u/.u...u/..u..u/...uu',
  claw:'............xx/...........dxx/....h.....mmdx/....h...lmmmd/.rr.tllllllmmd/trrrtllllllmm/.rr.tlmmmmmm/....ummmmmm/....u.mmm',
  sting:'....h/....h.ll.ll.ll/.r..tllllllllll./trrrtmwmmwmmwllle/.r..tmmmmmmmmmee/....u.dd.dd.d.e/....u......ee',
  spine:'......h...h...h/....h.hh..hh..h/....h.hhh.hhh.h/....hlllllllll/.r..tllllllllll/trrrtwwwwwwwwwww/.r..tmmmmmmmmm/....u/....u/....u',
  serrate:'....h/....h/....h.l.l.l.l/....hllllllll/.r..tllllllllll/trrrtwwwwwwwwwww/.r..tmmmmmmmmm/....ummmmmmmm/....u.m.m.m/....u/....u',
  wyrm:'.h/..hh..l..l..l/...hh.ll.ll.ll/....hlllllllll/.r..tllllllllll/trrretwewwewwwww/.r..tmmmmmmmmmm/....ummmmmmmmm/...uu.mm.mm.mm/..uu..m..m..m/.u',
  axe:'.........lllll/........llllll/........lllllm/.........llmmm/.........llmm/..........lm/.........tttt/trrrrrrrrttttrt/.........uuuu/..........m/..........mm/...........m',
  hatchet:'.......l.llll/.......lllll/.......llllm/........lmmm/........lmm/.........m/........tttt/.rrrrrrrttttr/........uuuu',
  twin:'........lllllll/.......lllllll/.......lllllm/........llmmm/.........lmm/.........ttt/trrrrrrrttettrh/.........uuu/.........mmd/........mmmdd/.......mmmmmd/.......mmmmmmm/........mmmmmmm',
  spear:'...........l/..........ll/.........l.lll/..........lllll/trrrrrrrrrttwwwww/..........mmmmm/.........m.mmm/..........mm/...........m'
}
// Helmets are left halves, mirrored in shade.
const helmTiles={
  great:'///....llll/..lllllm/.lllllmm/.lllmmmm/.llmmmmm/.htttttt/.lxxxxxt/.lmxxxmt/.lmmmmmt/.lmmxmxt/.lmmmxmt/..mmmmmt/...ddddu',
  nasal:'///.....lll/...lllll/..llllmm/..lllmmm/.lllmmmm/.hhttttt/.lmxxxxt/.lmxxxxt/.lmmxxxt/.lmmxxxx/.llmmxxx/..lmmxxx/...dd...',
  kettle:'/////....llll/...lllmm/..lllmmm/..llmmmm/..hhtttt/lllllmmm/.mmmdddd/...xxxxx/...r..../...r..../....rr../......rr',
  visor:'///....llll/..lllllm/.lllllmm/.lllmmmm/.ttttttt/hlllllll/hxxxxxxl/.llllllm/..lmxmxm/..lmxmxm/...lmmxm/....lmmm/.....ddd',
  miner:'///....llll/...lllmm/..lllmmm/.lllmmmm/.llmmmmm/hhhttttt/.lmhhhmm/.lhccehm/.lhceehm/.lmhhhmm/..lmmmmm/..lmxmxm/...ddddd',
  hood:'//......ll/....llll/...lllmm/..lllmdd/..llmxxx/.lllmxxx/.llmxxxx/.llmxexx/.llmxxxx/.llmmxxx/.lllmmxx/..llmmdx/..hlllmt/.hhttttt',
  wrap:'//......ll/....llll/...htttt/..lllmdd/..httxxx/.lllmxxx/.httxxxx/.llmxexx/.httxxxx/.llmmxxx/.httttxx/..llmmdx/..httttt/.lllmmmm',
  mask:'//....llll/..llllll/.lllllll/.lllmmml/.lxxxxml/.llxexll/.lllxxll/.llellll/.llelllm/..lellxx/..lllxxx/...lllxx/....lmmm/.....ddd',
  crown:'/////.......c/h.....ce/hh...hce/hhh..het/hhhh.htt/hhhhhhtt/.hhhhttt/.hetttce/.htttttt/..uuuuuu',
  cowl:'.......l/......ll/......lm/.....llm/....lllm/...lllmm/..lllmxx/..llmxxx/.lllxxxx/.llmxexx/.llmxxxx/.llmmxxx/.lllmmxx/..llmmdx/..htttte/.hhttttt'
}
// Crest drawing and its first row.
const helmCrests={
  plume:['......ce/.....cee/.....cee/......ee/.......e',0],
  tusks:['w......./w......./ww....../hw....../.hw...../.hhw..../..htt...',7],
  wall:['..hh.hh./..hh.hh./..hhhhhh/..tttttt',0],
  crescent:['..h...../..hh..../...hhh../....hhhh/......tt',0],
  flames:['..e....e/.ee..e.e/.eec.eec/..eccecc/...eccew',0],
  reeds:['.e..e..c/..e.e..c/..e..e.c/...e.eec',0],
  wings:['h......./hh....../hhh...../.hhh..../.httt.../..tt....',3],
  halo:['...hhhhh/..h...../...ttttt',0],
  shards:['.......c/..c...ce/..ce..ce/.cce.cce/..cefcce',0],
  mitre:['......hh/.....lhh/....llht/...lllht/...llmht/..lllmht',0],
  spikes:['..h....h/..h..h.h/..hh.hhh/..hhhhtt',0],
  lamp:['......hh/.....hcc/.....hcw/.....hee/......tt',4],
  star:['.......c/......cw/.......c',4],
  beak:['......ll/.....llh/......hh/......tt/.......u',4]
}
const helmFeather='...........cc./..........cce./.........ccee./.........cee../........cee...'
// Shape, body, trim, gem and grip, then the quality that sets the inlay.
const armDesigns={
  knife:['thorny','#5c9c4c','#a88a4c','#a0e070','#6c4a30'],
  ironaxe:['hatchet','#7c8898','#5c6474','#ffffff'],
  outlaw:['dirk','#6c5c90','#c8a050','#c991ff','#3c2c38'],
  barbed:['spear','#7ca08c','#c8b078','#ffffff'],
  dawn:['sun','#f0b850','#fff0b0','#ff8a3c','#a8483c'],
  tuskbreaker:['tusk','#d8c8a0','#8a5c38','#ffffff'],
  graskaxe:['twin','#8c7c98','#b85c3c','#ff6a3c'],
  lastflame:['flame','#e87830','#5c5660','#ff8a2c','#3c3440'],
  guardblade:['short','#98a8bc','#b8843c','#ffffff'],
  fox3:['rapier','#f0a060','#c85c2c','#ffffff','#5c3830'],
  bear3:['claw','#a08468','#7c4c30','#ffffff','#5c3828'],
  scorpion3:['sting','#c08a40','#8a4c24','#a0e050'],
  drake3:['spine','#c83c34','#ecd8a8','#ffffff'],
  fangforge4:['serrate','#dce4e8','#a8344c','#ffffff','#5c3044'],
  wyrmblade5:['wyrm','#c83c34','#f0b040','#ffb03c','#5c2430']
}
// Shape, body, trim, gem and crests.
const helmDesigns={
  helmBoar:['nasal','#8c7a68','#e8dcb8','#ffffff','tusks'],
  pithelm:['miner','#7c8698','#c8843c','#ffd060'],
  hood:['hood','#5c8040','#a88a4c','#c8e08a'],
  cowl:['wrap','#8c8878','#c8bc98','#9ae0c0'],
  swamp:['mask','#c8d0b0','#5c8040','#8ce070','reeds'],
  visor:['visor','#a09070','#b8602c','#ffffff'],
  diadem:['crown','#5c3a30','#e09838','#ff6a2c','flames'],
  jackhood:['hood','#3c3844','#a83238','#ffd060','feather'],
  ashcrown:['great','#5c565c','#c8743c','#ff7a2c','spikes'],
  citycap:['kettle','#8a5c38','#5c7ca8','#ffffff'],
  lampCap:['kettle','#a07c48','#e0ac4c','#ffd860','lamp'],
  vanguard_head:['great','#8c9cb4','#e0ac4c','#d83c3c','plume'],
  ranger_head:['hood','#3c7c54','#e0a860','#8ce07a','feather'],
  arcanist_head:['cowl','#6c48a8','#60d8f0','#b0f4ff','star'],
  vault_vanguard_head:['great','#a8583c','#f0c888','#f89b5d','wall'],
  vault_ranger_head:['hood','#24707c','#e8b060','#67eddf','reeds'],
  vault_arcanist_head:['hood','#6c509c','#a6e8dc','#e0b8ff','mitre'],
  court_vanguard_head:['great','#4c4680','#ffe698','#c8b0ff','crescent'],
  court_ranger_head:['hood','#342f58','#a69af5','#ffe698','crescent'],
  court_arcanist_head:['cowl','#443c78','#ffe698','#ff9ac0','halo'],
  sunrise_vanguard_head:['great','#a03838','#ffc860','#ff7a30','flames'],
  sunrise_ranger_head:['hood','#1c7c74','#ffc860','#59e8b3','wings','beak'],
  sunrise_arcanist_head:['hood','#9c4c9c','#91ebff','#ffa0e8','shards']
}
// Crafted quality adds colored trim, then runes, a guard gem and crests.
;['#7a4b32','#4f9c58','#4d8fd6','#e8b84a'].forEach((trim,i)=>{
  const q=i+1,gem=q>3?'#c991ff':'#8fe0ff'
  armDesigns['shiv'+q]=['dagger','#d0804c',trim,gem,'#8a5a38',q]
  armDesigns['thorn'+q]=['great','#4c9484',trim,gem,'#8a5a38',q]
  armDesigns['ironAxe'+q]=['axe','#94a0b0',trim,gem]
  helmDesigns['silverHelm'+q]=['nasal','#a8b8cc',trim,q===3?'#5aa0f0':'#d84860',...(q>2?['plume']:[]),...(q>3?['wings']:[])]
})
const blankTile=()=>Array.from({length:16},()=>Array(16).fill('.'))
function inlayRow(row,quality){
  if(quality<2||!row.includes('rtw'))return row
  const guard=row.lastIndexOf('t')
  return [...row].map((ink,i)=>i===guard&&quality>2?'e':ink==='w'&&(i-guard)%2===0?(quality>3?'e':'t'):ink).join('')
}
function armGrid(tile,quality=1){
  const rows=tile.split('/'),center=rows.findIndex(row=>/^\.?[htr]/.test(row)&&/rrr|^trr/.test(row)),grid=blankTile()
  rows.forEach((row,j)=>{
    const across=j-center
    ;[...inlayRow(row,quality)].forEach((ink,i)=>{
      const x=i+Math.ceil(across/2),y=15-i+Math.floor(across/2)
      if(ink!=='.'&&grid[y]?.[x])grid[y][x]=ink
    })
  })
  return grid
}
function helmGrid(tile,crests){
  const shaded={l:'m',m:'d',d:'x',h:'t',t:'u',c:'e',e:'f'},grid=blankTile()
  const mirror=(drawing,top)=>drawing.split('/').forEach((row,y)=>[...row].forEach((ink,x)=>{
    if(ink==='.'||!grid[y+top])return
    grid[y+top][x]=ink
    grid[y+top][15-x]=shaded[ink]||ink
  }))
  mirror(tile,0)
  for(const crest of crests){
    if(crest==='feather')helmFeather.split('/').forEach((row,y)=>[...row].forEach((ink,x)=>{if(ink!=='.')grid[y+1][x+1]=ink}))
    else mirror(...helmCrests[crest])
  }
  return grid
}
const armorySprites=new Map()
export function hasArmoryArt(id){return Object.hasOwn(armDesigns,id)||Object.hasOwn(helmDesigns,id)}
export function armorySprite(id,size){
  if(!armorySprites.has(id)){
    let grid,ink
    if(armDesigns[id]){
      const [shape,body,trim,gem,grip,quality]=armDesigns[id]
      grid=armGrid(armTiles[shape],quality)
      ink={...relicInk(body,trim,gem),w:blendInk(body,'#ffffff',.72),...(grip?{r:grip}:{})}
    }else{
      const [shape,body,trim,gem,...crests]=helmDesigns[id]
      grid=helmGrid(helmTiles[shape],crests)
      ink=relicInk(body,trim,gem)
    }
    armorySprites.set(id,compileTile(grid.map(row=>row.join('')).join('\n'),ink))
  }
  return `<svg width="${size}" height="${size}" ${armorySprites.get(id)}</svg>`
}
