import { compileTile } from './fishSprite.js'
import { blendInk } from './bowArt.js'

// Cloaks and trinkets on the same 16-pixel grid as the bows, one design per item ID.
// A leading | mirrors the left half in shade. A leading + mirrors one quarter evenly.
// l m d x body from light to dark, h t u trim, w white, c e f gem, r cord or wood.
const cloakTiles={
  cape:'|.....tt./....lltt/...llmhc/..lllmdt/..llmmdf/..llmdmf/..llmdff/.lllmdff/.llmmdff/.llmdmff/.llmdmff/lllmdfff/llmmdfff/llmdmfff/ttttt.ff',
  fur:'|...l.ll./..llwlll/.llwlllh/.wlllmlc/.lmlmmdt/..mmmdxx/..mmdmxx/..mmdmxx/.mmmdxxx/.mmdmxxx/.mmdmxxx/mmmdmxxx/mmdmmxxx/mlmdm.xx/l.l.l..x',
  hood:'|......ll/.....lmm/....llxx/....lmxx/....lmxx/....llmx/...tthtc/...llmdm/..lllmdm/..llmmdm/..llmdmm/.lllmdmm/.llmmdmd/.llmdmmd/.ttttttt',
  rag:'|......ll/.....lmm/....llxx/....lmxx/....lmxx/....llmx/...llmmm/...llmdm/..lllmdm/..llmmdm/..llmdmm/.lllmdmm/.l.mmd.d/.l.m.d.d/...m....',
  noble:'|...hh.../..hhth.t/..thhtth/.lttttuc/.lllmmdt/..llmdff/..llmdff/..llmdff/.lllmdff/.llmmdef/.llmdmff/.llmdfff/lllmdffe/llmdmfff/hthtt.ff',
  scale:'|.....tt./....llht/...lmltc/..lmllmt/..mllmdf/..llmlff/..lmllff/.lmllmff/.mllmlff/.llmllff/.lmllmff/lmllmfff/mllmlfff/.dm.dfff/......ff'
}
const relicEmblems={
  bell:'..h.../.htu../.htu../htttu./..e...',
  flake:'c.c.c./.ccc../cc.cc./.ccc../c.c.c.',
  flame:'..e.../.ee.../.ece../eecce./.ece..',
  leaf:'...cc./.ccee./.cece./.ceee./c.....',
  peak:'..c.../.ccc../.cee../ceeee./e.e.ee',
  reeds:'c...c./c.e.c./.ce.e./.e.e../.eee..',
  scarab:'e.e.e./.ccc../.cee../.cee../e...e.',
  star:'..c.../..c.../cceec./..e.../.e.e..',
  stars:'c....c/..w.../....c./.c..../...w..',
  sun:'c.c.c./.eee../cewec./.eee../c.c.c.',
  lark:'....cc/c..ccw/cccccc/.cccc./...c..',
  wave:'..cc../.c..e./.c..../ee..ce/..ee..'
}
// Cut, cloth, trim, gem and the emblem stitched on hooded backs.
const cloakDesigns={
  cloak:['fur','#7e8894','#c9a050'],
  veil:['hood','#4a4698','#e8d28a','#d8dcff','stars'],
  furwrap:['fur','#9a6c44','#7a4b32'],
  marshhide:['scale','#5c7c46','#a88a4c','#8a7440'],
  shroud:['rag','#6c7686','#8a929c'],
  rimecloak:['noble','#5a94c8','#e6f5ff','#8fd8ff'],
  starveil:['hood','#6c3f9c','#ffd76a','#ffe9a0','star'],
  fox0:['fur','#c8622c','#e8c890'],
  bear0:['cape','#7c5236','#b88a58','#5a3a2c'],
  scorpion0:['rag','#c89a5c','#8a5a38','#7a3c24','scarab'],
  drake0:['scale','#b04a3c','#e8b84a','#4a5a9c'],
  choirCloak:['noble','#8c3848','#e8c060','#5a3a9c'],
  heroic_hollowdeep_back:['rag','#5a4a48','#ff8a3c','#ff7a30','flame'],
  heroic_belfry_back:['hood','#2f7c74','#d8c070','#b8e08a','reeds'],
  heroic_moonfall_back:['noble','#3c4c94','#c8d4f0','#a05ac8'],
  heroic_bellvault_back:['hood','#38505c','#ffc16d','#67eddf','bell'],
  heroic_cellar_back:['hood','#4c7c48','#e0a040','#ffb84c','leaf'],
  siege1_back:['cape','#56637c','#b89c60','#6cd8e8'],
  siege2_back:['hood','#7c4058','#d8b868','#6cd8e8','lark'],
  siege3_back:['noble','#3c4c70','#d8b868','#6cd8e8'],
  heroic_court_back:['noble','#6a4a9c','#ffc070','#e0568a']
}
// Body, trim, gem, drawing and an optional mark.
const trinketDesigns={
  charm:['#4fae54','#d8e08a','#6fe3ff','..........ll/.......lllml/.....llllmml/....lllmtmm/...lllmtmmd/..lllmtmmd/..lllttmmd/..lltmmmd/..ltmmmdd/..tmddd/.tt/tt'],
  idol:['#d89a3c','#e8a83c','#ff5a3c','|......h/..h...t/...h.hh/....hhh/.h.hhtt/..hhkkt/...hhtt/....hku/..hhutt/.hhtttc/.ht.tce/.ht.ttc/..hhuuu/.hhtttt/.uuuuuu'],
  hagstone:['#7c8290','#c0a878','#8cff9c','|......r/.....rr/...lllr/..lllmm/.lllmme/.llmme./.llme../.llme../.lmmme./.lmmmme/..mmmmm/...dddd'],
  pyreheart:['#e8502c','#ffb83c','#6fe3ff','......l...../..l..ll..l../..ll.lml.ll./.lmlllmllml./.lmmhmmhmmm./llmhwhhwhmml/lmmhhwwhhmmm/.mmhhwwhhmm./.dmmhhhhmmd./..dmmhhmmd../...dmmmmd.../....dmmd..../.....dd.....'],
  bead:['#c0583c','#f0d080','#4fb8c8','rr........../.rr........./..rrlll...../...lllmm..../..lltttmmm../.lltteettmm./.llmttttmmd./.ttmmmmmttd./..uttttttu../...mmmddrr../....ddd..rr./..........rr'],
  purse:['#e8d8b0','#d89a34','#6fe3ff','|...tttt/.tthhhh/.thhhtt/thhttxx/thhtxll/thhtxlx/thhtlll/thhttxl/thhtxll/.thhhtt/.uthhhh/...uuuu'],
  totem:['#a06c3c','#4f9c78','#ffd76a','|l...ll/lllllm/llkwlm/lllllm/.lmttt/..llll/tttttt/.lkelm/.lllmm/.llkkk/.lllmm/..tttt/..uuuu'],
  cutpurse:['#d8d0c0','#a04ac0','#6fe3ff','.lllllm......./lkkllkkm....../lkkllkkm....../llllllmm....../lkkllkkm....../lkkllkkhhhhhh./.mmmmmhwwhhwwt/......hwwhhwwt/......hhhhhhtt/......hwwhhwwt/......hwwhhwwt/.......uuuuuu.'],
  ironjaw:['#e0d0ac','#d89a3c','#6fe3ff','..........ttt./.........thxxt/.........thxxt/t........lttt./tt......lllm../.ll.....llmm../.lll...lllm.../..llltllllmm.../..lllhtlmmm..../...lmhtmmm...../....mmmdd......'],
  eclipse:['#2c1c48','#ffa030','#6fe3ff','+......h/.h...tt/..t.thw/...thwx/..thwxx/.tthxxx/htwxxxx'],
  fallingStar:['#4a6cc0','#ffd34a','#6fa8ff','............ee/..........ece./.....h...ec..e/.....h..ec..e./....hhhec..e../hhhhwwhhhh..../.hhwwwwhht...../..hhwwhht....../..hhhhhht....../.hhht.hhtt...../.tt.....tt.....'],
  glassEye:['#dfe8ec','#e8902c','#ffd060','|t...ll./.tlllll/.llllll/.llhhhh/llhhtth/llhttuk/llhttkk/llhttkk/llhttuk/.lhhtth/.mlhhhh/.tmmmmm/t...dd.'],
  nightPrism:['#5a3cb0','#c0a8ff','#ffe9ff','......l...../.....lld..../.....lld..../....llldd.../....lllmd.../...llllmdd../...lcllmmd../..llllemmdd./..lllllmcmd./.llellllmmdd/.lllllllmmmd/llllllllmmmdd/.mmmmmmddddd'],
  relic_vale:['#5c8c4c','#b8863c','#7cc05c','|.....tt/....tt./....ttt/...hhtt/..hhttt/..hhttt/..hhttt/..heett/.heeeet/.uuuuuu/hhhtttt/......./......u'],
  relic_reach:['#d8502c','#ffb03c','#6fe3ff','....llll..../..lllllmm.../.llmm.mmmd../.lm.....mmd./.l......tttu./........mmd./.......lmmd./......ttttu./.....llmmd../....lllmmd../....ttttu.../.....mmd....'],
  relic_downs:['#c09030','#e8b84a','#6fe3ff','|....ttt/..tthhh/.thhhhh/.thhuuh/.hkkkhh/.hhkkht/.hhhhht/.hhhhht/..hhkkk/..uhhhh/...uttt/.....uu'],
  relic_pass:['#9aa6b4','#e0ac4c','#6fe3ff','.llll........./llllmm......../ll..mm......../ll..mm......../lmmmhht......./.mmmh.tt..w.../....tt..w...../.....t.w.t..../.....w..tt..../...w..hh.tlll./.......hhlllmm/........ll..mm/........ll..mm/........lmmmmm/.........mmmm.'],
  relic_fen:['#1c2c44','#a8794a','#5ab8ff','|.....rr/....r../...tttt/..uuuuu/...txxe/...txxe/...txec/...txec/...teec/...txee/..uuuuu/..ttttt'],
  relic_grove:['#7a6cd8','#e8d28a','#b8c8ff','+......c/......c/...e..c/....e.w/.....ew/..e.eww/ccccwww'],
  relic_keep:['#c03c3c','#e0c894','#6fe3ff','..hhhhhhhhh./.hhhhhhhhhht/.uuhhhhhhhht/...hhhhhhhh./...hrrrrrhh./...hhhhhhhh./...hrrrhhhh./...hhhhhhll./..hhhhhhlmml/.hhhhhhhlmmm/.uuuuuuu.dd.'],
  relic_shoal:['#c88a9c','#e8d28a','#d8c8e8','|...ll.l/.lllmll/llmllml/llmmlml/.lmmlml/..mmdmd/...xxww/..xxwww/ddxxwww/lmdxwww/.lmmdcc/..ddmmm'],
  relic_crag:['#2a2040','#ffe45a','#9a5ae0','....rrrr..../....uuuu..../....wxxw..../...wxxxxw.../..wxxxhxxw../.wxxxhhxxxw./.wxxhhhhxxw./.weeeehheew./.weeehheeef./.weeeheeeef./..weeeeeef../...wffffw...'],
  relic_nave:['#5cc8c8','#e8d28a','#6fe3ff','|..lll../.lwwll./lwwllll/lwlllmm/llllmmm/lllmmmd/.llmmdd/..lmmdd/...mmdd/....mdd/.....dd/......d'],
  relic_briarwild:['#6cb84c','#d09448','#6fe3ff','....ll..ll../...llmllmd../....lmmmd.../......md..../.....rrrr..../...rrrrrrrr../..rururururu./..hhhhtttttu./..hwhhttttuu./...hhhttttu../...hhhtttuu../....hhtuu.../......uu....'],
  relic_cinder:['#5c4c50','#e0ac4c','#ff8a2c','.....ll.mm../..ll.ll.md../.llllllmmdd./llllellmmmdd/lllleellmedd/llmmmecmeedd/.lmmeccemdd./.lmmmecmddd./..mmeemmdd../...memmdd.../....edd...../.....d......'],
  relic_zenith:['#2c2440','#e8b84a','#6fe3ff','|.tttttt/..uuuuu/...wxxx/...wxhh/...wxhh/....whh/.....wh/....wxh/...wxxh/...wxhh/...whhh/..uuuuu/.tttttt'],
  vaultChime:['#3fb8b0','#ffc16d','#6fe3ff','|.....tt/.....t./hhhhttt/uuuuuuu/.r..r../.ll.ll./.lm.lm./.lm.lm./.lm.lm./.ll.lm./....lm./....ll.'],
  heroic_hollowdeep_trinket:['#5c5074','#9c6c50','#ff8a2c','|..l..../..ll..l/...llll/..lllmm/..leelm/..lleem/..lllmm/...lkek/....lmm/..lllmm/.llmdme/.lm.dee/.ll.dme/...llmm/.tttttt'],
  heroic_belfry_trinket:['#5c8c7c','#7c9c8c','#8cf0d0','...tt......./..t..t....../..t..t....../...tt......./...hht....../....hht...../.....hht..../......hhelt./.....ehhttttu/.....hhhtettu/.....hhetttuu/......htttuu./.......uuu..'],
  heroic_moonfall_trinket:['#30386c','#d8c070','#6fb8ff','....tttttt../..tt..e..ctt/.t...e..cc.t/.t..e.eccc.t/t...eeccc...t/t..eewwce...t/t..ewwwe....t/t..ewwe.....t/.t..ee.....t./.tt.......tt./..uttttttu../....uuuu....'],
  heroic_bellvault_trinket:['#3c3450','#c8a050','#67eddf','|.....tt/....tt./....ttt/...lltt/..llmmm/..lmmme/..lmmec/..lmmme/.llmmme/.tttttt/lllmmmm/......./.....ce'],
  heroic_cellar_trinket:['#b06c34','#e0a040','#ffac34','|....lll/...lllc/..llccc/.llccxc/.lwwccx/.lwwwcx/.lcwwwx/.lccwwx/.lcwwcx/.mccccx/..mcccc/...mmcc/....mmm'],
  heroic_court_trinket:['#6a4a9c','#ffa030','#e87a3c','|......h/.h....h/..h..hh/....hhh/...hhhw/h..hhww/.hhhwww/..hhwww/lllllll/.mmmmmm/...ehhh/..mmmmm/....eee/...mmmm'],
  siege1_trinket:['#6c7690','#9c7c50','#6cd8e8','|....tt/...t../...t../..tttt/.tuuuu/.lexxx/.lexcc/.leccw/.lexcc/.lexxx/.tuuuu/..mmmm'],
  siege2_trinket:['#7c4058','#d8b868','#6cd8e8','|.....t/....tt/..tttt/.thhhh/thhhhh/.leexx/.lexcc/.lxccw/.lxcww/.lxccw/.lexcc/thhhhh/..mmmm'],
  siege3_trinket:['#3c4c70','#e0c070','#6cd8e8','|......h/.....hh/t...hhh/tt.thhh/.tthxxx/..thxec/..thxcw/..thxww/..thxcw/.tthxec/tt.thhh/t..uuuu/...uu..'],
  relic_rime:['#1c4c80','#d8ecf8','#4aa8f0','|......c/.e...cc/..e.ttt/..ettxx/..ttxxx/.etxxxx/cctxxxx/cctxxxx/.etxxxx/..ttxxx/..ettxx/..e.ttt/.e...cc/......c','.....w/....ww/..www./..eee./.ee.../.e....']
}
// Each regional march has a badge, compass and reliquary in its own colors.
const relicRegions=[
  ['shoal','#3c86a8','#d8c890','#7df0ff','wave'],
  ['crag','#6f8a86','#cc7a48','#a8f0c8','peak'],
  ['nave','#6a5a8c','#c8a050','#d09cff','bell'],
  ['rime','#5a94c0','#d0e4f0','#b8f0ff','flake'],
  ['briarwild','#5c8038','#b88848','#c8f07a','leaf'],
  ['cinder','#8a3c30','#e8983c','#ff9a3c','flame'],
  ['zenith','#c08a34','#fff0b0','#ffe48a','sun']
]
const relicBadge='|...tttt/..tlllm/.tllmmm/tllmmmm/tlmmmmm/tlmmmmm/tlmmmmm/tlmmmmd/tllmmdd/.tlmddd/..tlddd/...tldd/....utt/......u'
const relicCompass='|......t/.....t./....uttt/..tthhhh/.thhxxxx/.thxxxxx/thxxxxxx/thxxxxxx/thxxxxxx/thxxxxxx/.thxxxxx/.thhxxxx/..uthhhh/....uuuu'
const relicShrine='|......hh/.h...hhc/.hh.hhte/..hhhttt/...thhhh/..thxxxx/.hthxxxx/hhhxxxxx/.hhxxxxx/..hxxxxx/..thxxxx/.hhtxxxx/hhttuuuu/.uuuuttt'
const relicNeedle='.....w/....ww/..www./..eee./.ee.../.e....'

