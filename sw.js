// Bancales 1956: guarda la app y las teselas de los mapas para que carguen rápido y sin cobertura
const C='bancales-v102',T='tiles-v1',MAXT=8000,TO='tiles-opq',MAXO=1500; // TO: mapas sin CORS (CARM, Google), que el móvil cuenta como más pesados
const SHELL=['./','index.html','manifest.webmanifest','icon.svg','teselas.json','icon-192.png','icon-512.png','icon-maskable.png','roman.geojson','vias2.json','ramblas2.json','toponimos.json','antiguo.json','caserios.json','planos.json','cultivos.json','docs.json','riada2019.json','zonas.json','tierras1873.json','monedas.json','playas.json','prensa.json','historia.json','ceramica/amistad.jpg','ceramica/anf.jpg','ceramica/bald.jpg','ceramica/botijo.jpg','ceramica/camp.jpg','ceramica/ibe2.jpg','ceramica/isl3.jpg','ceramica/post.jpg','ceramica/sello.jpg','ceramica/sig.jpg','ceramica/teg2.jpg','ceramica/vid.jpg','guia/','lib/leaflet.js','lib/leaflet.css','lib/jszip.min.js','lib/archivo-400.woff2','lib/archivo-600.woff2','lib/archivo-800.woff2'];
const TILE=/^https:\/\/(www\.ign\.es\/(wms|wmts)\/|iepnb\.gob\.es\/|servicios\.idee\.es\/|wmts-mapa-lidar\.idee\.es\/|ortofotos-gis\.carm\.es\/|mapas-gis-inter\.carm\.es\/|www\.chsegura\.es\/server\/(services|rest)\/|mt\d\.google\.com\/|sentinel\.arcgis\.com\/.*\/exportImage)|\/tiles\/(mtn50c|lrm|calor|fac|relleno|rellenof|arado|aradof|caminos|lidardif|tierra3|ancho|ctierra|intens|frutales|frutalesf|cam56|cam56f|cam56p|cam19|uso|asfalto|lindes|cerca)\//;
// sin estos archivos la app no arranca: si alguno no baja, no se instala la versión nueva y sigue la que había
const VITAL=['./','index.html','lib/leaflet.js','lib/leaflet.css','lib/jszip.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'no-cache'})).catch(async er=>{if(VITAL.includes(u))throw er;const h=await caches.match(u);if(h)await c.put(u,h)})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('bancales-')&&k!==C).map(k=>caches.delete(k)))).then(()=>caches.open(T)).then(c=>c.keys().then(ks=>Promise.all(ks.filter(k=>(/\/tiles\/(calor|fac)\//.test(k.url)&&!/[?&]v=19\b/.test(k.url))||(/\/tiles\/tierra3\//.test(k.url)&&!/[?&]v=3\b/.test(k.url))||(/\/tiles\/rellenof?\//.test(k.url)&&!/[?&]v=6\b/.test(k.url))||(/\/tiles\/(cam56|caminos)\//.test(k.url)&&!/[?&]v=3\b/.test(k.url))||(/\/tiles\/cam56p\//.test(k.url)&&!/[?&]v=2\b/.test(k.url))||(/\/tiles\/uso\//.test(k.url)&&!/[?&]v=3\b/.test(k.url))).map(k=>c.delete(k))))).then(()=>self.clients.claim())));
let puts=0;
async function trim(){for(const [n,m] of [[T,MAXT],[TO,MAXO]]){const c=await caches.open(n),ks=await c.keys();if(ks.length>m)for(const k of ks.slice(0,ks.length-m))await c.delete(k)}}
self.addEventListener('fetch',e=>{
  const r=e.request,u=r.url;if(r.method!=='GET'||/\/version\.json(\?|$)/.test(u))return; // la versión publicada se pregunta siempre a la red
  if(TILE.test(u)){
    e.respondWith(caches.match(u,{ignoreVary:true}).then(hit=>hit||fetch(r).then(res=>{
      // lo consultado se guarda solo: al volver a la zona apenas se gastan datos (los sectores van en sus propias cachés)
      if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(res.type==='opaque'?TO:T).then(c=>c.put(u,cp)).then(()=>{if(++puts%200===0)trim()}).catch(()=>{})}
      return res;
    }).catch(async er=>{const v=u.startsWith(self.location.origin)&&await caches.match(u,{ignoreSearch:true,ignoreVary:true});if(v)return v;throw er}))); // sin red, mejor el dato de la versión anterior que ninguno
    return;
  }
  if(/\/(guia\/img|ceramica)\//.test(u)){e.respondWith(caches.match(r).then(h=>h||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})));return}
  if(!SHELL.some(s=>u.endsWith(s.replace('./',''))||u===new URL(s,self.registration.scope).href))return;
  if(/\/lib\//.test(u)){e.respondWith(caches.match(r).then(h=>h||fetch(r)));return}
  // primero la red, para tener lo último; si tarda más de 3 s o falla, lo guardado
  const red=fetch(r.mode==='navigate'?new Request(u,{cache:'no-cache',credentials:'same-origin'}):r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp)).catch(()=>{})}return res});e.waitUntil(red.catch(()=>{}));
  e.respondWith((async()=>{const h=await caches.match(r,{ignoreSearch:r.mode==='navigate'});if(!h)return red;
    return Promise.race([red.then(x=>x.ok?x:h,()=>h),new Promise(ok=>setTimeout(()=>ok(h),self.navigator.onLine===false?0:3000))])})());
});
