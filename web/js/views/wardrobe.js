import {state,reload,putItem,dropItem,move,lastWorn} from '../state.js';
import * as db from '../store.js';
import {complete} from '../image.js';
import {cleanItem,cleanLog} from '../validate.js';
import {KINDS,PLACES,UPPER,layerOf,nameOf,defaults} from '../kinds.js';
import {form} from './form.js';
import {bulk} from './bulk.js';
import {t} from '../i18n.js';
import {esc,thumb,toast,undoable,modal,options,glide,anim} from '../ui.js';
const CHIPS=['all',...UPPER,'bottom','shoes','acc'],SORTS=['type','recent','name','idle'];
const TABS=['all',...PLACES],tabName=p=>p==='all'?t('all'):t('place.'+p);
let place='all',flt='all',query='',sort='type',sel=null;
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function mount(el,{go}){
  let alive=true;const $=s=>el.querySelector(s);
  el.innerHTML=`<header class=wh><div><h1>${t('nav.wardrobe')}</h1><p class=mut id=sum></p></div><div class=wtools><button class=btn id=pick>${t('select')}</button><button class="btn ic" id=menu aria-label="${t('menu')}">⋯</button></div></header>
  <div class=seg role=group aria-label="${t('place')}">${TABS.map(p=>`<button data-place=${p}></button>`).join('')}</div>
  <div class=find><input type=search id=q placeholder="${t('search')}" aria-label="${t('search')}" value="${esc(query)}"><select id=so aria-label="${t('sort')}">${options(SORTS,sort,k=>t('sort.'+k))}</select></div>
  <div class="chips scroll">${CHIPS.map(k=>`<button class=chip data-f=${k}>${k==='all'?t('all'):UPPER.includes(k)?t('lay.'+k):t('cat.'+k)}</button>`).join('')}</div>
  <div id=wash></div><div class=grid id=grid></div><button class=fab id=add aria-label="${t('additem')}">+</button><div class=selbar id=selbar hidden></div>`;
  const list=()=>{const n=norm(query),last=lastWorn(),ord=Object.keys(KINDS),cat=i=>CHIPS.indexOf(layerOf(i))*100+ord.indexOf(i.kind);
    const by={type:(a,b)=>cat(a)-cat(b)||nameOf(a).localeCompare(nameOf(b)),recent:(a,b)=>(b.added||0)-(a.added||0),name:(a,b)=>nameOf(a).localeCompare(nameOf(b)),idle:(a,b)=>(last[a.id]||'').localeCompare(last[b.id]||'')}[sort];
    return state.items.filter(i=>(place==='all'||i.place===place)&&(flt==='all'||layerOf(i)===flt)&&(!n||norm([nameOf(i),i.brand,i.size,i.kind?t('kind.'+i.kind):i.sub?t('sub.'+i.sub):''].join(' ')).includes(n))).sort(by)};
  const card=i=>{const on=sel?.has(i.id),sub=[i.brand,i.size,i.sub?t('sub.'+i.sub):i.kind?t('kind.'+i.kind):t('cat.'+i.cat)].filter(Boolean).join(' · ');
    return`<article class="item${on?' on':''}" data-id="${i.id}"><button class=open${sel?` aria-pressed=${!!on}`:''}>${thumb(i)}<b>${esc(nameOf(i))}</b><span>${esc(sub)}</span>${i.view?`<em class=warn>${t('fixphoto')}</em>`:i.m?.opaque?`<em class=warn>${t('hasbg')}</em>`:''}</button>
    ${sel?'':`<div class=mv style="--p:${PLACES.indexOf(i.place)}">${PLACES.map(p=>`<button data-to=${p} aria-pressed=${p===i.place} aria-label="${esc(t('moveto',{a:nameOf(i),b:t('place.'+p)}))}">${t('place.'+p)}</button>`).join('')}</div>`}</article>`};
  const heads=()=>{const n=state.items.length,days=localStorage.lastBackup?Math.floor((Date.now()-localStorage.lastBackup)/864e5):null;
    $('#sum').innerHTML=`${n} ${t('items')} · ${t('local')}${n&&(days===null||days>=30)?` · <b class=ac>${t('nobackup')}</b>`:''}`;
    el.querySelectorAll('[data-place]').forEach(b=>{const p=b.dataset.place;b.innerHTML=`<span>${tabName(p)}</span><i>${p==='all'?n:state.items.filter(i=>i.place===p).length}</i>`;b.setAttribute('aria-pressed',p===place)});glide($('.seg'),'[aria-pressed=true]')};
  const draw=()=>{if(!alive)return;const l=list(),n=state.items.length;heads();
    el.querySelectorAll('[data-f]').forEach(b=>{b.classList.toggle('on',b.dataset.f===flt);b.setAttribute('aria-pressed',b.dataset.f===flt)});
    $('#pick').textContent=t(sel?'cancel':'select');$('#pick').hidden=!n;$('#add').hidden=!!sel;
    $('#wash').innerHTML=place==='laundry'&&state.items.some(i=>i.place==='laundry')?`<button class="btn pri" id=wb>${t('wash')}</button>`:'';
    if($('#wb'))$('#wb').onclick=async()=>{const m=await move(state.items.filter(i=>i.place==='laundry').map(i=>i.id),'closet');draw();undoable(t('washed',{n:m.n}),undo(m))};
    $('#grid').innerHTML=l.map(card).join('')||`<div class=empty><p>${t(!n?'empty.all':query||flt!=='all'?'empty.find':'empty.'+place)}</p>${n?'':`<button class="btn pri" data-a=add>${t('additem')}</button><button class=btn data-a=demo>${t('demo')}</button>`}</div>`;
    const bar=$('#selbar');bar.hidden=!sel;document.body.classList.toggle('selecting',!!sel);
    if(sel)bar.innerHTML=`<span>${t('selected',{n:sel.size})}</span><div class=row>${PLACES.filter(p=>p!==place).map(p=>`<button class=btn data-all=${p}${sel.size?'':' disabled'}>${t('place.'+p)}</button>`).join('')}<button class="btn danger" data-del${sel.size?'':' disabled'}>${t('delete')}</button></div>`};
  const undo=m=>async()=>{await m.undo();draw()};
  const open=(it,o)=>form(it,draw,o);
  el.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>{const d=Math.sign(TABS.indexOf(b.dataset.place)-TABS.indexOf(place));place=b.dataset.place;if(sel)sel.clear();draw();if(d)anim($('#grid'),[{opacity:0,transform:`translateX(${d*36}px)`},{opacity:1,transform:'none'}],280)});
  el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{flt=b.dataset.f;draw()});
  $('#q').oninput=e=>{query=e.target.value.trim();draw()};$('#so').onchange=e=>{sort=e.target.value;draw()};
  $('#pick').onclick=()=>{sel=sel?null:new Set();draw()};
  $('#grid').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.a)return b.dataset.a==='add'?add():demo();
    const i=state.items.find(x=>x.id===b.closest('.item').dataset.id);
    if(b.dataset.to){const to=b.dataset.to,c=b.closest('.item');if(to===i.place)return;const m=await move([i.id],to);
      // Under "All" the card stays and its marker slides; in one place's tab the card leaves.
      if(place==='all'){c.querySelector('.mv').style.setProperty('--p',PLACES.indexOf(to));c.querySelectorAll('[data-to]').forEach(x=>x.setAttribute('aria-pressed',x===b));heads()}
      else{await anim(c,[{opacity:1,transform:'none'},{opacity:0,transform:'scale(.92)'}],180)?.finished;draw()}
      return undoable(t('moved',{a:nameOf(i),b:t('place.'+b.dataset.to)}),undo(m))}
    if(sel){sel.has(i.id)?sel.delete(i.id):sel.add(i.id);return draw()}
    open(i)};
  $('#selbar').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const ids=[...sel];sel=null;
    if(b.dataset.all){const m=await move(ids,b.dataset.all);draw();undoable(t('movedn',{n:m.n,b:t('place.'+b.dataset.all)}),undo(m))}
    else{const old=state.items.filter(i=>ids.includes(i.id));for(const i of old)await dropItem(i.id);draw();undoable(t('deletedn',{n:old.length}),async()=>{for(const i of old)await putItem(i);draw()})}};
  const add=()=>{const d=modal(`<div class=menu><button data-a=p>${t('newp')}</button><button data-a=a>${t('newa')}</button><label class=mi>${t('bulk')}<input type=file id=many accept="image/*" multiple class=vh></label><p class=mut>${t('bulkhelp')}</p></div>`,'pop',true);d.setAttribute('aria-label',t('additem'));
    d.querySelector('[data-a=p]').onclick=()=>{d.close();open(null)};d.querySelector('[data-a=a]').onclick=()=>{d.close();open(null,{acc:true})};
    d.querySelector('#many').onchange=e=>{const f=[...e.target.files];d.close();if(f.length)bulk(f,draw)}};
  $('#add').onclick=add;
  $('#menu').onclick=()=>{const d=modal(`<div class=menu><button data-a=exp>${t('export')}</button><label class=mi>${t('import')}<input type=file id=imp accept="application/json,.json" class=vh></label><button data-a=pv>${t('privacy')}</button></div>`,'pop',true);d.setAttribute('aria-label',t('menu'));
    d.querySelector('[data-a=exp]').onclick=()=>{d.close();save()};d.querySelector('[data-a=pv]').onclick=()=>{d.close();go('privacy')};
    d.querySelector('#imp').onchange=e=>{const f=e.target.files[0];d.close();if(f)load(f)}};
  // The file is assembled from one part per piece, so the whole wardrobe is never held as a single string.
  const save=async()=>{const parts=['{"version":4,"items":['];for(const [n,i] of state.items.entries()){const {thumb:_t,m:_m,color:_c,colorB:_b,...r}=i;parts.push((n?',':'')+JSON.stringify(await db.inline(r)))}
    parts.push(`],"log":${JSON.stringify(state.log)}}`);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts,{type:'application/json'}));a.download='wardrobe.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);localStorage.lastBackup=Date.now();draw()};
  const load=async f=>{let d;try{if(f.size>4e8)throw 0;d=JSON.parse(await f.text())}catch{return toast(t('badfile'))}
    const raw=(Array.isArray(d)?d:Array.isArray(d?.items)?d.items:[]).slice(0,2000),logs=Array.isArray(d?.log)?d.log.slice(0,10000):[];let ok=0;if(!raw.length&&!logs.length)return toast(t('badfile'));
    try{for(const [n,r] of raw.entries()){toast(t('importing',{a:n+1,b:raw.length}),'',null,true);const c=cleanItem(r),i=c&&await complete(c);if(i?.thumb){await db.put(i);ok++}}
      for(const l of logs){const c=cleanLog(l);if(c)await db.putLog(c)}}catch(e){console.warn('import failed',e);await reload();draw();return toast(t('savefail'))}
    await reload();draw();toast(t('imported',{a:ok,b:raw.length}))};
  const demo=async()=>{let n=0;for(const d of await(await fetch('demo/demo.json')).json()){const get=async u=>(await fetch('demo/'+u)).blob(),kd=KINDS[d.kind],b={cat:kd.cat,kind:d.kind},x=defaults(b);
      await putItem({id:db.uid(),added:Date.now()+n++,place:'closet',...b,name:d.name,brand:d.brand||'',size:'',warmth:d.warmth||x.w,formality:x.f,rain:x.rain,occ:x.occ,looks:x.looks,cut:await get(d.front),cutB:d.back?await get(d.back):undefined})}
    draw()};
  draw();
  if(state.share){const file=state.share;state.share=null;open(null,{file})}
  return()=>{alive=false;sel=null;document.body.classList.remove('selecting')};
}