const relicDesigns=new Map()
for(const [id,[cut,cloth,trim,gem,emblem]] of Object.entries(cloakDesigns))relicDesigns.set(id,[cloakTiles[cut],relicInk(cloth,trim,gem),relicEmblems[emblem],9])
for(const [id,[body,trim,gem,tile,mark]] of Object.entries(trinketDesigns))relicDesigns.set(id,[tile,relicInk(body,trim,gem),mark,5])
for(const [id,body,trim,gem,emblem] of relicRegions){
  relicDesigns.set(id+'Token',[relicBadge,relicInk(body,trim,gem),relicEmblems[emblem],4])
  relicDesigns.set(id+'Charm',[relicCompass,{...relicInk(body,trim,gem),x:relicShade(body,.6)},relicNeedle,6])
  relicDesigns.set(id+'Crown',[relicShrine,relicInk(body,blendInk(trim,'#f0b440',.55),gem),relicEmblems[emblem],7])
}
function relicShade(color,k){return blendInk(blendInk(color,'#000000',k),'#2a1840',.2)}
export function relicInk(body,trim='#e0ac4c',gem='#6fe3ff'){
  return {k:'#07060c',l:blendInk(body,'#fff2c8',.38),m:body,d:relicShade(body,.38),x:relicShade(body,.62),h:blendInk(trim,'#ffffff',.5),t:trim,u:relicShade(trim,.42),
    w:'#f8fcff',c:blendInk(gem,'#ffffff',.55),e:gem,f:relicShade(gem,.42),r:'#8a5a38'}
}
function relicGrid(tile,mark,top){
  const shaded={l:'m',m:'d',d:'x',h:'t',t:'u',c:'e',e:'f'}
  let rows=tile.replace(/^[|+]/,'').split('/')
  if(tile[0]==='|')rows=rows.map(row=>row+[...row].reverse().map(ink=>shaded[ink]||ink).join(''))
  if(tile[0]==='+'){
    rows=rows.map(row=>row+[...row].reverse().join(''))
    rows=[...rows,...rows.slice().reverse()]
  }
  const left=16-Math.max(...rows.map(row=>row.length))>>1,up=16-rows.length>>1
  const grid=Array.from({length:16},()=>Array(16).fill('.'))
  const stamp=(lines,x0,y0)=>lines.forEach((row,y)=>[...row].forEach((ink,x)=>{if(ink!=='.')grid[y+y0][x+x0]=ink}))
  stamp(rows,left,up)
  if(mark)stamp(mark.split('/'),5,top)
  return grid.map(row=>row.join('')).join('\n')
}
const relicSprites=new Map()
export function hasRelicArt(id){return relicDesigns.has(id)}
export function relicSprite(id,size){
  if(!relicSprites.has(id)){
    const [tile,ink,mark,top]=relicDesigns.get(id)
    relicSprites.set(id,compileTile(relicGrid(tile,mark,top),ink))
  }
  return `<svg width="${size}" height="${size}" ${relicSprites.get(id)}</svg>`
}
