import {state,save} from '../state.js';
import {recommend,TEMPLATES} from '../recommend.js';
import {board} from '../board.js';
import {esc} from '../ui.js';
const CATS={top:'Top',bottom:'Bottom',outer:'Outer',shoes:'Shoes'};
export function mount(el,{go}){
  el.innerHTML=`<header><h1>Outfit</h1><p class=mut>Pick pieces or let the stylist choose, then see the full look.</p></header>
  <div class=ofit><div id=bd class=bdbig></div><aside class=panel>
  <div class=chips>${Object.entries(TEMPLATES).map(([k,v])=>`<button class="chip ${state.settings.template===k?'on':''}" data-t=${k}>${v}</button>`).join('')}</div>
  <button class="btn pri" id=auto>● Suggest for current weather</button>
  ${Object.entries(CATS).map(([k,t])=>`<label>${t}<select data-c=${k}><option value="">None</option>${state.items.filter(i=>i.cat===k).map(i=>`<option value="${i.id}" ${state.outfit[k]===i.id?'selected':''}>${esc(i.name)}${i.dirty?' (laundry)':''}</option>`).join('')}</select></label>`).join('')}
  <button class=btn id=d3>View in 3D</button></aside></div>`;
  const $=s=>el.querySelector(s),m=()=>Object.fromEntries(state.items.map(i=>[i.id,i]));
  const draw=()=>{const it=m();$('#bd').innerHTML=board(Object.fromEntries(Object.entries(state.outfit).map(([k,id])=>[k,it[id]]).filter(([,v])=>v)))};
  el.querySelectorAll('[data-c]').forEach(s=>s.onchange=()=>{s.value?state.outfit[s.dataset.c]=s.value:delete state.outfit[s.dataset.c];draw()});
  el.querySelectorAll('[data-t]').forEach(c=>c.onclick=()=>{state.settings.template=c.dataset.t;save();el.querySelectorAll('[data-t]').forEach(x=>x.classList.toggle('on',x===c))});
  $('#auto').onclick=()=>{const [x]=recommend(state.items,state.cond,state.settings.template,1);if(!x)return;
    state.outfit=Object.fromEntries(Object.entries(x.set).filter(([,v])=>v).map(([k,v])=>[k,v.id]));
    el.querySelectorAll('[data-c]').forEach(s=>s.value=state.outfit[s.dataset.c]||'');draw()};
  $('#d3').onclick=()=>go('studio');
  draw();
}
