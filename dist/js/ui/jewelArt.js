import { compileTile } from './fishSprite.js'
import { relicInk } from './relicArt.js'

// Rings and necklaces on the shared 16-pixel grid. The left half of a band or chain is mirrored in shade.
// Ink letters match relicArt.js: l m d x body, h t u trim, c e f gem, w white, r cord.
const jewelBands={
  plain:'......../......../......../......../.....hhh/...hhttt/..hht.../..ht..../.hht..../.ht...../.ht...../.hht..../..ht..../..hht.../...hhttt/.....ttt',
  wide:'......../......../......../......../....hhhh/..hhhttt/.hhhtt../.hhtt.../hhtt..../hhtt..../hhtt..../hhtt..../.hhtt.../.hhhtt../..hhtttt/....tttt',
  twist:'......../......../......../......../.....hhm/...hhmmh/..hmm.../..mh..../.mhh..../.hm...../.mh...../.hhm..../..mh..../..hmm.../...mhhmm/.....mmh',
  studded:'......../......../......../......../.....hhh/..mhhttt/..hht.../.mht..../.hht..../mht...../.ht...../.hht..../.mht..../..hht.../..mhhttt/....mttt',
  fineChain:'ht....../.t....../.ht...../..t...../..ht..../...ht.../....hh../.....hh.',
  heavyChain:'hh....../hut...../.hh...../.tuh..../..hhh.../...tuh../....hhh./.....tuh',
  cord:'rr....../.r....../.rr...../..rr..../...r..../...rr.../....rr../.....rrr',
  thin:'......../......../......../......../......hh/....hhtt/...ht.../..ht..../..h...../.ht...../.ht...../..h...../..ht..../...ht.../....hhtt/......tt'
}
const jewelTops={
  cab:'..cccc../.cwceee./.cceeef./.ceeeef./.eeeeff./..ffff..',
  emerald:'.cccccc./ccwceeef/cceeeeef/ceeeeeff/.ffffff.',
  nightmoon:'c..ww..e/cw.ww.ef/cce..eef/.cceeef./..ceef..',
  sigmoon:'..cccc../.cce..../.ce...../.ce..w../.cee..../..eeee..',
  nugget:'...ll..../..lwlmm../.lllmlmd./.lmlmmmd./..mmmdd..',
  leaves:'.l....l./.ll..mm./.lmllmd./..lmmd../...md...',
  wolf:'.l.ll.m./.l.ll.m./l......m/..lmmd../.lmmmmd./.lmmmmd.',
  bear:'.ll..mm./.lllmmm./llkllkmd/lllllmmd/.llkkmd./..lmmd..',
  guild:'.hhhhhh./hmeeeemu/hmmeemmu/hmmeemmu/hmeeeemu/.tuuuuu.',
  leafsig:'.hhhhhh./hmmmecmu/hmmeecmu/hmeeemmu/hmemmmmu/.tuuuuu.',
  amber:'..cccc../.cweeef./ccekeeef/ceekkeff/.eekeff./..ffff..',
  scale:'...lm.../..llmm../.lltumd./.ltllud./..lltd../...ld...',
  tusks:'.hhhhhh./hcmmmmcu/hcemmecu/hmcemcmu/hmmmmmmu/.tuuuuu.',
  bell:'...cc.../..ceee../..ceef../..ceef../.cceeff./...cc...',
  planet:'...ccc..../..cceee.../h.ceeeef.h/thhhhttttu/..eeeff.../...fff....',
  bead:'...cc.../..cwee../..ceef../...ff...',
  apple:'....mm../...lm.../.ceeeee./.cweeef./.ceeeef./..eeff..',
  embers:'..e...e../.eee.eee./.ece.ece./.ewe.ewe./ttttttttt',
  comb:'..cce.cce../..eef.eef../.........../cce.cce.cce/eef.eef.eef',
  link:'.llll...../ll..mccc../lm..mc.ee./.mmmmc..ef/....eefff.',
  ember:'....e.../..e.ee../..eece../.eeccee./.eewwce./..ecce..',
  knot:'.hh..mm./hhhhmmmm/.mmhhm../..mmhhh./mmmm.hhh/.mm...h.',
  wings:'ll......mm/llll..mmmm/.lllccmmm./..llceemm./...lffm...',
  ice:'c..cc..e/cc.ce.ee/.ccceee./.cwceef./..ceef..',
  leaf:'....llm./..lllmm./..lltmmd/..ltmmd./...tdd..',
  sunrise:'...cc.../c.cwwe.e/.cwwwwe./.cwwwwe./hhhttttu',
  wick:'..hhtt../..cwee../.cwxxef./.cexxef./.cceeff./..eeff..',
  whistle:'...hh.../hhhhhhu./hlwwmmmu/hllmxxmu/.uuhmmmu/...hmmu./....uu..',
  medal:'.ll..mm./.ll..mm./..hhtt../.hxxxxt./hxxwexxt/hxxeexxt/.hxxxxt./..uuuu..',
  lark:'.....hh./h...hhwe/hhhhhht./.hhhtt../..htt.../...u....',
  trio:'...cc.../..cwee../.cceeff./cwe.f.cwe/ceee.ceef/.ff...ff.',
  note:'.hhhhhh./hmmceemu/hmmcmemu/hmcemmmu/hmeemmmu/.tuuuuu.',
  flame:'.hhhhhh./hmmemmmu/hmmeeemu/hmeccemu/hmecwemu/.tuuuuu.',
  wave:'...cccc./.ccceeee/.cce...e/cceee.../cceeeeef/.eeeeff.',
  eclipse:'..cccc../.cxxxxe./cxxxxxxe/cxxxxxxe/.cxxxxe./..eeee..',
  vow:'.h.hh.t./.hhhttt./.cc.ee../ccwceef./.cceef../..eef...',
  equinox:'..hhtt../.hwwxxt./hwwcfxxt/hwwcfxxt/.hwwxxt./..hhtt..',
  kiln:'.ll..mm./llcmmcmd/lleeeemd/.lmeemd./..lemd../...md...',
  fang:'..hhtu../..tttu../..wwll../..wllm../..wllm../...wlm../...llm../....lm../....m...',
  wingem:'l......m/ll.tt.mm/lllccmmd/.llceemd/..ceef../...ef...',
  ashlink:'..llmm../.lm..md./.lm..md./.lm..md./..mmdd../..ecce../...ef...',
  icefang:'hhhttttu/.cc..ce./.cw..ce./.ce..ee./..e..e../..e..f..',
  seedpod:'...hh.../..httu../.mccced./.mccwed./mcceceed/mcehheed/mcehteed/.meheed./..mddd..',
  locket:'.ll..mm./lllhmmmd/llceemmd/lmceemmd/.lmemmd./..lmmd../...md...',
  shard:'...hu.../..cce.../..cwee../.ccwee../.cceeef./..ceef../..cef.../...ef.../...f....',
  kite:'...lm.../..llmm../.lllmmm./hhhttuuu/.lllmmd./..llmd../...ld.../...e..../....e...',
  umbra:'.hh..tt./hxxhtxxt/hxxxxxxt/hxxwexxt/.hxxxxt./..hxxt../...ht...',
  scarf:'................/.....llllll...../...llllllllmm.../..lllxxxxxxmmm../..llm......mmd../..lllm....mmmd../...llllllmmmd.../....tttttttt..../.....llmmm....../....lllmmmm...../....tttt.mmm..../....lllm..mmd.../....lllm..tttt../....llmm...mmd../....tttt...t.t../....t.t.........'
}
const pendantBands=['fineChain','heavyChain','cord']
// Band, top, trim, body and gem.
const jewelDesigns={
  fang:['cord','fang','#a88a5c','#e4d8bc','#ffffff'],
  skyward:['fineChain','wingem','#e0ac4c','#9cc4e8','#4aa8f0'],
  sash:['none','scarf','#e8c878','#b85040','#ffffff'],
  ashchain:['heavyChain','ashlink','#7c7880','#6c6470','#ff8a3c'],
  icefang:['fineChain','icefang','#b8c4d4','#9cc4e8','#7fd4ff'],
  seedheart:['cord','locket','#c8a050','#8c5a34','#7ccc50'],
  lensShard:['fineChain','shard','#e0ac4c','#8a8ac8','#c0a0ff'],
  outfit_crag:['cord','kite','#d8b050','#4a9a94','#f0785a'],
  firstSeed:['fineChain','seedpod','#a9cf58','#94603c','#ffac34'],
  heroic_cellar_ring:['twist','amber','#b07840','#8a4c24','#ffac34'],
  siege1_neck:['cord','wick','#9c7c50','#343c54','#6cd8e8'],
  siege2_neck:['fineChain','whistle','#d8b868','#c4a050','#6cd8e8'],
  siege3_neck:['heavyChain','medal','#d8b868','#7c4058','#6cd8e8'],
  fortyOne:['studded','lark','#e8b848','#6c5038','#ff8a3c'],
  umbraHeart:['heavyChain','umbra','#ffa030','#2c1c48','#ffd060'],
  moon:['plain','cab','#b8c4d4','#9cb0d0','#b8d0f0'],
  ruby:['plain','emerald','#c8784a','#8a3c30','#e0482c'],
  crescent:['wide','sigmoon','#b8c4d4','#3c3c78','#e8e4ff'],
  plainband:['plain','none','#c4ccd4','#8a929c','#ffffff'],
  nugget:['plain','nugget','#a88040','#e8b838','#ffffff'],
  vines:['twist','leaves','#a07840','#5ca848','#a0e070'],
  packring:['wide','wolf','#4c5268','#d4dce8','#ffd060'],
  lunarband:['plain','nightmoon','#8478c8','#4a4698','#ffe6a0'],
  signet:['wide','guild','#e0ac4c','#8c3040','#ffe6a0'],
  fox2:['plain','leafsig','#e0ac4c','#2c5c3c','#8cd868'],
  bear2:['wide','bear','#a07850','#8c5c38','#ffffff'],
  scorpion2:['twist','amber','#e0ac4c','#8a4c24','#f0982c'],
  drake2:['studded','scale','#e0ac4c','#e07830','#ffd060'],
  korrSeal:['wide','tusks','#6c7080','#7c2c30','#f0e4c8'],
  vesperRing:['plain','bell','#8c80b0','#6a5a8c','#e0b050'],
  orbitBand:['plain','planet','#b8c4d4','#6c78a8','#6c8cf0'],
  ring_vale:['twist','apple','#a87c4c','#5c9c44','#e04c3c'],
  ring_reach:['wide','embers','#b8603c','#8a3c28','#ffb040'],
  ring_downs:['plain','comb','#e8b040','#a87028','#ffd050'],
  ring_pass:['studded','link','#6c7688','#b4c0d0','#e8a840'],
  ring_fen:['twist','bead','#c8b078','#5c7c58','#5ab8ff'],
  ring_grove:['thin','planet','#d8c080','#7a6cd8','#d8d0ff'],
  ring_keep:['plain','ember','#6c7080','#5c4c50','#ff7a2c'],
  ring_shoal:['twist','knot','#d8c890','#3c86a8','#7df0ff'],
  ring_crag:['plain','wings','#cc7a48','#c8dce0','#a8f0c8'],
  ring_nave:['wide','note','#c8a050','#5a4a80','#e0b8ff'],
  ring_rime:['plain','ice','#a8c4d8','#5a94c0','#8fe0ff'],
  ring_briarwild:['twist','leaf','#b88848','#6ca840','#c8f07a'],
  ring_cinder:['wide','flame','#c8743c','#5c2420','#ff9a3c'],
  ring_zenith:['plain','sunrise','#f0c050','#c08a34','#ffd860'],
  outfit_nave:['plain','trio','#e0ac4c','#5a4a80','#b070f0'],
  heroic_hollowdeep_ring:['studded','kiln','#8c7470','#5c4c50','#ff8a2c'],
  heroic_belfry_ring:['twist','wave','#8cb0a8','#2f7c74','#4cd0c0'],
  heroic_moonfall_ring:['wide','eclipse','#8088b8','#30386c','#ffc860'],
  heroic_bellvault_ring:['wide','vow','#e0ac4c','#38505c','#40d8c8'],
  heroic_court_ring:['studded','equinox','#e8b860','#6a4a9c','#ffb45a']
}
function jewelGrid(band,top){
  const shaded={l:'m',m:'d',h:'t',t:'u'}
  const grid=Array.from({length:16},()=>Array(16).fill('.'))
  if(jewelBands[band])jewelBands[band].split('/').forEach((row,y)=>[...row].forEach((ink,x)=>{
    grid[y][x]=ink
    grid[y][15-x]=shaded[ink]||ink
  }))
  if(!jewelTops[top])return grid.map(row=>row.join('')).join('\n')
  const rows=jewelTops[top].split('/'),pendant=pendantBands.includes(band)
  const left=16-Math.max(...rows.map(row=>row.length))>>1
  rows.forEach((row,y)=>{
    const ink=[...row],start=ink.findIndex(v=>v!=='.'),end=ink.findLastIndex(v=>v!=='.')
    // A ring top hides the band behind it, including through its gaps.
    ink.forEach((v,x)=>{if(v!=='.'||!pendant&&x>start&&x<end&&start>=0)grid[y+(pendant?7:0)][x+left]=v})
  })
  return grid.map(row=>row.join('')).join('\n')
}
const jewelSprites=new Map()
export function hasJewelArt(id){return Object.hasOwn(jewelDesigns,id)}
export function jewelSprite(id,size){
  if(!jewelSprites.has(id)){
    const [band,top,trim,body,gem]=jewelDesigns[id]
    jewelSprites.set(id,compileTile(jewelGrid(band,top),relicInk(body,trim,gem)))
  }
  return `<svg width="${size}" height="${size}" ${jewelSprites.get(id)}</svg>`
}
