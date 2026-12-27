// Persistence (IndexedDB): 'items' = wardrobe, 'log2' = outfits worn (id = date|slot). Records are encrypted when a lock password is set.
import {active,seal,open as unseal} from './crypto.js';
import {upgradeItem,upgradeLog,toBlob} from './migrate.js';
const each=(st,fn)=>{st.openCursor().onsuccess=e=>{const c=e.target.result;if(!c)return;if(!c.value.d)c.update(fn(c.value));c.continue()}};
const open=()=>new Promise((res,rej)=>{const r=indexedDB.open('outfits',4);r.onupgradeneeded=ev=>{const d=r.result,u=r.transaction;
  if(!d.objectStoreNames.contains('items'))d.createObjectStore('items',{keyPath:'id'});
  if(!d.objectStoreNames.contains('log2')){const n=d.createObjectStore('log2',{keyPath:'id'});
    if(d.objectStoreNames.contains('log'))u.objectStore('log').getAll().onsuccess=e=>{e.target.result.forEach(x=>n.put(upgradeLog({...x,id:x.date+'|other',slot:'other'})));d.deleteObjectStore('log')}}
  if(ev.oldVersion>0&&ev.oldVersion<4){each(u.objectStore('items'),upgradeItem);each(u.objectStore('log2'),upgradeLog)}};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const tx=async(st,mode,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction(st,mode);const q=fn(t.objectStore(st));t.oncomplete=()=>{d.close();res(q&&q.result)};t.onerror=t.onabort=()=>{d.close();rej(t.error)}})};
// Pictures are Blobs on disk and in memory; inside an encrypted record or an export file they are data URLs.
const PICS=['cut','cutB','thumb'];
export const dataUrl=async b=>{const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return`data:${b.type};base64,${btoa(s)}`};
export const inline=async i=>{const o={...i};for(const k of PICS)if(o[k])o[k]=await dataUrl(o[k]);return o};
const outline=i=>{const o={...i};for(const k of PICS)if(o[k])o[k]=toBlob(o[k]);return o};
const pack=async e=>active()?{id:e.id,d:await seal(await inline(e))}:e;
// Encrypted records cannot be migrated by the database upgrade (no key yet): they are migrated here, once unlocked.
export const all=async()=>Promise.all((await tx('items','readonly',s=>s.getAll())).map(async r=>r.d?outline(upgradeItem(await unseal(r.d))):r));
export const put=async i=>{const r=await pack(i);return tx('items','readwrite',s=>s.put(r))};
export const del=id=>tx('items','readwrite',s=>s.delete(id));
export const logs=async()=>Promise.all((await tx('log2','readonly',s=>s.getAll())).map(async r=>r.d?upgradeLog(await unseal(r.d)):r));
export const putLog=async e=>{const r=await pack({...e,id:e.id||e.date+'|'+(e.slot||'other'),slot:e.slot||'other'});return tx('log2','readwrite',s=>s.put(r))};
export const delLog=id=>tx('log2','readwrite',s=>s.delete(id));
export const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
