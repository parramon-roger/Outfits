import {state,save,reloadLog,move,today} from '../state.js';import * as db from '../store.js';
import {recommend,pickers} from '../recommend.js';
import {board} from '../board.js';
import {nameOf} from '../kinds.js';
import {SLOTS as TIMES,KEYS} from '../validate.js';
import {t} from '../i18n.js';
import {esc,options,toast,undoable} from '../ui.js';
const SLOT={work:'work',sport:'gym',out:'out',formal:'out',home:'home'},isAcc=k=>k.startsWith('acc');
export function mount(el,{go}){
  const S=state.settings,slot=()=>SLOT[S.occ]||'other';
  const pick=k=>`<label>${isAcc(k)?t(k):t('cat.'+k)}<select data-c=${k}><option value="">${t('none')}</option>${state.items.filter(i=>i.cat===(isAcc(k)?'acc':k)).map(i=>`<option value="${i.id}"${state.outfit[k]===i.id?' selected':''}>${esc(nameOf(i))}${i.place==='closet'?'':` (${t('place.'+i.place)})`}</option>`).join('')}</select></label>`;
  el.innerHTML=`<header><h1>${t('nav.outfit')}</h1><p class=mut>${t('outfit.sub')}</p></header>
  <div class=ofit><div id=bd class=bdbig></div><aside class=panel>
  ${pickers(S)}<button class="btn pri" id=auto>${t('suggest')}</button>
  ${KEYS.map(pick).join('')}<button class=btn id=d3>${t('d3')}</button>
  <h3>${t('logit')}</h3><div class=pick><label>${t('date')}<input type=date id=dt value="${today()}"></label><label>${t('slot')}<select id=sl>${options(TIMES,slot(),k=>t('slot.'+k))}</select></label></div>
  <label class=chk><input type=checkbox id=ch${S.toChair?' checked':''}>${t('tochair')}</label><button class="btn pri" id=logb>${t('logbtn')}</button></aside></div>`;
  const $=s=>el.querySelector(s);
  const draw=()=>{const m=Object.fromEntries(state.items.map(i=>[i.id,i]));$('#bd').innerHTML=board(Object.fromEntries(Object.entries(state.outfit).map(([k,id])=>[k,m[id]]).filter(([,v])=>v)))};
  el.querySelectorAll('[data-c]').forEach(s=>s.onchange=()=>{s.value?state.outfit[s.dataset.c]=s.value:delete state.outfit[s.dataset.c];draw()});
  $('#occ').onchange=e=>{S.occ=e.target.value;save();$('#sl').value=slot()};
  $('#look').onchange=e=>{S.look=e.target.value;save()};
  $('#auto').onclick=()=>{const [x]=recommend(state.items,state.cond,S.occ,1,null,S.look);if(!x)return toast(t('needitems'));
    state.outfit=Object.fromEntries(Object.entries(x.set).filter(([,v])=>v).map(([k,v])=>[k,v.id]));
    el.querySelectorAll('[data-c]').forEach(s=>s.value=state.outfit[s.dataset.c]||'');draw()};
  $('#d3').onclick=()=>go('studio');
  // The pieces are on the chair now only if the outfit was worn today.
  $('#dt').onchange=()=>{$('#ch').checked=S.toChair&&$('#dt').value===today()};
  $('#ch').onchange=()=>{if($('#dt').value===today()){S.toChair=$('#ch').checked;save()}};
  $('#logb').onclick=async()=>{const o=state.outfit,date=$('#dt').value,sl=$('#sl').value;if(!Object.keys(o).length||!date)return toast(t('nothing'));
    await db.putLog({id:date+'|'+sl,date,slot:sl,ids:{...o},template:S.occ,look:S.look,rating:0});
    const m=$('#ch').checked?await move(['top','bottom','outer','shoes'].map(k=>o[k]),'chair'):{n:0};await reloadLog();go('diary');
    m.n?undoable(t('movedchair',{n:m.n}),m.undo):toast(t('logdone'))};
  draw();
}
