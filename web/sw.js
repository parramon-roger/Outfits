// Offline shell. Every version is stored whole when it is installed and served from there, so files of two versions are never mixed.
// Change C whenever anything under web/ changes. The weather is never cached.
const C='outfits-v14';
const SHELL=['./','css/style.css','manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/icon-512.png','vendor/fonts/doto-800-latin.woff2','vendor/three.module.js','vendor/addons/controls/OrbitControls.js',
 ...['main','crypto','i18n','state','store','migrate','kinds','image','ui','weather','recommend','board','validate','editor','garments','views/today','views/outfit','views/wardrobe','views/form','views/bulk','views/diary','views/check','views/privacy','views/studio'].map(f=>`js/${f}.js`)];
// Versions up to 13 have no update notice and refresh file by file: they are replaced at once, and their pages reloaded.
const legacy=async()=>(await caches.keys()).some(k=>/^outfits-v(\d|1[0-3])$/.test(k));
self.addEventListener('install',e=>e.waitUntil((async()=>{await(await caches.open(C)).addAll(SHELL.map(u=>new Request(u,{cache:'reload'})));if(await legacy())await self.skipWaiting()})()));
self.addEventListener('message',e=>{if(e.data==='activate')self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{const old=await legacy();
  for(const k of await caches.keys())if(k!==C&&k!=='share')await caches.delete(k);
  await clients.claim();if(old)for(const c of await clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{})})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method==='POST'&&u.pathname.endsWith('/share')){e.respondWith((async()=>{const f=(await e.request.formData()).get('image'),c=await caches.open('share');if(f)await c.put('shared-image',new Response(f));return Response.redirect(new URL('./?shared=1',self.registration.scope).href,303)})());return}
  if(e.request.method!=='GET'||!(u.origin===location.origin||u.host==='cdn.jsdelivr.net'))return;
  e.respondWith((async()=>{const c=await caches.open(C),hit=await c.match(e.request.mode==='navigate'?'./':e.request);if(hit)return hit;
    const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r})());
});
