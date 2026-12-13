import {state} from '../state.js';
import {standardize,toCanvas,dominant} from '../image.js';
import {recommend,TEMPLATES,clash} from '../recommend.js';
import {board} from '../board.js';
import {esc} from '../ui.js';
const neutral=i=>i.color.s<.2,dh=(a,b)=>{const d=Math.abs(a-b);return Math.min(d,360-d)};
const similar=(a,b)=>a.cat===b.cat&&Math.abs(a.color.l-b.color.l)<.2&&(neutral(a)&&neutral(b)||(!neutral(a)&&!neutral(b)&&dh(a.color.h,b.color.h)<25));
export function mount(el){
  el.innerHTML=`<header><h1>Shop check</h1><p class=mut>Photo or screenshot of something you might buy. See what it matches and what you already own.</p></header>
  <div class=bar><label class="btn pri" style="cursor:pointer">Choose photo<input type=file id=ph accept="image/*" hidden></label>
  <select id=cat style="flex:0 0 auto">${[['top','Top'],['bottom','Bottom'],['outer','Outerwear'],['shoes','Shoes']].map(([k,v])=>`<option value=${k}>${v}</option>`).join('')}</select></div><div id=res></div>`;
  const $=s=>el.querySelector(s);let cand;
  const show=()=>{cand.cat=$('#cat').value;
    const sim=state.items.filter(i=>similar(cand,i)),others=state.items.filter(i=>i.cat!==cand.cat),ok=others.filter(i=>!clash(cand,i));
    const outs=Object.entries(TEMPLATES).filter(([k])=>k!=='travel').map(([k,v])=>{const [r]=recommend([...state.items,cand],state.cond,k,1,'cand');return r&&[v,r.set]}).filter(Boolean);
    $('#res').innerHTML=`<div class=card style="margin-bottom:14px"><img src="${cand.cut}" style="height:120px;float:right;border-radius:10px;background:var(--paper)">
    <h3 style="margin-top:0">Verdict</h3><p>${sim.length?`You already own ${sim.length} similar ${cand.cat==='shoes'?'pair(s)':'piece(s)'}: ${sim.map(i=>esc(i.name)).join(', ')}.`:'Nothing similar in your wardrobe.'}</p>
    <p>Works with ${ok.length} of ${others.length} pieces by colour.</p></div>
    <div class=recs>${outs.map(([n,s])=>`<div class=rec><h3 style="margin-top:0">${n}</h3><div style="height:260px">${board(s)}</div></div>`).join('')||'<p class=mut>Add tops and bottoms to your wardrobe to see outfits.</p>'}</div>`};
  $('#ph').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('#res').innerHTML='<p class=mut>Cleaning photo…</p>';
    const cut=await standardize(f);cand={id:'cand',cat:$('#cat').value,warmth:2,styles:['casual','work','sport','night'],cut,color:dominant(await toCanvas(cut))};show()};
  $('#cat').onchange=()=>cand&&show();
}
