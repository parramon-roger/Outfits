import {t,setLang,lang} from './i18n.js';
import {reload} from './state.js';
const views={today:()=>import('./views/today.js'),wardrobe:()=>import('./views/wardrobe.js'),studio:()=>import('./views/studio.js'),outfit:()=>import('./views/outfit.js'),check:()=>import('./views/check.js'),diary:()=>import('./views/diary.js')};
const el=document.getElementById('view');let cleanup;
export async function go(name){
  if(!views[name])name='today';
  cleanup?.();cleanup=null;
  document.querySelectorAll('#nav [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===name));
  el.innerHTML='';location.hash=name;
  cleanup=await (await views[name]()).mount(el,{go});
}
await reload();
const lb=document.getElementById('lang');
if(localStorage.theme)document.documentElement.dataset.theme=localStorage.theme;
document.getElementById('theme').onclick=()=>{const d=document.documentElement,c=d.dataset.theme||(matchMedia('(prefers-color-scheme:light)').matches?'light':'dark'),n=c==='light'?'dark':'light';d.dataset.theme=n;localStorage.theme=n};
document.getElementById('nav').addEventListener('click',e=>{const v=e.target.closest('[data-v]')?.dataset.v;if(v)go(v)});
go(location.hash.slice(1)||'today');
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
const labels=()=>{document.querySelectorAll('#nav [data-v]').forEach(b=>b.textContent=t('nav.'+b.dataset.v));lb.textContent=lang()==='ca'?'EN':'CA';document.documentElement.lang=lang()};
lb.onclick=()=>{setLang(lang()==='ca'?'en':'ca');labels();go(location.hash.slice(1)||'today')};
labels();
