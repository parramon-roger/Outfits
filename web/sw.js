// Offline shell: stale-while-revalidate for same-origin files and jsDelivr (background-removal library). Weather API is never cached.
const C='outfits-v14';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=='share').map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method==='POST'&&u.pathname.endsWith('/share')){e.respondWith((async()=>{const f=(await e.request.formData()).get('image'),c=await caches.open('share');if(f)await c.put('shared-image',new Response(f));return Response.redirect(new URL('./?shared=1',self.registration.scope).href,303)})());return}
  if(e.request.method!=='GET'||!(u.origin===location.origin||u.host==='cdn.jsdelivr.net'))return;
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(e.request);
    const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>hit);
    return hit||net;
  }));
});
