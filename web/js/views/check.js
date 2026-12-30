import {state} from '../state.js';
import {toCanvas,prepare} from '../image.js';
import {photoTools} from '../editor.js';
import {recommend,clash} from '../recommend.js';
import {OCCS,LOOKS,UPPER,defaults,nameOf,layerOf} from '../kinds.js';
import {board} from '../board.js';
import {t} from '../i18n.js';
import {esc,url,toast,options} from '../ui.js';
const neutral=i=>i.color.s<.2,dh=(a,b)=>{const d=Math.abs(a-b);return Math.min(d,360-d)};
const similar=(a,b)=>layerOf(a)===layerOf(b)&&b.color&&Math.abs(a.color.l-b.color.l)<.2&&(neutral(a)&&neutral(b)||(!neutral(a)&&!neutral(b)&&dh(a.color.h,b.color.h)<25));
export function mount(el){
  el.innerHTML=`<header><h1>${t('nav.check')}</h1><p class=mut>${t('check.sub')}</p></header>
  <div class=bar><label class="btn pri">${t('choose')}<input type=file id=ph accept="image/*" class=vh></label>
  <select id=cat aria-label="${t('kind')}">${options([...UPPER,'bottom','shoes','acc'],'top',k=>UPPER.includes(k)?t('lay.'+k):t('cat.'+k))}</select></div><div id=res></div>`;
  const $=s=>el.querySelector(s);let pic,raw;
  const show=()=>{const v=$('#cat').value,mid=v==='mid',cat=mid?'top':v,kind=mid?'sweater':undefined,cand={id:'cand',cat,kind,place:'closet',warmth:mid?3:2,formality:defaults({cat,kind}).f,occ:OCCS,looks:LOOKS,...pic};
    const sim=state.items.filter(i=>similar(cand,i)),others=state.items.filter(i=>layerOf(i)!==v),ok=others.filter(i=>!clash(cand,i));
    const outs=cat==='acc'?[]:['daily','work','sport','out'].map(k=>{const [r]=recommend([...state.items,cand],state.cond,k,1,'cand',state.settings.look);return r&&[t('occ.'+k),r.set]}).filter(Boolean);
    $('#res').innerHTML=`<div class="card verdict"><img src="${url(pic.cut)}" alt=""><h3>${t('verdict')}</h3>${pic.m.opaque?`<p class=warnp>${t('opaque')}</p><button class="btn mini" id=tl>${t('tools')}</button>`:''}
    <p>${sim.length?t('sim',{n:sim.length,names:sim.map(i=>esc(nameOf(i))).join(', ')}):t('nosim')}</p><p>${t('works',{a:ok.length,b:others.length})}</p></div>
    <div class=recs>${outs.map(([n,s])=>`<div class=rec><h3>${n}</h3><div class=rb>${board(s)}</div></div>`).join('')||(cat==='acc'?'':`<p class=mut>${t('noouts')}</p>`)}</div>`;
    if($('#tl'))$('#tl').onclick=async()=>{const c=await photoTools(raw);if(c)read(c)}};
  const read=async c=>{raw=c;pic=await prepare(c);if($('#res'))show()};
  $('#ph').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('#res').innerHTML=`<p class=mut>${t('processing')}</p>`;try{await read(await toCanvas(f,1400))}catch{$('#res').innerHTML='';toast(t('badphoto'))}};
  $('#cat').onchange=()=>pic&&show();
}
