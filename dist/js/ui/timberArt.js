import { compileTile } from './fishSprite.js'

// Small silhouettes in the same pixel grid as the fish and tool sprites.
const treeTiles={
  ash:'....llm/...llmmms/...lmmsss/.llmmsmsllm/llmmssslmmms/lmmmsbmmssms/.sss.bbs.ss/...b.bt.b/....bbtb/.....bt/.....bt/....bbtb',
  juniper:'......l/.....llm/..l..lmm/...lmmsms/..llmmsms.l/.llmsbssllm/lmmmsbtmmsm/.ss.bbtsms/..b..tb.b/...bbtbb/....tb/...btb/..bbbbb',
  oak:'....llllm/..lllmmlmmm/.lmmmsmmssms/.llmssllmmmmm/llmmmlmmmmsmms/lmmsmmsssmmsss/.sssssbsss.ss/...b.btt.b/....bbttb/.....btt/.....btt/...bbtttbb',
  birch:'...lm/...llm/..llmm..l/..lmmss.lm/.lmmms.llm/.lmmsm.lmms/..swss.mms/..bwb..ws/...wb.wb/...bw.w/....wb/....wb/...wwbb',
  pine:'.....w/....wwl/...wwllm/....lmm/...wwllm/..wwllmmm/....lms/...wwllm/..wwllmmm/.wwllmmmms/...lmmsm/..wllmmmms/.wllmmmmsss/.....bt/.....bt',
  cedar:'....llm/...llmmm/..llmmsss/....mbt/..llllmmm/.llmmmmsms/llllmmsssss/....bbt/...lllmmm/.lllmmmmmms/llmmmssmmsss/.ssssbts.ss/.....bt/....bbtb',
  willow:'....llmmm/...llmmmlmm/.lllmmmlmmms/llmmlmsmmsmms/lmmlmsmmsmmsm/lmslmbtsmlmsm/lm.mlbt.mlm.m/l..m.bt..lm.m/..m..bt...m./....btb.b/....btbb/.....bt/....bbtb',
  cypress:'....l/....ll/...llm/...llm/..llmms/..lmmms/..lmlms/.llmlmms/.lmmmsms/.lmmsmss/..ssbss/....bt/...bbtb/..bbttbb',
  yew:'...lll/..llmlms/.llmmmms..lm/..smss...lmmms/...bbt..lmmsss/.llmlt..sss/lmmmmbt..b/.smssbtbb/...bbbt/....btb/.....bt/....bbtb',
  moon:'...wlm..wlm/..llwlmllmmm/.wllmmmmwlmms/llmwmmsmmmsllm/.mmssmwllmmmms/..sbsslmmsmss/...bbtbs..b.w/.w..bbtbbb/......bt/..w..btb..w/.....bt/....bbtb',
  star:'......w/..w..wlw/....wlmlw/..ll.mms.ll/..wllmbmlmw/...wmsbsmw/..w..bt..w/.llmlbtlllm/.wmmmbtmmms/...ssbtss/.....bt.w/.....bt/....bbtb',
  ember:'......l/..l..ll....l/..ll.ml.l.ll/.lml.mmlm.ml/.lmmmbms.mm/..smbbtbbs/.b..bbtbb..b/..bb.btb.bb/...bbbtbb/.....bt/....btb/...bbttb',
  wyrm:'..l...w...l/..ml.llm.lm/.mlmllllmlmm/..lmmwwmmms/lllmmwwmmlllm/.mmsmwmsmmms/..ssbbtbsss/..b..btb..b/...bbttbbb/...b.btlb.b/....bbtt/....bttb/...bbttbb/..bb.btb.b'
}
const timberTiles={
  axe:'...gg..t/..wwwggtb/.wwwgggtbb/wwgggddtgg/wggdd.tb.g/ggd..tb/d...tb/...tb/..tb/.tb/gb',
  saw:'........tttt/.......tbbbt/......wwt.bt/.....wwggttt/....wwggg/...wwggg/..wwgg.g/.wwgg./wwg.g/wg',
  log:'.......tttb/.....tttttbb/...ttbbtttbb/.ttttttbbbbb/ttwwttbbbbbd/twbbwtbbbd/twtbwtbd/twbbwtb/.ttttb',
  board:'.......tttt/.....ttttbb/...ttttbbbd/.ttttbbbd/tttbbbd.ttt/bbbbd.tttbb/.dd.tttbbbd/..tttbbbd/.ttbbbd/.bbbd',
  bow:'..w/.ttt/.s.bt/.s..bt/.s...tg/.s...gg/.s....t/.s....t/.s...gg/.s...tg/.s..bt/.s.bt/.ttt/..w',
  staff:'........gg/.......gwlm/......glwmm/......gmmsg/.......gmg/......tgg/.....tb.g/....tb/..ggb/..gb/.tb/tb',
  guard:'....ggg/.gggwtwggg/ggtbtttbtgg/gtbbtgtbbtg/gtbtgwgtbtg/gtbtglgtbtg/.gtbtgtbtg/.ggbtttbgg/..ggbtbgg/...ggtgg/....ggg'
}
const timberSprites=new Map()
export function timberSprite(id,size){
  if(!timberSprites.has(id)){
    const [type,key]=id.split('_'),wood=globalThis.IthraData.timber[key||'ash']
    const shade=(hex,k)=>'#'+hex.match(/../g).map(c=>Math.round(parseInt(c,16)*k).toString(16).padStart(2,'0')).join('')
    const palette={l:'#'+wood.leaf,m:shade(wood.leaf,.73),s:shade(wood.leaf,.46),t:'#'+wood.bark,b:shade(wood.bark,.62),d:'#402b33',w:'#ffedbe',g:'#d9a14e'}
    if(['axe','saw'].includes(type)){palette.w='#e4faff';palette.g='#809db7'}
    if(type==='bow')palette.s='#dbcfaa'
    const pixels=type==='tree'?treeTiles[key]:timberTiles[type]
    timberSprites.set(id,compileTile(pixels.replaceAll('/','\n'),palette))
  }
  return `<svg width="${size}" height="${size}" ${timberSprites.get(id)}</svg>`
}
