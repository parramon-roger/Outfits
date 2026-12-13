// Persistence (IndexedDB): 'items' = wardrobe, 'log' = outfits worn (key = date). Swap this module to sync with a server later.
const open=()=>new Promise((res,rej)=>{const r=indexedDB.open('outfits',2);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('items'))d.createObjectStore('items',{keyPath:'id'});if(!d.objectStoreNames.contains('log'))d.createObjectStore('log',{keyPath:'date'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const tx=async(st,mode,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction(st,mode);const q=fn(t.objectStore(st));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})};
export const all=()=>tx('items','readonly',s=>s.getAll());
export const put=i=>tx('items','readwrite',s=>s.put(i));
export const del=id=>tx('items','readwrite',s=>s.delete(id));
export const logs=()=>tx('log','readonly',s=>s.getAll());
export const putLog=e=>tx('log','readwrite',s=>s.put(e));
export const delLog=d=>tx('log','readwrite',s=>s.delete(d));
export const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
