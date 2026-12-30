'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const types={'index.html':'text/html','app.js':'text/javascript','sw.js':'text/javascript','icon.svg':'image/svg+xml',
  'style.css':'text/css','manifest.webmanifest':'application/manifest+json'};
function preview(port=0,requests=[],fail=new Set(),testAssets={}){
  const server=http.createServer((req,res)=>{
    const k=req.url==='/'?'index.html':req.url.slice(1);
    requests?.push(req.url);
    if(req.headers.host!=='127.0.0.1:'+server.address().port||req.method!=='GET'||!Object.hasOwn(types,k)||(!requests&&!Object.hasOwn(testAssets,k))||fail.has(k)){
      res.writeHead(404);res.end();return;
    }
    res.writeHead(200,{'Content-Type':types[k]+'; charset=utf-8','Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'});
    res.end(testAssets[k]??fs.readFileSync(path.join(__dirname,'../dist',k)));
  });
  return new Promise(resolve=>server.listen(port,'127.0.0.1',()=>resolve(server)));
}
if(require.main===module)preview(47831).then(()=>console.log('Profile Manager · http://127.0.0.1:47831/'));
module.exports=preview;
