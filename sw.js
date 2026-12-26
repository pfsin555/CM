const cache='manmo-cm-02';
const files=['./','./index.html','./app.js','./icon.png','./zip.js','./reader.user.js','./manmo-filter.txt','./manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(all=>Promise.all(all.filter(n=>n.startsWith('manmo-cm-')&&n!==cache).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);if(!url.href.startsWith(self.registration.scope)||e.request.method!=='GET')return;
 e.respondWith(caches.open(cache).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))
});
