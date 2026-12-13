import {state,save} from '../state.js';
import {getForecast,geocode,locate,describe} from '../weather.js';
import {recommend,note,TEMPLATES} from '../recommend.js';
import {board} from '../board.js';
import {esc} from '../ui.js';
const fc={};let recs=[],ri=0;
export function mount(el,{go}){
  const S=state.settings,$=s=>el.querySelector(s);
  el.innerHTML=`<div class=today><div class=bar><div id=pl class=chips></div><form id=f><input id=q placeholder="City"><button class=btn>Set</button></form><button class=btn id=loc title="My location">◎ Here</button></div>
  <section id=wx class=wx></section><section id=fit class=fit></section></div>`;
  const cur=()=>S.places[S.active];
  const load=async p=>{const k=p.lat+','+p.lon;try{fc[k]=await getForecast(p,S.provider)}catch(e){fc[k]={err:e.message}}};
  const addPlace=p=>{if(S.places.length<3){S.places.push(p);S.active=S.places.length-1}else S.places[S.active]=p;save();refresh()};
  const places=()=>{$('#pl').innerHTML=S.places.map((p,i)=>`<button class="chip ${i===S.active?'on':''}" data-p=${i}>${esc(p.name)} <span data-x=${i}>×</span></button>`).join('')||'<span class=mut>Add up to 3 places</span>'};
  const wx=()=>{const p=cur();if(!p){$('#wx').innerHTML='<p class=mut>Tap “◎ Here” or type a city.</p>';return}
    const f=fc[p.lat+','+p.lon];if(!f){$('#wx').innerHTML='<p class=mut>Loading…</p>';return}if(f.err){$('#wx').innerHTML=`<p class=mut>Weather unavailable: ${esc(f.err)}</p>`;return}
    $('#wx').innerHTML=`<div class=now><div class=big>${Math.round(f.now.t)}°</div><div><b>${describe(f.now.code)}</b><p class=mut>feels ${Math.round(f.now.feels)}° · wind ${Math.round(f.now.wind)} km/h</p></div></div>
    <div class=hours>${f.hours.slice(0,8).map(h=>`<div class=hr><i>${new Date(h.time).getHours()}h</i><b>${Math.round(h.t)}°</b><span>${describe(h.code)}</span><em>${h.pop}%</em></div>`).join('')}</div>`};
  const fit=()=>{const p=cur(),f=p&&fc[p.lat+','+p.lon];if(!f||f.err){$('#fit').innerHTML='';return}
    const h=f.hours.slice(0,8),avg=h.reduce((a,x)=>a+x.feels,0)/h.length;
    state.cond={feels:avg*.6+Math.min(...h.map(x=>x.feels))*.4,pop:Math.max(...h.map(x=>x.pop)),wind:f.now.wind};
    recs=recommend(state.items,state.cond,S.template);ri=Math.min(ri,Math.max(recs.length-1,0));
    const r=recs[ri];
    $('#fit').innerHTML=`<div class=chips>${Object.entries(TEMPLATES).map(([k,v])=>`<button class="chip ${S.template===k?'on':''}" data-t=${k}>${v}</button>`).join('')}</div>`+
    (r?`<div class=bd>${board(Object.fromEntries(Object.entries(r.set).filter(([,v])=>v)))}</div><div class=foot><button class=btn data-n=-1>‹</button><span class=mut>${ri+1}/${recs.length} · ${esc(note(r.set,state.cond))}</span><button class=btn data-n=1>›</button><button class="btn pri" data-pick=1>Use</button></div>`
    :`<p class=mut>Add at least one top and one bottom to your wardrobe to get suggestions.</p>`)};
  const draw=()=>{places();wx();fit()};
  const refresh=async()=>{draw();const p=cur();if(p){await load(p);draw()}};
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;
    if(e.target.dataset.x!==undefined){S.places.splice(+e.target.dataset.x,1);S.active=0;save();return refresh()}
    if(b.dataset.p){S.active=+b.dataset.p;ri=0;save();refresh()}
    else if(b.dataset.t){S.template=b.dataset.t;ri=0;save();fit()}
    else if(b.dataset.n){ri=(ri+ +b.dataset.n+recs.length)%recs.length;fit()}
    else if(b.dataset.pick){state.outfit=Object.fromEntries(Object.entries(recs[ri].set).filter(([,v])=>v).map(([k,v])=>[k,v.id]));go('outfit')}};
  $('#loc').onclick=()=>locate().then(addPlace).catch(()=>{$('#q').placeholder='Location blocked: type a city'});
  $('#f').onsubmit=async e=>{e.preventDefault();const q=$('#q').value.trim();if(!q)return;
    try{const r=(await geocode(q))[0];if(!r){$('#q').value='';$('#q').placeholder='City not found';return}
      $('#q').value='';addPlace({name:r.name,lat:r.latitude,lon:r.longitude})}catch{$('#q').placeholder='Search failed'}};
  refresh();
}
