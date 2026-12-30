import {state,save,reloadLog,move,today} from '../state.js';import * as db from '../store.js';
import {recommend,pickers} from '../recommend.js';
import {board} from '../board.js';
import {nameOf,UPPER,choices,relayer} from '../kinds.js';
import {SLOTS as TIMES,KEYS} from '../validate.js';
import {t,lang} from '../i18n.js';
import {esc,options,toast,undoable} from '../ui.js';
const SLOT={work:'work',sport:'gym',out:'out',formal:'out',home:'home'},isAcc=k=>k.startsWith('acc');
export function mount(el,{go}){
  const S=state.settings,slot=()=>SLOT[S.occ]||'other',ed=state.log.find(e=>e.id===state.edit),byId=Object.fromEntries(state.items.map(i=>[i.id,i]));let back=false;
  const label=k=>isAcc(k)?t(k):UPPER.includes(k)?t('lay.'+k)+(k==='top'?'':' '+t('opt')):t('cat.'+k);
  const opts=(k,l)=>l.map(i=>`<option value="${i.id}"${state.outfit[k]===i.id?' selected':''}>${esc(nameOf(i))}${i.place==='closet'?'':` (${t('place.'+i.place)})`}</option>`).join('');
  const pick=k=>{const {usual,other}=choices(state.items,isAcc(k)?'acc':k);return`<label>${label(k)}<select data-c=${k}><option value="">${t('none')}</option>${opts(k,usual)}${other.length?`<optgroup label="${t('others')}">${opts(k,other)}</optgroup>`:''}</select></label>`};
  el.innerHTML=`<header><h1>${t('nav.outfit')}</h1><p class=mut>${t('outfit.sub')}</p></header>
  ${ed?`<div class="card editing"><span>${t('editing',{d:new Intl.DateTimeFormat(lang(),{dateStyle:'long'}).format(new Date(ed.date+'T12:00'))})} · ${t('slot.'+ed.slot)}</span><button class=btn id=noed>${t('cancel')}</button></div>`:''}
  <div class=ofit><div id=bd class=bdbig></div><aside class=panel>
  ${pickers(S)}<button class="btn pri" id=auto>${t('suggest')}</button>
  ${KEYS.map(pick).join('')}
  <h3>${t(ed?'edit':'logit')}</h3><div class=pick><label>${t('date')}<input type=date id=dt value="${ed?ed.date:today()}"></label><label>${t('slot')}<select id=sl>${options(TIMES,ed?ed.slot:slot(),k=>t('slot.'+k))}</select></label></div>
  <label class=chk><input type=checkbox id=ch${S.toChair&&!ed?' checked':''}>${t('tochair')}</label><button class="btn pri" id=logb>${t(ed?'savech':'logbtn')}</button></aside></div>`;
  const $=s=>el.querySelector(s);
  // The layers taken off stay off when the board is drawn again.
  const draw=()=>{const off=[...el.querySelectorAll('[data-l]:checked')].map(x=>x.dataset.l);
    $('#bd').innerHTML=board(Object.fromEntries(Object.entries(state.outfit).map(([k,id])=>[k,byId[id]]).filter(([,v])=>v)),{turn:true,back});
    el.querySelectorAll('[data-l]').forEach(x=>x.checked=off.includes(x.dataset.l))};
  const sync=()=>el.querySelectorAll('[data-c]').forEach(s=>s.value=state.outfit[s.dataset.c]||'');
  $('#bd').onclick=e=>{if(e.target.closest('[data-turn]')){back=!back;draw();$('[data-turn]').focus()}};
  el.querySelectorAll('[data-c]').forEach(s=>s.onchange=()=>{const o=state.outfit,v=s.value;delete o[s.dataset.c];
    if(v){for(const k in o)if(o[k]===v)delete o[k];o[s.dataset.c]=v} // a piece is worn once
    sync();draw()});
  $('#occ').onchange=e=>{S.occ=e.target.value;save();if(!ed)$('#sl').value=slot()};
  $('#look').onchange=e=>{S.look=e.target.value;save()};
  $('#auto').onclick=()=>{const [x]=recommend(state.items,state.cond,S.occ,1,null,S.look);if(!x)return toast(t('needitems'));
    state.outfit=Object.fromEntries(Object.entries(x.set).filter(([,v])=>v).map(([k,v])=>[k,v.id]));
    sync();draw()};
  if(ed)$('#noed').onclick=()=>{state.edit=null;state.outfit={};go('diary')};
  // The pieces are on the chair now only if the outfit was worn today.
  $('#dt').onchange=()=>{$('#ch').checked=S.toChair&&!ed&&$('#dt').value===today()};
  $('#ch').onchange=()=>{if(!ed&&$('#dt').value===today()){S.toChair=$('#ch').checked;save()}};
  $('#logb').onclick=async()=>{const o=relayer(state.outfit,byId),date=$('#dt').value,sl=$('#sl').value;if(!Object.keys(o).length||!date)return toast(t('nothing'));
    const id=date+'|'+sl,old=state.log.find(e=>e.id===id&&e!==ed);
    await db.putLog({template:S.occ,look:S.look,rating:0,...ed,id,date,slot:sl,ids:o});if(ed&&ed.id!==id)await db.delLog(ed.id);state.edit=null;
    const m=$('#ch').checked?await move([...UPPER,'bottom','shoes'].map(k=>o[k]),'chair'):{n:0};await reloadLog();go('diary');
    // Undo puts back the outfit as it was before editing it, and the one that was replaced.
    if(ed||old)undoable(t(old?'replaced':'edited'),async()=>{await m.undo?.();await db.delLog(id);for(const e of [ed,old])if(e)await db.putLog(e);await reloadLog();if(location.hash==='#diary')go('diary')});
    else m.n?undoable(t('movedchair',{n:m.n}),m.undo):toast(t('logdone'))};
  draw();
}
