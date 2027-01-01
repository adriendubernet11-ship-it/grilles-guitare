// Garde une copie de l'application pour qu'elle s'ouvre sans connexion. En ligne, la version la plus récente est toujours prise.
const C='grilles-appli',F=['./','index.html','dessin.js','fonts.js','synchro.js','qrcode.js','jspdf.umd.min.js','manifest.webmanifest','icone-192.png','icone-512.png','icone-masque-512.png','icone-pomme-180.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((async()=>{const c=await caches.open(C),cle=e.request.mode==='navigate'?'./':e.request;
    const reseau=fetch(e.request.mode==='navigate'?new Request('./',{cache:'no-cache'}):new Request(e.request,{cache:'no-cache'})).then(r=>{if(r.ok)c.put(cle,r.clone());return r});
    const copie=await c.match(cle,{ignoreSearch:true});if(!copie)return reseau;
    reseau.catch(()=>{});return Promise.race([reseau.then(r=>r.ok?r:copie),new Promise(o=>setTimeout(()=>o(copie),3000))]).catch(()=>copie)})());
});
