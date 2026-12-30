// Old records -> current shape. Pure and synchronous, so it can run inside a database upgrade and on files exported by any version.
import {defaults} from './kinds.js';
const OCC={casual:'daily',work:'work',sport:'sport',night:'out'},TPL={casual:'daily',training:'sport',night:'out'};
export const occOf=tpl=>TPL[tpl]||tpl;
export function toBlob(url){
  if(typeof url!=='string')return url;
  const [head,b64]=url.split(',');let s;try{s=atob(b64)}catch{return url} // unreadable data is kept, never dropped
  const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  return new Blob([u],{type:head.slice(5,head.indexOf(';'))})}
export function upgradeItem(x){
  if(x.place)return x;
  const {dirty,styles,view,photo,cut,cutB,...r}=x,d=defaults(x);
  const occ=[...new Set((Array.isArray(styles)?styles:[]).map(s=>OCC[s]).filter(Boolean))];
  return{...r,place:dirty?'laundry':'closet',occ:occ.length?occ:d.occ,looks:Array.isArray(x.looks)?x.looks:[],formality:d.f,rain:!!x.rain||x.kind==='boots', // boots did not count as rainproof before
    cut:toBlob(cut||photo),cutB:toBlob(cutB),
    // Shoes used to be photographed from any side; no view meant "from above". Anything but a side view has to be taken again.
    view:x.cat==='shoes'&&view!=='side'?(view==='front'?'front':'top'):undefined}}
export const upgradeLog=e=>({...e,template:occOf(e.template)});
