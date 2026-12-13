import {state,save} from '../state.js';
import {recommend,lookSel,TEMPLATES} from '../recommend.js';
import {board} from '../board.js';
import {t} from '../i18n.js';
import {esc} from '../ui.js';
const SLOTS=['top','bottom','outer','shoes','acc1','acc2','acc3'];
export function mount(el,{go}){
  const S=state.settings;
  el.innerHTML=`<header><h1>${t('nav.outfit')}</h1><p class=mut>${t('outfit.sub')}</p></header>
  <div class=ofit><div id=bd class=bdbig></div><aside class=panel>
  <div class=chips>${Object.keys(TEMPLATES).map(k=>`<button class="chip ${S.template===k?'on':''}" data-t=${k}>${t('tpl.'+k)}</button>`).join('')}${lookSel(S.look)}</div>
  <button class="btn pri" id=auto>${t('suggest')}</button>
  ${SLOTS.map(k=>`<label>${k.startsWith('acc')?t(k):t('cat.'+k)}<select data-c=${k}><option value="">${t('none')}</option>${state.items.filter(i=>i.cat===(k.startsWith('acc')?'acc':k)).map(i=>`<option value="${i.id}" ${state.outfit[k]===i.id?'selected':''}>${esc(i.name)}${i.dirty?' '+t('bugada'):''}</option>`).join('')}</select></label>`).join('')}
  <button class=btn id=d3>${t('d3')}</button></aside></div>`;
  const $=s=>el.querySelector(s);
  const draw=()=>{const m=Object.fromEntries(state.items.map(i=>[i.id,i]));$('#bd').innerHTML=board(Object.fromEntries(Object.entries(state.outfit).map(([k,id])=>[k,m[id]]).filter(([,v])=>v)))};
  el.querySelectorAll('[data-c]').forEach(s=>s.onchange=()=>{s.value?state.outfit[s.dataset.c]=s.value:delete state.outfit[s.dataset.c];draw()});
  el.querySelectorAll('[data-t]').forEach(c=>c.onclick=()=>{S.template=c.dataset.t;save();el.querySelectorAll('[data-t]').forEach(x=>x.classList.toggle('on',x===c))});
  $('#look').onchange=e=>{S.look=e.target.value;save()};
  $('#auto').onclick=()=>{const [x]=recommend(state.items,state.cond,S.template,1,null,S.look||'');if(!x)return;
    state.outfit=Object.fromEntries(Object.entries(x.set).filter(([,v])=>v).map(([k,v])=>[k,v.id]));
    el.querySelectorAll('[data-c]').forEach(s=>s.value=state.outfit[s.dataset.c]||'');draw()};
  $('#d3').onclick=()=>go('studio');
  draw();
}
