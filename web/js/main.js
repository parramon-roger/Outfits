import * as cr from './crypto.js';
import {t,setLang,lang} from './i18n.js';
import {reload,state} from './state.js';
import {toast,glide} from './ui.js';
const views={today:()=>import('./views/today.js'),wardrobe:()=>import('./views/wardrobe.js'),studio:()=>import('./views/studio.js'),outfit:()=>import('./views/outfit.js'),check:()=>import('./views/check.js'),privacy:()=>import('./views/privacy.js'),diary:()=>import('./views/diary.js')};
const $=id=>document.getElementById(id),root=document.documentElement,el=$('view');let cleanup,now,turn=0;
export async function go(name){
  if(!views[name])name='today';
  const mine=++turn;cleanup?.();cleanup=null;now=name;
  document.querySelectorAll('#nav [data-v]').forEach(b=>{if(b.dataset.v===name)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});glide($('nav'),'[aria-current]');
  if(location.hash!=='#'+name)location.hash=name;
  const view=await views[name]();if(mine!==turn)return; // another tab was chosen while this one was loading
  el.innerHTML='';el.classList.remove('enter');void el.offsetWidth;el.classList.add('enter');scrollTo(0,0);cleanup=view.mount(el,{go});
}
const page=()=>location.hash.slice(1)||'today';
const paint=()=>{document.querySelectorAll('#nav [data-v]').forEach(b=>b.textContent=t('nav.'+b.dataset.v));$('lang').textContent=lang()==='ca'?'EN':'CA';$('lang').setAttribute('aria-label',t('lang'));$('theme').setAttribute('aria-label',t('theme'));root.lang=lang();glide($('nav'),'[aria-current]')};
const dark=()=>(root.dataset.theme||(matchMedia('(prefers-color-scheme:light)').matches?'light':'dark'))==='dark';
const bar=()=>document.querySelector('meta[name=theme-color]').content=dark()?'#0a0a0a':'#e9e7e2';
if(localStorage.theme)root.dataset.theme=localStorage.theme;
bar();paint();
$('theme').onclick=()=>{localStorage.theme=root.dataset.theme=dark()?'light':'dark';bar()};
if(cr.enabled()){document.body.classList.add('locked');
  await new Promise(res=>{el.innerHTML=`<form class=lock><h1>${t('lock.title')}</h1><input type=password id=pin autocomplete=current-password aria-label="${t('lock.title')}"><button class="btn pri" id=ok>${t('lock.go')}</button><p class=mut id=err role=alert></p></form>`;
    el.querySelector('form').onsubmit=async e=>{e.preventDefault();$('ok').disabled=true;if(await cr.unlock($('pin').value))res();else{$('err').textContent=t('badpin');$('ok').disabled=false}};$('pin').focus()});
  document.body.classList.remove('locked');el.innerHTML=''}
await reload((a,b)=>el.innerHTML=`<p class=mut role=status>${t('upgrading',{a,b})}</p>`);
$('nav').addEventListener('click',e=>{const v=e.target.closest('[data-v]')?.dataset.v;if(v)go(v)});
$('lang').onclick=()=>{setLang(lang()==='ca'?'en':'ca');paint();go(page())};
addEventListener('hashchange',()=>{if(page()!==now)go(page())}); // back button
if(new URLSearchParams(location.search).has('shared')){try{const c=await caches.open('share'),r=await c.match('shared-image');if(r){const b=await r.blob();state.share=new File([b],'shared',{type:b.type});await c.delete('shared-image')}}catch(e){console.warn('shared image lost',e)}history.replaceState(null,'',location.pathname+'#wardrobe')}
navigator.storage?.persist?.();
if(!location.hash)history.replaceState(null,'','#today');
go(page());
// A new version waits until the user accepts it (or closes the app), so the page never mixes files of two versions.
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(reg=>{
  let asked=false;const offer=()=>{if(reg.waiting&&navigator.serviceWorker.controller)toast(t('update'),t('updatenow'),()=>{asked=true;reg.waiting.postMessage('activate')},true)};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(asked)location.reload()});
  reg.addEventListener('updatefound',()=>reg.installing.addEventListener('statechange',offer));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().then(offer,()=>{})});offer()}).catch(e=>console.warn('offline mode unavailable',e));
