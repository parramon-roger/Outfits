import * as db from './store.js';
import {complete} from './image.js';
import {occOf} from './migrate.js';
const KEY='outfits.settings';
const def={provider:'open-meteo',places:[],active:0,occ:'daily',look:'',toChair:true};
const {template,body:_b,home:_h,dest:_d,...stored}=JSON.parse(localStorage.getItem(KEY)||'{}'); // data minimisation: no body data, no old coordinates
export const state={items:[],log:[],outfit:{},edit:null,cond:{feels:15,pop:0,wind:0},settings:{...def,...(template?{occ:occOf(template)}:{}),...stored}};
state.settings.places=(state.settings.places||[]).map(p=>({...p,lat:+(+p.lat).toFixed(2),lon:+(+p.lon).toFixed(2)}));
export const save=()=>localStorage.setItem(KEY,JSON.stringify(state.settings));
export const lastWorn=()=>{const l={};for(const e of state.log)for(const id of Object.values(e.ids))if(!(l[id]>=e.date))l[id]=e.date;return l};
export const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
// Items are written one by one and kept in memory, so a change never reloads the whole wardrobe.
export async function putItem(i){const o=await complete(i),n=state.items.findIndex(x=>x.id===o.id);await db.put(o);if(n<0)state.items.push(o);else state.items[n]=o;return o}
export async function dropItem(id){await db.del(id);state.items=state.items.filter(i=>i.id!==id)}
// Moves pieces and returns what undoes it.
export async function move(ids,place){
  const was=state.items.filter(i=>ids.includes(i.id)&&i.place!==place);for(const i of was)await putItem({...i,place});
  return{n:was.length,undo:async()=>{for(const i of was){const now=state.items.find(x=>x.id===i.id);if(now)await putItem({...now,place:i.place})}}}}
export const reloadLog=async()=>{state.log=await db.logs()};
export async function reload(step){
  state.items=await db.all();state.log=await db.logs();
  const todo=state.items.filter(i=>!i.m);let n=0;for(const i of todo){step?.(++n,todo.length);await putItem(i)}}
