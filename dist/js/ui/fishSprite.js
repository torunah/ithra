// Each species has its own pixel map. Palette order: back, scales, light,
// belly, fin shadow, fin light, accent. Black and white are shared.
const fishTiles={
lanternfin:['272562 6555ae 90d0f9 fcecc4 5c378c d984ff ffbd40',`
....sss.....f
...s...s...ff
..g....as.fff.....f
.gwg..aaasssf....ff
..g..llsssasss..fef
....lwkgglslssafee
...slkkllllglaaaef
..lshhhsseesss..ffe
....ahhhasea.....ef
.....aaa..ee......f`],
minnow:['984223 ff9b22 ffda4a fff3af cd4819 ff8524 fff993',`
..........ff......l
........fff......lf
......ffss.....lff
....llsssss...lffs
..lllslslsassfffs
.llwkllllllllsss
slwkkslhllllllllf
.hhhllffshh...fffl
..hhhhhf.......fffl
.....ef.........ffl
..................l`],
perch:['224638 519353 a9cd51 f5e388 bd4023 ff8934 ffd15d',`
.......f..f..f
......lf.lf.lf.f
.....lflflflflff..ff
....saaassaassaasfff...ef
...slsaaslsaassasss...fff
..lllssasllasslassassffef
.llwwlslssllssllslsasffee
llwkklllslsllslllslsseff
slakklalsllsllllllsssfe
.llllaalllaaasslllssefff
..lllahllleffflhlls..feef
...hhhhhhheffhhhsff....ef
.....hhhhhhehh...ef
.......fff
........ef`],
trout:['203d48 3a887f 78d4b8 ffeac4 ab3b54 ff8587 ffce67',`
............ss
..........slss..........
.........sllssa.....s......l
.....llssassssaas..ss....lsl
...llsalssalsassssasas..lsss
..lllsllllsslllsllssasssssas
.llwklfflffflfflffflfffsssa
lswkkaffffffffffffffffffss
.llllashhlhhffllhhlhhlssssa
llshlasllssshhhhhhhss...lsss
..hhhlhhhsffshhh..ff.....lss
....hhhhhhhs....ff.........l
...........ff`],
carp:['a13221 e56923 ffaf29 ffe294 c94414 ffcb43 fff584',`
.........lf
........lfffee
.......lfefefffee
.....llssslssssefff......f
....llhllsllslllssee....ff
...lhllslhlllhlllsee...ffe
..lhllsllssllssllslsa.ffee
.llwwllshlllhlllhllssffef
slwkklasllslllslllslsffe
llakklaalllhlllhllsssffef
.llllaasfffsslllslsse.ffee
s.hhhalhefffflllhhse...ffe
s..hhhhlhefeffhhhs......ff
.s..hhhhhhhehhhsffe......f
......hhhhhhs...eeff
........fffe
.........ef`],
pike:['183938 427252 8cac52 e4df88 48613a e8b746 fff68b',`
......................lls
.....................lssl
....................lslse.....f
.............sssssaaasssa....ff
.......llllssasslssslssssaa.fff
.....lslsssslsssssslssllssseffe
....llwkaallsllsllssllssllssfef
..lllakklsllslsllsllsllslllsfe
llsssssslaashhllhhllhhlllssefff
aaahhhhhahhseffshhhhhhhs....eff
.hhhhhhhhhhhheff...fffe.......f
..............ef....eef`],
bream:['812139 dc3431 fd7540 ffd669 be2320 ff9625 fff38b',`
.........g
........gf..f
.......gff.ff
.......fegfff.f
......ffeefefff
.....llssseeeff
....llglllsasee.....g
...lghgllsslsas....gf
..llgllsslllslsa..ffe
.lgwwlsaalllsslseffef
llwkklssaaallsssaeef
slaaklassgfsaassaee
.llllaasfffgfaslefff
..lhllleffflssle..fef
...lhhhheffllse....ff
....lhhhhhlsee......f
.....llhhseeff
.......eeffef
........eff.f
.........ef`],
mackerel:['172954 3d70a4 4bc6db e5faff 344d8b 709ab9 ffe464',`
..........l.................l
.........ls...............ls
........lss....ls........ls
......lsaasaasalss.l.l..lsa
....llalslassalslasass.lsa
..lllsallallallallallaass
.llwklsssassassassassssaa
llwkklaalllllllllllllllg
.hhhhlashhhwwwhhhhhhhhssa
...hhhhaaaashhhhhhs.g.g.sa
......hhhhaashh...ss.....sa
..........ss..............sa
...........................s`],
snapper:['731c42 c12345 f24c54 ffb7a2 a91943 ff6062 ffe37e',`
.........l
........gl.l.l..l
.......lflflfflfll
......lfeefeefefeffff
.....llsssssasasssssee....f
....lgllllllssllsslss...lf
...lgllsllsllsllsllsss.lff
..lgllssllsllsllsllslsefff
.lgwwgllgllgllgllglsseffe
llwkkglssllsllsllsssaeee
ssakkllasssffeesssssefeff
aalllllassfeeelllle...eeff
.wawaaashhheelllseff....ef
lllhhlhhhhhhhlse..eff.....f
...hhhhhhhhssee
......fffe...ef
.......ee`],
salmon:['263b54 477582 91cfc2 ffd2ad 913450 f56961 ffa466',`
.............ll
..........lllss
........llslsssa....l
......llslsaaaaasa.ls....sl
.....lllsasssssasaaaa...lsl
....llsassffffffffffssslsss
...llssafffgffgffgfffssssa
..llwklsfffffffffffffffss
.llakklaefffffffffffffsssa
llslslaasfffeeeffggghs..sss
..aalahhheffffhhhhhsse...sl
laahhhhhhhseehhhs..see....l
.hhhhhh.....ff......ss
.............e`],
icefin:['193366 3863b0 58d4f7 c1faff 383492 799afc f4feff',`
.......................w
......................gl..g
..................g..gll.gl
.................gl.glflgfl....w
................glfglfflfef...gl
............g..glfflfefefee..gl
.........ggglllglllsslssssa.glf
......gllslsslllsslssllssssllff
....glwwssllglslglslgllslglefe
...glgkkllllllglllglllglllsff
.gllllslsahhhhhhhhhhhhhsllseff
llssaaaahhhlfffehhh..hff....gff
.gghhhhhh...lfffe.....lff....glf
.............g..ff.....gl.....gl
.................g......g......g`],
grouper:['251e44 594080 9265bd e8b2df 3a285e 794996 ffc45c',`
.......l.l..l..l
......lflfflfflflll
.....llsssssseefffff
....llgllslgllssseff...ll
...lllsllsssllglssse..lfff
..llgggssglsslllslss.lffee
.llgwkkgsllsllgsllssefffee
.lsskkkaslssgssssssaeffeee
llsssaaassllffffssaaefffee
ssllllsaasffeeffasgs.efeee
...aaaaaasffeeeesss...ffee
lllsssaashhseeeesae....ff
.sllssahhhhsssaeeff
..sshhhhhhssaae..fe
....hhhhssfffe
..........eee`],
marlin:['142552 274b9d 3ca6ed caf7ff 30296b 5e52bd ffd562',`
.............gg
............glfg
...........glfffg
...........glfeffg
..........glfeefffg
..........glfeeffffg.............g
.........gllfeefffffg..........gl
.........lllllssssaaa........gls
........llslsslsslsslssa....ls
.......glwkslgslgslgslsss.glss
gggggggllkkllsllsllsllslsssaa
......aahhhasgggggggggggssa
.........hhhaaaashhhhs...gssa
............haaaas..ss.....gsa
..............aaaas..........gs
................ass............g
..................s`],
koi:['42206a e87818 ffc53f fff2ce 7a3bb3 cb79f5 ffe879',`
..........................w
...........gf.............g
..........gfff...........gf
.........gfefef......w..gff
....w...gfeeffff.......gffe
.......hhlllhhfff.....gffef
......whlllllhhhhf...gffef
.....whhlsslhlhhhhf.gffef
....whhhslshhhsshhhfefef..g
...whlllhlhhhlllhhhfeef..gf
...hgsslhhhlhlllhlheeeffgf
..hgwwshhhllhhhlhhhefffff
..hgkkhhhlshhhlhhsheeefffg
.gllkklhhlhhhhshhheff...ffg
g.hhlhhahgfhhhhhsheeff....f
..hhhhaagfffhhlhh...eff
.g.hhhhgffefhhhg.....ffg
g...hhgffef.hhff......fg
.....gffef...gfff......g
....gffef......gff
....gff..........g
...gf.......w
...g`],
pearl:['899fd6 899fd6 d1f6fc fff4ce 899fd6 899fd6 fff4ce',`
...hhh
..hwwll
.hwwwwll
hwwwwllsl
hwwlllsls
hllllssss
.lsssss
..ssss`]
}

