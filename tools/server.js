// Serve the playable directory in Bolt or locally with no dependencies.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root=fileURLToPath(new URL('../dist/',import.meta.url))
const port=Number(process.env.PORT||5173)
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css',
  '.ttf':'font/ttf','.svg':'image/svg+xml','.png':'image/png','.txt':'text/plain'}
createServer(async (req,res)=>{
  try{
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const file=resolve(root,'.'+(path==='/'?'/index.html':path))
    if(!file.startsWith(resolve(root)+sep)||!Object.hasOwn(types,extname(file)))throw Error()
    const content=await readFile(file)
    res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-store'})
    res.end(content)
  }catch{
    res.writeHead(404)
    res.end('Not found')
  }
}).listen(port,'0.0.0.0',()=>console.log('Ithra running at http://localhost:'+port))
