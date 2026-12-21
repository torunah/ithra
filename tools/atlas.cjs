const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs')
let canvas,c,seed=2206,R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function size(w,h=w){canvas=createCanvas(w,h);c=canvas.getContext('2d');c.imageSmoothingEnabled=false}
function save(k){fs.writeFileSync('dist/art/'+k+'.png',canvas.toBuffer('image/png'))}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
function dot(x,y,col){rect(x,y,1,1,col)}
function line(x,y,X,Y,col,w=1){
 const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1)
 for(let i=0;i<=n;i++)rect(x+(X-x)*i/n,y+(Y-y)*i/n,w,w,col)
}
function disk(x,y,r,col){
 for(let i=-r;i<=r;i++){
 const w=Math.round(Math.sqrt(r*r-i*i));rect(x-w,y+i,2*w+1,1,col)}
}
const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const palette={x:'#10131e',k:'#232134',s:'#494057',u:'#695871',t:'#a87969',b:'#704438',d:'#47303a',f:'#bd8150',o:'#edaa60',y:'#ffdb87',w:'#fff4c9',r:'#993833',e:'#e95839',l:'#32aa97',m:'#196161',n:'#143642',a:'#97d7c5',g:'#85929a',v:'#454f60',p:'#bf80f2',h:'#7e4caa'}
function sprite(x,y,rows){
 rows.forEach((s,j)=>[...s].forEach((l,i)=>{if(palette[l])rect(x+i,y+j,1,1,palette[l])}))
}
function hunter(){
 sprite(1,0,[
 '         xxxxxx','       xxallllmx','      xalllmmmlmx','     xllmmnnnmmmlx','     xlmnxxxxxxnnx','    xlmxxfffbbxxxx','    xmmxbbtoyftfx','    xmnbbbywxoyfx','    xnnxbbfffbbx','    xnnnxbttffx','   xxeeeerrrrrxx',' xxeerrryeeerrrx','xerrxxgggynnnvgx','xrxxvgvvvgnmmvvx','xx xgssgvmnnnmvxxx','   xgvggmnnyymbggoox','  xvvvxbfnmmnnxbbbfx','  xnnxbbbyffyfx',' xmnnxffffybbyx',' xlmnxmmnnbbbnx','xmmmnxvnnnxxxnvx','xnnnxvgvvx xnvvgx','xnnxxvvvsx xsvvvx','xxx xbbbx  xxbbbx','    xbbbx   xbbbx','    xdddbx  xdddbx','    xxxxxxx xxxxxxx'])
 line(18,7,23,14,'#613727',2);line(23,14,19,24,'#633627',2)
 line(19,7,24,14,'#ffd074');line(24,14,20,24,'#e29444')
 line(18,7,17,15,'#ecd3a899');line(17,15,19,24,'#ecd3a899')
 rect(16,15,11,1,'#ffeaad');rect(25,14,1,3,'#f8ead2')
}
size(30);c.translate(-3,-2);c.scale(1.48,1.48);hunter();save('ranger')
const sprites={
 scroll:['    xxxxxxxxxx','   xwwwyyyoofbx','   xyyooyyofxbx','   xwyoyyyofxxx','   xwyfffyofx','   xyyoyyofbx','   xwyfffyobx','   xyyooyofbx','  xxwwyoyofx',' xwyyyooyofx','xwoxxxxxfffx','xyooffffbbx',' xxxxxxxxx'],
 seal:['    xxxxxx','  xxeeeeeexx','  xerrfffrex',' xerrfyoyfrrex',' xeryoyoyoyrex',' xerrooyoorrex',' xerrfyoyfrrex','  xerrffrrrex','  xxrrrrrrxx','   xexxxrex','  xeerxxrerx','  xrrrxxrrrx',' xrrxrx xrxx',' xx  x   x'],
 pick:['      xxxxx','    xxwgggaxx','   xwwggvvgggx','  xggvvxxofxggx','  xxxx xofbxxgx','      xofbx xvx','     xofbx  xx','    xofbx','   xofbx','  xofbx',' xofbx',' xfbx','  xx'],
 helm:['     xxxx','   xxgyogxx','  xgwgyogggx',' xgwggyogggvx',' xggggyoggvvx',' xoyyyyyyyofx',' xgxxxoyxxxvx',' xgvkxofxkvvx',' xggkxofxkgvx',' xvgvxbbxggvx','  xggxxxxgvx','   xvx  xvx'],
 bag:['    xxxxxx','   xfffffbx','   xbxxxxbx','  xfooooofbx',' xfofyffyffbx','xfobbbbbbbbfbx','xfbfofffoffbbx','xbbffffffbbbbx','xfbbyyoyybbfbx','xfbboof oobfbx','xbbfffffffbbbx','xbbbbbbbbbbbbx',' xxxxxxxxxxxx'],
 shop:['  xxxxxxxxxx','  xeeewwweex',' xeewwweewwwx','xeewwweewwweex','xrrtttrrtttrrx','xxbxxxxxxxxbxx',' xfxxoyxxoxfx',' xfxoyyxxoxfx',' xfffffffffbx',' xooooooooofx',' xbfbfbfbfbbx',' xbfbfbfbfbbx',' xxxxxxxxxxxx'],
 book:['   xxxxxxxxxx','  xalllllllmx',' xllmmmmllmx',' xlmyyymlmmx',' xlmyoymlmmx',' xlmyyymlmmx',' xlmmmmmlmmx',' xllllllmmmx',' xxxxxxxxxmx',' xwyyyyyyoox',' xllllllllmx','  xxxxxxxxx'],
 star:['      x','     xyx','     xyx','    xywyx','xxxxxywyxxxxx','xyyyywwwooofx',' xoyywwyoofx','  xoyyyoffx','   xoyyofx','   xyooofx','  xyffxfffx','  xfx   xfx','  xx     xx']
}
for(const [k,v] of Object.entries(sprites)){size(16);sprite(1,1,v);save(k)}
size(32);disk(16,16,15,'#101722');disk(16,16,14,'#916133');disk(16,16,13,'#f1cb77');disk(16,16,11,'#172e46');disk(16,16,9,'#285973')
for(let i=0;i<4;i++){c.save();c.translate(16,16);c.rotate(i*Math.PI/2);for(let n=0;n<12;n++){rect(-Math.floor(n/3),n-12,1+Math.floor(n/3),1,i?'#ffde8a':'#fe7450');rect(1,n-12,Math.floor(n/3),1,i?'#bd823c':'#ac432e')}c.restore()}
disk(16,16,3,'#6d451f');disk(16,16,2,'#fff5b9');save('compass')
size(320,106)
let sky=c.createLinearGradient(0,0,0,75)
sky.addColorStop(0,'#52b3c2');sky.addColorStop(.8,'#ffe9a5')
rect(0,0,320,106,sky)
for(let i=0;i<70;i++)rect(R()*320,R()*38,20*R()+4,R()*3,'#fffdd68a')
for(let j=0;j<3;j++)for(let x=0;x<320;x++){
let y=27+14*j+9*Math.sin(x/22+j)+Math.sin(x/8)*3+R()*3
rect(x,y,1,86,['#80acab','#558e8a','#32746b'][j])
}
function pine(x,y,h,cols){
 rect(x-h*.023,y-h,h*.045,h,'#332c29')
 for(let j=0;j<h*.9;j+=1+R()*1.7){
  let w=(.6+R()*.6)*j*.24
  for(let i=-w;i<w;i++){
    let yy=y-h+j+Math.abs(i)*.46+R()*3
    rect(x+i,yy,1,3,cols[0]);if(R()<.25)dot(x+i,yy,cols[1])}
 }}
