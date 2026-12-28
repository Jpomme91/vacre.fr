/* VACRE 6.0 — hors connexion et notifications. Le réseau passe toujours en premier : jamais de vieille version. */
const CACHE='vacre-60';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(async c=>{
 const r=await fetch('/',{cache:'no-cache'});if(!r.ok)return;await c.put('/',r.clone());
 const f=[...(await r.text()).matchAll(/(?:src|href)="((?:css\/|v\d|vacre-|icones\/)[^"]+)"/g)].map(m=>m[1]);
 await Promise.allSettled([...new Set([...f,'fonts/nunito.woff2'])].map(u=>c.add('/'+u)));
}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('vacre-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);if(q.method!=='GET'||!(u.origin===location.origin||u.host==='cdn.jsdelivr.net'))return;
 const page=q.mode==='navigate'&&(u.pathname==='/'||u.pathname==='/index.html'),cle=page?'/':q;
 e.respondWith(fetch(q).then(r=>{if(r.ok||r.type==='opaque'){const k=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(cle,k)))}return r}).catch(async x=>{const r=await caches.match(cle,{ignoreSearch:page});if(r)return r;throw x}));
});
self.addEventListener('push',e=>{
 let d={};try{d=e.data.json()}catch(x){}
 e.waitUntil(Promise.all([self.registration.showNotification(d.titre||'VACRE',{body:d.texte||'',icon:'/icones/192.png',badge:'/icones/pastille.png',tag:(d.genre||'vacre')+'-'+(d.id||''),lang:'fr',data:{page:d.page||'accueil'}}),self.navigator.setAppBadge?.().catch(()=>{})]));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();const page=e.notification.data?.page||'accueil';
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l.find(x=>new URL(x.url).origin===location.origin);if(c){c.postMessage({page});return c.focus()}return self.clients.openWindow('/#'+encodeURIComponent(page))}));
});
