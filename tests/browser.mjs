// End-to-end run in a real browser (needs Chrome or Edge installed): node tests/browser.mjs [folder for screenshots]
import assert from 'node:assert/strict';import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {serve,launch} from './lib/browser.mjs';
const shots=process.argv[2];if(shots)await mkdir(shots,{recursive:true});
const s=await serve(),b=await launch(),tmp=await mkdtemp(join(tmpdir(),'outfits-pics-'));
const HOURS=Array.from({length:12},(_,i)=>`2026-12-27T${String(i+9).padStart(2,'0')}:00`);
const WX={current:{temperature_2m:9,apparent_temperature:7,weather_code:2,wind_speed_10m:12},hourly:{time:HOURS,temperature_2m:HOURS.map((_,i)=>9+i%4),apparent_temperature:HOURS.map(()=>7),precipitation_probability:HOURS.map(()=>10),weather_code:HOURS.map(()=>2)}};
// The weather is answered locally: the run neither needs nor uses the network.
const prep=p=>p.S('Page.addScriptToEvaluateOnNewDocument',{source:`{const f=window.fetch,w=${JSON.stringify(WX)};window.fetch=(u,o)=>String(u?.url||u).includes('open-meteo')?Promise.resolve(new Response(JSON.stringify(w))):f(u,o);if(!localStorage['outfits.settings'])localStorage['outfits.settings']=JSON.stringify({template:'casual',places:[{name:'Barcelona',lat:41.39,lon:2.17}],active:0})}`});
const settle=p=>p.ev(()=>new Promise(r=>setTimeout(r,450)));
const wide=p=>p.ev(()=>{const w=innerWidth;return[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();if(!r.width||r.right<=w+1&&r.left>=-1||getComputedStyle(e).visibility==='hidden')return false;for(let x=e.parentElement;x;x=x.parentElement)if(/auto|scroll|hidden|clip/.test(getComputedStyle(x).overflowX))return false;return true}).map(e=>e.tagName+'.'+e.className+'#'+e.id).concat(document.documentElement.scrollWidth>w?['page is '+document.documentElement.scrollWidth]:[])});
// Touch targets under 44 px, ignoring controls that sit inside a larger label.
const small=p=>p.ev(()=>[...document.querySelectorAll('button,select,summary,input:not(.vh):not([type=checkbox]):not([type=range]),label.btn,label.opt,label.chk')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<43.5||r.width<34)}).map(e=>(e.id||e.className||e.tagName)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)+' '+e.textContent.slice(0,14)));
const look=async(p,name,bigEnough=true)=>{await settle(p);if(shots)await p.shot(join(shots,name+'.png'));assert.deepEqual(await wide(p),[],name+' overflows');if(bigEnough)assert.deepEqual([...new Set(await small(p))].filter(x=>!/^cal/.test(x)),[],name+' small targets')};
const items=p=>p.ev(async()=>(await import('./js/state.js')).state.items.map(({cut,cutB,thumb,...i})=>({...i,cut:cut instanceof Blob&&cut.size,cutB:cutB instanceof Blob&&cutB.size,thumb:thumb instanceof Blob&&thumb.size})));
const toast=(p,re)=>p.until(r=>{const e=document.querySelector('#toast.on');return e&&new RegExp(r).test(e.textContent)},re);
const choose=(p,q,v)=>p.ev((q,v)=>{const e=document.querySelector(q);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},q,v);
// Test pictures: a T-shirt silhouette, tilted on purpose (old versions straightened it), with every pixel different, and an opaque photo.
async function pictures(p){
  const f=await p.ev(()=>{const mk=(bg,w=500,h=600)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(bg){x.fillStyle=bg;x.fillRect(0,0,w,h)}x.save();x.translate(w/2,h/2);x.rotate(.12);x.beginPath();x.moveTo(-60,-200);x.lineTo(60,-200);x.lineTo(200,-140);x.lineTo(170,-60);x.lineTo(120,-80);x.lineTo(120,200);x.lineTo(-120,200);x.lineTo(-120,-80);x.lineTo(-170,-60);x.lineTo(-200,-140);x.closePath();x.fillStyle='#345';x.fill();x.restore();
      const d=x.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=4)if(d.data[i+3]===255&&!(bg&&d.data[i]>200)){d.data[i]=(i/4*7)%256;d.data[i+1]=(i/4*13)%256;d.data[i+2]=(i/4*29)%256}x.putImageData(d,0,0);return c.toDataURL('image/png').split(',')[1]};return{cut:mk(),photo:mk('#fafafa')}});
  const out={};for(const n of ['tee','samarreta_davant','samarreta_darrere','jeans_front','jeans_back','sense nom']){out[n]=join(tmp,n+'.png');await writeFile(out[n],Buffer.from(f.cut,'base64'))}
  out.photo=join(tmp,'photo.png');await writeFile(out.photo,Buffer.from(f.photo,'base64'));out.raw=f.cut;return out}
