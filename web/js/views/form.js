// Add / edit a piece in three short steps. Only the front photo and the type are required: the rest is deduced from the type.
import {putItem,dropItem,state} from '../state.js';
import {uid} from '../store.js';
import {toCanvas,prepare} from '../image.js';
import {photoTools} from '../editor.js';
import {KINDS,GROUPS,ACCS,OCCS,LOOKS,defaults,formality,lenCm,chestCm,nameOf} from '../kinds.js';
import {t} from '../i18n.js';
import {esc,url,toast,undoable,modal,options,glide,anim} from '../ui.js';
export const kindOptions=sel=>Object.entries(GROUPS).map(([g,ks])=>`<optgroup label="${t('cat.'+g)}">${options(ks,sel,k=>t('kind.'+k))}</optgroup>`).join('');
const same=(a,b)=>[...a].sort().join()===[...b].sort().join();
// it = item to edit, or null. o: acc = accessory; file = picture to start with; like = previous piece, to add several of the same kind. done(id) runs after a change.
export function form(it,done,o={}){
  const isNew=!it,acc=!!o.acc||it?.cat==='acc',field=acc?'sub':'kind',like=o.like||{};
  it=it||{[field]:like[field],brand:like.brand,size:like.size,place:'closet'};
  const base=()=>acc?{cat:'acc',sub:q('[name=sub]').value||undefined}:{cat:KINDS[q('[name=kind]').value]?.cat,kind:q('[name=kind]').value||undefined};
  const brands=[...new Set(state.items.map(i=>i.brand).filter(Boolean))].sort();
  const tile=(k,label)=>`<div class=tile data-k=${k}><label class=drop><input type=file name=${k} accept="image/*" class=vh><span class=pic></span><span class=cap>${t(label)}</span></label><div class=note aria-live=polite></div></div>`;
  const fold=(id,label,body)=>`<details name=use><summary><span>${t(label)}</span><b id=${id}></b></summary><div class=fold>${body}</div></details>`;
  const boxes=(n,ks,p)=>`<div class=opts>${ks.map(k=>`<label class=opt><input type=checkbox class=vh name=${n} value=${k}><span>${t(p+k)}</span></label>`).join('')}</div>`;
  const dlg=modal(`<form class=sheet novalidate><header class=sh><h2 id=ft tabindex=-1 autofocus>${t(isNew?acc?'titlea':'titlep':'edititem')}</h2><button type=button class=ic id=x aria-label="${t('close')}">×</button>
    <div class=steps>${[1,2,3].map(n=>`<button type=button data-s=${n}><i>${n}</i>${t('step'+n)}</button>`).join('')}</div></header>
  <div class=sbody>
  <section data-p=1><div class=tiles>${tile('front','front')}${acc?'':tile('back','backopt')}</div>
    <label>${t(acc?'sub':'kind')}<select name=${field}><option value="">${t('choosekind')}</option>${acc?options(Object.keys(ACCS),it.sub,k=>t('sub.'+k)):kindOptions(it.kind)}</select></label>
    ${acc?'':`<label class=chk id=flipl><input type=checkbox name=flip${it.flip?' checked':''}>${t('flip2')}</label><p class=mut id=shoeh>${t('shoehint')}</p>`}</section>
  <section data-p=2><label>${t('brand')}<input name=brand list=brl maxlength=40 autocomplete=off value="${esc(it.brand)}"></label><datalist id=brl>${brands.map(b=>`<option value="${esc(b)}">`).join('')}</datalist>
    <label>${t('name')}<input name=name maxlength=80 autocomplete=off value="${esc(it.name)}"></label>
    <div class=trio><label>${t('size')}<input name=size list=szl maxlength=8 autocomplete=off value="${esc(it.size)}"></label><label>${t('len')}<input name=len type=number inputmode=decimal step=.5 min=1 max=250 value="${it.len||''}"></label><label id=chestl>${t('chest')}<input name=chest type=number inputmode=decimal step=.5 min=20 max=120 value="${it.chest||''}"></label></div>
    <datalist id=szl>${['XS','S','M','L','XL','XXL'].map(s=>`<option value=${s}>`).join('')}</datalist><p class=mut>${t('sizehelp')}</p></section>
  <section data-p=3>${acc?'':`<label><span>${t('warmth')} <output></output></span><input type=range name=warmth min=1 max=5></label>`}
    ${fold('os','occs',boxes('occ',OCCS,'occ.'))}${fold('ls','looks',boxes('looks',LOOKS,'look.'))}
    ${acc?'':fold('ms','more',`<label>${t('formality')}<select name=formality>${options([1,2,3,4,5],0,n=>`${n} · ${t('form.'+n)}`)}</select></label><label class=chk><input type=checkbox name=rain>${t('rainq')}</label>`)}
    ${isNew?'':`<button type=button class="btn danger" id=del>${t('delete')}</button>`}</section></div>
  <footer class=sf><button class="btn pri" id=save>${t('save')}</button>${isNew?`<button class=btn id=again>${t('saveadd')}</button>`:''}<button type=button class="btn ic" id=next aria-label="${t('next')}">›</button></footer></form>`,'full');
  dlg.setAttribute('aria-labelledby','ft');
  const f=dlg.querySelector('form'),q=s=>f.querySelector(s),all=s=>[...f.querySelectorAll(s)],checked=n=>all(`[name=${n}]:checked`).map(x=>x.value);
  let step=1;const show=n=>{const d=Math.sign(n-step);step=n;all('[data-p]').forEach(s=>s.hidden=+s.dataset.p!==n);all('[data-s]').forEach(b=>{if(+b.dataset.s===n)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});q('#next').hidden=n===3;glide(q('.steps'),'[aria-current]');if(d)anim(q(`[data-p="${n}"]`),[{opacity:0,transform:`translateX(${d*28}px)`},{opacity:1,transform:'none'}])};
  // Values deduced from the type. A value the user has changed is left alone when the type changes.
  const d0=defaults(it),mine={warmth:!!it.warmth&&it.warmth!==d0.w,formality:!!it.formality&&it.formality!==d0.f,rain:!isNew&&!!it.rain!==d0.rain,occ:!!it.occ&&!same(it.occ,d0.occ),looks:!!it.looks&&!same(it.looks,d0.looks)};
  const setBoxes=(n,v)=>all(`[name=${n}]`).forEach(x=>x.checked=v.includes(x.value));
  const paint=()=>{const auto=k=>mine[k]?'':' · '+t('auto'),list=(n,p)=>(checked(n).map(k=>t(p+k)).join(', ')||t('none'))+auto(n);
    q('#os').textContent=list('occ','occ.');q('#ls').textContent=list('looks','look.');if(acc)return;
    const w=q('[name=warmth]').value,n=q('[name=formality]').value;q('output').textContent=`${w} · ${t('warm.'+w)}${auto('warmth')}`;
    q('#ms').textContent=[t('form.'+n),q('[name=rain]').checked&&t('rainok')].filter(Boolean).join(', ')+(mine.formality||mine.rain?'':auto('rain'))};
  const sync=first=>{const b=base(),known=b.kind||b.sub,d=known?defaults(b):{occ:[],looks:[],w:2,f:2,rain:false},val=(k,x)=>first&&it[k]!==undefined||mine[k]?null:x;
    if(first){setBoxes('occ',it.occ||[]);setBoxes('looks',it.looks||[])}
    if(val('occ',1))setBoxes('occ',d.occ);if(val('looks',1))setBoxes('looks',d.looks);
    if(!acc){const w=q('[name=warmth]'),fo=q('[name=formality]'),r=q('[name=rain]');
      if(first&&it.warmth)w.value=it.warmth;else if(!mine.warmth)w.value=d.w;if(first&&it.formality)fo.value=formality(it);else if(!mine.formality)fo.value=d.f;if(first&&!isNew)r.checked=!!it.rain;else if(!mine.rain)r.checked=d.rain;
      const shoe=b.cat==='shoes';q('#flipl').hidden=q('#shoeh').hidden=!shoe;q('#chestl').hidden=b.cat!=='top'&&b.cat!=='outer'}
    else q('#chestl').hidden=true;
    const x={...b,size:q('[name=size]').value};q('[name=len]').placeholder=known?lenCm(x):'';q('[name=chest]').placeholder=known?chestCm(x):'';q('[name=name]').placeholder=known?nameOf({...b,brand:q('[name=brand]').value.trim()}):'';paint()};
  // Photos. raw = the picture as chosen, which the advanced tools start from.
  const pics={front:it.cut&&{cut:it.cut,m:it.m,thumb:it.thumb,color:it.color},back:it.cutB&&{cut:it.cutB,color:it.colorB}},job={front:0,back:0};let busy=0;
  const paintPic=k=>{const el=q(`[data-k=${k}]`);if(!el)return;const p=pics[k];el.classList.toggle('has',!!p);el.classList.toggle('bad',!!p?.m?.opaque);
    el.querySelector('.pic').innerHTML=p?`<img src="${url(p.cut)}" alt="">`:'+';
    const n=el.querySelector('.note');n.innerHTML=p?.m?.opaque?`<span>${t('opaque')}</span><button type=button class="btn mini" data-tools>${t('tools')}</button>`:p?.fresh?`<span>${t('kept')}</span>`:p&&k==='front'&&it.view?`<span>${t('fixphoto')}</span>`:'';
    if(p&&k==='back')n.insertAdjacentHTML('beforeend',`<button type=button class="btn mini" data-rm>${t('remove')}</button>`);
    n.querySelector('[data-tools]')?.addEventListener('click',async()=>{const c=await photoTools(p.raw||await toCanvas(p.cut));if(c)load(k,c)});
    n.querySelector('[data-rm]')?.addEventListener('click',()=>{pics.back=undefined;paintPic('back')})};
  const load=async(k,src)=>{const my=++job[k];busy++;q('#save').disabled=true;if(q('#again'))q('#again').disabled=true;q(`[data-k=${k}] .note`).textContent=t('processing');
    try{const c=src instanceof Blob?await toCanvas(src,1400):src,p=await prepare(c);if(my===job[k])pics[k]={...p,raw:c,fresh:true}}catch{toast(t('badphoto'))}
    if(!--busy){q('#save').disabled=false;if(q('#again'))q('#again').disabled=false}if(my===job[k])paintPic(k)};
  for(const k of ['front','back'])q(`[name=${k}]`)?.addEventListener('change',e=>{if(e.target.files[0])load(k,e.target.files[0]);e.target.value=''});
  if(o.file)load('front',o.file);
  q(`[name=${field}]`).onchange=()=>sync();for(const n of ['size','brand'])q(`[name=${n}]`).oninput=()=>sync();
  for(const n of ['occ','looks'])all(`[name=${n}]`).forEach(x=>x.onchange=()=>{mine[n]=true;paint()});
  for(const n of ['warmth','formality','rain'])if(!acc)q(`[name=${n}]`).oninput=()=>{mine[n]=true;paint()};
  all('[data-s]').forEach(b=>b.onclick=()=>show(+b.dataset.s));q('#next').onclick=()=>show(step+1);q('#x').onclick=()=>dlg.close();
  f.onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('input:not([type=file])')&&step<3){e.preventDefault();show(step+1)}};
  q('#del')?.addEventListener('click',async()=>{await dropItem(it.id);dlg.close();done();undoable(t('deletedname',{name:nameOf(it)}),async()=>{await putItem(it);done()})});
  f.onsubmit=async e=>{e.preventDefault();const b=base(),again=e.submitter?.id==='again',p=pics.front;
    if(!p||!(b.kind||b.sub)){show(1);toast(t(p?'needkind':'needphoto'));return}
    all('footer button').forEach(x=>x.disabled=true);const v=n=>q(`[name=${n}]`).value.trim(),n=(k,lo,hi)=>+v(k)>0?Math.min(hi,Math.max(lo,+v(k))):undefined,body=b.cat==='top'||b.cat==='outer';
    try{const saved=await putItem({id:it.id||uid(),added:it.added??Date.now(),place:it.place,...b,name:v('name'),brand:v('brand'),size:v('size'),len:n('len',1,250),chest:body?n('chest',20,120):undefined,
        flip:b.cat==='shoes'&&q('[name=flip]').checked||undefined,view:b.cat==='shoes'&&!p.fresh?it.view:undefined,
        warmth:acc?2:+v('warmth'),formality:acc?2:+v('formality'),rain:!acc&&q('[name=rain]').checked,occ:checked('occ'),looks:checked('looks'),
        cut:p.cut,thumb:p.thumb,m:p.m,color:p.color,cutB:pics.back?.cut,colorB:pics.back?.color});
      dlg.close();done(saved.id);if(again)form(null,done,{acc,like:saved});toast(t('saved',{name:nameOf(saved)}))}
    catch(err){console.warn('save failed',err);all('footer button').forEach(x=>x.disabled=false);toast(t('savefail'))}};
  paintPic('front');paintPic('back');sync(true);show(1);
}
