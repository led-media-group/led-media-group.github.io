const C='led-20',F=["./","manifest.webmanifest","logo-180.png","logo-192.png","logo-512.png","fonts/f0.woff2","fonts/f1.woff2","fonts/f2.woff2","fonts/f3.woff2","fonts/f4.woff2","fonts/f5.woff2","fonts/f6.woff2","fonts/f7.woff2"];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('led-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// сначала свежая версия из сети, без интернета сохранённая
addEventListener('fetch',e=>{if(e.request.method!=='GET'||/\.(mp4|glb)$/.test(new URL(e.request.url).pathname)||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(async()=>await caches.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?caches.match('./'):Response.error())))});
