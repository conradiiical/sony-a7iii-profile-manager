'use strict';
const version='a7iii-VERSION', assets=ASSETS;
const urls=assets.map(f=>new URL(f,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
})()));
// Use the normal waiting phase. Do not interrupt an open workspace.
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('a7iii-')&&k!==version)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>e.respondWith((async()=>{
  const url=e.request.url===self.registration.scope?urls[0]:e.request.url;
  if(!urls.includes(url)||e.request.method!=='GET')return Response.error();
  const cache=await caches.open(version);
  const hit=await cache.match(url);
  if(hit)return hit;
  const response=await fetch(url,{cache:'reload'});
  if(response.ok)await cache.put(url,response.clone());
  return response;
})()));
