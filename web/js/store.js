// Persistence (IndexedDB): 'items' = wardrobe, 'log2' = outfits worn (id = date|slot). Records are encrypted when a lock password is set.
import {active,seal,open as unseal} from './crypto.js';
const open=()=>new Promise((res,rej)=>{const r=indexedDB.open('outfits',3);r.onupgradeneeded=()=>{const d=r.result,u=r.transaction;
  if(!d.objectStoreNames.contains('items'))d.createObjectStore('items',{keyPath:'id'});
  if(!d.objectStoreNames.contains('log2')){const n=d.createObjectStore('log2',{keyPath:'id'});
    if(d.objectStoreNames.contains('log'))u.objectStore('log').getAll().onsuccess=e=>{e.target.result.forEach(x=>n.put({...x,id:x.date+'|other',slot:'other'}));d.deleteObjectStore('log')}}};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const tx=async(st,mode,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction(st,mode);const q=fn(t.objectStore(st));t.oncomplete=()=>{d.close();res(q&&q.result)};t.onerror=()=>{d.close();rej(t.error)}})};
const pack=async e=>active()?{id:e.id,d:await seal(e)}:e,unpack=r=>r.d?unseal(r.d):r;
export const all=async()=>Promise.all((await tx('items','readonly',s=>s.getAll())).map(unpack));
export const put=async i=>{const r=await pack(i);return tx('items','readwrite',s=>s.put(r))};
export const del=id=>tx('items','readwrite',s=>s.delete(id));
export const logs=async()=>Promise.all((await tx('log2','readonly',s=>s.getAll())).map(unpack));
export const putLog=async e=>{const r=await pack({...e,id:e.id||e.date+'|'+(e.slot||'other'),slot:e.slot||'other'});return tx('log2','readwrite',s=>s.put(r))};
export const delLog=id=>tx('log2','readwrite',s=>s.delete(id));
export const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
