// Everything imported from a file is untrusted: keep only known fields with strict shapes (blocks HTML/attribute injection).
import {LOOKS,SUBS} from './recommend.js';
import {KINDS} from './kinds.js';
const ID=/^[\w-]{8,64}$/,IMG=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/,MAXIMG=4e6;
const img=v=>typeof v==='string'&&v.length<MAXIMG&&IMG.test(v)?v:undefined;
const S=(v,n=80)=>typeof v==='string'?v.slice(0,n):'';
const num=(v,a,b,d)=>Number.isFinite(+v)?Math.min(b,Math.max(a,+v)):d;
const arr=(v,ok)=>(Array.isArray(v)?v:[]).filter(k=>ok.includes(k));
const col=c=>c&&typeof c==='object'?{hex:/^#[0-9a-f]{6}$/i.test(c.hex)?c.hex:'#888888',h:num(c.h,0,360,0),s:num(c.s,0,1,0),l:num(c.l,0,1,.5)}:undefined;
export const CATS=['top','bottom','outer','shoes','acc'],SLOTS=['work','gym','out','home','other'],KEYS=['top','mid','bottom','outer','shoes','acc1','acc2','acc3'];
export function cleanItem(x){
  if(!x||typeof x!=='object'||!ID.test(x.id||'')||!CATS.includes(x.cat))return null;
  const cut=img(x.cut),photo=img(x.photo);if(!cut&&!photo)return null;
  return{id:x.id,name:S(x.name)||'?',cat:x.cat,brand:S(x.brand,40),view:['top','side','front'].includes(x.view)?x.view:undefined,flip:x.flip===true?true:undefined,size:S(x.size,8),len:x.len>0?num(x.len,1,250,undefined):undefined,kind:KINDS[x.kind]&&KINDS[x.kind].cat===x.cat?x.kind:undefined,sub:SUBS.includes(x.sub)?x.sub:undefined,warmth:Math.round(num(x.warmth,1,5,2)),
    styles:arr(x.styles,['casual','work','sport','night']),looks:arr(x.looks,Object.keys(LOOKS)),rain:!!x.rain,dirty:!!x.dirty,
    cut,photo,color:col(x.color),cutB:img(x.cutB),colorB:col(x.colorB)}}
export function cleanLog(e){
  if(!e||typeof e!=='object'||!/^\d{4}-\d{2}-\d{2}$/.test(e.date||''))return null;
  const slot=SLOTS.includes(e.slot)?e.slot:'other',ids={};
  for(const [k,v] of Object.entries(e.ids||{}))if(KEYS.includes(k)&&ID.test(v))ids[k]=v;
  return{id:e.date+'|'+slot,date:e.date,slot,ids,template:S(e.template,20),look:Object.keys(LOOKS).includes(e.look)?e.look:'',rating:Math.round(num(e.rating,0,5,0))}}
