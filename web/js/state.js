import * as db from './store.js';
import {trim} from './image.js';
const KEY='outfits.settings';
const def={provider:'open-meteo',places:[],active:0,template:'casual',body:{sex:'m',height:178,weight:72,build:'average'}};
export const state={items:[],log:[],outfit:{},cond:{feels:15,pop:0,wind:0},settings:{...def,...JSON.parse(localStorage.getItem(KEY)||'{}')}};
export const save=()=>localStorage.setItem(KEY,JSON.stringify(state.settings));
export const lastWorn=()=>{const l={};for(const e of state.log)for(const id of Object.values(e.ids))if(!(l[id]>=e.date))l[id]=e.date;return l};
export const reload=async()=>{state.items=await db.all();state.log=await db.logs();await Promise.all(state.items.map(async i=>{i.tr=await trim(i)}))};
