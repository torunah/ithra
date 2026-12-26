// Optional maintainer utility. No build is needed for either launch mode.
// The portable snapshot is for file:// only. Content is never embedded here.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
const seen=new Set()
function inline(file) {
  if (seen.has(file)) return ''
  seen.add(file)
  let prefix=''
  const body=readFileSync(file,'utf8').replace(/^import .* from '([^']+)'$/gm,(_,path)=>{
    prefix+=inline(resolve(dirname(file),path))
    return ''
  }).replace(/^export /gm,'')
  return prefix+'\n// '+file.split('/js/').at(-1)+'\n'+body+'\n'
}
const output="// Generated portable copy. Edit js/main.js and its modules.\n(()=>{\n'use strict'\n"+inline(resolve('dist/js/main.js'))+'\n})()\n'
writeFileSync('dist/js/local.js',output)

// Give changed styles a new cache key when refreshing the portable release.
// The checked-in HTML still works directly with no build step.
const index='dist/index.html'
const html=readFileSync(index,'utf8')
writeFileSync(index,html.replace(/href="(css\/[^"?]+\.css)(?:\?v=[a-f0-9]+)?"/g,(_,path)=>{
  const version=createHash('sha256').update(readFileSync('dist/'+path)).digest('hex').slice(0,12)
  return 'href="'+path+'?v='+version+'"'
}))

// Keep the hosted ES module graph in sync across releases, including cached tabs.
const release=createHash('sha256').update(output).digest('hex').slice(0,12)
const imports={}
for(const file of seen){
  const key='./js/'+file.split('/js/').at(-1)
  imports[key]=key+'?v='+release
}
const map='<script type="importmap">'+JSON.stringify({imports})+'</script>'
const page=readFileSync(index,'utf8').replace(/  <script type="importmap">.*<\/script>\n/,'')
  .replace('</head>','  '+map+'\n</head>')
  .replace(/app.src='js\/main.js[^']*'/,"app.src='js/main.js?v="+release+"'")
  .replace(/src="(data\/[^"?]+\.js)(?:\?v=[a-f0-9]+)?"/g,(_,path)=>{
    const version=createHash('sha256').update(readFileSync('dist/'+path)).digest('hex').slice(0,12)
    return 'src="'+path+'?v='+version+'"'
  })
writeFileSync(index,page)

// Bellvault has an isolated save namespace. Its bridge imports the real
// serializer by explicit URL to avoid remapping itself through the import map.
const trial=readFileSync('dist/bellvault.html','utf8')
const isolated=page.slice(0,page.indexOf('  <script>\n    // Hosted'))
  .replace('./js/core/save.js?v='+release,'./js/trial-save.js?v='+release)
  .replace('"imports":{','"imports":{"./js/trial-save.js":"./js/trial-save.js?v='+release+'",')
const suffix=trial.slice(trial.indexOf('  <a hidden id="trialLink" href="./" style='))
  .replace(/(js\/(?:trial|max-vanguard)\.js\?v=)[a-f0-9]+/g,(_,key)=>key+release)
if(!suffix.includes('import {stage}')||!isolated.includes('data/patches.js'))throw Error('Missing Bellvault shell')
writeFileSync('dist/bellvault.html',isolated+suffix)
for(const file of ['dist/js/trial.js','dist/js/trial-save.js']){
  writeFileSync(file,readFileSync(file,'utf8').replace(/core\/save.js\?v=[a-f0-9]+/g,'core/save.js?v='+release))
}
