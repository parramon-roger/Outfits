// Everything imported from a file is untrusted: keep only known fields with strict shapes (blocks HTML/attribute injection).
// Files exported by older versions are upgraded first. Colours, thumbnails and measurements are not read: they are worked out again.
import {KINDS,ACCS,OCCS,LOOKS,PLACES,defaults} from './kinds.js';
import {upgradeItem,upgradeLog,toBlob} from './migrate.js';
const ID=/^[\w-]{8,64}$/,IMG=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/,MAXIMG=6e6;
const img=v=>typeof v==='string'&&v.length<MAXIMG&&IMG.test(v)?v:undefined;
const S=(v,n=80)=>typeof v==='string'?v.slice(0,n):'';
const num=(v,a,b,d)=>Number.isFinite(+v)?Math.min(b,Math.max(a,+v)):d;
const arr=(v,ok)=>[...new Set(Array.isArray(v)?v:[])].filter(k=>ok.includes(k));
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k)?k:undefined;
export const CATS=['top','bottom','outer','shoes','acc'],SLOTS=['work','gym','out','home','other'],KEYS=['top','mid','outer','bottom','shoes','acc1','acc2','acc3'];
export function cleanItem(x){
  if(!x||typeof x!=='object'||typeof x.id!=='string'||!ID.test(x.id)||!CATS.includes(x.cat))return null;
  const kind=own(KINDS,x.kind),sub=x.cat==='acc'?own(ACCS,x.sub):undefined,base={cat:x.cat,kind:kind&&KINDS[kind].cat===x.cat?kind:undefined,sub};
  const cut=img(x.cut)||img(x.photo);if(!cut)return null;
  const i=upgradeItem({...x,...base,cut,photo:undefined,cutB:img(x.cutB)}),front=toBlob(i.cut),back=toBlob(i.cutB);if(!(front instanceof Blob))return null;
  const d=defaults(base);
  return{id:x.id,...base,name:S(x.name),brand:S(x.brand,40),size:S(x.size,8),len:x.len>0?num(x.len,1,250):undefined,chest:x.chest>0?num(x.chest,20,120):undefined,
    flip:x.flip===true?true:undefined,view:x.cat==='shoes'&&['top','front'].includes(i.view)?i.view:undefined,
    warmth:Math.round(num(x.warmth,1,5,d.w)),formality:Math.round(num(i.formality,1,5,d.f)),occ:arr(i.occ,OCCS),looks:arr(i.looks,LOOKS),rain:!!i.rain,
    place:PLACES.includes(i.place)?i.place:'closet',added:num(x.added,0,8e15,0),cut:front,cutB:back instanceof Blob?back:undefined}}
export function cleanLog(e){
  if(!e||typeof e!=='object'||!/^\d{4}-\d{2}-\d{2}$/.test(e.date||''))return null;
  const slot=SLOTS.includes(e.slot)?e.slot:'other',ids={},tpl=upgradeLog(e).template;
  for(const [k,v] of Object.entries(e.ids||{}))if(KEYS.includes(k)&&typeof v==='string'&&ID.test(v))ids[k]=v;
  return{id:e.date+'|'+slot,date:e.date,slot,ids,template:OCCS.includes(tpl)?tpl:'daily',look:LOOKS.includes(e.look)?e.look:'',rating:Math.round(num(e.rating,0,5,0))}}