async function views(mobile){
  const tag=mobile?'360':'1280',p=await b.page(mobile?{}:{width:1280,height:800,mobile:false,scheme:'dark',dpr:1});await prep(p);
  await p.goto(s.url+'#wardrobe');const pic=await pictures(p);await look(p,tag+'-armari-buit');
  await p.click('[data-a=demo]');await p.until(()=>document.querySelectorAll('.item').length===8);await look(p,tag+'-armari');
  // three-step form: nothing needs scrolling
  await p.click('#add');await look(p,tag+'-afegeix');await p.click('[data-a=p]');await p.files('[name=front]',[pic.tee]);await p.until(()=>document.querySelector('[data-k=front].has'));
  const fits=()=>p.ev(()=>{const e=document.querySelector('.sbody');return e.scrollHeight-e.clientHeight});
  await choose(p,'[name=kind]','sneakers');assert.equal(await p.ev(()=>document.querySelector('#flipl').hidden),false);assert.ok(await fits()<=0,'step 1 scrolls');
  await choose(p,'[name=kind]','tshirt');assert.equal(await p.ev(()=>document.querySelector('#flipl').hidden),true);await look(p,tag+'-form-1');
  await p.click('#next');assert.ok(await fits()<=0,'step 2 scrolls');await look(p,tag+'-form-2');await p.click('#next');assert.ok(await fits()<=0,'step 3 scrolls');await look(p,tag+'-form-3');
  for(const n of [0,1,2]){await p.ev(n=>document.querySelectorAll('details summary')[n].click(),n);await settle(p);assert.ok(await fits()<=0,`step 3, fold ${n} scrolls by ${await fits()}`)}
  await p.ev(()=>document.querySelectorAll('details summary')[0].click());await look(p,tag+'-form-3-ocasions');
  await p.click('#again');await p.until(()=>document.querySelector('dialog #save')&&!document.querySelector('[data-k=front].has'));assert.equal(await p.ev(()=>document.querySelector('[name=kind]').value),'tshirt');
  // the transparent picture was stored without touching a single opaque pixel
  const same=await p.ev(async raw=>{const {state}=await import('./js/state.js'),{toCanvas,measure}=await import('./js/image.js'),px=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const a=await toCanvas('data:image/png;base64,'+raw),A=px(a),[x0,y0,w,h]=measure(A,a.width,a.height).box,c=await toCanvas(state.items.at(-1).cut),B=px(c);let bad=0,n=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=((y+y0)*a.width+x+x0)*4,j=(y*c.width+x)*4;if(A[i+3]!==B[j+3])bad++;else if(A[i+3]===255){n++;if(A[i]!==B[j]||A[i+1]!==B[j+1]||A[i+2]!==B[j+2])bad++}}return{bad,n,size:c.width===w&&c.height===h}},pic.raw);
  assert.ok(same.size&&same.bad===0&&same.n>5e4,'transparent picture changed: '+JSON.stringify(same));
  // opaque photo: warning, advanced tools, and no download by itself
  await p.files('[name=front]',[pic.photo]);await p.until(()=>document.querySelector('[data-k=front].bad [data-tools]'));await look(p,tag+'-form-opaca');await p.click('[data-tools]');await p.until(()=>document.querySelector('.erase'));await look(p,tag+'-avancades');
  await p.click('#mf');await p.click('dialog:last-of-type #ok');await p.until(()=>document.querySelector('[data-k=front].has:not(.bad)'));await p.click('dialog #x');
  // bulk upload
  await p.click('#add');await p.files('#many',['samarreta_davant','samarreta_darrere','jeans_back','jeans_front','sense nom'].map(n=>pic[n]));await p.until(()=>document.querySelector('#save')&&!document.querySelector('#save').disabled);
  assert.deepEqual(await p.ev(()=>[...document.querySelectorAll('.brow')].map(r=>[r.querySelectorAll('img').length,r.querySelector('select').value])),[[2,'tshirt'],[2,'jeans'],[1,'']]);await look(p,tag+'-bloc');
  await p.click('#save');await toast(p,'desades: 2');await p.until(()=>document.querySelectorAll('.brow').length===1);await p.click('dialog #x');assert.equal((await items(p)).length,11);
  // one tap to move, undo, multiple selection, laundry
  await p.click('.item [data-to=chair]');await toast(p,'Cadira');assert.deepEqual(await p.ev(()=>[document.querySelectorAll('.item').length,document.querySelector('.item [aria-pressed=true]').dataset.to,document.querySelector('[data-place=chair] i').textContent]),[11,'chair','1'],'under All a moved piece stays');await look(p,tag+'-armari-ple');
  await p.click('[data-place=chair]');await p.until(()=>document.querySelectorAll('.item').length===1);await look(p,tag+'-cadira');await p.click('.item [data-to=closet]');await p.until(()=>!document.querySelector('.item'));await p.click('[data-place=all]');await p.until(()=>document.querySelectorAll('.item').length===11);
  assert.ok(await p.ev(async()=>{await new Promise(r=>setTimeout(r,500));const r=s=>document.querySelector(s).getBoundingClientRect(),near=(a,b)=>Math.abs(a.left-b.left)<2&&Math.abs(a.width-b.width)<2;return near(r('.seg .thumb'),r('.seg [aria-pressed=true]'))&&near(r('#nav .thumb'),r('#nav [aria-current]'))}),'the marker is under the active button');
  await p.click('#pick');await p.ev(()=>[...document.querySelectorAll('.item .open')].slice(0,3).map((_,i)=>document.querySelectorAll('.item .open')[i].click()));await look(p,tag+'-seleccio');await p.click('[data-all=laundry]');await toast(p,'Bugada: 3');
  await p.click('[data-place=laundry]');assert.equal(await p.ev(()=>document.querySelectorAll('.item').length),3);await look(p,tag+'-bugada');await p.click('#wb');await p.click('[data-place=closet]');await p.until(()=>document.querySelectorAll('.item').length===11);
  // delete and undo
  await p.click('.item .open');await p.click('[data-s="3"]');await p.click('#del');await toast(p,'esborrada');assert.equal((await items(p)).length,10);await p.click('#toast button');await p.until(()=>document.querySelectorAll('.item').length===11);
  await choose(p,'#q','samarreta');assert.equal(await p.ev(()=>document.querySelectorAll('.item').length),3);await choose(p,'#q','');
  // the other screens
  await p.ev(async()=>{const {state,dropItem}=await import('./js/state.js');for(const i of state.items.filter(i=>!i.name))await dropItem(i.id)}); // only real clothes from here on
  await p.click('[data-v=today]');await p.until(()=>document.querySelector('.stack .pc'));await look(p,tag+'-avui');
  await p.ev(async()=>{const {state}=await import('./js/state.js'),k=n=>state.items.find(i=>i.name.startsWith(n)).id;state.outfit={top:k('Samarreta negra'),bottom:k('Texans'),shoes:k('Sabatilles')}});
  await p.click('[data-v=outfit]');await p.until(()=>document.querySelectorAll('.stack .pc').length===2&&document.querySelector('.v-shoes img'));await look(p,tag+'-outfit');
  await p.ev(async()=>{const {state}=await import('./js/state.js');state.outfit.outer=state.items.find(i=>i.cat==='outer').id});await p.click('[data-v=today]');await p.click('[data-v=outfit]');await p.until(()=>document.querySelector('.stack .outer'));await look(p,tag+'-outfit-capes');
  await p.ev(()=>document.querySelector('.lay input').click());await look(p,tag+'-outfit-sense');assert.equal(await p.ev(()=>getComputedStyle(document.querySelector('.stack .outer')).opacity),'0');
  // three layers: each one can be taken off, and the look seen from behind
  const seen=()=>p.ev(()=>['top','mid','outer'].map(k=>{const e=document.querySelector('.stack .'+k),s=e&&getComputedStyle(e);return!e?'none':s.opacity==='0'?'off':/inset\(-30%\)/.test(s.clipPath)||s.clipPath==='none'?'whole':'under'}).join());
  await p.click('.lay input');const hood=await p.ev(()=>{const o=[...document.querySelector('[data-c=mid]').options];return o.find(x=>x.text.includes('marró')).value});await choose(p,'[data-c=mid]',hood);await look(p,tag+'-outfit-3capes');assert.equal(await seen(),'under,under,whole');
  await p.click('[data-l=outer]');await look(p,tag+'-outfit-2capes');assert.equal(await seen(),'under,whole,off');await p.click('[data-l=mid]');await settle(p);assert.equal(await seen(),'whole,off,off');await p.click('[data-l=outer]');await settle(p);assert.equal(await seen(),'under,off,whole');await p.click('[data-l=mid]');
  await p.click('[data-turn]');await p.until(()=>document.querySelector('[data-turn][aria-pressed=true]'));await look(p,tag+'-outfit-darrere');await p.click('[data-turn]');
  await p.click('#logb');await toast(p,'Cadira: 5');assert.equal((await items(p)).filter(i=>i.place==='chair').length,5);await look(p,tag+'-registre');
  await p.click('[data-edit]');await p.until(()=>document.querySelector('#noed'));await look(p,tag+'-outfit-edita');await p.click('#noed');await p.until(()=>document.querySelector('.calg'));
  await p.ev(()=>history.back());await p.until(()=>document.querySelector('#logb')); // Android back button
  await p.click('[data-v=check]');await p.files('#ph',[pic.tee]);await p.until(()=>document.querySelectorAll('.rec .stack').length===4);await look(p,tag+'-compra');
  await p.click('[data-v=wardrobe]');await p.click('#menu');await p.click('[data-a=pv]');await p.until(()=>document.querySelector('#wipe'));await look(p,tag+'-privadesa');
  assert.equal(await p.ev(async()=>{await document.fonts.ready;return document.fonts.check('800 40px Doto')&&[...document.fonts].some(f=>f.family==='Doto'&&f.status==='loaded')}),true,'dot-matrix font loaded');
  await p.click('#lang');await p.until(()=>document.querySelector('#nav [data-v=today]').textContent==='Today');
  assert.deepEqual(p.errors,[]);assert.deepEqual(p.requests.filter(u=>/^https?:/.test(u)&&!u.startsWith(s.url)),[],'no network');await p.close();return tag+' ok'}
