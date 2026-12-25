import * as cr from './crypto.js';
import {t,setLang,lang} from './i18n.js';
import {reload,state} from './state.js';
const views={today:()=>import('./views/today.js'),wardrobe:()=>import('./views/wardrobe.js'),studio:()=>import('./views/studio.js'),outfit:()=>import('./views/outfit.js'),check:()=>import('./views/check.js'),privacy:()=>import('./views/privacy.js'),diary:()=>import('./views/diary.js')};
const el=document.getElementById('view');let cleanup;
export async function go(name){
  if(!views[name])name='today';
  cleanup?.();cleanup=null;
  document.querySelectorAll('#nav [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===name));
  el.innerHTML='';location.hash=name;
  cleanup=await (await views[name]()).mount(el,{go});
}
if(cr.enabled()){const nav=document.getElementById('nav');nav.style.display='none';
  await new Promise(res=>{el.innerHTML=`<div class=lock><h1>${t('lock.title')}</h1><input type=password id=pin autocomplete=current-password><button class="btn pri" id=ok>${t('lock.go')}</button><p class=mut id=err></p></div>`;
    const q=s=>el.querySelector(s),try_=async()=>{q('#ok').disabled=true;if(await cr.unlock(q('#pin').value))res();else{q('#err').textContent=t('badpin');q('#ok').disabled=false}};
    q('#ok').onclick=try_;q('#pin').onkeydown=e=>{if(e.key==='Enter')try_()};q('#pin').focus()});
  nav.style.display='';el.innerHTML=''}
await reload();
const lb=document.getElementById('lang');
if(localStorage.theme)document.documentElement.dataset.theme=localStorage.theme;
document.getElementById('theme').onclick=()=>{const d=document.documentElement,c=d.dataset.theme||(matchMedia('(prefers-color-scheme:light)').matches?'light':'dark'),n=c==='light'?'dark':'light';d.dataset.theme=n;localStorage.theme=n};
document.getElementById('nav').addEventListener('click',e=>{const v=e.target.closest('[data-v]')?.dataset.v;if(v)go(v)});
if(new URLSearchParams(location.search).has('shared')){try{const c=await caches.open('share'),r=await c.match('shared-image');if(r){state.share=new File([await r.blob()],'shared.jpg',{type:'image/jpeg'});await c.delete('shared-image')}}catch{}history.replaceState(null,'',location.pathname+'#wardrobe')}
navigator.storage&&navigator.storage.persist&&navigator.storage.persist();
go(location.hash.slice(1)||'today');
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
const labels=()=>{document.querySelectorAll('#nav [data-v]').forEach(b=>b.textContent=t('nav.'+b.dataset.v));lb.textContent=lang()==='ca'?'EN':'CA';document.documentElement.lang=lang()};
lb.onclick=()=>{setLang(lang()==='ca'?'en':'ca');labels();go(location.hash.slice(1)||'today')};
labels();
