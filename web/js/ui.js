import {t} from './i18n.js';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Blob -> object URL, one per picture while the app is open.
const urls=new WeakMap();
export const url=b=>{if(!(b instanceof Blob))return b||'';let u=urls.get(b);if(!u)urls.set(b,u=URL.createObjectURL(b));return u};
export const thumb=i=>`<img src="${url(i.thumb||i.cut)}" alt="" loading=lazy decoding=async>`;
// Short message at the bottom, optionally with one action (Undo, Update...). `hold` keeps it until it is used or replaced.
let timer;
export function toast(msg,action,fn,hold){
  const el=document.getElementById('toast');clearTimeout(timer);el.replaceChildren(Object.assign(document.createElement('span'),{textContent:msg}));
  const hide=()=>{clearTimeout(timer);el.classList.remove('on')};
  if(action){const b=Object.assign(document.createElement('button'),{textContent:action,className:'btn'});b.onclick=()=>{hide();fn()};el.append(b)}
  // A modal dialog hides the rest of the page: the message moves into it to stay visible and reachable.
  ([...document.querySelectorAll('dialog[open]')].pop()||document.body).append(el);el.classList.add('on');if(!hold)timer=setTimeout(hide,action?7000:3500)}
export const undoable=(msg,undo)=>toast(msg,t('undo'),undo);
// Modal dialog that removes itself however it is closed (button, Esc, Android back). `back` = a tap outside closes it.
export function modal(html,cls,back){
  const d=document.createElement('dialog');d.className=cls;d.innerHTML=html;document.body.append(d);
  d.addEventListener('close',()=>{const m=d.querySelector('#toast');if(m)document.body.append(m);d.remove()});
  if(back)d.addEventListener('click',e=>{if(e.target===d)d.close()});
  d.showModal();return d}
export const options=(ks,sel,label)=>ks.map(k=>`<option value="${k}"${k===sel?' selected':''}>${label(k)}</option>`).join('');
