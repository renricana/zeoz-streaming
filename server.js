import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {catalogRequest} from './lib/remote-catalog.js';
const routes = new Map([['/','index.html'],['/index.html','index.html'],['/styles.css','styles.css'],['/app.js','app.js'],['/catalog.js','catalog.js']]);
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8'};
const server=http.createServer(async(req,res)=>{const parsed=new URL(req.url,'http://localhost');if(parsed.pathname==='/api/catalog'){try{const json=await catalogRequest(parsed.searchParams);res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(json))}catch(e){res.writeHead(e.status||502,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Catalog request failed'}))}return;}const route=routes.get(parsed.pathname);if(!route){res.writeHead(404);res.end('Not found');return;}try{const data=await readFile(fileURLToPath(new URL(route,import.meta.url)));res.writeHead(200,{'Content-Type':types[route.split('.').pop()],'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});res.end(req.method==='HEAD'?undefined:data);}catch{res.writeHead(500);res.end('Unable to load resource');}});
server.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('Zeoz running on port '+server.address().port));
