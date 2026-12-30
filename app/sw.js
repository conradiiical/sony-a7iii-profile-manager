'use strict';
const version='a7iii-VERSION', assets=ASSETS;
const urls=new Map(Object.entries(assets).map(([name,hash])=>[new URL(name,self.registration.scope).href,hash]));
async function checked(url,hit){
  if(!hit?.ok||hit.redirected)return false;
  const hash=await crypto.subtle.digest('SHA-256',await hit.clone().arrayBuffer());
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')===urls.get(url);
}
async function asset(cache,url,refresh=false){
  const hit=refresh?null:await cache.match(url);
  if(await checked(url,hit))return hit;
  const next=await fetch(url,{cache:'reload',redirect:'error'});
  if(!await checked(url,next))throw Error('Incomplete offline update');
  await cache.put(url,next.clone());
  return next;
}
async function ensure(refresh=false){
  const cache=await caches.open(version);
  await Promise.all([...urls.keys()].map(url=>asset(cache,url,refresh)));
}
self.addEventListener('install',e=>e.waitUntil(ensure(true)));
// The previous worker remains active until all its clients have closed.
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await ensure();
  for(const key of await caches.keys())if(key.startsWith('a7iii-')&&key!==version)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('message',e=>{
  if(e.data==='verify'||e.data==='verify-'+version)e.waitUntil(ensure().then(()=>e.ports[0].postMessage(true),()=>e.ports[0].postMessage(false)));
});
self.addEventListener('fetch',e=>e.respondWith((async()=>{
  const url=e.request.url===self.registration.scope?new URL('index.html',self.registration.scope).href:e.request.url;
  if(!urls.has(url)||e.request.method!=='GET')return Response.error();
  try{return await asset(await caches.open(version),url)}catch{return Response.error()}
})()));
