import * as db from './store.js';
const KEY='outfits.settings';
const def={provider:'open-meteo',places:[],active:0,template:'casual',body:{sex:'m',height:178,weight:72,build:'average'}};
export const state={items:[],outfit:{},cond:{feels:15,pop:0,wind:0},settings:{...def,...JSON.parse(localStorage.getItem(KEY)||'{}')}};
export const save=()=>localStorage.setItem(KEY,JSON.stringify(state.settings));
export const reload=async()=>{state.items=await db.all()};