for(let x=0;x<320;x+=2+R()*4)pine(x,69,7+R()*16+Math.abs(x-170)*.37,['#2d6454','#71a25b'])
for(let y=64;y<106;y++){
 let t=y-64,w=3+t*.72,m=164+Math.sin(t/7)*12
 rect(0,y,320,1,t<14?'#90b748':'#5d973e')
 rect(m-w,y,2*w,1,t<18?'#f6d884':'#ca9550')
 for(let i=0;i<80;i++){let x=R()*320;rect(x,y,2+R()*4,1,Math.abs(m-x)<w?R()<.6?'#f7cf71':'#977044':R()<.4?'#a1be46':'#397947')}
}
for(let i=0;i<25;i++){
 let x=i%2?R()*114:219+R()*105
 pine(x,69+R()*32,37+Math.abs(x-150)*R()*.95,['#12453b','#488440'])
}
for(let x=0;x<320;x++){
 let h=Math.max(0,Math.abs(x-160)-40)*.31+R()*6
 rect(x,106-h,1,h,'#102e2a')
 for(let j=0;j<h;j++){if(R()<.5)rect(x,106-h+j,1+R()*3,1,j<4?'#80a536':'#224f31')}
 if(R()<.05)rect(x,104-h,2,2,R()<.6?'#ffb248':'#fa6845')
}
for(let x of [18,52,257,312])pine(x,108,136,['#092826','#2a5235'])
for(let i=0;i<30;i++)rect(85+R()*155,32+R()*50,1,1,'#ffec88')
rect(197,50,5,39,'#492d20');rect(198,50,1,37,'#a66431')
for(let j of [53,64]){rect(186,j,26,9,'#422a1e');rect(187,j+1,24,6,'#a05a2a');rect(187,j+1,24,1,'#ffc469')
for(let n=0;n<5;n++)rect(j===53?212:185-n,j+n,n+1,9-2*n,'#693624')
rect(197,j+3,2,2,'#4b3224')}
c.save();c.translate(129,56);hunter();c.restore();save('trail')
loadImage('dist/art/vale.png').then(img=>{
size(320,106);c.drawImage(img,320,0,1600,530,0,0,320,106);save('tower')})
