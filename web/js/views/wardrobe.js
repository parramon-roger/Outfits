import {state,reload} from '../state.js';
import * as db from '../store.js';
import {standardize,straighten,toCanvas,cutout,dominant} from '../image.js';
import {eraser} from '../editor.js';
import {capture} from '../camera.js';
import {LOOKS,SUBS} from '../recommend.js';
import {cleanItem,cleanLog} from '../validate.js';
import {KINDS,GROUPS,lenCm} from '../kinds.js';
import {t} from '../i18n.js';
import {esc} from '../ui.js';
const STY=['casual','work','sport','night'],cl=k=>t('cat.'+k);let tab='c',flt='all',G;
const DEMO=[['Samarreta blanca','tshirt','#f1f1ee'],['Camisa negra','shirt','#1c1c1c'],['Dessuadora grisa','hoodie','#8a8a8a'],['Texans blaus','jeans','#243556'],['Pantalons curts','sportshorts','#202020'],['Txinos beix','chinos','#c8b79a'],['Impermeable','raincoat','#d8402f'],['Abric de llana','coat','#3b3b3b'],['Sabatilles blanques','sneakers','#ececec'],['Sabates de trail','running','#3d4a3a'],['Bufanda grisa','@scarf','#777777'],['Rellotge negre','@watch','#222222']];
const swatch=c=>{const k=document.createElement('canvas');k.width=200;k.height=240;const x=k.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,200,240);x.fillStyle=c;x.fillRect(30,30,140,180);return k.toDataURL('image/jpeg',.9)};
const redo=async el=>{await reload();draw(el)};
export function mount(el,{go}){G=go;draw(el);if(state.share){const file=state.share;state.share=null;form(null,()=>redo(el),{file})}}
function draw(el){
  const acc=tab==='a',list=state.items.filter(i=>(acc?i.cat==='acc':i.cat!=='acc')&&(flt==='all'||(acc?i.sub:i.cat)===flt));
  const chips=acc?['all',...SUBS.filter(s=>state.items.some(i=>i.sub===s))]:['all','top','outer','bottom','shoes'];
  const days=localStorage.lastBackup?Math.floor((Date.now()-localStorage.lastBackup)/864e5):null,label=k=>k==='all'?t('all'):acc?t('sub.'+k):cl(k);
  el.innerHTML=`<header><h1>${t('nav.wardrobe')}</h1><p class=mut>${state.items.length} ${t('items')} · ${t('local')}${state.items.length&&(days===null||days>=30)?` · <b style="color:var(--ac)">${t('nobackup')}</b>`:''}</p></header>
  <div class=bar><button class="btn pri" id=add>+ ${t('newp')}</button><button class="btn pri" id=addacc>+ ${t('newa')}</button><button class=btn id=pv>${t('privacy')}</button><button class=btn id=exp>${t('export')}</button><label class=btn style="cursor:pointer">${t('import')}<input type=file id=imp accept=application/json hidden></label>${state.items.length?'':`<button class=btn id=demo>${t('demo')}</button>`}</div>
  <div class=chips><button class="chip ${acc?'':'on'}" data-tab=c>${t('tab.c')}</button><button class="chip ${acc?'on':''}" data-tab=a>${t('tab.a')}</button></div>
  <div class=chips>${chips.map(k=>`<button class="chip ${flt===k?'on':''}" data-f=${k}>${label(k)}</button>`).join('')}</div>
  <div class="grid ${acc?'sm':''}">${list.map(i=>`<article class=item data-id="${i.id}"><img src="${i.cut||i.photo}"><b>${esc(i.name)}</b><span>${esc([i.brand,i.size].filter(Boolean).join(' · '))}${i.brand||i.size?' · ':''}${i.sub?t('sub.'+i.sub):i.kind?t('kind.'+i.kind):cl(i.cat)}</span></article>`).join('')||`<p class=mut>${t('empty')}</p>`}</div>`;
  const $=s=>el.querySelector(s),again=()=>redo(el);
  $('#add').onclick=()=>form(null,again);$('#addacc').onclick=()=>form(null,again,{acc:true});$('#pv').onclick=()=>G('privacy');
  el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;flt='all';draw(el)});
  el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{flt=b.dataset.f;draw(el)});
  el.querySelectorAll('.item').forEach(a=>a.onclick=()=>form(state.items.find(i=>i.id===a.dataset.id),again));
  $('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({items:state.items.map(({tr,...i})=>i),log:state.log})],{type:'application/json'}));a.download='wardrobe.json';a.click();localStorage.lastBackup=Date.now();draw(el)};
  $('#imp').onchange=async e=>{try{const f0=e.target.files[0];if(f0.size>150e6)throw 0;const d=JSON.parse(await f0.text());for(const i of(Array.isArray(d)?d:d.items||[]).slice(0,2000)){const c=cleanItem(i);if(c)await db.put(c)}for(const l of(d.log||[]).slice(0,10000)){const c=cleanLog(l);if(c)await db.putLog(c)}again()}catch{alert(t('badfile'))}};
  $('#demo')?.addEventListener('click',async()=>{for(const [name,k,c] of DEMO){const a=k[0]==='@',kd=a?null:KINDS[k],cv=await cutout(swatch(c));await db.put({id:db.uid(),name,cat:a?'acc':kd.cat,kind:a?undefined:k,sub:a?k.slice(1):undefined,warmth:a?2:kd.w,styles:a?['casual','work']:kd.st,looks:[],rain:a?false:kd.rain,cut:cv.toDataURL(),color:dominant(cv)})}again()});
}
function form(it,done,o={}){
  const n=!it,acc=!!o.acc||it?.cat==='acc';
  it=it||{name:'',cat:acc?'acc':'top',kind:acc?undefined:'tshirt',warmth:acc?2:1,styles:acc?['casual','work']:['casual','sport'],looks:[],rain:false};
  const dlg=document.createElement('dialog'),kopt=Object.entries(GROUPS).map(([g,ks])=>`<optgroup label="${cl(g)}">${ks.map(k=>`<option value=${k} ${(it.kind||'tshirt')===k?'selected':''}>${t('kind.'+k)}</option>`).join('')}</optgroup>`).join('');
  const pic=(nm,cam,lab)=>`<label>${t(lab)}<input type=file name=${nm} accept="image/*"></label><button type=button class=btn id=${cam}>${t('cam')}</button><div id=${cam}h class=edhost></div>`;
  dlg.innerHTML=`<form class=f><h3 style="margin:0">${t(n?'additem':'edititem')} · ${t(acc?'tab.a':'tab.c')}</h3>
  ${pic('photo','cf','photo')}${acc?'':pic('photob','cb','photob')}
  <div class=row><label style="flex:1">${t('brush')}<input type=range name=br min=6 max=60 value=22></label><button type=button class=btn id=sg>${t('straight')}</button><button type=button class=btn id=rs>${t('reset')}</button></div><p class=mut style="font-size:12px">${t('erasehelp')}</p>
  <label>${t('name')}<input name=name required value="${esc(it.name)}"></label>
  <div class=row><label style="flex:1">${t('brand')}<input name=brand value="${esc(it.brand||'')}"></label><label style="width:90px">${t('size')}<input name=size list=szl value="${esc(it.size||'')}"></label><label style="width:110px">${t('len')}<input name=len type=number step=.5 min=1 max=250 value="${it.len||''}"></label></div>
  <datalist id=szl>${['XS','S','M','L','XL','XXL'].map(x=>`<option value=${x}>`).join('')}</datalist>
  ${acc?`<label>${t('sub')}<select name=sub>${SUBS.map(k=>`<option value=${k} ${it.sub===k?'selected':''}>${t('sub.'+k)}</option>`).join('')}</select></label>`
  :`<label>${t('kind')}<select name=kind>${kopt}</select></label><label>${t('warmth')} <output>${it.warmth}</output>/5<input type=range name=warmth min=1 max=5 value=${it.warmth}></label><p class=mut style="font-size:12px;margin-top:-6px">${t('warmthhelp')}</p>`}
  <div class=chips>${STY.map(k=>`<label class=chk><input type=checkbox name=st value=${k} ${it.styles.includes(k)?'checked':''}>${t('sty.'+k)}</label>`).join('')}</div>
  <label>${t('looks')}</label><div class=chips>${Object.keys(LOOKS).map(k=>`<label class=chk><input type=checkbox name=lk value=${k} ${(it.looks||[]).includes(k)?'checked':''}>${t('look.'+k)}</label>`).join('')}</div>
  ${acc?'':`<label class=chk><input type=checkbox name=rain ${it.rain?'checked':''}>${t('rain')}</label>`}
  <label class=chk><input type=checkbox name=dirty ${it.dirty?'checked':''}>${t('laundry')}</label><p class=mut id=fm></p>
  <div class=row><button class="btn pri">${t('save')}</button>${n?`<button class=btn name=next value=1>${t('saveadd')}</button>`:''}<button type=button class=btn id=x>${t('cancel')}</button>${n?'':`<button type=button class="btn danger" id=d>${t('delete')}</button>`}</div></form>`;
  document.body.append(dlg);dlg.showModal();
  const f=dlg.querySelector('form'),E=nm=>f.elements.namedItem(nm),q=s=>f.querySelector(s),close=()=>{dlg.close();dlg.remove()};
  let ed=null,edB=null;const mk=async(s,h)=>eraser(q(h),s);
  const load=async(file,back)=>{q(back?'#cbh':'#cfh').textContent=t('processing');const c=await standardize(file,{straight:!acc});if(back)edB=await mk(c,'#cbh');else ed=await mk(c,'#cfh')};
  const shoot=async back=>{try{await load(await capture(),back)}catch(e){if(e.message!=='cancel')q('#fm').textContent=t('camfail')}};
  if(it.cut)mk(it.cut,'#cfh').then(x=>ed=x);if(it.cutB&&!acc)mk(it.cutB,'#cbh').then(x=>edB=x);if(o.file)load(o.file,false);
  E('photo').onchange=()=>E('photo').files[0]&&load(E('photo').files[0],false);q('#cf').onclick=()=>shoot(false);
  if(!acc){E('photob').onchange=()=>E('photob').files[0]&&load(E('photob').files[0],true);q('#cb').onclick=()=>shoot(true)}
  E('br').oninput=()=>{ed&&ed.size(E('br').value);edB&&edB.size(E('br').value)};
  q('#rs').onclick=()=>{ed&&ed.reset();edB&&edB.reset()};q('#sg').onclick=()=>{ed&&ed.fix(straighten);edB&&edB.fix(straighten)};
  const ph=()=>{const kd=E('kind')?KINDS[E('kind').value]:null;E('len').placeholder=lenCm({cat:acc?'acc':kd.cat,kind:E('kind')?.value,sub:E('sub')?.value,size:E('size').value})};
  E('size').oninput=ph;(E('kind')||E('sub')).addEventListener('change',ph);ph();
  if(!acc)E('kind').addEventListener('change',()=>{const k=KINDS[E('kind').value];E('warmth').value=k.w;q('output').textContent=k.w;E('rain').checked=k.rain;f.querySelectorAll('[name=st]').forEach(x=>x.checked=k.st.includes(x.value))});
  if(!acc)E('warmth').oninput=()=>q('output').textContent=E('warmth').value;
  dlg.querySelector('#x').onclick=close;
  dlg.querySelector('#d')?.addEventListener('click',async()=>{if(confirm(t('confirmdel'))){await db.del(it.id);close();done()}});
  f.onsubmit=async e=>{e.preventDefault();const next=e.submitter&&e.submitter.name==='next';
    if(!ed){q('#fm').textContent=t('needphoto');return}
    f.querySelectorAll('button').forEach(b=>b.disabled=true);
    const cut=ed.get(),color=dominant(await toCanvas(cut));let cutB=it.cutB,colorB=it.colorB;if(edB){cutB=edB.get();colorB=dominant(await toCanvas(cutB))}
    const {tr:_t,...base}=it,kd=acc?null:KINDS[E('kind').value];
    await db.put({...base,id:it.id||db.uid(),name:E('name').value.trim(),brand:E('brand').value.trim(),size:E('size').value.trim(),len:E('len').value?+E('len').value:undefined,
      cat:acc?'acc':kd.cat,kind:acc?undefined:E('kind').value,sub:acc?E('sub').value:undefined,warmth:acc?2:+E('warmth').value,
      styles:[...f.querySelectorAll('[name=st]:checked')].map(x=>x.value),looks:[...f.querySelectorAll('[name=lk]:checked')].map(x=>x.value),rain:acc?false:E('rain').checked,dirty:E('dirty').checked,cut,color,cutB,colorB});
    close();await done();if(next)form(null,done,{acc})};
}
