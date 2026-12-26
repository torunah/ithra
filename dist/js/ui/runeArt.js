import { compileTile } from './fishSprite.js'
const runeMaps={
  spire:['b58cff','.....w...../..s.wmw.s../...wmms..../..wmmmsd.../..smmssd.../...sssd..w./.w..sd...../..gggggg.../.ghhhhhhg../gggggggggg.'],
  dust:['dba1ff','...w.....s./..wmw....../...s..w..../.w...wmw.../.....ms..w./..wwmms..../.wmmssmms../wmmsmmssssd/.ddddddddd.'],
  shard:['70dcff','......ww../.....wmw../....wmms../...wmmms../..wmmmsd../..wmmssd../.wmmssd.../.wmssd..../.mssd...../.sd.......'],
  core:['cc84ff','...gggg.../..gssssg../.gswmmmsg./gsmwwmmmsg/gsmwwmmmsg/gsmmmmmmsg/.gssmmssg./..gssssg../...gggg...'],
  edge:['ff9068','.......ww/......wmw/.....wmsd/....wmsd./.g.wmsd../..gmsd.../...gg..../..h..g.../.g.......'],
  guard:['74e9c2','ggggggggg/gmsmwmsmg/gssmwmsmg/gssmwmsmg/.gsmsmsg./.gsmsmsg./..gsssg../...gsg.../....g....'],
  eye:['77cfff','....g..../..ggggg../.gswwmsg./gswmmsmsg/gsmmdmmsg/.gssmssg./..ggggg../....g....'],
  star:['ffcf55','....w..../.g.wmw.g./..gmmmg../.wmmwmmw./wmmwwwmmw/.wmmwmmw./..gmmmg../.g.wmw.g./....w....'],
  ward:['a590ff','....w..../...wmw.../..wmsmw../.wms.smw./.ms.w.sm./.smwwwms./..smmms../...sss.../....g....']
}
const runeTiles={}
export function runeSprite(key,size){
  const [ink,map]=runeMaps[key]
  runeTiles[key]??=compileTile(map.replaceAll('/','\n'),{m:'#'+ink,w:'#fff8e6',s:'#655199',d:'#33244f',g:'#ecb75a',h:'#93562d'})
  return `<svg width="${size}" height="${size}" ${runeTiles[key]}</svg>`
}
