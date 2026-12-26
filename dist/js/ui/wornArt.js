import { compileTile } from './fishSprite.js'
import { relicInk } from './relicArt.js'
import { blankTile,mirrorArt,stampArt } from './armoryArt.js'

// Chests, legs, shoulders and shields are left halves, mirrored in shade.
// Boots are drawn once and stamped as a pair. Gloves are drawn whole.
// Ink letters match relicArt.js: l m d x body, h t u trim, c e f gem, r leather.
const wornTiles={
  cuirass:'..lll/.llllm/.lllmmhh/.lllmmmt/..llmmmm/..lllmmm/..llllmm/..ldmmmm/..lldddm/...lmmmm/...ldddd/...hhttt/..lllmmm/..llmmmm/..lm.mmm',
  mail:'..hh/.llmhh/lllmmhhh/llmlmlmt/lmlmlmlm/mm.mlmlm/l..lmlml/...mlmlm/...lmlml/...hhhtt/...lmlml/..lmlmlm/..mlmlml/..l.l.lm',
  jerkin:'..ll/.lllmhh/.llmmmhh/..lmmmmr/..lmmmhr/..llmmmr/..lllmhr/..llmmmr/..llmmhr/..rrrrrt/..llmmmx/..llmmmx/.lllmmm/.hhhhtt',
  coat:'..hh/.llhhh/lllmhhh/llmmmhhx/llmmmmhx/lm.lmmhx/lm.lmcmt/hh.lmmmt/...rrrrh/...lmmmt/..llmcmt/..llmmmt/.lllmmmt/.llmmmmt/.hhhhhht',
  hauberk:'..hhh/.hlllh/.lllmmhh/.mlllmmt/..hhtttt/..llllmm/..hhtttt/..llllmm/..hhtttt/...lllmm/...rrrrh/..lllmmm/..lmlmlm/..ld.ldm',
  greaves:'.hhhhhhh/.ttttttt/.lllmmmm/.lllmmm/.llmmm/.llmmm/.hhttt/.hwhtt/.hhttt/..llmm/..llmm/..lllm/..hhtt/.lllmmm',
  hide:'.rrrrrrh/.lllmmmm/.lllmmmd/.lllmmm/.llmmm/.llhtm/.lmhtm/.llmmm/.llmmm/.lllmm/..llmm/..rrrr/..llmm/.hhhtt',
  wader:'..r/..r/..r/.hhhhhhh/.lllmmmm/.lllmmmm/.lllmmm/.llmmm/.llmmm/.hhttt/.lllmm/.lllmm/.llmmm/.lllmmm/.xxxxxx',
  bark:'.hhhtt.h/..tthhtt/.llmdmmm/.ldlmmdm/.lmlmm/.lmldm/lllmmm/.hlmdm/hhtmm/..lldm/..lmlm/..ldmm/..lmdm/.lldmmd',
  spaulder:'..rr/.rlllr/.lllllm/lllllmm/llllmmmr/hhhttt.r/llmmm/hhttt/lmmm/.hh',
  garrison:'....hhh/..hhlllh/.hlllllm/.lllwwmm/hllwxwxm/lllwwwmm/hhh.w.tt/llllmmm/hhhttt/llmm/hht',
  storm:'....cc/...ce/.hhcchh/hllleltt/llllmmmm/.llhhmmm/hlllmmm.h/.llmmm/hhllmm/..llm/..hht/...h',
  jaw:'w..w/hw.hw/hhhhhh/.llllmm/lllllmmm/lllmmmmt/hhhhttt/w.w.w/llllmm/lllmmm/hhhtt/.w.w',
  briar:'...h..c/.hh.hcce/hhtthhet/.llmllm/lhlmmlmm/llhlmmht/.hlmmht/h.llmm/hhlm.h/.lm.hh/..h',
  heater:'.hhhhhhh/.hlllllh/.hlllllh/.hlllllh/.hlllllh/.hllllmh/.hllllmh/.hlllmmh/..hllmmh/..hllmmh/...hlmmh/....hmmh/.....hhh/......hh',
  round:'.....hhh/...hhlll/..hlllll/.hlllhhh/.hllhlll/hlllhlll/hllhllhh/hllhlhcc/hllhlhcc/hllhllhh/hlllhlll/.hllhlll/.hlllhhh/..hlllll/...hhlll/.....hhh',
  dented:'.....rrr/...rrlll/..rllllm/.rlhllmm/.rlllllm/rlllmxml/rllllxhh/rlhlmhhc/rllllhhc/rlllllhh/.rlllldl/.rlhllmd/..rllllm/...rrlll/.....rrr',
  tower:'..hhhhhh/.hhlllll/.hllllll/.hlhhhhh/.hlhllll/.hlhlllm/.hlhlllm/.hlhlllm/.hlhlllm/.hlhlllm/.hlhllll/.hlhhhhh/.hllllll/.hhlllll/..hhhhhh',
  kite:'....hhhh/..hhllll/.hlllllm/.hllllmm/.hllllmm/.hllllmm/.hllllmm/..hlllmm/..hlllmm/..hllmmm/...hllmm/...hllmm/....hlmm/....hlmm/.....hhm/......hh',
  crag:'...l..hh/..lll.hl/.llllhll/hlllmmhl/.hllllmh/.lhlllmm/.llhllmm/hllhllmm/.lllhlmm/.llllhmm/..lllhmm/..hlllhm/...lllhm/....llmh/.....lmh/......hh',
  plank:'..hhhhhh/.hllxllx/.hllxllx/.htttttt/.hllxllx/.hllxlll/.hlmxlhh/.hlmxlhh/.hllxlll/.htttttt/.hllxllx/..hlxllx/..hlxllx/...hhllx/.....hhh',
  bastion:'hh.hh.hh/hhhhhhhh/htttttth/.hlllllm/.hllllhh/.hlllhcc/.hllhccc/.hllhcww/.hllhccc/.hlllhcc/.hllllhh/.htttttt/..hllllm/...hlllm/....hhll/......hh',
  facet:'......hh/....hhll/..hhllll/.hllllll/.hllllhh/.hlllhcc/.hllhccw/.hllhccc/.hllhcce/.hlllhcc/.hllllhh/..hlllll/...hllll/....hlll/.....hhl/.......h',
  robe:'..hh/.hhlh/.llmhh/lllmmhh/lllmmmhc/llmlmmht/lm.lmmht/hh.lmmmt/...hhhhe/...lmmmt/..llcmmt/..llmmmt/.lllmmct/.llmmmmt/lllmmmmt/hhhhhhht',
  straps:'..ll/.lllmh/.hllmmh/.hhllmmh/..thllmm/..lthlmm/..llthlm/..lllthc/..lllmth/..rrrrrc/..llmmmx/.lllmmmx/.llmmm/.lmm/.hh',
  skirt:'.hhhhhhh/.tttttcc/.lllmmht/.lllmmht/.llmmmht/llllmmht/lllmcmht/lllmmmht/llmmmmht/lllmmmht/lcllmmht/llmmmmht/hhhhhhht/.t.t.t.t',
  eclipseguard:'h/hh..hhh/.hhhlllh/..hllccm/.hllcxcm/hlllmccm/hhhhttt/llllmm/hhhtt/lllm/hht',
  featherguard:'......hh/....hhll/..hhllmm/.lllmmmr/lllhmmrc/llhlmm.r/lhllm/hllhm/.lhlm/..hl/...h',
  capelet:'.....hhh/...hhllh/..hlllmh/.hllcmmh/.lllmmht/hllmmmhc/hlcmm.he/hllmm..h/hhhtt/c.c.c'
}
const wornMarks={
  stripes:['.....hhh/......../....hhhh/......../....hhhh/......../.....hhh',5],
  heart:['.....cc/....cccc/....cccc/.....cce/......ce/.......e',3],sun:['.....h.h/......hc/....hhcc/......hc/.....h.h',3],
  crown:['....h..h/....hh.h/....hhhc/....tttt',4],spikes:['w......./hw....../.hh',0],slash:['..c..c/..cc.cc/...c..c/...cc.cc/....c..c/....cc.c',3],
  gem:['......hh/.....hcc/.....hce/......tt',4],pads:['hhhh/hllhh/hhhht/.ttt',1],
  beltgem:['......cc',1],knees:['...w/..wcw/...w',6],star:['.......c/.......c/.....ccc/......cc/.....c.c',4],
  flame:['.......c/......cc/....c.cc/....cccw/....ccww/.....cww/......cc',4],cross:['......cc/......cc/...ccccc/...ccccc/......cc/......cc/......cc',3],
  chevron:['.......c/......cc/.....cc/....cc/...cc..c/......cc/.....cc',4],boss:['......hh/.....hcc/.....hcc/......hh',5],
  studs:['..h..h..',1],gate:['...h.h.h/..tttttt/...h.h.h/...h.h.h/..tttttt/...h.h.h/...h.h.h',3],wings:['h/hh/hhh/.hh/..h',2],
  runes:['....c/...cc/....c....',5],
  eclipse:['......hh/.....hcc/....hccx/....hcxx/....hcxx/....hccx/.....hcc/......hh',3]
}
const bootTiles={
  trail:'.hhhhh/.lllmm/.llmmd/.rrrrr/.llmmd/.llmmd/.lllmmm/.llllmmd/.lllmmmd/.xxxxxxx',
  runner:'.hhh/hhllm/.lllmm/hhlrrr/.llmmd/.llrrrr/.llllmmm/.lllhhmm/.hhhhhhh',
  quarry:'.llllm/.llmmd/.rrrrr/.llmmd/.llmmd/.rrrrr/.lllhhht/.llhhhtt/.llhhhtt/.xxxxxxx/.x.xx.xx',
  soft:'.h...h/.hhhhh/.lllmm/.llmmd/.lcmmd/.llmmd/..llmm/.lllmmm/.llllmmd/.hhhhttt',
  sabaton:'.hhhhh/.llllm/.hhttt/.lllmm/.llmmd/.hhttt/.lllmmm/.dlldmmd/.llmdmmd/.uuuuuuu',
  march:'hhhhht/hlllmt/.llmmd/.hhttt/.lllmm/.hcctt/.llmmm/.lllhhtt/.llhhhtt/.xxxxxxx/.w.w.w.w',
  moon:'..hh/.hh/.hh...h/.hhhhh/.lllmm/.lccmm/.lcmmd/.lccmm/.lllmmm/.llllmmd/.hhhhttt',
  fur:'.wwwww/wwwwwh/.whwhh/.lllmm/.llmmd/.rrrrr/.llmmmm/.lllmmmm/.whwhwhw/.xxxxxxx',
  comb:'.hhhhh/.lhlhl/.hlhlh/.lhlhl/.rrrrr/.llmmd/.lllmmm/.lhlhlmm/.hlhlhmm/.xxxxxxx',
  wrap:'.lllmm/.ttttt/.lllmm/.ttttt/.lllmm/.ttttt/.lllmmm/.llttmmd/.ttllttd/.hhhhhhh',
  scale:'.l.l.l/.lmlml/.mlmlm/.lmlmd/.hhttt/.lmlmd/.mlmlmm/.lmlmlmd/.mlmlmlw/.hhhhhtt',
  tall:'.hhhhh/.hhttt/.lllmm/.lllmm/.llmmd/.llmmd/.llmmd/.lllmm/.llllmmm/.llllmmd/.xxxxxxx',
  deck:'.wwwww/.ttttt/.lwlmm/.lllmm/.lwmmd/.llmmd/.llmmd/.llllmmm/.lwllmmd/.hhhhhhh',
  court:'.h...h/.hhchh/.lllmm/.hhttt/.llcmd/.lllmmd/.hhhttt/.lllmmmd/.hllmmhh/.uuuuuuu',
  strider:'hhhhhh/hlhlht/.tttt/.llmmd/.rrrrc/.llmmd/.rrrrc/.lllmmm/.llllmmd/.xxxxxxx',
  slipper:'.h.h.h/.hhhhh/.llmmd/.lcmmd/.llmmd/..llmm.h/.lllmm.h/.llllmmh/.hhhhttt'
}
const gloveTiles={
  glove:'....ll.ll/.ll.ll.ll.ll/.lm.lm.lm.lm/.lm.lm.lm.lm/.lm.lm.lm.lm/.lllmllmllmm/.llllllmmmmm.ll/.lllllmmmmmdllm/.llllmmmmmmmmm/..lllmmmmmmmd/...lllmmmmd/...rrrrrrr/...llllmmm/...hhhtttt',
  plated:'....ll.ll/.ll.dd.dd.ll/.dd.ll.ll.dd/.lm.lm.lm.lm/.hh.hh.tt.tt/.hhhhhhttttt/.llllllmmmmm.hh/.llhhhhhtmmdhhl/.lllllmmmmmmtm/..ddddddddd/...hhhttt/..lllllmmmm/.llllllmmmmm/.hhhhhhttttt',
  gauntlet:'....ll.ll/.ll.lm.lm.ll/.lm.hh.tt.lm/.hh.lm.lm.tt/.lm.lm.lm.lm/.lllmllmllmm/.hhhhhhttttt.ll/.lllllmmmmmdllm/.llllmmmmmmmmm/..lllmmmmmmd/...hhhttt/..lllllmmmm/..llllmmmmm/.hhhhhhttttt',
  mitt:'...wwhwh/..llllllmm/.llllllmmmm/.llllllmmmm/.lllllmmmmm/.lllllmmmmm.ll/.lllllmmmmmllm/.llllmmmmmmmm/..lllmmmmmm/...rrrrrr/..whwhwhwh/.wwhwhwhwht/..whwhwhwh',
  silk:'.....l.l/...l.l.l.l/...l.l.l.l/...l.l.l.m/...lllllmm..l/...lllmmmm.lm/...llmmmmmlm/....lllmmmm/.....llmm/.....hhtt/....lllmmm/....llcemm/...lllmmmmm/...hhhhtttt',
  grip:'....rr.rr/.rr.rr.rr.rr/.rr.rr.rr.rr/.hh.hh.tt.tt/.lm.lm.lm.lm/.lllmllmllmm/.lhlhlmtmtmm.rr/.lllllmmmmmdllm/.lllhhhttmmmmm/..lllmmmmmmd/...hhhhttt/...llllmmm/...hhhhttt',
  reed:'....rr.rr/.rr.rr.rr.rr/.rr.rr.rr.rr/.llllllmmmmm/.hlhlhlhtmtm.rr/.lhlhlhmtmtrrr/.hlhlhlhtmtrr/.lhlhlhmtmt/..rrrrrrrr/..hlhlhtmt/..lhlhlmtm/..hlhlhtmt/..rrrrrrrr',
  claw:'....w..w/.w..w..w..w/.wh.wh.wh.wh/.ll.ll.mm.mm/.lm.lm.lm.lm/.lllmllmllmm.w/.lllccllmmmm.wh/.llcceelmmmdllm/.lllceemmmmmmm/..lllmmmmmmd/...rrrrrr/..hllhlmtm/.hlhlhtmtmt/..h..h..t'
}
// Shape, body, trim, gem and marks for each item.
const wornDesigns={
  watchCoat:['hauberk','#5c6c8c','#c89848','#ffe070','gem'],bellCoat:['cuirass','#b08448','#e8c888','#ffe8a8','boss'],
  snowCoat:['mail','#90a4bc','#d0dcec','#a0ecff','star','pads'],hearthCoat:['cuirass','#8c444c','#e0ac50','#ff9a3c','flame','pads'],
  vest:['jerkin','#8c5c38','#c49a5c','#ffffff'],plate:['cuirass','#b0603c','#e8b868','#ff5a48','heart'],chain:['mail','#706c70','#54505c','#ffffff'],
  bloodplate:['cuirass','#7c3440','#a8a0a8','#ff4a4a','slash','spikes'],starcoat:['coat','#40548c','#c0a460','#7ce0ff'],kingmail:['mail','#8890a8','#e8b84a','#d84860','pads','crown'],chaincoat:['mail','#8ca0a8','#4f8c70','#ffffff','pads'],
  boots:['trail','#8c5c38','#c49a5c'],roadboots:['runner','#a86c40','#d8c088'],quarry:['quarry','#6c645c','#a0a4a8'],dusk:['soft','#5c4c88','#c08cd0','#ffc8f0'],ironmarch:['march','#6c7484','#a0a8b4','#e05040'],
  brasstreads:['march','#8c5434','#e8b84a','#5ae0c0'],moonstride:['moon','#4c5c98','#dce4ff','#b0d8ff'],fox1:['runner','#d07038','#f4e0c0'],bear1:['comb','#a87030','#f0c050'],scorpion1:['wrap','#c8a870','#8c5c38'],drake1:['scale','#c04c3c','#e0ac4c'],
  shaftBoots:['quarry','#5c5048','#e0a840'],fenTreads:['tall','#4c7060','#a89858'],outfit_rime:['fur','#6c98c0','#c8dcec'],outfit_shoal:['deck','#d8a83c','#4c7ca0'],
  gloves:['glove','#6c7c48','#c49a5c'],reedguard:['reed','#a8a050','#6c8c48'],bracers:['mitt','#8c6448','#c8b090'],silkglove:['silk','#d0b8dc','#a078c0','#ffffff'],warbelt:['grip','#8c3c38','#c0a060'],
  fengrasp:['claw','#4c8c68','#b8d078','#a0ff80'],rivets:['grip','#80705c','#c0c4c8'],oreGrips:['plated','#4c5060','#8c7468'],keeperGloves:['glove','#5c6c8c','#d8b870'],outfit_cinder:['plated','#7c4c38','#f08838'],
  pants:['hide','#94683c','#c8a068'],waders:['wader','#5c8068','#b8a868'],silvered:['greaves','#a8b8cc','#7c8cb0','#ffffff'],rootplate:['bark','#80603c','#68a048'],outfit_zenith:['greaves','#e0dcc8','#e0a840','#70d0ff','knees','beltgem'],
  guard:['spaulder','#94683c','#d0c0a0'],bones:['garrison','#6c6478','#b0a48c'],tempest:['storm','#4c6090','#a8b8dc','#ffec70'],warpauldrons:['jaw','#6c7080','#b05038'],outfit_briarwild:['briar','#6c5038','#68a050','#f05870'],
  shield:['plank','#a06c40','#8c98a4','#ffffff'],buckler:['dented','#8c8c90','#b0b4b8','#d8d8d8'],cavern:['crag','#64748c','#a890d8','#70e8ff','gem'],bulwark:['bastion','#5c7ca8','#f0c050','#fff0a0'],
  rushguard:['crag','#b45038','#e0a060','#ffc070','chevron'],pyreguard:['kite','#5c3c40','#e08838','#ffa030','flame'],watchshield:['tower','#507098','#b0b4bc','#ffffff','gate'],brasswall4:['tower','#a86c38','#f0c458','#5ae0c0','boss','studs'],
  cellar_vanguard_chest:['cuirass','#7c5438','#e0a040','#8cc850','gem','pads'],cellar_vanguard_hands:['gauntlet','#7c5438','#e0a040','#8cc850','backgem'],cellar_vanguard_feet:['sabaton','#7c5438','#e0a040','#8cc850','cuffgem'],
  cellar_ranger_chest:['jerkin','#4c3c38','#ffc24c','#a9d860','stripes'],cellar_ranger_hands:['claw','#4c3c38','#ffc24c','#a9d860'],cellar_ranger_feet:['runner','#4c3c38','#ffc24c','#a9d860'],
  cellar_arcanist_chest:['robe','#3c7058','#e0a040','#ffb43c'],cellar_arcanist_hands:['mitt','#3c7058','#e0a040','#ffb43c','backgem'],cellar_arcanist_feet:['moon','#3c7058','#e0a040','#ffb43c'],
  court_vanguard_chest:['cuirass','#4c4680','#ffe698','#c8b0ff','eclipse','pads'],court_vanguard_hands:['plated','#4c4680','#ffe698','#c8b0ff','backgem'],court_vanguard_feet:['court','#4c4680','#ffe698','#c8b0ff'],
  court_vanguard_legs:['greaves','#4c4680','#ffe698','#c8b0ff','knees','beltgem'],court_vanguard_shoulders:['eclipseguard','#4c4680','#ffe698','#c8b0ff'],
  court_ranger_chest:['straps','#443c70','#a69af5','#ffe698'],court_ranger_hands:['grip','#443c70','#a69af5','#ffe698','backgem'],court_ranger_feet:['strider','#443c70','#a69af5','#ffe698'],
  court_ranger_legs:['hide','#443c70','#a69af5','#ffe698','beltgem'],court_ranger_shoulders:['featherguard','#443c70','#a69af5','#ffe698'],
  court_arcanist_chest:['robe','#5c4c98','#ffe698','#ff9ac0'],court_arcanist_hands:['silk','#5c4c98','#ffe698','#ff9ac0','backgem'],court_arcanist_feet:['slipper','#5c4c98','#ffe698','#ff9ac0'],
  court_arcanist_legs:['skirt','#5c4c98','#ffe698','#ff9ac0'],court_arcanist_shoulders:['capelet','#5c4c98','#ffe698','#ff9ac0']
}
// Crafted quality adds colored trim, then a gem and finally a crest.
;['#7a4b32','#4f9c58','#4d8fd6','#e8b84a'].forEach((trim,i)=>{
  const q=i+1,gem=q>3?'#c991ff':'#8fe0ff',fine=q>2?['gem']:[],best=q>3?['pads']:[]
  wornDesigns['bronzePlate'+q]=['hauberk','#b87c44',trim,gem,...fine,...best]
  wornDesigns['sunMail'+q]=['mail','#e8b048',trim,q>3?'#ff8a48':'#fff0a0','sun',...best]
  wornDesigns['nightPlate'+q]=['cuirass','#5c5478',trim,gem,...fine,...(q>3?['spikes']:[])]
  wornDesigns['trueBoots'+q]=['sabaton','#a8d0dc',trim,gem,...(q>2?['cuffgem']:[])]
  wornDesigns['mitts'+q]=['gauntlet','#d0804c',trim,gem,...(q>2?['backgem']:[])]
  wornDesigns['adamant'+q]=['greaves','#a8506c',trim,gem,...(q>2?['beltgem']:[]),...(q>3?['knees']:[])]
  wornDesigns['crestGuard'+q]=['heater','#5878a8',trim,q>3?'#c991ff':'#e8e0c8',q>3?'star':'cross',...(q>2?['studs']:[])]
  wornDesigns['runeguard'+q]=['facet','#7460a0',trim,q>3?'#ff9cf0':'#8fe0ff',...(q>1?['runes']:[]),...(q>3?['wings']:[])]
})
const wornSprites=new Map()
export function hasWornArt(id){return Object.hasOwn(wornDesigns,id)}
export function wornSprite(id,size){
  if(!wornSprites.has(id)){
    const [shape,body,trim,gem='#8fe0ff',...marks]=wornDesigns[id]
    let grid=blankTile()
    if(bootTiles[shape]){
      const boot=bootTiles[shape]
      stampArt(grid,boot,0,1)
      stampArt(grid,boot,8,3)
      if(marks.includes('cuffgem'))for(const [x,y] of [[2,2],[10,4]])stampArt(grid,'cce',x,y)
    }else if(gloveTiles[shape]){
      stampArt(grid,gloveTiles[shape],0,1)
      if(marks.includes('backgem'))stampArt(grid,'.cc/ccee/.ee',4,7)
    }else grid=mirrorArt([[wornTiles[shape],0],...marks.map(mark=>wornMarks[mark])])
    // Short pieces sit in the middle of the tile.
    const empty=grid.findLastIndex(row=>row.some(ink=>ink!=='.')),drop=Math.floor((15-empty)/2)
    grid=[...blankTile().slice(0,drop),...grid.slice(0,16-drop)]
    wornSprites.set(id,compileTile(grid.map(row=>row.join('')).join('\n'),relicInk(body,trim,gem)))
  }
  return `<svg width="${size}" height="${size}" ${wornSprites.get(id)}</svg>`
}
