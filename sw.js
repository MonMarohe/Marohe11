const CACHE='latuks-v33';
// Keep installation tiny and reliable. Other pages and media cache after their first network load.
const FILES=['./','./index.html','./manifest.webmanifest','./src/js/mate-art.js','./src/css/mate-games.css','./src/js/app.js','./src/css/style.css','./src/css/refresh.css','./src/css/blog-dashboard.css','./src/css/play-marohe.css','./src/js/blog-content.js','./src/js/blog-media.js','./src/js/blog.js','./src/js/play.js','./src/js/space-engine.js','./src/js/space-art.js','./src/js/space-games.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('welcome-mate-')||k.startsWith('marohe-')||k.startsWith('latuks-'))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==self.location.origin||(url.pathname.startsWith('/api/')||url.pathname.startsWith('/blog/'))||e.request.headers.has('range')||/\.mp4$/i.test(url.pathname))return;
  const isCode=e.request.mode==='navigate'||/\.(js|css|html|webmanifest)$/.test(url.pathname);
  async function network(){const response=await fetch(e.request);if(response.ok&&response.status!==206){const cache=await caches.open(CACHE);await cache.put(e.request,response.clone());}return response;}
  async function fallback(){return(await caches.match(e.request))||(e.request.mode==='navigate'?await caches.match('./index.html'):Response.error());}
  e.respondWith(isCode?network().catch(fallback):caches.match(e.request).then(hit=>hit||network().catch(fallback)));
});
