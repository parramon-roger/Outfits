import {state,save,reload} from '../state.js';import * as db from '../store.js';
import {recommend,lookSel,TEMPLATES} from '../recommend.js';
import {board} from '../board.js';
import {trim} from '../image.js';
import {UPPER,choices,relayer} from '../kinds.js';
import {t,lang} from '../i18n.js';
import {esc} from '../ui.js';
const SL=['work','gym','out','home','other'],DEF={work:'work',training:'gym',night:'out'};
const SLOTS=[...UPPER,'bottom','shoes','acc1','acc2','acc3'];
const label=k=>k.startsWith('acc')?t(k):UPPER.includes(k)?t('lay.'+k)+(k==='top'?'':' '+t('opt')):t('cat.'+k);
export function mount(el,{go}){
  const S=state.settings,ed=state.log.find(e=>e.id===state.edit),today=new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10),slot0=ed?ed.slot:DEF[S.template]||'other';
  const byId=Object.fromEntries(state.items.map(i=>[i.id,i]));let upTo='all',behind=false;const backs={};
  const options=k=>{const {usual,other}=choices(state.items,k.startsWith('acc')?'acc':k),o=i=>`<option value="${i.id}" ${state.outfit[k]===i.id?'selected':''}>${esc(i.name)}${i.dirty?' '+t('bugada'):''}</option>`;
    return`<option value="">${t('none')}</option>${usual.map(o).join('')}${other.length?`<optgroup label="${t('others')}">${other.map(o).join('')}</optgroup>`:''}`};
  el.innerHTML=`<header><h1>${t('nav.outfit')}</h1><p class=mut>${t('outfit.sub')}</p></header>
  ${ed?`<div class="card editing"><span>${t('editing',{d:new Intl.DateTimeFormat(lang(),{dateStyle:'long'}).format(new Date(ed.date+'T12:00'))})} · ${t('slot.'+ed.slot)}</span><button class=btn id=noed>${t('cancel')}</button></div>`:''}
  <div class=ofit><div><div id=bd class=bdbig></div><div id=vw class="chips vw"></div></div><aside class=panel>
  <div class=chips>${Object.keys(TEMPLATES).map(k=>`<button class="chip ${S.template===k?'on':''}" data-t=${k}>${t('tpl.'+k)}</button>`).join('')}${lookSel(S.look)}</div>
  <button class="btn pri" id=auto>${t('suggest')}</button>
  ${SLOTS.map(k=>`<label>${label(k)}<select data-c=${k}>${options(k)}</select></label>`).join('')}
  <label>${t('date')}<input type=date id=dt value="${ed?ed.date:today}"></label><label>${t('slot')}<select id=sl>${SL.map(k=>`<option value=${k} ${k===slot0?'selected':''}>${t('slot.'+k)}</option>`).join('')}</select></label><button class="btn ${ed?'pri':''}" id=logb>${t(ed?'savech':'logit')}</button></aside></div>`;
  const $=s=>el.querySelector(s);
  // The board can show every layer side by side, or the look as worn up to one layer (e.g. without the jacket), from the front or from behind.
  const draw=()=>{const set=Object.fromEntries(Object.entries(state.outfit).map(([k,id])=>[k,byId[id]]).filter(([,v])=>v)),ups=UPPER.filter(k=>set[k]),hasBack=Object.values(set).some(i=>i.cutB);
    if(ups.length<2||!ups.includes(upTo))upTo='all';if(!hasBack)behind=false;
    const shown=upTo==='all'?set:Object.fromEntries(Object.entries(set).filter(([k])=>!UPPER.includes(k)||k===upTo));
    $('#bd').innerHTML=board(shown,behind?backs:null);
    $('#vw').innerHTML=(ups.length>1?['all',...ups].map(k=>`<button class="chip ${upTo===k?'on':''}" data-u=${k}>${t('v.'+k)}</button>`).join(''):'')+(hasBack?`<button class="chip ${behind?'on':''}" id=fl aria-pressed=${behind}>⇄ ${t('flip')}</button>`:'');
    const todo=behind?Object.values(set).filter(i=>i.cutB&&!(i.id in backs)):[];
    if(todo.length)Promise.all(todo.map(async i=>{backs[i.id]=await trim({id:i.id+'|b',cut:i.cutB}).catch(()=>'')})).then(()=>el.contains($('#bd'))&&draw())};
  const sync=()=>el.querySelectorAll('[data-c]').forEach(s=>s.value=state.outfit[s.dataset.c]||'');
  $('#vw').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.u)upTo=b.dataset.u;else behind=!behind;draw()};
  el.querySelectorAll('[data-c]').forEach(s=>s.onchange=()=>{const k=s.dataset.c;
    if(s.value){for(const x in state.outfit)if(state.outfit[x]===s.value)delete state.outfit[x];state.outfit[k]=s.value}else delete state.outfit[k]; // a piece can only be worn once
    sync();draw()});
  el.querySelectorAll('[data-t]').forEach(c=>c.onclick=()=>{S.template=c.dataset.t;save();if(!ed)$('#sl').value=DEF[c.dataset.t]||'other';el.querySelectorAll('[data-t]').forEach(x=>x.classList.toggle('on',x===c))});
  $('#look').onchange=e=>{S.look=e.target.value;save()};
  $('#auto').onclick=()=>{const [x]=recommend(state.items,state.cond,S.template,1,null,S.look||'');if(!x)return;
    state.outfit=Object.fromEntries(Object.entries(x.set).filter(([,v])=>v).map(([k,v])=>[k,v.id]));sync();draw()};
  if(ed)$('#noed').onclick=()=>{state.edit=null;state.outfit={};go('diary')};
  $('#logb').onclick=async()=>{const date=$('#dt').value,slot=$('#sl').value,id=date+'|'+slot,old=state.log.find(e=>e.id===id);
    if(!date||!Object.keys(state.outfit).length||(old&&old.id!==ed?.id&&!confirm(t('replace'))))return;
    await db.putLog({template:S.template,look:S.look||'',rating:0,...ed,id,date,slot,ids:relayer(state.outfit,byId)});
    if(ed&&ed.id!==id)await db.delLog(ed.id);
    state.edit=null;await reload();go('diary')};
  draw();
}
