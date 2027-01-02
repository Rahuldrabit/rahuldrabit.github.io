const SCOPE = self.registration.scope;
const PREFIX = 'constitution-mastery-';
const CACHE = PREFIX + 'v1';
const FILES = ['./','./index.html','./style.css','./js/app.mjs','./js/engine.mjs','./js/storage.mjs','./data/constitution.json','./manifest.webmanifest','./icon.svg'];
const assetURLs = new Set(FILES.map(path=>new URL(path,SCOPE).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([...assetURLs])).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==new URL(SCOPE).origin||!url.href.startsWith(SCOPE))return;
  if(request.mode==='navigate'){
    event.respondWith(fetch(request).catch(()=>caches.match(new URL('./index.html',SCOPE).href)));return;
  }
  if(!assetURLs.has(url.href))return;
  event.respondWith(fetch(request).then(async response=>{if(response.ok){const cache=await caches.open(CACHE);await cache.put(request,response.clone())}return response}).catch(()=>caches.match(request)));
});
