import { compileTile } from './fishSprite.js'

// Drawn on the same pixel grid as catches. Small silhouettes keep food legible in the bag.
const plates={
  steak:'...rrrr/.rrpprrr/rppprwprr/rprrwrrpr/rrpppprr/.dddddd',
  roast:'....rrr/...rpppr/..rrpprr/.wwrdrd/ww..dd/w',
  rib:'..ww.w/...www/.rppprr/rprwrpr/rprwrpr/.rpppr/.ddddd',
  strip:'.....rp/...rrpr/..rpprd/.rpprd/rpprd/prrd/rd',
  crisp:'......g...g/...yy.yg.g/.gyyggyyy/..oooyoyoy/.yoooooyo/wwwwwwwwwwww/.bbbbbbbbbb/..aaaaaaaa',
  sear:'.......ggg/..oooo..g/.oydoodoo/yodoodooyo/oodoodooyo/.dddddddo/..aaaaaa',
  joint:'.........ww/....ooo.ww/...oyoyoo/..oyododo/.oyododoo/.ooooood/ww.dddd/w',
  broth:'..w....w/...w..w/..w....w/.aaaaaaa/wyygoyyyw/wooygyoow/abbbbbbbb/.abbbbbba/..aaaaaa',
  pan:'....g.g/...gyyg/..aaaaaaa/.asswwssoa/asswoooyssa/asssygysassaaa/.asssssaa..aaa/..aaaaaa',
  stew:'...w..w/..w....w/..aaaaaa/.aooryggra/abrrrrrrba/..wwwwww/..bbbbbb/...aaaa',
  skewer:'.........y/.......goy/......gog/....oodg/...oyod/..gooo/.gggg/rogg/rrr/yy',
  pie:'.....w/....w/..gg..w/..yyyyyy/.yooyyooy/yyoyoyoyyy/oooooooooo/.dddddddd/..aaaaaa',
  plank:'........gg/...ooo.ggy/.oydoyoo/oyyodoyooo.y/oooyodoooyyy/dddooddd..oy/yyyyyyyyyyyy/dddddddddddd',
  roll:'....aaaa/...awwppa/...awggwa/....aaaaa/.aaaa.bba/awwwpa.aa/awpgwa/.aaaaa/.bbbba/.aaaa',
  feast:'....g....w/..gyyg..ww/.rrygg.oo/.orrroroyo/yyddoooooggg/.rdddddggyg/wwwwwwwwwwww/.bbbbbbaaaa/..aaaaaaaa',
  chowder:'..w......y/...w....y/..w..w.y/.aaaaaaa/awywgwywwa/wwwwwwwwww/bbbbbbbbbb/.byyyyyyb/.bbbbbbbb/..aaaaaa',
  coal:'...o...y/..oyo.yo/.oooooor/oooaraaoo/rrryryrrr/.aaaaaaa/.daddyadd/..aaraaa',
  toast:'...yyyyyy/..ywwwggwy/.ywlslswwy/ywwslslwyy/ywlslswwyo/.yyyyyyoo/..oooooo',
  ruby:'...gg.y/...gyyyg/.rppwgyrr/wprrwpprrw/wwwwwwwwww/.llllllll/...bbbb/....bb/...wwww',
  lox:'....pppp/...pwrrrp/..pwrpwrp/.pwrpwrpp/pwrrpwrpg/pppppppgg/.gggggyy/..gg',
  dumpling:'.....ww/....wlww/...wllwlw/..wwwwwwww/..llbllbll/.www..www/wwllwwlwlw/wwwwwlwwwww/lllllllllll/.bbbbbbbbb',
  curry:'......ww/.....wlww/.ggywwwwww/goyggwwwlww/ryyyyoollll/oooooorbbbb/wwwwwwwwwww/.bblllllbb/..bbbbbbb',
  cutlet:'....yy..g/...yyyg.gg/..aaaaaa/.alllwlba/awplpllbba/awplplllba/awplpwwlba/.abbbbbba/..aaaaaa',
  stars:'.....w.....y/.y..wyw...yyy/.....w.....y/...ygggyy/...gwyywg/..yypwwpyy/.llyppppyll/wllvyyyyvllw/.vvvvvvvvvv/..yyyyyyyy/...vvvvvv/....yyyy'
}
const colors={a:'#211829',b:'#38717c',l:'#99deed',w:'#fff4ce',g:'#84be43',y:'#ffcf52',o:'#d77b29',r:'#b93730',p:'#ff9075',d:'#713329',v:'#9051d2',s:'#9c5541'}
const platePaths={}
export function dishSprite(key,size){
  const paths=platePaths[key]??=compileTile(plates[key].replaceAll('/','\n'),colors)
  return `<svg width="${size}" height="${size}" ${paths}</svg>`
}
