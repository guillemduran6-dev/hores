const PREFIX='hores-v4-web:'+self.registration.scope+':';
const CACHE=PREFIX+'v4.0-rc1';
const ASSETS=['./','./index.html','./web.js','./salary-v4.js','./salary-ui-v4.js','./manifest.webmanifest','./icon-192.png?v=2','./icon-512.png?v=2','./icon-maskable-512.png'];
self.addEventListener('install', e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate', e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch', e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(async()=>{const c=await caches.open(CACHE);return c.match('./index.html');}));return;}
 e.respondWith(caches.open(CACHE).then(async c=>(await c.match(e.request))||fetch(e.request)));});