const fishPaths=new Map()
function compileFish(tile){
  const [palette,pixels]=tile
  const grid=pixels.trim().split('\n')
  // Preserve leading dots in each row and outline all exposed sides.
  const colors={k:'#190f26',w:'#ffffff'}
  palette.split(' ').forEach((value,i)=>colors['aslhefg'[i]]='#'+value)
  return compileTile(grid.join('\n'),colors)
}
export function compileTile(pixels,palette){
  const grid=pixels.split('\n')
  const colors={k:'#190f26',...palette}
  const paths={}
  const width=Math.max(...grid.map(row=>row.length))
  const at=(x,y)=>colors[grid[y]?.[x]]
  for(let y=-1;y<=grid.length;y++)for(let x=-1;x<=width;x++){
    let ink=at(x,y)
    if(!ink&&(at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1)))ink=colors.k
    if(ink)paths[ink]=(paths[ink]||'')+'M'+(x+1)+' '+(y+1)+'h1v1h-1z'
  }
  return 'viewBox="0 0 '+(width+2)+' '+(grid.length+2)+'" shape-rendering="crispEdges" aria-hidden="true">'+Object.entries(paths).map(([color,d])=>'<path fill="'+color+'" d="'+d+'"/>').join('')
}
export function fishSprite(id,size){
  if(!fishPaths.has(id))fishPaths.set(id,compileFish(fishTiles[id]||fishTiles.minnow))
  return '<svg width="'+size+'" height="'+size+'" '+fishPaths.get(id)+'</svg>'
}
