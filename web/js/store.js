// Persistence (IndexedDB): 'items' = wardrobe, 'log2' = outfits worn (id = date|slot, several per day). Old 'log' (one per day) is migrated.
const open=()=>new Promise((res,rej)=>{const r=indexedDB.open('outfits',3);r.onupgradeneeded=()=>{const d=r.result,u=r.transaction;
  if(!d.objectStoreNames.contains('items'))d.createObjectStore('items',{keyPath:'id'});
  if(!d.objectStoreNames.contains('log'))d.createObjectStore('log',{keyPath:'date'});
  if(!d.objectStoreNames.contains('log2')){const n=d.createObjectStore('log2',{keyPath:'id'});u.objectStore('log').getAll().onsuccess=e=>e.target.result.forEach(x=>n.put({...x,id:x.date+'|other',slot:'other'}))}};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const tx=async(st,mode,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction(st,mode);const q=fn(t.objectStore(st));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})};
export const all=()=>tx('items','readonly',s=>s.getAll());
export const put=i=>tx('items','readwrite',s=>s.put(i));
export const del=id=>tx('items','readwrite',s=>s.delete(id));
export const logs=()=>tx('log2','readonly',s=>s.getAll());
export const putLog=e=>tx('log2','readwrite',s=>s.put({...e,id:e.id||e.date+'|'+(e.slot||'other'),slot:e.slot||'other'}));
export const delLog=id=>tx('log2','readwrite',s=>s.delete(id));
export const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
