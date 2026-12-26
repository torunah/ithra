import { compileTile } from './fishSprite.js'
import { blendInk } from './bowArt.js'
import { relicInk } from './relicArt.js'

// Weapons are drawn flat with the hilt on the left, then turned onto the diagonal.
// Each row is half a step across the blade. The row holding the grip is the center line.
// Ink letters match relicArt.js: l m d x body, h t u trim, c e f gem, w edge, r grip.
const armTiles={
  short:'.....h/.....h/.....hllllll/.r...tlllllll/ttrrrtwwwwwwww/.r...tmmmmmmm/.....ummmmmm/.....u/.....u',
  watch:'....h/....h/....hlllllll/.r..tllllllll/trrrcwwwwwwwwww/.r..tmmmmmmmm/....ummmmmmm/....u/....u',
  bell:'...hh/....h......l/....hlllllll/.r..tllllllll/trrretwewewewww/.r..tmmmmmmmm/....ummmmmmm/....u......m/...uu',
  snow:'..h.h/...hh.lllll/....hllllllll/.r..tlwwwwwlll/trrrcwxxxxxxwww/.r..tmwwwwwmmm/....ummmmmmmm/...uu.mmmmm/..u.u',
  hearth:'....h..c..c/....hllclccl/.r..tlllccllll/trrretwccwccwwww/.r..tmmmccmmmm/....ummcmccm/....u..c..c',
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
  spear:'...........l/..........ll/.........l.lll/..........lllll/trrrrrrrrrttwwwww/..........mmmmm/.........m.mmm/..........mm/...........m',
  cutlass:'.........lllll/.......lllllll/....h.lllllllmm/..hh.tllllmmm/trrrtewwwwm/..hh.tmmmm/....u.mm',
  gale:'..h/..hh/...hh/...hhh.llllll/.r..hhlllllllll/trrrewwwwwwwwwww/.r..ttmmmmmmmmm/...ttt.mmmmmm/...tt/..tt/..t',
  crescent:'......hh/....hhh/...hh/...hh.llllllll/.r..hllllllllll/trrrcwweewweewww/.r..tmmmmmmmmmm/...tt.mmmmmmmm/...tt/....ttt/......tt',
  icicle:'....h..cc/....h.cccc.cc/....hcccccccc/.r..hcccccccccc/trrrtwwwcwwwwcww/.r..teeeeceeeee/....teeeeeeee/....u.eee.eee/....u..e',
  vine:'....h..h/...hh..l...h/....l.lllllhll/.r..llhlllllhl/trrrcwhwwwhwwwww/.r..mmmhmmmmhm/....m.mmhmmmm/...uu...m..u/....u...u',
  molten:'...hhh/..h..hhllllll/..h..hllllcllll/..h.hllcllllcll/trrrhccecccecccc/..h.tmmmemmmmem/..h..tmemmmmmm/..h..ttmmmmmm/...ttt',
  dawnburst:'..h..h/...h.h.h/.h.hhhh.lllll/..hhcchllllllll/.rhcccclllllll/trrcwcewwwwwwwww/.rtccceemmmmmm/..tteeummmmmmm/.t.tttt.mmmmm/...t.t.t/..t..t',
  honeyed:'....hh/...hcch.l..l/...hcchllllllll/.r..hhlhlhlhlhl/trrrtwwwwwwwwwww/.r..ttmtmtmtmtm/...teetmmmmmmm/...teet.m..m/....tt',
  zigzag:'....h/....h.lllllll/....hllccllllcc/.r..hlccclllccc/trrrtccwccccwccc/.r..tcmmmcccmmm/....tmmmmmccmm/....u.mmmmmmm/....u',
  blossom:'...cc/..cccc/..ccce.cc/.r.cehcccllll/trrhhwwwwwwwwwww/.r.eetceemmmm/..ceee.ee/..ceee/...ee',
  divider:'..hh/...hh.lllllll/....hhlllllllll/....hlllclllll/.r..hlllllllcll/trrrcwwwwwwwwwww/.r..tdddddcdddd/....tddcddddd/....ttddddddddd/...tt.ddddddd/..tt',
  dragonaxe:'......l..ll/......ll.lll/.......llllll/.......lllllm/........llmmm/.........lmm/.........tct/trrrrrrrrtcetrw/.........uuu/.........w.w/........w.w',
  candleaxe:'......llll/......lllll/......llllm/.......lmmm/........lmm.c/........ttt.ccc/trrrrrrrttthlwwc/........uuu.cce/........mm..e/.........mm/..........m',
  glassaxe:'.......ccccc/......cccccce/......cwccccce/......cccccee/.......hcceh/........hhh/........ttt/trrrrrrrttctrh/........uuu/.........h',
  frostaxe:'......ccccccc/......cwlllllc/.......clllllc/........llllm/.........lmm/.........ttt/trrrrrrrrtettrw/.........uuu/.........mmm/........mmmmd/.......eddddde/......eeddddde/.......eeeeee',
  cideraxe:'........lllllll/.......lllllllw/.......llllllmw/........llllmw/.........hcc/.........cwce/trrhrrhrrrcee/.........tee/.........uddd/..........ddd/...........d',
  maul:'.......hhhh/.......hhhh/.......llmm/.......llmm/.......hhtt/.......llmm/.......lcem/.......lcem/trrrrrrlcwemth/.......lcem/.......lcem/.......mmmd/.......tttu/.......mmmd/.......mmmd/.......tttu/.......tttu'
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
  sprout:['.ee...e./.cee.ce./..ce.ec./...h.h.h/..hhhhhh',0],
  feelers:['..h...../.h....../.h....../..h...../...h....',0],
  beak:['......ll/.....llh/......hh/......tt/.......u',4]
}
const helmFeather='...........cc./..........cce./.........ccee./.........cee../........cee...'
// Shape, body, trim, gem and grip, then the quality that sets the inlay.
const armDesigns={
  recruitSword:['short','#a89c8c','#7c5838','#d8c8a0','#5c4030'],
  watchSword:['watch','#8494ac','#c89848','#ffe070','#4c4058'],
  bellSword:['bell','#c09050','#8c5838','#ffe8a8','#5c4034'],
  snowSword:['snow','#a4b8cc','#6880a8','#a0ecff','#48506c'],
  hearthSword:['hearth','#7c3038','#e0ac50','#ff9a3c','#50343c'],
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
  wyrmblade5:['wyrm','#c83c34','#f0b040','#ffb03c','#5c2430'],
  oarEaterSword:['cutlass','#58a8b0','#e8c878','#ff8a70','#7a5a44'],
  skyBinderSword:['gale','#b8cce0','#d8b050','#70c8ff','#6c7890'],
  bellShadeSword:['crescent','#7460a8','#d8a848','#ffe8a0','#4c4060'],
  paleHartSword:['icicle','#a8c8d8','#d0c0a8','#80dcff','#7c6c64'],
  orchardKingSword:['vine','#906840','#68a850','#f05060','#5c4030'],
  brassWardenSword:['molten','#5c4c50','#d8a048','#ff7a30','#7c5040'],
  lastRegentSword:['dawnburst','#f0d890','#f0b850','#fff0a0','#a85c3c'],
  bearSword:['honeyed','#d8a048','#a86830','#ffd050','#80583c'],
  shamanSword:['zigzag','#48609c','#8094b8','#ffe860','#5c5468'],
  spellbladeSword:['blossom','#c0a8d0','#f0c868','#d068c0','#54684c'],
  court_vanguard:['divider','#5c50a0','#ffe698','#e0d8ff','#40386c'],
  drakeAxe:['dragonaxe','#c0483c','#e0ac4c','#ffa040','#6c3834'],
  koboldAxe:['candleaxe','#98a0a8','#a87840','#ffa838','#7c5838'],
  witchAxe:['glassaxe','#5c8050','#a88850','#80e060','#5c5038'],
  lichAxe:['frostaxe','#c8ccd0','#6888a8','#60d8ff','#505468'],
  cellar_vanguard:['cideraxe','#8c98ac','#8cc850','#ffa834','#80583c'],
  vault_vanguard:['maul','#a8583c','#f0c888','#ff9a50','#5c4038']
}
// Shape, body, trim, gem and crests.
const helmDesigns={
  watchHelm:['kettle','#5c6c8c','#c89848','#ffe070','star'],
  bellHelm:['nasal','#b08448','#e8c888','#ffe8a8','crescent'],
  snowHelm:['visor','#90a4bc','#d0dcec','#a0ecff','shards'],
  hearthHelm:['great','#8c444c','#e0ac50','#ff9a3c','flames'],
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
  cellar_vanguard_head:['great','#7c5438','#e0a040','#8cc850','sprout'],
  cellar_ranger_head:['hood','#4c3c38','#ffc24c','#a9d860','feelers'],
  cellar_arcanist_head:['cowl','#3c7058','#e0a040','#ffb43c','shards'],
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
// Staff heads are drawn upright and stamped on the end of a diagonal shaft.
const staffHeads={
  lantern:'...hhhh/..hh..h/..hhhhhh/..hccch/..hcwch/..hceeh/..tttttt/.hht/h',
  chime:'..hhhhh/.hh...h/.h...ll/.h..llmm/.h..lcmm/.h.lllmmm/.h.tttttt/.hh..c/h',
  flake:'.....c/..c..c..c/...c.w.c/....cwc/.cccwwwccc/....cwc/..hc.w.c/.hh..c/h',
  brazier:'....c..e/...cc.ee/..ccwcce/...cwwee/.hccceeh/.hhhhhtt/..hhttt/.hht/h',
  twig:'....hh/...h..t/..hccc.t/..hcwcet/..hccee/...eett/..hht/.hh/h',
  trident:'..ll...ll/..l...lm/.lm..lm/.l..lm..l/.llce..lm/..tellmm/..htmm/.hh/h',
  wings:'l.......l/ll..c..lm/lll.ccllm/.llcceelm/.lhceetm/..hhett/..hht/.hh/h',
  belfry:'...hhhh/..hh/.hh..ll/.hh.llmm/.ht.lmmm/.httlmmmm/..htt.c/.hhttttt/h',
  antlers:'l..l....l/l.l..c.l/ll..cce.l/.l.ccee.l/.lmcceell/..mmeemm/..hhee/.hh/h',
  bramble:'.h..mm.m/..mm..mmh/.m.cc..dm/mm.ccee.d/.m.ceee.d/hmm.ee.dm/..mmm.dd/.mm.mddh/m',
  emberring:'...hhhh/..hh..tt/.hh.cc.tt/.h.cwce.t/.h.ccee.t/.hh.ee.tt/..hh..tt/.hhhttt/h',
  sunrise:'h...h...h/.h.hhh.h/..hcccht/.hccwceh/hhcwwceht/.hcccceh/..heeeht/.hhhtt.h/h...h...h',
  dragonclaw:'...l..l/.l.lm.lm/.lmcccel/.lccwcelm/..cccceem/.lmceeedm/.lllmmdd/.hhmmd/h',
  candle:'....c/...ccc/...cwe/....e/...llm/...llm/.l.llm.l/.hhhttt/hhht',
  bottle:'...hhh/....h/..cccc/.ccwcce/.cwccece/.ccccece/.tceeeet/.hhttt/h',
  skull:'..lllll/.lllllmm/.lcclccm/.lcelcem/.lllxlmm/..llmlm/..l.l.m/.hhttt/h',
  honeycomb:'.......w/...hh.w/..hccht/.hccceht/.hcwceet/.hcceeet/..tcett/.hhtt/h',
  bolt:'.....cccc/....ccce/...ccce/..cccccc/....cce/.h.cce.t/.hhce.tt/.hhtttt/h',
  petals:'...ll/..llll.ll/...lmhlll/.llmhwhmm/.lllhhmm/..ll.mmm/.u...mm/.uu/h',
  mothamber:'...hhhh/..hceeet/.hwexewet/.hwwxwwet/.heexeeet/..heeeet/...hhtt/.hht/h',
  songnote:'...cccccc/...ceeeec/...c....c/...c....e/.ccc..cce/ccwe.ccwe/ccce.ccce/.eehh.ee/h',
  spindle:'.......hh/....lllh/...lcmlm/..lmlcmm/..lclmlm/..mlcmm/.hhmmm/.hhh/h',
}
// Head, body, trim, gem, shaft and the first column of the shaft.
const staffDesigns={
  watchStaff:['lantern','#5c6c8c','#c89848','#ffe070','#4c4058',0],bellStaff:['chime','#c09050','#8c5838','#ffe8a8','#5c4034',0],
  snowStaff:['flake','#a4b8cc','#6880a8','#a0ecff','#48506c',0],hearthStaff:['brazier','#a0545c','#e0ac50','#ff9a3c','#50343c',0],
  noviceStaff:['twig','#8a6844','#8a6844','#7cc8ff','#7c5838',0],
  oarEaterStaff:['trident','#58a8b0','#e8c878','#ff8a70','#7a5a44',0],skyBinderStaff:['wings','#c8d8e8','#d8b050','#70c8ff','#6c7890',0],
  bellShadeStaff:['belfry','#d8a848','#7460a8','#ffe8a0','#4c4060',0],paleHartStaff:['antlers','#d0c0a8','#88a8c0','#90e8ff','#7c6c64',0],
  orchardKingStaff:['bramble','#80583c','#68a850','#f05060','#80583c',0],brassWardenStaff:['emberring','#b87c44','#d8a048','#ff7a30','#5c4a48',0],
  lastRegentStaff:['sunrise','#f0b850','#f0b850','#fff0a0','#a85c3c',0],drakeStaff:['dragonclaw','#c0483c','#e0ac4c','#ffa040','#6c3834',0],
  koboldStaff:['candle','#e8dcc0','#a87840','#ffa838','#7c5838',0],witchStaff:['bottle','#5c8050','#a88850','#80e060','#5c5038',0],
  lichStaff:['skull','#d0d4d8','#6888a8','#60d8ff','#505468',0],vault_arcanist:['songnote','#a080d8','#e8c068','#b090ff','#5c4880',0],
  cellar_arcanist:['mothamber','#80583c','#a87040','#ffac34','#80583c',0],
  court_arcanist:['spindle','#5c50a0','#ffe698','#c0b0ff','#40386c',0],
  bearWand:['honeycomb','#c88838','#d89838','#ffd050','#80583c',3],shamanWand:['bolt','#5c78a8','#8094b8','#ffe860','#5c5468',3],spellbladeWand:['petals','#b868b8','#f0c868','#ffffff','#54684c',3],
}
function staffGrid([head,,,,,start]){
  const grid=blankTile()
  for(let x=start;x<8;x++)grid[15-x][x]=x===start||x===start+4?'h':'r'
  return stampArt(grid,staffHeads[head],7,0)
}
export const blankTile=()=>Array.from({length:16},()=>Array(16).fill('.'))
export function stampArt(grid,drawing,left,top){
  drawing.split('/').forEach((row,y)=>[...row].forEach((ink,x)=>{if(ink!=='.'&&grid[y+top]?.[x+left])grid[y+top][x+left]=ink}))
  return grid
}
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
export function mirrorArt(parts){
  const shaded={l:'m',m:'d',d:'x',h:'t',t:'u',c:'e',e:'f'},grid=blankTile()
  for(const [drawing,top] of parts)drawing.split('/').forEach((row,y)=>[...row].forEach((ink,x)=>{
    if(ink==='.'||!grid[y+top])return
    grid[y+top][x]=ink
    grid[y+top][15-x]=shaded[ink]||ink
  }))
  return grid
}
function helmGrid(tile,crests){
  const grid=mirrorArt([[tile,0],...crests.filter(crest=>crest!=='feather').map(crest=>helmCrests[crest])])
  if(crests.includes('feather'))stampArt(grid,helmFeather,1,1)
  return grid
}
const armorySprites=new Map()
export function hasArmoryArt(id){return Object.hasOwn(armDesigns,id)||Object.hasOwn(helmDesigns,id)||Object.hasOwn(staffDesigns,id)}
export function armorySprite(id,size){
  if(!armorySprites.has(id)){
    let grid,ink
    if(armDesigns[id]){
      const [shape,body,trim,gem,grip,quality]=armDesigns[id]
      grid=armGrid(armTiles[shape],quality)
      ink={...relicInk(body,trim,gem),w:blendInk(body,'#ffffff',.72),...(grip?{r:grip}:{})}
    }else if(staffDesigns[id]){
      const [,body,trim,gem,shaft]=staffDesigns[id]
      grid=staffGrid(staffDesigns[id])
      ink={...relicInk(body,trim,gem),r:shaft}
    }else{
      const [shape,body,trim,gem,...crests]=helmDesigns[id]
      grid=helmGrid(helmTiles[shape],crests)
      ink=relicInk(body,trim,gem)
    }
    armorySprites.set(id,compileTile(grid.map(row=>row.join('')).join('\n'),ink))
  }
  return `<svg width="${size}" height="${size}" ${armorySprites.get(id)}</svg>`
}
