import { compileTile } from './fishSprite.js'

// Bows on a shared 16-pixel grid. Each half is mirrored across the grip, so both limbs match.
// l light, m body, d shade, t trim, h trim light, g grip, s string.
const bowTail=['..s...ddmmhh','...s....dgg','....s','.....s','......s']
const bowHalves={
  short:['','..lllll','.tmmmmlll','.s.ddmmmll',...bowTail],
  long:['.t','.tllll','.smmmlll','.s...dmmll','..s....dmmhh','...s....dgg','....s','.....s','......s'],
  graft:['.t..t','.tllll.t','.smmhhll','.s...hmmll.t','..s....dmmhh','...s....dgg','....s','.....s','......s'],
  recurve:['..tt','.lm','.smlllll','.s.dmmmmll',...bowTail],
  thorn:['..t..t','..lllll.t','.tmmmmlll.t','.s.ddmmmlll',...bowTail],
  wing:['.tt.l..l','.tlllll.l','.smmmmlll','.s.d.dmmml',...bowTail]
}
const crossbowTile=[
  '................','...tllll....ww..','...smmmmll.www..','....s...mmaaw...','.....s...aam....','......s.aabmm...',
  '.......aab..ml..','......aabs..ml..','.....aab..s.ml..','....aab....sml..','...ggb......st..','..aagg..........',
  '.aab.g..........','.ab.............','................','................']

// Shape, body, trim and gem. Nocked bows also carry an arrow and a few bright motes.
const bowDesigns={
  bow:['short','#a8683a','#6e4630'],
  longbow:['thorn','#8d8fa8','#e8b84a','#c991ff'],
  starbow:['wing','#3f9a72','#e8d28a','#8fe8ff'],
  nightfall:['wing','#5a4aa8','#ffb040','#ff8f3a',true],
  highwaybow:['recurve','#6d3f4f','#f0c050','#ffd76a'],
  elmguard:['short','#9a7440','#4f9c58'],
  watchBow:['recurve','#5c6c9c','#e0b050','#ffe070'],
  bellBow:['long','#a87038','#f0d490','#ffe8a8'],
  snowBow:['thorn','#8ca8c4','#e4f0f8','#a0ecff'],
  hearthBow:['wing','#a04850','#f0b850','#ff9a3c'],
  highbow:['long','#5f86c0','#e8d28a'],
  thornshot:['thorn','#7c8a3c','#d8e0a0'],
  reedBow:['recurve','#2c9c94','#e6cf86','#8dffe9'],
  bow_ash:['short','#dcc09a','#8a5a38'],
  bow_oak:['recurve','#8a5428','#d8a050'],
  bow_pine:['long','#b8663c','#d6f0ff'],
  bow_willow:['long','#8fae6a','#e0d090'],
  bow_yew:['recurve','#7a5cb8','#c9b0ff'],
  bow_star:['wing','#7f88e8','#ffe698'],
  bow_wyrm:['thorn','#b83c48','#f0b040'],
  oarEaterBow:['recurve','#3c86a8','#e9dcb0','#7df0ff'],
  skyBinderBow:['wing','#a8bdd0','#e8b84a','#9fd8ff'],
  bellShadeBow:['long','#6a5a8c','#d9b45a','#c991ff'],
  paleHartBow:['thorn','#cfe4ee','#8fc4e8','#7fdcff'],
  orchardKingBow:['thorn','#6b8a3a','#c4643c','#ff7a5a'],
  brassWardenBow:['recurve','#8a4638','#f0b040','#ff7a30'],
  lastRegentBow:['wing','#e0b050','#fff0b8','#ff9a4a'],
  bearBow:['short','#d08a34','#6a4326'],
  shamanBow:['recurve','#5b78b8','#ffe06a'],
  spellbladeBow:['wing','#b05a90','#6a3f78'],
  drakeCrossbow:['crossbow','#b8443c','#f0b040'],
  koboldCrossbow:['crossbow','#c09048','#8a5a38'],
  witchCrossbow:['crossbow','#5a9a5a','#9be07a'],
  lichCrossbow:['crossbow','#8fb8d8','#c8f0ff'],
  vault_ranger:['long','#3fb8b0','#ffd27a','#67eddf',true],
  cellar_ranger:['graft','#94603c','#8cc850','#ffc24c',true],
  court_ranger:['wing','#7a70d8','#ffe698','#ffd35a',true],
  legend_ranger:['thorn','#2fbf96','#f6e7b0','#5dfad8',true]
}
// Crafted bows keep one silhouette. Better quality brings richer trim, then a gem.
for(const [family,shape,body] of [['barbBow','thorn','#7f8794'],['silverBow','long','#9ec7dc'],['skybow','wing','#4a9ee8']])
  ['#7a4b32','#4f9c58','#4d8fd6','#e8b84a'].forEach((trim,i)=>{bowDesigns[family+(i+1)]=[shape,body,trim,i===3?'#c991ff':undefined]})

function bowGrid(shape,gem,nocked){
  const grid=Array.from({length:16},()=>Array(16).fill('.'))
  const dot=(ink,...spots)=>{for(const [x,y] of spots)grid[y][x]=ink}
  bowHalves[shape].forEach((row,y)=>[...row].forEach((ink,x)=>{
    if(ink==='.')return
    grid[y][x]=ink
    grid[15-x][15-y]={l:'m',m:'d',h:'g'}[ink]||ink
  }))
  if(nocked){
    for(let x=4;x<13;x++)grid[15-x][x]='a'
    dot('.',[4,12])
    dot('a',[4,11],[3,12])
    dot('w',[13,1],[14,1],[12,2],[13,2],[14,2],[13,3])
    dot('e',[2,12],[1,13],[2,13],[3,13],[2,14],[7,0],[15,8])
    dot('w',[13,5])
  }
  if(gem){dot('e',[10,4],[10,5],[11,5]);dot('w',[11,4])}
  return grid.map(row=>row.join(''))
}
export function blendInk(a,b,k){
  return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')
}
const bowSprites=new Map()
export function hasBowArt(id){return Object.hasOwn(bowDesigns,id)}
export function bowSprite(id,size){
  if(!hasBowArt(id))id='bow'
  if(!bowSprites.has(id)){
    const [shape,body,trim,gem,nocked]=bowDesigns[id],crossbow=shape==='crossbow'
    const grid=crossbow?crossbowTile:bowGrid(shape,gem,nocked)
    bowSprites.set(id,compileTile(grid.join('\n'),{k:'#07060c',l:blendInk(body,'#fff2c8',.38),m:body,d:blendInk(blendInk(body,'#000000',.45),'#2a1840',.2),
      t:trim,g:trim,h:blendInk(trim,'#ffffff',.5),s:'#cfc7b4',a:crossbow?'#d8c090':'#c98d4e',b:'#6e4630',w:'#f4fbff',e:gem||trim}))
  }
  return `<svg width="${size}" height="${size}" ${bowSprites.get(id)}</svg>`
}
