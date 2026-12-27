// Add many cut-outs at once: files are paired by name (*_front / *_back, *_davant / *_darrere) and then only the type and brand are asked for.
import {putItem} from '../state.js';
import {uid} from '../store.js';
import {toCanvas,prepare} from '../image.js';
import {KINDS,ACCS,defaults} from '../kinds.js';
import {kindOptions} from './form.js';
import {t,both} from '../i18n.js';
import {esc,url,toast,modal,options} from '../ui.js';
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const SIDE=/^(.*?)[\s._-]*(davant|front|darrere|back)[\s._-]*(\(?\d*\)?)$/i;
// [{name}] -> [{base,front,back}] in the order given. A file with no suffix is a front; a second front or back with the same name starts another piece.
export function pairFiles(files){
  const out=[];for(const f of files){const m=f.name.replace(/\.[^.]+$/,'').match(SIDE),base=m?m[1]+m[3]:f.name.replace(/\.[^.]+$/,''),side=m&&/darrere|back/i.test(m[2])?'back':'front',key=plain(base)||base;
    const p=m&&out.find(x=>x.paired&&x.key===key&&!x[side]);if(p)p[side]=f;else out.push({key,base,paired:!!m,[side]:f})}
  return out.map(({base,front,back})=>({base,front,back}))}
// Type named in the file name, in either language: the longest match wins ("samarreta de tirants" before "samarreta").
export function guessKind(base){
  const s=` ${plain(base)} `;let best='',len=0;
  for(const [p,ks] of [['kind.',Object.keys(KINDS)],['sub.',Object.keys(ACCS)]])for(const k of ks)for(const l of [k,...both(p+k)]){const w=plain(l);if(k!=='other'&&w.length>len&&s.includes(` ${w} `)){best=k;len=w.length}}
  return best}
export async function bulk(files,done){
  const rows=pairFiles([...files]),orphans=rows.filter(r=>!r.front).length;for(const r of rows)if(!r.front){r.front=r.back;r.back=undefined}
  const dlg=modal(`<form class=sheet novalidate><header class=sh><h2 id=bt tabindex=-1 autofocus>${t('bulk')}</h2><button type=button class=ic id=x aria-label="${t('close')}">×</button></header>
  <div class=sbody><p class=mut id=st role=status></p>${orphans?`<p class=warnp>${t('orphans',{n:orphans})}</p>`:''}<div id=rows></div></div><footer class=sf><button class="btn pri" id=save disabled></button></footer></form>`,'full');
  dlg.setAttribute('aria-labelledby','bt');
  const q=s=>dlg.querySelector(s),list=q('#rows');let ready=false,open=true;dlg.addEventListener('close',()=>open=false);
  const prep=async f=>{try{return await prepare(await toCanvas(f,1400))}catch{return null}};
  const draw=()=>{list.innerHTML=rows.map((r,i)=>`<div class=brow data-i=${i}><div class=bpics>${[r.f,r.b].filter(Boolean).map(p=>`<img src="${url(p.thumb)}" alt="">`).join('')||'…'}</div>
    <div class=bf><span class="mut fn">${esc(r.base)}${r.f?.m.opaque?` · <b class=ac>${t('opaque')}</b>`:''}${r.bad?` · <b class=ac>${t('badphoto')}</b>`:''}</span>
    <select data-n=kind aria-label="${t('kind')}"><option value="">${t('choosekind')}</option>${kindOptions(r.kind)}<optgroup label="${t('cat.acc')}">${options(Object.keys(ACCS),r.kind,k=>t('sub.'+k))}</optgroup></select>
    <input data-n=brand maxlength=40 placeholder="${t('brand')}" aria-label="${t('brand')}" value="${esc(r.brand)}">
    <div class=row>${i&&!r.b&&!rows[i-1].b&&r.f&&rows[i-1].f&&ready?`<button type=button class="btn mini" data-up>${t('isback')}</button>`:''}<button type=button class="btn mini" data-rm>${t('remove')}</button></div></div></div>`).join('');count()};
  const good=()=>rows.filter(r=>r.f&&r.kind),count=()=>{q('#save').textContent=t('savepieces',{n:good().length});q('#save').disabled=!ready||!good().length;if(ready)q('#st').textContent=good().length<rows.length?t('lefttype',{n:rows.length-good().length}):''};
  rows.forEach(r=>{r.kind=guessKind(r.base);r.brand=''});draw();
  list.onchange=list.oninput=e=>{const r=rows[e.target.closest('[data-i]')?.dataset.i],n=e.target.dataset.n;if(r&&n){r[n]=e.target.value;count()}};
  list.onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.closest('[data-i]').dataset.i;if('up'in b.dataset)rows[i-1].b=rows[i].f;rows.splice(i,1);draw()};
  q('#x').onclick=()=>dlg.close();
  q('form').onsubmit=async e=>{e.preventDefault();if(q('#save').disabled)return;const todo=good(),t0=Date.now();q('#save').disabled=true;let n=0;
    try{for(const r of todo){const acc=!KINDS[r.kind],b=acc?{cat:'acc',sub:r.kind}:{cat:KINDS[r.kind].cat,kind:r.kind},d=defaults(b);
        await putItem({id:uid(),added:t0+n,place:'closet',...b,name:'',brand:r.brand.trim(),size:'',warmth:d.w,formality:d.f,rain:d.rain,occ:d.occ,looks:d.looks,cut:r.f.cut,thumb:r.f.thumb,m:r.f.m,color:r.f.color,cutB:acc?undefined:r.b?.cut,colorB:acc?undefined:r.b?.color});
        rows.splice(rows.indexOf(r),1);q('#st').textContent=t('saving',{a:++n,b:todo.length})}
      done();toast(t('savedn',{n}));if(rows.length)draw();else dlg.close()}
    catch(err){console.warn('save failed',err);done();draw();toast(t('savefail'))}};
  // One picture at a time: decoding dozens in parallel would exhaust a phone's memory.
  let n=0;for(const r of [...rows]){if(!open)return;q('#st').textContent=t('reading',{a:++n,b:rows.length});r.f=await prep(r.front);if(r.back)r.b=await prep(r.back);r.bad=!r.f;r.front=r.back=undefined;const el=list.querySelector(`[data-i="${rows.indexOf(r)}"] .bpics`);if(el)el.innerHTML=[r.f,r.b].filter(Boolean).map(p=>`<img src="${url(p.thumb)}" alt="">`).join('')||'×'}
  ready=true;if(open)draw();
}
