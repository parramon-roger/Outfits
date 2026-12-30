import * as db from './store.js';
import {trim} from './image.js';
const KEY='outfits.settings';
const def={provider:'open-meteo',places:[],active:0,template:'casual'};
export const state={items:[],log:[],outfit:{},edit:null,cond:{feels:15,pop:0,wind:0},settings:{...def,...JSON.parse(localStorage.getItem(KEY)||'{}')}};
delete state.settings.body;delete state.settings.home;delete state.settings.dest; // data minimisation: no body data, no old coordinates
state.settings.places=(state.settings.places||[]).map(p=>({...p,lat:+(+p.lat).toFixed(2),lon:+(+p.lon).toFixed(2)}));
export const save=()=>localStorage.setItem(KEY,JSON.stringify(state.settings));
export const lastWorn=()=>{const l={};for(const e of state.log)for(const id of Object.values(e.ids))if(!(l[id]>=e.date))l[id]=e.date;return l};
export const reload=async()=>{state.items=await db.all();state.log=await db.logs();await Promise.all(state.items.map(async i=>{i.tr=await trim(i)}))};
