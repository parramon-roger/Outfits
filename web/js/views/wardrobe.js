import {state,reload} from '../state.js';
import * as db from '../store.js';
import {standardize,toCanvas,cutout,dominant} from '../image.js';
import {esc} from '../ui.js';
const CATS={top:'Tops',bottom:'Bottoms',outer:'Outerwear',shoes:'Shoes'},STY={casual:'Casual',work:'Work',sport:'Sport',night:'Night'};
let flt='all';
const DEMO=[['White tee','top',1,['casual','sport'],0,'#f1f1ee'],['Black shirt','top',2,['work','night'],0,'#1c1c1c'],['Grey hoodie','top',3,['casual','sport'],0,'#8a8a8a'],['Navy jeans','bottom',3,['casual','night','work'],0,'#243556'],['Black shorts','bottom',1,['sport','casual'],0,'#202020'],['Beige chinos','bottom',2,['work','casual'],0,'#c8b79a'],['Rain jacket','outer',3,['casual','sport'],1,'#d8402f'],['Wool coat','outer',5,['work','night'],0,'#3b3b3b'],['White sneakers','shoes',2,['casual','night'],0,'#ececec'],['Trail shoes','shoes',2,['sport'],1,'#3d4a3a']];
const swatch=c=>{const k=document.createElement('canvas');k.width=200;k.height=240;const x=k.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,200,240);x.fillStyle=c;x.fillRect(30,30,140,180);return k.toDataURL('image/jpeg',.9)};
export function mount(el){draw(el)}
function draw(el){
  const list=state.items.filter(i=>flt==='all'||i.cat===flt);
  el.innerHTML=`<header><h1>Wardrobe</h1><p class=mut>${state.items.length} items · stored on this device only</p></header>
  <div class=bar><button class="btn pri" id=add>+ Add item</button><button class=btn id=exp>Export</button><label class=btn style="cursor:pointer">Import<input type=file id=imp accept=application/json hidden></label>${state.items.length?'':'<button class=btn id=demo>Load demo items</button>'}</div>
  <div class=chips>${['all',...Object.keys(CATS)].map(k=>`<button class="chip ${flt===k?'on':''}" data-f=${k}>${CATS[k]||'All'}</button>`).join('')}</div>
  <div class=grid>${list.map(i=>`<article class=item data-id="${i.id}"><img src="${i.cut||i.photo}"><b>${esc(i.name)}</b><span>${i.cat} · warmth ${i.warmth}</span></article>`).join('')||'<p class=mut>Nothing here yet.</p>'}</div>`;
  const $=s=>el.querySelector(s),redraw=async()=>{await reload();draw(el)};
  $('#add').onclick=()=>form(null,redraw);
  el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{flt=b.dataset.f;draw(el)});
  el.querySelectorAll('.item').forEach(a=>a.onclick=()=>form(state.items.find(i=>i.id===a.dataset.id),redraw));
  $('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state.items)],{type:'application/json'}));a.download='wardrobe.json';a.click()};
  $('#imp').onchange=async e=>{try{for(const i of JSON.parse(await e.target.files[0].text()))await db.put(i);redraw()}catch{alert('Invalid backup file')}};
  $('#demo')?.addEventListener('click',async()=>{for(const [name,cat,warmth,styles,rain,c] of DEMO){const cv=await cutout(swatch(c));await db.put({id:db.uid(),name,cat,warmth,styles,rain:!!rain,cut:cv.toDataURL(),color:dominant(cv)})}redraw()});
}
function form(it,done){
  const n=!it;it=it||{name:'',cat:'top',warmth:2,styles:['casual'],rain:false};
  const dlg=document.createElement('dialog');
  dlg.innerHTML=`<form class=f><h3 style="margin:0">${n?'Add item':'Edit item'}</h3>${it.photo?`<img class=pv src="${it.cut||it.photo}">`:''}
  <label>Photo (background and hanger get removed)<input type=file name=photo accept="image/*" ${n?'required':''}></label>
  <label>Name<input name=name required value="${esc(it.name)}"></label>
  <label>Type<select name=cat>${Object.entries(CATS).map(([k,v])=>`<option value=${k} ${it.cat===k?'selected':''}>${v}</option>`).join('')}</select></label>
  <label>Warmth <output>${it.warmth}</output>/5<input type=range name=warmth min=1 max=5 value=${it.warmth}></label>
  <div class=chips>${Object.entries(STY).map(([k,v])=>`<label class=chk><input type=checkbox name=st value=${k} ${it.styles.includes(k)?'checked':''}>${v}</label>`).join('')}</div>
  <label class=chk><input type=checkbox name=rain ${it.rain?'checked':''}>Water-resistant</label>
  <label class=chk><input type=checkbox name=dirty ${it.dirty?'checked':''}>In the laundry (skipped in suggestions)</label>
  <div class=row><button class="btn pri">Save</button><button type=button class=btn id=x>Cancel</button>${n?'':'<button type=button class="btn danger" id=d>Delete</button>'}</div></form>`;
  document.body.append(dlg);dlg.showModal();
  const f=dlg.querySelector('form'),close=()=>{dlg.close();dlg.remove()};
  f.warmth.oninput=()=>f.querySelector('output').textContent=f.warmth.value;
  dlg.querySelector('#x').onclick=close;
  dlg.querySelector('#d')?.addEventListener('click',async()=>{if(confirm('Delete this item?')){await db.del(it.id);close();done()}});
  f.onsubmit=async e=>{e.preventDefault();const file=f.photo.files[0];let{cut,color}=it;const sb=f.querySelector('.pri');sb.disabled=true;sb.textContent='Processing…';
    if(file){cut=await standardize(file);color=dominant(await toCanvas(cut))}
    await db.put({...it,id:it.id||db.uid(),name:f.name.value.trim(),cat:f.cat.value,warmth:+f.warmth.value,styles:[...f.querySelectorAll('[name=st]:checked')].map(x=>x.value),rain:f.rain.checked,dirty:f.dirty.checked,cut,color});
    close();done()};
}
