// Wardrobe persistence (IndexedDB). Swap this module to change the storage backend (e.g. a server API).
const open=()=>new Promise((res,rej)=>{const r=indexedDB.open('outfits',1);r.onupgradeneeded=()=>r.result.createObjectStore('items',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const tx=async(mode,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction('items',mode);const q=fn(t.objectStore('items'));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})};
export const all=()=>tx('readonly',s=>s.getAll());
export const put=i=>tx('readwrite',s=>s.put(i));
export const del=id=>tx('readwrite',s=>s.delete(id));
export const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