// A database written by v13, opened by this version: plain and encrypted.
async function migration(lock){
  const p=await b.page();await prep(p);await p.S('Page.navigate',{url:s.url+'icons/icon.svg'});const pic=await pictures2(p);
  const n=await p.ev(async(cut,lock)=>{const cr=await import('/js/crypto.js');if(lock)await cr.setup('contrasenya llarga');
    const old=[{id:'old-tee-0001',name:'Vella',cat:'top',kind:'tshirt',warmth:1,styles:['casual','night'],looks:['classic'],rain:false,dirty:true,cut,color:{hex:'#334455',h:1,s:.5,l:.3},cutB:cut},{id:'old-shoe-001',name:'Bambes',cat:'shoes',kind:'sneakers',warmth:2,styles:['sport'],looks:[],view:'front',cut},{id:'old-shoe-002',name:'Botes',cat:'shoes',kind:'boots',warmth:4,styles:[],view:'side',flip:true,cut},{id:'old-photo-01',name:'Foto',cat:'top',warmth:3,styles:['work'],photo:cut}];
    const db=await new Promise((ok,ko)=>{const r=indexedDB.open('outfits',3);r.onupgradeneeded=()=>{r.result.createObjectStore('items',{keyPath:'id'});r.result.createObjectStore('log2',{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
    const pack=async e=>lock?{id:e.id,d:await cr.seal(e)}:e,rows=await Promise.all(old.map(pack)),lg=await pack({id:'2026-12-01|out',date:'2026-12-01',slot:'out',ids:{top:'old-tee-0001'},template:'night',look:'',rating:4});
    await new Promise((ok,ko)=>{const t=db.transaction(['items','log2'],'readwrite');rows.forEach(r=>t.objectStore('items').put(r));t.objectStore('log2').put(lg);t.oncomplete=ok;t.onerror=()=>ko(t.error)});db.close();return rows.length},pic,lock);
  p.errors.length=0; // the blank start page asks for a favicon
  await p.goto(s.url+'#wardrobe');if(lock){await p.ev(()=>{document.querySelector('#pin').value='contrasenya llarga';document.querySelector('#ok').click()})}
  await p.until(()=>document.querySelector('.seg'));const l=await items(p),g=id=>l.find(i=>i.id===id);assert.equal(l.length,n);
  assert.ok(l.every(i=>i.cut>0&&i.thumb>0&&i.m&&!('dirty'in i)&&!('styles'in i)&&!('photo'in i)),JSON.stringify(l));
  assert.deepEqual(l.map(i=>[i.id,i.place]).sort(),[['old-photo-01','closet'],['old-shoe-001','closet'],['old-shoe-002','closet'],['old-tee-0001','laundry']]);
  assert.deepEqual(g('old-tee-0001').occ,['daily','out']);assert.equal(g('old-shoe-001').view,'front');assert.equal(g('old-shoe-002').view,undefined);assert.equal(g('old-shoe-002').rain,true);
  assert.equal(await p.ev(async()=>(await import('./js/state.js')).state.log[0].template),'out');assert.equal(await p.ev(()=>[...document.querySelectorAll('.item .warn')].length),1);if(!lock)await look(p,'360-migrat');
  // written back once: a second start has nothing left to migrate, and an encrypted wardrobe stays encrypted
  const raw=await p.ev(()=>new Promise(ok=>{const r=indexedDB.open('outfits');r.onsuccess=()=>{r.result.transaction('items').objectStore('items').getAll().onsuccess=e=>{ok(e.target.result.map(x=>Object.keys(x).sort().join()));r.result.close()}}}));assert.ok(raw.every(k=>lock?k==='d,id':k.includes('place')&&k.includes('thumb')),raw.join(' | '));
  assert.deepEqual(p.errors,[]);await p.close();return'migration '+(lock?'encrypted':'plain')+' ok'}
// Every screen opens with the server gone, and a new version is offered instead of being swapped in.
async function offline(){
  let next=false;const own=await serve('web',(f,buf)=>next&&f==='sw.js'?Buffer.from(String(buf).replace(/outfits-v\d+/,'outfits-v999')):buf),p=await b.page();await prep(p);await p.goto(own.url);await p.ev(async()=>{await navigator.serviceWorker.ready;return 1});
  await p.goto(own.url+'#wardrobe');await p.click('[data-a=demo]');await p.until(()=>document.querySelectorAll('.item').length===8);assert.equal(await p.ev(()=>!!navigator.serviceWorker.controller),true);
  next=true;await p.ev(async()=>{await(await navigator.serviceWorker.getRegistration()).update()});await toast(p,'versió nova');assert.ok((await p.ev(()=>caches.keys())).some(k=>k!=='outfits-v999'),'the old version stays until the user accepts');
  await p.click('#toast button');await p.until(async()=>(await caches.keys()).join()==='outfits-v999'&&document.querySelectorAll('.item').length===8);
  own.close();p.errors.length=0;await p.S('Page.reload');await p.until(()=>document.querySelectorAll('.item').length===8);
  await p.ev(async()=>{const {state}=await import('./js/state.js');state.outfit={top:state.items.find(i=>i.cat==='top').id}});
  for(const [v,q] of [['outfit','.stack'],['diary','.calg'],['check','#ph'],['privacy','#wipe'],['today','.stack']]){await p.ev(v=>location.hash=v,v);await p.until(q=>document.querySelector('#view '+q),q)}
  await p.click('[data-v=wardrobe]');await p.click('.item .open');await p.until(()=>document.querySelector('dialog .has'));assert.deepEqual(p.errors,[]);await p.close();return'update and offline ok'}
// Export, wipe, import: the current format comes back identical, and a file exported by v13 is accepted.
async function backup(){
  const p=await b.page();await prep(p);await p.goto(s.url+'#wardrobe');assert.deepEqual((await p.S('Page.getInstallabilityErrors')).installabilityErrors.map(e=>e.errorId).filter(e=>e!=='in-incognito'),[],'installable');
  await p.click('[data-a=demo]');await p.until(()=>document.querySelectorAll('.item').length===8);const sum=()=>p.ev(async()=>{const {state}=await import('./js/state.js'),h=async x=>x?[...new Uint8Array(await crypto.subtle.digest('SHA-256',await x.arrayBuffer()))].slice(0,6).join('.'):'';const px=async x=>{const {toCanvas}=await import('./js/image.js');if(!x)return'';const c=await toCanvas(x);return h(new Blob([c.getContext('2d').getImageData(0,0,c.width,c.height).data]))};
    return JSON.stringify((await Promise.all(state.items.map(async i=>[i.id,i.name,i.place,i.occ.join(),i.looks.join(),i.formality,i.rain,await px(i.cut),await px(i.cutB)].join('|')))).sort())});
  const before=await sum();await p.ev(()=>{HTMLAnchorElement.prototype.click=function(){window.out=fetch(this.href).then(r=>r.text())}});await p.click('#menu');await p.click('[data-a=exp]');await p.until(()=>!!window.out);const file=join(tmp,'nou.json');await writeFile(file,await p.ev(()=>window.out));
  const wipe=()=>p.ev(async()=>{const {state,dropItem}=await import('./js/state.js');for(const i of [...state.items])await dropItem(i.id)}),load=async(f,n)=>{await p.click('#menu');await p.files('#imp',[f]);await toast(p,n)};
  await wipe();await load(file,'8 de 8');assert.equal(await sum(),before,'round trip');
  const cut=await pictures2(p),old=join(tmp,'vell.json');await writeFile(old,JSON.stringify({items:[{id:'vell-00001',name:'Vella',cat:'top',kind:'hoodie',warmth:3,styles:['casual','night'],looks:[],rain:false,dirty:true,cut,color:{hex:'#334455',h:1,s:.5,l:.3}},{id:'trencada1',cat:'top',cut:'data:image/png;base64,AAAA'}],log:[{date:'2026-12-02',slot:'work',ids:{top:'vell-00001'},template:'work',rating:3}]}));
  await wipe();await load(old,'1 de 2');const [i]=await items(p);assert.equal(i.place,'laundry');assert.deepEqual(i.occ,['daily','out']);assert.ok(i.thumb>0);await writeFile(old,'{');await load(old,'no vàlid');
  await p.close();return'backup ok'}
const pictures2=p=>p.ev(()=>{const c=document.createElementNS('http://www.w3.org/1999/xhtml','canvas');c.width=700;c.height=860;const x=c.getContext('2d');x.fillStyle='#345';x.fillRect(150,200,400,460);x.fillRect(60,200,580,120);return c.toDataURL('image/webp',.92)});
let bad=0;
try{for(const r of await Promise.allSettled([views(true),views(false),migration(false),migration(true),offline(),backup()]))if(r.status==='fulfilled')console.log(r.value);else{bad=1;console.error(r.reason)}}
finally{await b.close();s.close();await rm(tmp,{recursive:true,force:true})}
process.exit(bad);
