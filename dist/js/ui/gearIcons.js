// Each silhouette has a base, a lit face and trim. Empty slots reuse the same art.
const gearShapes={
  ranged:['M5 10 16 6Q36 11 42 32L38 44 34 31Q30 19 16 14Z','M9 10 16 7Q37 12 41 32L37 29Q31 13 9 10','M20 14 29 9 28 17 20 21ZM31 7 42 5 39 15 36 11 8 40 5 37 34 9Z'],
  chest:['M4 10 16 4 24 11 32 4 44 10 37 22 38 41 24 45 10 41 11 22Z','M6 11 15 6 22 13 22 29 12 25ZM26 13 33 6 42 11 34 24 26 29','M9 29 22 32 37 29 37 34 24 37 10 34ZM18 12 24 15 30 12 24 24Z'],
  feet:['M7 4 23 5 20 23 26 30 23 36 4 36 4 24ZM25 9 42 8 39 30 46 36 44 42 23 42 23 29Z','M8 8 16 9 12 24 5 29ZM26 13 35 14 31 30 24 36','M6 4 23 5 22 11 5 9ZM24 9 43 7 43 14 24 15ZM25 25 40 22 40 26 24 29Z'],
  back:['M16 5 31 5 38 11 34 16 44 41 31 38 24 45 17 40 4 43 14 16 9 12Z','M17 8 25 9 15 38 8 40ZM24 16 32 34 24 42','M10 12 24 16 38 10 34 17 24 22 14 17Z'],
  neck:['M4 6 8 5Q24 37 40 5L44 6Q37 24 26 25L27 31 20 31 22 25Q10 22 4 6','M6 6Q22 40 42 6Q23 34 6 6','M15 25 25 21 32 27Q31 38 17 45Q23 33 15 25'],
  hands:['M4 23 7 17 16 21 11 7 16 5 22 17 21 4 27 3 29 16 33 6 38 9 35 21 42 16 44 21 34 34 34 43 14 43 15 34Z','M6 22 12 21 24 30 17 32ZM17 18 31 16 33 26 25 29','M13 33 35 31 35 39 13 41Z'],
  ring:['M7 28A17 17 0 1 1 41 28A17 17 0 1 1 7 28M14 28A10 10 0 1 0 34 28A10 10 0 1 0 14 28','M10 35Q3 16 23 13L20 17Q10 21 10 35','M11 10 17 3 31 3 37 10 24 23Z'],
  main:['M4 40 15 27 14 22 37 4 45 3 43 12 24 34 19 32 9 45Z','M16 23 42 5 22 28','M9 19 16 21 27 32 29 40 21 36 13 26ZM2 38 10 39 11 46 4 45Z'],
  off:['M4 10 24 3 44 10 40 31 24 46 8 31Z','M8 13 23 7 23 40 12 29','M24 12 34 23 24 35 14 23Z'],
  head:['M4 28 7 14 16 6 31 6 41 15 44 29 39 39 28 44 30 28 24 24 17 28 20 44 9 39Z','M9 18 18 8 24 8 18 21 6 25','M20 4 28 4 26 31 22 34ZM4 28 17 22 17 26 6 33ZM44 28 32 22 32 26 42 33Z'],
  legs:['M8 4 40 4 39 43 26 43 23 24 21 43 8 43Z','M10 12 22 13 15 40 10 40ZM28 14 38 11 30 38','M7 5 41 5 41 11 7 11ZM7 29 21 32 21 36 7 34ZM26 32 40 29 40 34 26 36Z'],
  shoulders:['M2 25 7 11 16 6 22 11 19 30 6 38ZM46 25 41 11 32 6 26 11 29 30 42 38Z','M5 22 10 12 16 9 20 13ZM29 13 33 8 40 13 44 21','M2 24 22 15 20 23 3 30ZM26 15 46 24 45 30 28 23Z'],
  trinket:['M17 5 30 5 37 12 35 35 24 45 12 34 10 12Z','M14 13 22 7 20 36 15 32','M24 10 33 22 24 36 15 22Z']
}
export function gearIcon(type,rarity=0,size=40){
  const [base,face,trim]=gearShapes[type]
  const [body,light,metal]=[
    ['#393833','#53514a','#777266'],['#804123','#d48942','#ffdc87'],['#125a49','#56b579','#ffda7e'],
    ['#334a7e','#92cae9','#ffdd8a'],['#593281','#cd97ff','#ffe2a2']
  ][rarity]||['#c3521f','#ffb256','#fff5a9']
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" stroke="#181411" stroke-linejoin="round"><path fill="${body}" stroke-width="2.4" d="${base}"/><path fill="${light}" stroke="none" d="${face}"/><path fill="${metal}" stroke-width="1.4" d="${trim}"/></svg>`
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
  reedBow:[
    '...kk...........','...kgkk.........','...kbgdkk.......','...kkaggrk......',
    '...k.kkrggkk....','...k...kkrrgkk..','...k.....kgbbk..','...k......kagkk.',
    '...k.....kgbbk..','...k...kkrrgkk..','...k.kkrggkk....','...kkaggrk......',
    '...kbgdkk.......','...kgkk.........','...kk...........','................'],

  spellstaff:[
    '..........kk....','.........kgwk...','........kbwwbk..','.......kgbaabgk.',
    '.......kgbbbbgk.','........kgbbgk..','.......kkgggk...','......kgdkkk....',
    '.....kgrk.......','....kgrk........','...kgrk.........','..kgrk..........',
    '.kgrk...........','kggk............','kgk.............','.k..............'],
  oathsteel:[
    '.............kk.','............kwk.','...........kwbk.','..........kwbak.',
    '.........kwbak..','........kwbak...','...kk..kwbak....','...kgkkwbak.....',
    '....kggbak......','.....kggkk......','....krkgggk.....','...krk.kkgk.....',
    '..krk....kk.....','.kgk............','.kk.............','................'],
  thornshot:[
    '....kkkk........','...kggddkk......','....kkgrrdk..kkk','......kkgrdk.kwk',
    '........kgrkkgbk','.........kgggkk.','.........kggrk..','........kgkkgk..',
    '.......kgk.krdk.','......kgk..krdk.','...kkkgk...kgdk.','..kbbgk....kgk..',
    '.kbagbk...kgk...','kakkkbk..kgk....','kk..kk..kkk.....','................']
}
Object.assign(armoryGlyphs,{
  Sword:armoryGlyphs.oathsteel,Bow:armoryGlyphs.thornshot,Staff:armoryGlyphs.tideStaff,
  Axe:[
    '.........kkk....','.......kkwwbk.k.','.....kkwwbakkgk.','....kwbbbakgrk..',
    '....kbbbakgrkk..','...kbaakgrkawk..','...kakkgrkabwk..','...kkkgrkaabwk..',
    '....kgrkkabbwk..','...kgrk.kbbwk...','..krdk..kkwk....','.krdk.....k.....',
    'kgdk............','kgk.............','.k..............','................'],
  Wand:[
    '..........kkk...','.........kbwbk..','......b.kbwwbak.','........kabbbak.',
    '.......kgkaakk..','.......krgkk..b.','........kggk....','.......kgkrk....',
    '......krkkk.....','..b..krk........','....kgk.........','...krk..........',
    '..kgk...........','.kbk............','.kk.............','................'],
  Crossbow:[
    '....kk..........','...kgrkk....kkk.','....krgrkk.kwwk.','.....kkgrkkbbk..',
    '......kkgkbkk...','.....kdkgbkgk...','....kdkgbkkrgk..','...kdkgbkdkkrk..',
    '..kdkgakdk..kgk.','.kdkrgkdk...krk.','..kgrkdk.....kgk','..krgkk......krk',
    '.krdk.........k.','kgdk............','kgk.............','.k..............']
})
// Quartermaster silhouettes on a shared 16-pixel grid. Each order has its own trim.
const regalia={
  legs:['..kkkkkkkkkkkk..','..kggggwwggggk..','..kaabgrrgbaak..','..kbbbaaaabbbk..','..kaabbbbbbaak..','..kgggakkagggk..','..kaabkkkkbaak..','..kbbgk..kgbbk..','..kgwak..kawgk..','..kaabk..kbaak..','..kaabk..kbaak..','..kgggk..kgggk..','..kkkkk..kkkkk..'],
  shoulders:['....kk....kk....','...kgak..kagk...','..kgwbakkabwgk..','.kgbbaakkaabbgk.','kgbbaak..kaabbgk','kbaaggk..kggaabk','kgggrak..kargggk','kraagk....kgaark','kbbgk......kgbbk','kagk........kgak','kgk..........kgk','kk............kk'],
  head:['.....kkkkkk.....','...kkabwwbakk...','..kabbbwwbbbak..','..kabbaggbbbak..','.kkagggrrgggakk.','.kabakkggkkabak.','.kaakkkggkkkaak.','.kaakkkggkkkaak.','.kabbakggkabbak.','..kaabakkkbaak..','..kkabbkkbbakk..','...kkabkkbakk...','.....kk..kk.....'],
  chest:['..kkkk....kkkk..','.kbbbgk..kgbbbk.','kbbbaagkkgaabbbk','kggaaaagaaaaggak','kkkgabbggbbagkkk','..kabbgwwgbbak..','..kaabaggbbaak..','...kaaabbaaak...','...kgggrrgggk...','...kddrwwrddk...','..kabagrrgabak..','..kaakgkkgkaak..','..kkk.k..k.kkk..'],
  feet:['.kkkkk...kkkkk..','.kgbbgk..kgbbgk.','.kaabk...kaabk..','.kabbk...kabbk..','.kaagk...kaagk..','.kgggk...kgggk..','.kabbbkk.kaabbkk','.kaabbbbkkaabbbk','.kggaaaakkggaaak','.kddddddkkdddddk','..kkkkkk..kkkkk.'],
  hands:['.....kk.kk......','..kk.kbkbbkk....','..kbkkbkbbkbk...','..kabkbkbbkbk...','..kabbbbbbbk.kk.','..kaaaabbabkkbk.','...kaabggbbbak..','...kaagwwgaak...','....kabggbak....','...kgggrrgggk...','...kaaaggbbak...','...kaaaabbabk...','....kkkkkkkk....']
}
for(const role of ['vanguard','ranger','arcanist']){
  for(const [slot,grid] of Object.entries(regalia)){
    const rows=['................',...grid]
    if(slot==='head'&&role==='arcanist')rows[0]='.......gg.......'
    if(slot==='head'&&role==='ranger')rows[0]='..........gbbk..'
    if(slot==='chest'&&role==='arcanist')rows.splice(-2,2,'..kaabgkkgbaak..','.kaabbgkkgbbaak.','kggggggkkggggggk')
    if(!['shoulders','legs'].includes(slot)){
      armoryGlyphs[role+'_'+slot]=rows
      armoryGlyphs['vault_'+role+'_'+slot]=rows
    }
    armoryGlyphs['court_'+role+'_'+slot]=rows
    const sun=rows.slice()
    if(slot==='head')sun[0]='..g..kgwwgk..g..'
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
  if(id==='legend_ranger'||id==='tideEye')Object.assign(colors,{b:'#5dfad8',a:'#16a784',g:'#f9cd78'})
  if(id==='legend_arcanist'||id==='glassSeal')Object.assign(colors,{a:'#6333a8',b:'#d69aff',g:'#ffe1a3'})
  if(id.startsWith('sunrise_vanguard'))Object.assign(colors,{a:'#782a34',b:'#f86448',g:'#ffd77a'})
  if(id.startsWith('sunrise_ranger'))Object.assign(colors,{a:'#145e60',b:'#59e8b3',g:'#ffca75'})
  if(id.startsWith('sunrise_arcanist'))Object.assign(colors,{a:'#723f87',b:'#f789de',g:'#91ebff'})
  if(id.startsWith('court_'))Object.assign(colors,{a:'#39335d',b:'#a69af5',g:'#ffe698',r:'#bd547b'})
  if(['knellHammer','tideStaff','reedBow'].includes(id))Object.assign(colors,{a:'#16838c',b:'#69ffe1'})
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
  legend_ranger:[
    '...kk...........','..kbgkkk........','...kgggbkk......','....kwkkbbk..kkk',
    '.....kw.kbgkkgwk','......kw.kgrkgkk','.......kwkgkgk..','........kgkgkk..',
    '.......kgkgkwk..','......kgk.kkkwk.','.....kgk...kggwk','...kkgk.....kbgk',
    '..kgbk.......kbk','.kbgk.........kk','.kkk............','................'],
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
