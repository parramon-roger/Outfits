// Advanced tools for photos that still have a background: automatic removal and an eraser. Resolves with the new canvas, or null if cancelled.
import {straighten,peel,cutout,removeBg} from './image.js';
import {t} from './i18n.js';
import {modal,toast} from './ui.js';
export const photoTools=photo=>new Promise(res=>{
  const d=modal(`<div class=sheet><header class=sh><h2 id=th tabindex=-1 autofocus>${t('tools')}</h2></header><div class=sbody><canvas class=erase></canvas>
  <p class=mut>${t('erasehelp')}</p><label>${t('brush')}<input type=range id=br min=6 max=60 value=22></label>
  <div class=row><button class=btn id=mf>${t('mflat')}</button><button class=btn id=sg>${t('straight')}</button><button class=btn id=rs>${t('reset')}</button></div>
  <button class=btn id=ma>${t('mai')}</button><p class=mut>${t('aihelp')}</p></div>
  <footer class=sf><button class=btn id=x>${t('cancel')}</button><button class="btn pri" id=ok>${t('done')}</button></footer></div>`,'full');
  d.setAttribute('aria-labelledby','th');
  const q=s=>d.querySelector(s),c=q('canvas'),x=c.getContext('2d',{willReadFrequently:true});let on=false,out=null;
  const show=s=>{c.width=s.width;c.height=s.height;x.drawImage(s,0,0)},copy=()=>{const o=document.createElement('canvas');o.width=c.width;o.height=c.height;o.getContext('2d').drawImage(c,0,0);return o};show(photo);
  const at=e=>{const b=c.getBoundingClientRect(),k=c.width/b.width;x.save();x.globalCompositeOperation='destination-out';x.beginPath();x.arc((e.clientX-b.left)*k,(e.clientY-b.top)*k,q('#br').value*k,0,7);x.fill();x.restore()};
  c.onpointerdown=e=>{on=true;c.setPointerCapture(e.pointerId);at(e)};c.onpointermove=e=>on&&at(e);c.onpointerup=c.onpointercancel=()=>on=false;
  q('#rs').onclick=()=>show(photo);q('#sg').onclick=()=>show(straighten(copy()));
  q('#mf').onclick=()=>{const r=peel(photo);show(r.ok?r.canvas:cutout(photo))};
  q('#ma').onclick=async()=>{const bs=d.querySelectorAll('button'),b=q('#ma');bs.forEach(b=>b.disabled=true);b.textContent=t('processing');
    try{show(await removeBg(photo))}catch(e){console.warn('background removal failed',e);toast(t('aifail'))}
    bs.forEach(b=>b.disabled=false);b.textContent=t('mai')};
  q('#x').onclick=()=>d.close();q('#ok').onclick=()=>{out=copy();d.close()};
  d.addEventListener('close',()=>res(out))});
