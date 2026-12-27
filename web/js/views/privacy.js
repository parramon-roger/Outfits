import {state} from '../state.js';
import * as db from '../store.js';
import * as cr from '../crypto.js';
import {t} from '../i18n.js';
export function mount(el){
  const draw=()=>{const on=cr.enabled(),card=(h,b)=>`<div class=card style="margin-bottom:12px"><h3 style="margin-top:0">${t(h)}</h3>${b}</div>`;
    el.innerHTML=`<header><h1>${t('priv.title')}</h1></header>`+
    card('priv.h.local',`<p>${t('priv.local')}</p>`)+card('priv.h.out',`<p>${t('priv.out')}</p>`)+
    card('priv.lock',`<p>${t('priv.lockinfo')}</p><p class=mut>${t(on?'priv.state.on':'priv.state.off')}</p>`+(on
      ?`<div class=row><button class=btn id=ln>${t('priv.lockNow')}</button><button class="btn danger" id=off>${t('priv.off')}</button></div>`
      :`<div class=row><input type=password id=pw aria-label="${t('priv.pass')}" placeholder="${t('priv.pass')}" autocomplete=new-password><button class="btn pri" id=on>${t('priv.on')}</button></div>`)+`<p class=mut id=msg></p>`)+
    card('priv.h.share',`<p>${t('priv.share')}</p>`)+
    card('priv.h.wipe',`<p>${t('priv.wipeinfo')}</p><button class="btn danger" id=wipe>${t('priv.wipe')}</button>`);
    const $=s=>el.querySelector(s),rewrite=async()=>{for(const i of state.items)await db.put(i);for(const l of state.log)await db.putLog(l)};
    $('#on')&&($('#on').onclick=async()=>{const p=$('#pw').value;if(p.length<6){$('#msg').textContent=t('priv.short');return}$('#on').disabled=true;await cr.setup(p);await rewrite();draw()});
    $('#off')&&($('#off').onclick=async()=>{cr.clear();await rewrite();draw()});
    $('#ln')&&($('#ln').onclick=()=>location.reload());
    $('#wipe').onclick=async()=>{if(!confirm(t('priv.confirm')))return;localStorage.clear();(await caches.keys()).forEach(k=>caches.delete(k));
      for(const r of await navigator.serviceWorker.getRegistrations())await r.unregister();
      await new Promise(r=>{const q=indexedDB.deleteDatabase('outfits');q.onsuccess=q.onerror=q.onblocked=r});location.hash='';location.reload()};
  };draw();
}
