import {state,reload} from '../state.js';
import * as db from '../store.js';
import {standardize,toCanvas,cutout,dominant} from '../image.js';
import {LOOKS,SUBS} from '../recommend.js';
import {eraser} from '../editor.js';
import {cleanItem,cleanLog} from '../validate.js';
import {KINDS,GROUPS} from '../kinds.js';
import {t} from '../i18n.js';
import {esc} from '../ui.js';
const KEYS=['top','bottom','outer','shoes','acc'],STY=['casual','work','sport','night'],cl=k=>t('cat.'+k);let flt='all',G;const DEFK={top:'tshirt',bottom:'jeans',outer:'jacket',shoes:'sneakers'};
const DEMO=[['T-shirt blanca','top',1,['casual','sport'],0,'#f1f1ee'],['Camisa negra','top',2,['work','night'],0,'#1c1c1c'],['Dessuadora grisa','top',3,['casual','sport'],0,'#8a8a8a'],['Texans blaus','bottom',3,['casual','night','work'],0,'#243556'],['Pantalons curts','bottom',1,['sport','casual'],0,'#202020'],['Txinos beix','bottom',2,['work','casual'],0,'#c8b79a'],['Impermeable','outer',3,['casual','sport'],1,'#d8402f'],['Abric de llana','outer',5,['work','night'],0,'#3b3b3b'],['Sabatilles blanques','shoes',2,['casual','night'],0,'#ececec'],['Sabates de trail','shoes',2,['sport'],1,'#3d4a3a'],['Bufanda grisa','acc',3,['casual','work'],0,'#777777','scarf'],['Rellotge negre','acc',1,['casual','work','night'],0,'#222222','watch']];
const swatch=c=>{const k=document.createElement('canvas');k.width=200;k.height=240;const x=k.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,200,240);x.fillStyle=c;x.fillRect(30,30,140,180);return k.toDataURL('image/jpeg',.9)};
export function mount(el,{go}){G=go;draw(el)}
function draw(el){
  const list=state.items.filter(i=>flt==='all'||i.cat===flt);
  el.innerHTML=`<header><h1>${t('nav.wardrobe')}</h1><p class=mut>${state.items.length} ${t('items')} · ${t('local')}</p></header>
  <div class=bar><button class="btn pri" id=add>+ ${t('additem')}</button><button class=btn id=pv>${t('privacy')}</button><button class=btn id=exp>${t('export')}</button><label class=btn style="cursor:pointer">${t('import')}<input type=file id=imp accept=application/json hidden></label>${state.items.length?'':`<button class=btn id=demo>${t('demo')}</button>`}</div>
  <div class=chips>${['all',...KEYS].map(k=>`<button class="chip ${flt===k?'on':''}" data-f=${k}>${k==='all'?t('all'):cl(k)}</button>`).join('')}</div>
  <div class=grid>${list.map(i=>`<article class=item data-id="${i.id}"><img src="${i.cut||i.photo}"><b>${esc(i.name)}</b><span>${i.sub?t('sub.'+i.sub):i.kind?t('kind.'+i.kind):cl(i.cat)}</span></article>`).join('')||`<p class=mut>${t('empty')}</p>`}</div>`;
  const $=s=>el.querySelector(s),redraw=async()=>{await reload();draw(el)};
  $('#add').onclick=()=>form(null,redraw);
  $('#pv').onclick=()=>G('privacy');
  el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{flt=b.dataset.f;draw(el)});
  el.querySelectorAll('.item').forEach(a=>a.onclick=()=>form(state.items.find(i=>i.id===a.dataset.id),redraw));
  $('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({items:state.items.map(({tr,...i})=>i),log:state.log})],{type:'application/json'}));a.download='wardrobe.json';a.click()};
  $('#imp').onchange=async e=>{try{const f0=e.target.files[0];if(f0.size>150e6)throw 0;const d=JSON.parse(await f0.text());for(const i of(Array.isArray(d)?d:d.items||[]).slice(0,2000)){const c=cleanItem(i);if(c)await db.put(c)}for(const l of(d.log||[]).slice(0,10000)){const c=cleanLog(l);if(c)await db.putLog(c)}redraw()}catch{alert(t('badfile'))}};
  $('#demo')?.addEventListener('click',async()=>{for(const [name,cat,warmth,styles,rain,c,sub] of DEMO){const cv=await cutout(swatch(c));await db.put({id:db.uid(),name,cat,sub,warmth,styles,looks:[],rain:!!rain,cut:cv.toDataURL(),color:dominant(cv)})}redraw()});
}
function form(it,done){
  const n=!it;it=it||{name:'',cat:'top',warmth:1,styles:['casual','sport'],looks:[],rain:false};
  const dlg=document.createElement('dialog');
  dlg.innerHTML=`<form class=f><h3 style="margin:0">${t(n?'additem':'edititem')}</h3><label>${t('photo')}<input type=file name=photo accept="image/*" ${n?'required':''}></label><div id=ed class=edhost></div><label>${t('photob')}<input type=file name=photob accept="image/*"></label><div id=edb class=edhost></div><div class=row><label style="flex:1">${t('brush')}<input type=range name=br min=6 max=60 value=22></label><button type=button class=btn id=rs>${t('reset')}</button></div><p class=mut style="font-size:12px">${t('erasehelp')}</p>
  <label>${t('name')}<input name=name required value="${esc(it.name)}"></label>
  <label class=chk><input type=checkbox name=isacc ${it.cat==='acc'?'checked':''}>${t('isacc')}</label>
  <label id=kindl ${it.cat==='acc'?'hidden':''}>${t('kind')}<select name=kind>${Object.entries(GROUPS).map(([g,ks])=>`<optgroup label="${cl(g)}">${ks.map(k=>`<option value=${k} ${(it.kind||DEFK[it.cat])===k?'selected':''}>${t('kind.'+k)}</option>`).join('')}</optgroup>`).join('')}</select></label>
  <label id=subl ${it.cat==='acc'?'':'hidden'}>${t('sub')}<select name=sub>${SUBS.map(k=>`<option value=${k} ${it.sub===k?'selected':''}>${t('sub.'+k)}</option>`).join('')}</select></label>
  <label>${t('warmth')} <output>${it.warmth}</output>/5<input type=range name=warmth min=1 max=5 value=${it.warmth}></label><p class=mut style="font-size:12px;margin-top:-6px">${t('warmthhelp')}</p>
  <div class=chips>${STY.map(k=>`<label class=chk><input type=checkbox name=st value=${k} ${it.styles.includes(k)?'checked':''}>${t('sty.'+k)}</label>`).join('')}</div>
  <label>${t('looks')}</label><div class=chips>${Object.keys(LOOKS).map(k=>`<label class=chk><input type=checkbox name=lk value=${k} ${(it.looks||[]).includes(k)?'checked':''}>${t('look.'+k)}</label>`).join('')}</div>
  <label class=chk><input type=checkbox name=rain ${it.rain?'checked':''}>${t('rain')}</label>
  <label class=chk><input type=checkbox name=dirty ${it.dirty?'checked':''}>${t('laundry')}</label>
  <div class=row><button class="btn pri">${t('save')}</button><button type=button class=btn id=x>${t('cancel')}</button>${n?'':`<button type=button class="btn danger" id=d>${t('delete')}</button>`}</div></form>`;
  document.body.append(dlg);dlg.showModal();
  const f=dlg.querySelector('form'),close=()=>{dlg.close();dlg.remove()};
  f.warmth.oninput=()=>f.querySelector('output').textContent=f.warmth.value;
  const sync=()=>{const a=f.isacc.checked;f.querySelector('#subl').hidden=!a;f.querySelector('#kindl').hidden=a};f.isacc.onchange=sync;
  f.kind.onchange=()=>{const k=KINDS[f.kind.value];f.warmth.value=k.w;f.querySelector('output').textContent=k.w;f.rain.checked=k.rain;f.querySelectorAll('[name=st]').forEach(x=>x.checked=k.st.includes(x.value))};
  let ed=null;const host=f.querySelector('#ed'),mk=async s=>{ed=await eraser(host,s)};if(it.cut)mk(it.cut);
  f.photo.onchange=async()=>{const fl=f.photo.files[0];if(!fl)return;host.textContent=t('processing');await mk(await standardize(fl))};
  let edB=null;const hostB=f.querySelector('#edb'),mkB=async s=>{edB=await eraser(hostB,s)};if(it.cutB)mkB(it.cutB);
  f.photob.onchange=async()=>{const fl=f.photob.files[0];if(!fl)return;hostB.textContent=t('processing');await mkB(await standardize(fl))};
  f.br.oninput=()=>{ed&&ed.size(f.br.value);edB&&edB.size(f.br.value)};f.querySelector('#rs').onclick=()=>{ed&&ed.reset();edB&&edB.reset()};
  dlg.querySelector('#x').onclick=close;
  dlg.querySelector('#d')?.addEventListener('click',async()=>{if(confirm(t('confirmdel'))){await db.del(it.id);close();done()}});
  f.onsubmit=async e=>{e.preventDefault();const file=f.photo.files[0];let{cut,color}=it;const sb=f.querySelector('.pri');sb.disabled=true;sb.textContent=t('processing');
    if(ed){cut=ed.get();color=dominant(await toCanvas(cut))}
    let cutB=it.cutB,colorB=it.colorB;if(edB){cutB=edB.get();colorB=dominant(await toCanvas(cutB))}
    const {tr:_t,...base}=it;await db.put({...base,id:it.id||db.uid(),name:f.name.value.trim(),cat:f.isacc.checked?'acc':KINDS[f.kind.value].cat,kind:f.isacc.checked?undefined:f.kind.value,sub:f.isacc.checked?f.sub.value:undefined,warmth:+f.warmth.value,
      styles:[...f.querySelectorAll('[name=st]:checked')].map(x=>x.value),looks:[...f.querySelectorAll('[name=lk]:checked')].map(x=>x.value),rain:f.rain.checked,dirty:f.dirty.checked,cut,color,cutB,colorB});
    close();done()};
}
