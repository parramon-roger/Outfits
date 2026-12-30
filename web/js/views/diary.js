import {state,reloadLog,today} from '../state.js';
import * as db from '../store.js';
import {board} from '../board.js';
import {t,lang} from '../i18n.js';
import {nameOf,relayer} from '../kinds.js';
import {esc,thumb,undoable} from '../ui.js';
let ym=new Date(),sel=today();
const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const setOf=(e,m)=>Object.fromEntries(Object.entries(relayer(e.ids,m)).map(([k,id])=>[k,m[id]]).filter(([,v])=>v));
export function mount(el,{go}){
  const draw=()=>{
    const m=Object.fromEntries(state.items.map(i=>[i.id,i])),by={},lc=lang();for(const e of state.log)(by[e.date]=by[e.date]||[]).push(e);
    const y=ym.getFullYear(),mo=ym.getMonth(),pad=(new Date(y,mo,1).getDay()+6)%7,n=new Date(y,mo+1,0).getDate();
    const wd=[...Array(7)].map((_,i)=>new Intl.DateTimeFormat(lc,{weekday:'narrow'}).format(new Date(2024,0,1+i)));
    const cells=[...Array(n)].map((_,i)=>{const d=`${y}-${String(mo+1).padStart(2,'0')}-${String(i+1).padStart(2,'0')}`,es=by[d]||[],s=es[0]&&setOf(es[0],m),p=s&&(s.outer||s.mid||s.top||s.bottom),r=es.length>1?'×'+es.length:es[0]?.rating?es[0].rating+'★':'';
      return`<button class="cal ${sel===d?'on':''}" data-d=${d}><b>${i+1}</b>${p?thumb(p):''}${r?`<em>${r}</em>`:''}</button>`}).join('');
    const cnt={},last={};for(const e of state.log)for(const id of Object.values(e.ids)){cnt[id]=(cnt[id]||0)+1;if(!(last[id]>=e.date))last[id]=e.date}
    const cut=iso(new Date(Date.now()-30*864e5)),worn=state.items.filter(i=>cnt[i.id]).sort((a,b)=>cnt[b.id]-cnt[a.id]).slice(0,6),idle=state.items.filter(i=>!(last[i.id]>=cut)).slice(0,10);
    const rated=state.log.filter(e=>e.rating),avg=rated.length?(rated.reduce((a,e)=>a+e.rating,0)/rated.length).toFixed(1):'–';
    const mini=(l,f)=>`<div class=mini>${l.map(i=>`<figure title="${esc(nameOf(i))}">${thumb(i)}${f(i)}</figure>`).join('')||'<span class=mut>–</span>'}</div>`;
    const day=[...(by[sel]||[])].sort((a,b)=>a.slot.localeCompare(b.slot));
    el.innerHTML=`<header><h1>${t('nav.diary')}</h1><p class=mut>${t('diary.sub')}</p></header>
    <div class=dg><div><div class=bar style="justify-content:space-between;align-items:center;margin-bottom:8px"><button class=btn data-m=-1 aria-label="${t('prev')}">‹</button><b class=month>${new Intl.DateTimeFormat(lc,{month:'long',year:'numeric'}).format(ym)}</b><button class=btn data-m=1 aria-label="${t('next')}">›</button></div>
    <div class=calg>${wd.map(x=>`<span class=mut style="text-align:center;font-size:11px">${x}</span>`).join('')}${'<i></i>'.repeat(pad)}${cells}</div></div>
    <div>${sel?(day.length?day.map(e=>`<div class=card style="margin-bottom:12px"><h3 style="margin-top:0">${t('slot.'+e.slot)}</h3><div class=rb>${board(setOf(e,m))}</div><p>${t('rate')} ${[1,2,3,4,5].map(k=>`<button class="star ${e.rating>=k?'on':''}" data-s=${k} data-id="${e.id}" aria-label="${k}/5" aria-pressed=${e.rating===k}>★</button>`).join('')}</p><div class=row><button class="btn pri" data-reuse="${e.id}">${t('reuse')}</button><button class=btn data-edit="${e.id}">${t('edit')}</button><button class="btn danger" data-del="${e.id}">${t('delete')}</button></div></div>`).join(''):`<p class=mut>${t('noday')}</p>`):''}</div></div>
    <h2>${t('stats')}</h2><div class=cards><div class=card><h3>${t('logged')}</h3><div class=big style="font-size:44px">${state.log.length}</div><p class=mut>${t('avg')}: ${avg}★</p></div>
    <div class=card><h3>${t('worn')}</h3>${mini(worn,i=>cnt[i.id]+'×')}</div><div class=card><h3>${t('idle')}</h3>${mini(idle,()=>'')}</div></div>`};
  el.onclick=async ev=>{const b=ev.target.closest('button');if(!b)return;const D=b.dataset;
    if(D.m){ym=new Date(ym.getFullYear(),ym.getMonth()+ +D.m,1);draw()}
    else if(D.d){sel=D.d;draw()}
    else if(D.s){const l=state.log.find(x=>x.id===D.id);await db.putLog({...l,rating:+D.s});await reloadLog();draw()}
    else if(D.del){const old=state.log.find(x=>x.id===D.del);await db.delLog(D.del);await reloadLog();draw();undoable(t('deleted'),async()=>{await db.putLog(old);await reloadLog();if(el.querySelector('.calg'))draw()})}
    else if(D.reuse||D.edit){const e=state.log.find(x=>x.id===(D.reuse||D.edit));state.outfit=relayer(e.ids,Object.fromEntries(state.items.map(i=>[i.id,i])));state.edit=D.edit||null;go('outfit')}};
  draw();
}
