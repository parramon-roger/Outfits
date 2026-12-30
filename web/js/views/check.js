import {state} from '../state.js';
import {standardize,toCanvas,dominant,trim} from '../image.js';
import {recommend,TEMPLATES,clash} from '../recommend.js';
import {board} from '../board.js';
import {t} from '../i18n.js';
import {esc} from '../ui.js';
import {layerOf} from '../kinds.js';
const neutral=i=>i.color.s<.2,dh=(a,b)=>{const d=Math.abs(a-b);return Math.min(d,360-d)};
const similar=(a,b)=>layerOf(a)===layerOf(b)&&Math.abs(a.color.l-b.color.l)<.2&&(neutral(a)&&neutral(b)||(!neutral(a)&&!neutral(b)&&dh(a.color.h,b.color.h)<25));
export function mount(el){
  el.innerHTML=`<header><h1>${t('nav.check')}</h1><p class=mut>${t('check.sub')}</p></header>
  <div class=bar><label class="btn pri" style="cursor:pointer">${t('choose')}<input type=file id=ph accept="image/*" hidden></label>
  <select id=cat style="flex:0 0 auto">${['top','mid','outer','bottom','shoes','acc'].map(k=>`<option value=${k}>${t((['top','mid','outer'].includes(k)?'lay.':'cat.')+k)}</option>`).join('')}</select></div><div id=res></div>`;
  const $=s=>el.querySelector(s);let cand;
  const show=()=>{const c=$('#cat').value,mid=c==='mid';cand.cat=mid?'top':c;cand.kind=mid?'sweater':undefined;cand.warmth=mid?3:2;
    const sim=state.items.filter(i=>similar(cand,i)),others=state.items.filter(i=>layerOf(i)!==layerOf(cand)),ok=others.filter(i=>!clash(cand,i));
    const outs=cand.cat==='acc'?[]:Object.keys(TEMPLATES).filter(k=>k!=='travel').map(k=>{const [r]=recommend([...state.items,cand],state.cond,k,1,'cand',state.settings.look||'');return r&&[t('tpl.'+k),r.set]}).filter(Boolean);
    $('#res').innerHTML=`<div class=card style="margin-bottom:14px;display:flow-root"><img src="${cand.cut}" style="height:120px;float:right;border-radius:10px;background:var(--paper)">
    <h3 style="margin-top:0">${t('verdict')}</h3><p>${sim.length?t('sim',{n:sim.length,names:sim.map(i=>esc(i.name)).join(', ')}):t('nosim')}</p><p>${t('works',{a:ok.length,b:others.length})}</p></div>
    <div class=recs>${outs.map(([n,s])=>`<div class=rec><h3 style="margin-top:0">${n}</h3><div style="height:260px">${board(s)}</div></div>`).join('')||(cand.cat==='acc'?'':`<p class=mut>${t('noouts')}</p>`)}</div>`};
  $('#ph').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('#res').innerHTML=`<p class=mut>${t('cleaning')}</p>`;
    const cut=await standardize(f);cand={id:'cand',styles:['casual','work','sport','night'],looks:Object.keys({classic:1,minimalist:1,old_money:1,streetwear:1,sporty:1,smart_casual:1}),cut,color:dominant(await toCanvas(cut))};cand.tr=await trim(cand);show()};
  $('#cat').onchange=()=>cand&&show();
}
