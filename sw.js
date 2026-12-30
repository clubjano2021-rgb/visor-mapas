// Bancales 1956: guarda la app y las teselas de los mapas para que carguen rápido y sin cobertura
const C='bancales-v56',T='tiles-v1',MAXT=8000,TO='tiles-opq',MAXO=1500; // TO: mapas sin CORS (CARM, Google), que el móvil cuenta como más pesados
const SHELL=['./','index.html','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','icon-maskable.png','roman.geojson','vias2.json','ramblas2.json','toponimos.json','antiguo.json','docs.json','zonas.json','tierras1873.json','monedas.json','playas.json','prensa.json','historia.json','ceramica/amistad.jpg','ceramica/anf.jpg','ceramica/bald.jpg','ceramica/botijo.jpg','ceramica/camp.jpg','ceramica/ibe2.jpg','ceramica/isl3.jpg','ceramica/post.jpg','ceramica/sello.jpg','ceramica/sig.jpg','ceramica/teg2.jpg','ceramica/vid.jpg','guia/','https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js','https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css','https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'];
const TILE=/^https:\/\/(www\.ign\.es\/(wms|wmts)\/|iepnb\.gob\.es\/|servicios\.idee\.es\/|wmts-mapa-lidar\.idee\.es\/|ortofotos-gis\.carm\.es\/|mapas-gis-inter\.carm\.es\/|www\.chsegura\.es\/server\/(services|rest)\/|mt\d\.google\.com\/|sentinel\.arcgis\.com\/.*\/exportImage)|\/tiles\/(mtn50c|lrm|calor|fac|relleno|rellenof|arado|aradof|caminos|lidardif|tierra3|ancho|ctierra|frutales|frutalesf|cam56|cam56f|cam56p|cam19|uso|asfalto)\//;
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('bancales-')&&k!==C).map(k=>caches.delete(k)))).then(()=>caches.open(T)).then(c=>c.keys().then(ks=>Promise.all(ks.filter(k=>(/\/tiles\/(calor|fac)\//.test(k.url)&&!/[?&]v=16\b/.test(k.url))||(/\/tiles\/rellenof?\//.test(k.url)&&!/[?&]v=6\b/.test(k.url))||(/\/tiles\/(cam56|caminos)\//.test(k.url)&&!/[?&]v=3\b/.test(k.url))||(/\/tiles\/cam56p\//.test(k.url)&&!/[?&]v=2\b/.test(k.url))||(/\/tiles\/uso\//.test(k.url)&&!/[?&]v=3\b/.test(k.url))).map(k=>c.delete(k))))).then(()=>self.clients.claim())));
let puts=0;
async function trim(){for(const [n,m] of [[T,MAXT],[TO,MAXO]]){const c=await caches.open(n),ks=await c.keys();if(ks.length>m)for(const k of ks.slice(0,ks.length-m))await c.delete(k)}}
self.addEventListener('fetch',e=>{
  const r=e.request,u=r.url;if(r.method!=='GET')return;
  if(TILE.test(u)){
    e.respondWith(caches.match(u,{ignoreVary:true}).then(hit=>hit||fetch(r).then(res=>{
      // lo consultado se guarda solo: al volver a la zona apenas se gastan datos (los sectores van en sus propias cachés)
      if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(res.type==='opaque'?TO:T).then(c=>c.put(u,cp)).then(()=>{if(++puts%200===0)trim()}).catch(()=>{})}
      return res;
    })));
    return;
  }
  if(/\/(guia\/img|ceramica)\//.test(u)){e.respondWith(caches.match(r).then(h=>h||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})));return}
  if(!SHELL.some(s=>u.endsWith(s.replace('./',''))||u===new URL(s,self.registration.scope).href))return;
  e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r)));
});
