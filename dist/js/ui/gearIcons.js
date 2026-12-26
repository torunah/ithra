import { bowSprite } from './bowArt.js'
import { relicSprite } from './relicArt.js'
import { jewelSprite } from './jewelArt.js'
import { armorySprite } from './armoryArt.js'
import { wornSprite } from './wornArt.js'

// One plain piece stands in for each slot. Empty slots use the same art, dimmed.
const slotArt={
  ranged:[bowSprite,'bow'],main:[armorySprite,'guardblade'],head:[armorySprite,'silverHelm1'],
  back:[relicSprite,'bear0'],trinket:[relicSprite,'shoalToken'],neck:[jewelSprite,'fang'],ring:[jewelSprite,'plainband'],
  chest:[wornSprite,'vest'],hands:[wornSprite,'gloves'],feet:[wornSprite,'boots'],legs:[wornSprite,'pants'],
  shoulders:[wornSprite,'guard'],off:[wornSprite,'crestGuard1']
}
export function gearIcon(slot,size=40){
  const [draw,id]=slotArt[slot]
  return draw(id,size)
}

const armoryGlyphs={
  knellHammer:[
    '.......kkk......','......kgwgk.....','.....kgwwggkk...','....kgggggrgdk..',
    '....kkgrragrrdk.','.....kkgabagrdkk','......kkgagrrdgk','.....kgrkgrrdggk',
    '....kgrk.kkdggk.','...kgrk....kkk..','..kgrk..........','.kgrk...........',
    'kggk............','kbk.............','kk..............','................'],
  tideStaff:[
    '..........k..kk.','.........kgkkbk.','.........kgkbwk.','.........krkbbkk',
    '.........kgkakgk','........kggggrk.','.......kgrkkk...','......kbak......',
    '.....kgrk.......','....kgrk........','...kbak.........','..kgrk..........',
    '.kgrk...........','kggk............','kbk.............','kk..............'],
  spellstaff:[
    '..........kk....','.........kgwk...','........kbwwbk..','.......kgbaabgk.',
    '.......kgbbbbgk.','........kgbbgk..','.......kkgggk...','......kgdkkk....',
    '.....kgrk.......','....kgrk........','...kgrk.........','..kgrk..........',
    '.kgrk...........','kggk............','kgk.............','.k..............'],
  oathsteel:[
    '.............kk.','............kwk.','...........kwbk.','..........kwbak.',
    '.........kwbak..','........kwbak...','...kk..kwbak....','...kgkkwbak.....',
    '....kggbak......','.....kggkk......','....krkgggk.....','...krk.kkgk.....',
    '..krk....kk.....','.kgk............','.kk.............','................']
}
Object.assign(armoryGlyphs,{
  Sword:armoryGlyphs.oathsteel,
  Axe:[
    '.........kkk....','.......kkwwbk.k.','.....kkwwbakkgk.','....kwbbbakgrk..',
    '....kbbbakgrkk..','...kbaakgrkawk..','...kakkgrkabwk..','...kkkgrkaabwk..',
    '....kgrkkabbwk..','...kgrk.kbbwk...','..krdk..kkwk....','.krdk.....k.....',
    'kgdk............','kgk.............','.k..............','................']
})
// Quartermaster silhouettes on a shared 16-pixel grid. Each order has its own trim.
const regalia={
  legs:['..kkkkkkkkkkkk..','..kggggwwggggk..','..kaabgrrgbaak..','..kbbbaaaabbbk..','..kaabbbbbbaak..','..kgggakkagggk..','..kaabkkkkbaak..','..kbbgk..kgbbk..','..kgwak..kawgk..','..kaabk..kbaak..','..kaabk..kbaak..','..kgggk..kgggk..','..kkkkk..kkkkk..'],
  shoulders:['....kk....kk....','...kgak..kagk...','..kgwbakkabwgk..','.kgbbaakkaabbgk.','kgbbaak..kaabbgk','kbaaggk..kggaabk','kgggrak..kargggk','kraagk....kgaark','kbbgk......kgbbk','kagk........kgak','kgk..........kgk','kk............kk'],
  chest:['..kkkk....kkkk..','.kbbbgk..kgbbbk.','kbbbaagkkgaabbbk','kggaaaagaaaaggak','kkkgabbggbbagkkk','..kabbgwwgbbak..','..kaabaggbbaak..','...kaaabbaaak...','...kgggrrgggk...','...kddrwwrddk...','..kabagrrgabak..','..kaakgkkgkaak..','..kkk.k..k.kkk..'],
  feet:['.kkkkk...kkkkk..','.kgbbgk..kgbbgk.','.kaabk...kaabk..','.kabbk...kabbk..','.kaagk...kaagk..','.kgggk...kgggk..','.kabbbkk.kaabbkk','.kaabbbbkkaabbbk','.kggaaaakkggaaak','.kddddddkkdddddk','..kkkkkk..kkkkk.'],
  hands:['.....kk.kk......','..kk.kbkbbkk....','..kbkkbkbbkbk...','..kabkbkbbkbk...','..kabbbbbbbk.kk.','..kaaaabbabkkbk.','...kaabggbbbak..','...kaagwwgaak...','....kabggbak....','...kgggrrgggk...','...kaaaggbbak...','...kaaaabbabk...','....kkkkkkkk....']
}
for(const role of ['vanguard','ranger','arcanist']){
  for(const [slot,grid] of Object.entries(regalia)){
    const rows=['................',...grid]
    if(slot==='chest'&&role==='arcanist')rows.splice(-2,2,'..kaabgkkgbaak..','.kaabbgkkgbbaak.','kggggggkkggggggk')
    if(!['shoulders','legs'].includes(slot)){
      armoryGlyphs[role+'_'+slot]=rows
      armoryGlyphs['vault_'+role+'_'+slot]=rows
    }
    armoryGlyphs['court_'+role+'_'+slot]=rows
    const sun=rows.slice()
    if(slot==='chest')sun[6]='..kragwggwgark..'
    armoryGlyphs['sunrise_'+role+'_'+slot]=sun
  }
}
// Facets use the material tint from the recipe and a silhouette for each slot.
const jewelShapes={
  stone:['......kkk.......','....kkwbakk.....','...kwwbbbaak....','..kbwbbbbbaak...','.kbbwbbaaaaadk..','kabbbaaaaaddddk.','kgggggggggggggk.','.kbbaaaaaadddk..','..kbbaaaadddk...','...kbbaadddk....','....kbbaadk.....','.....kbadk......','......kdk.......','.......k........'],
  ring:['.....kkkkk......','....kwbbbak.....','...kwbbbaadk....','...kgbbaadgk....','..kgkgggggkgk...','.kggrkkkkkrggk..','kggrk.....krggk.','kgwk.......kwgk.','kggk.......kgrk.','krgk.......kgrk.','.krgk.....kgrk..','..kgrkkkkkrgk...','...krgggggrk....','....kkkkkkk.....'],
  neck:['kgk..........kgk','.kgk........kgk.','.krk........krk.','..kgk......kgk..','...kgk....kgk...','....krkkkkrk....','.....kgwwgk.....','....kgwbbagk....','...kgwbbbaagk...','...kgbbbaadgk...','....kgbaadgk....','.....kgadgk.....','......kggk......','.......kk.......'],
  trinket:['.......kk.......','......kggk......','..kk..kgwk..kk..','..kgkkgbbgkkgk..','...kgbbwwbbgk...','..kgabbwbbaagk..','kkgbbbwwwbbbggkk','kggabbwwbbbaaggk','.kkgaabbbaadgkk.','...kgaaaaadgk...','..kgkkgddgkkgk..','..kk..kggk..kk..','......kgrk......','.......kk.......']
}
const apothecaryShapes={
  bloom:['......kkk.......','...kkkwwbkkk....','..kwbbwbabbwk...','..kbbbagabbak...','...kbagwgabk....','..kwbbgggbbak...','..kbbabbabbbk...','...kkkaabkkk....','.kkk..kak...kkk.','.kwggkkrk.kkgwk.','..kaggrrkkggak..','...kkarrgakk....','.....krgkk......','.....krk........','.....kk.........'],
  fern:['...........kkk..','..........kbwk..','......kk.kbbak..','......kbkabkk...','.....kabkgkkkk..','...kkkabgkbbwk..','...kbkaggbakk...','..kabbggkkk.....','..kkkgakgggak...','.kkkagkkkakk....','.kgggkagk.......','..kkgkggak......','...kgkkakk......','..krk...........','.kkk............'],
  cap:['......kkk.......','....kkbwbkk.....','...kwwbbbwbk....','..kbbbbabbabk...','.kabbwbbbaabak..','kbaaaaaaaaadddk.','kgggggggggggggk.','.kkkkrwwrkkkk...','.....kwwrk..kk..','....kwwgrkkgbbk.','....kwgrkbggaak.','..kkkwgrkkggrk..','.kggkrrrkkrrkk..','..kkggggggkk....'],
  spire:['......kk........','.....kwbk.......','....kwbbak......','.....kabkbk.....','...kwbbkbwak....','...kaabkabk.....','..kwbbkbwbak....','...kbbkabak.....','....kkgkk..kkk..','..kk.krk.kkgwk..','.kwgkkrkkggak...','..kaggrgakk.....','...kkkrkk.......','.....kgk........','.....kk.........'],
  bell:['....kkkkk.......','...kgggagkk.....','..kgrkkkrggkk...','..krkkbbkkrgak..','..krkbbwbkkakk..','..krkbbbaak.....','..krkbbbaak.....','..kkbwbabaak....','..kbbbaaaaak....','...kkkgkgkk.....','..kk..kgk.......','.kwgkkkrk..kkk..','..kaggkrkkggwk..','...kkgrgggakk...','.....krkkk......'],
  fury:['.....kkkkkk.....','.....kgrrrk.....','....kwwgggwk....','.....kwddak.....','.....kwddak.....','....kwddddak....','...kwddabbaak...','..kwdbbbbaaaak..','..kwbbbbbbaaak..','..kbbwbbbbaaak..','..kbbbbbbbaaak..','..kabbbbbaaaak..','...kaaaaaaaak...','....kkkkkkkk....'],
  guard:['.....kkkkkk.....','.....kgrrrk.....','....kwwgggwk....','.....kwddak.....','...kkwwddakkk...','..kwddddddddak..','..kwbbbbbbbaak..','..kwbbgggbbaak..','..kbbbgwgbbaak..','..kggggwgggggk..','..kabbgggbbaak..','..kabbbaaaaadk..','..kggggggggggk..','...kkkkkkkkkk...'],
  renew:['.....kkkkkk.....','.....kgrrrk.....','....kwwgggwk....','.....kwddak.....','.....kwddak.....','.....kwddak.....','....kwbbbaak....','....kwbbbaak....','...kwbbgbaaak...','...kbbgwgbaak...','..kbbggwggbaak..','..kabbgwgbaadk..','.kaabbbgbaaaadk.','.kggggggggggggk.','..kkkkkkkkkkkk..']
}
export function armoryGlyph(id,size){
  const item=globalThis.IthraData.items[id]
  const grid=item?.sprite?apothecaryShapes[item.sprite]:item?.tint?jewelShapes[item.slot||'stone']:armoryGlyphs[id]
  if(!grid)return ''
  const colors={k:'#100e18',g:'#f8c667',r:'#ae6035',d:'#713128',w:'#fffded',a:'#436fbc',b:'#89e4ff'}
  if(item?.tint)Object.assign(colors,{b:item.tint,a:item.tint.replace(/[0-9a-f]{2}/gi,v=>Math.round(parseInt(v,16)*.59).toString(16).padStart(2,'0')),d:'#36244a'})
  if(item?.sprite&&!item.potion)Object.assign(colors,{r:'#568e47',g:'#bbdb58'})
  if(id.startsWith('vanguard_'))Object.assign(colors,{a:'#576681',b:'#b1c6da',r:'#bd3331'})
  if(id.startsWith('arcanist_'))Object.assign(colors,{a:'#6942a1',b:'#bd8fee',g:'#60ebfe'})
  if(id.startsWith('ranger_'))Object.assign(colors,{a:'#235e4b',b:'#68be76',g:'#efb669'})
  if(id.startsWith('vault_vanguard'))Object.assign(colors,{a:'#803b2f',b:'#f89b5d',g:'#ffe1a0'})
  if(id.startsWith('vault_ranger'))Object.assign(colors,{a:'#1e5963',b:'#67eddf',g:'#ffc16d'})
  if(id.startsWith('vault_arcanist'))Object.assign(colors,{a:'#574080',b:'#cf9ffb',g:'#a6ffef'})
  if(id==='legend_vanguard')Object.assign(colors,{b:'#ff4535',g:'#ffa645',r:'#c4412e'})
  if(id==='tideEye')Object.assign(colors,{b:'#5dfad8',a:'#16a784',g:'#f9cd78'})
  if(id==='legend_arcanist'||id==='glassSeal')Object.assign(colors,{a:'#6333a8',b:'#d69aff',g:'#ffe1a3'})
  if(id.startsWith('sunrise_vanguard'))Object.assign(colors,{a:'#782a34',b:'#f86448',g:'#ffd77a'})
  if(id.startsWith('sunrise_ranger'))Object.assign(colors,{a:'#145e60',b:'#59e8b3',g:'#ffca75'})
  if(id.startsWith('sunrise_arcanist'))Object.assign(colors,{a:'#723f87',b:'#f789de',g:'#91ebff'})
  if(id.startsWith('court_'))Object.assign(colors,{a:'#39335d',b:'#a69af5',g:'#ffe698',r:'#bd547b'})
  if(['knellHammer','tideStaff'].includes(id))Object.assign(colors,{a:'#16838c',b:'#69ffe1'})
  return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${Object.entries(colors).map(([key,color])=>{
    let path=''
    grid.forEach((row,y)=>[...row].forEach((v,x)=>{if(v===key)path+='M'+x+' '+y+'h1v1h-1Z'}))
    return `<path fill="${color}" d="${path}"/>`
  }).join('')}</svg>`
}

// Named relics have distinct silhouettes in the bag, reward previews and gear sheet.
Object.assign(armoryGlyphs,{
  legend_vanguard:[
    '.............kkk','............kggk','..........kkgwgk','.........krgwgrk',
    '.........kgwgrk.','.......kkgwgrk..','..kk..krgwgrk...','..kgkkkgwgrk....',
    '...kgggwgrk.....','...kgbggkk......','..krkgggrkk.....','.krdk..kkggk....',
    'kwdk.....kk.....','kgk.............','kk..............','................'],
  legend_arcanist:[
    '.........kkkkk..','........kgwwggk.','........kkbbakk.','.........kgagk..',
    '..........kwk...','.........kgbgk..','.......kkabbakk.','......kggwwgggk.',
    '.....kgakkgkkk..','....kgak..k.....','...kgak.........','..kgak..........',
    '.kgak...........','kgbk............','kgk.............','kk..............'],
  spireBand:[
    '................','....k..kk..k....','...kgkkwwkkgk...','...kggwbbwggk...',
    '...krggbbggrk...','....kggwwggk....','...kggkkkkggk...','..kggrk..krggk..',
    '..kgrk....krgk..','..kgrk....krgk..','..kgrk....krgk..','...kgkk..kkgk...',
    '....kggkkggk....','.....krggrk.....','......kkkk......','................'],
  glassSeal:[
    'k..............k','kk............kk','.kgk........kgk.','..kgk......kgk..',
    '...kgk....kgk...','....kgkkkkgk....','.....kgwwgk.....','....kgwbbwgk....',
    '...kgwbbabagk...','...kgbbaabagk...','....kgbaagk.....','.....kgbgk......',
    '......kgk.......','.......k........','................','................'],
  tideEye:[
    '................','.......kk.......','..kk..kbgk..kk..','..kbkkkggkkkbk..',
    '...kgggkkgggk...','..kgkkwwbbkkgk..','.kgkwbbkkbbakgk.','kgkwbbbkkbbaakgk',
    '.kgkabbkkbaakgk.','..kgkkaaaakkgk..','...kgggkkgggk...','..kbkkkggkkkbk..',
    '..kk..kbgk..kk..','.......kk.......','................','................']
})
