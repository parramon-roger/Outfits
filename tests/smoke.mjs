// Boots the app in a simulated browser, opens every screen and exercises the add-item forms.
import {JSDOM} from 'jsdom';import 'fake-indexeddb/auto';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const dom=new JSDOM(readFileSync('web/index.html','utf8').replace(/<script[\s\S]*?<\/script>/g,''),{url:'http://localhost/Outfits/',pretendToBeVisual:true});
const w=dom.window;w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new w.Event('close'))};
Object.assign(globalThis,{window:w,document:w.document,localStorage:w.localStorage,location:w.location,history:w.history,matchMedia:()=>({matches:false}),addEventListener:w.addEventListener.bind(w),scrollTo(){}});
Object.defineProperty(globalThis,'navigator',{value:w.navigator,configurable:true});
localStorage['outfits.settings']=JSON.stringify({template:'training',places:[{name:'X',lat:41.123,lon:2.123}],active:0,body:{height:180}});
const hours=Array.from({length:12},(_,i)=>`2026-12-16T${String(i).padStart(2,'0')}:00`);
const wx={current:{temperature_2m:5,apparent_temperature:3,weather_code:0,wind_speed_10m:4},hourly:{time:hours,temperature_2m:Array(12).fill(5),apparent_temperature:Array(12).fill(3),precipitation_probability:Array(12).fill(0),weather_code:Array(12).fill(0)}};
globalThis.ResizeObserver=class{observe(){}}; // not in jsdom
globalThis.fetch=async()=>({ok:true,json:async()=>wx});
const $=s=>document.querySelector(s),m=await import('../web/js/main.js'),{state,putItem}=await import('../web/js/state.js'),{KINDS}=await import('../web/js/kinds.js');
assert.equal($('#nav [data-v]').textContent,'Avui');assert.equal(state.settings.occ,'sport','the old template setting is migrated');assert.ok(!('body'in state.settings)&&!('template'in state.settings));
const add=(id,kind,o)=>{const k=KINDS[kind];return putItem({id,cat:k.cat,kind,name:'',place:'closet',warmth:k.w,formality:k.f,occ:k.occ,looks:k.looks,rain:k.rain,cut:new Blob(['x'],{type:'image/png'}),m:{ar:.9,hood:0,hem:1,chest:.6},color:{hex:'#888888',h:0,s:0,l:.5},...o})};
await add('tee-00001','tshirt',{brand:'<i>'});await add('jeans-001','jeans');await add('shoes-001','sneakers',{view:'front'});
for(const v of ['today','outfit','wardrobe','diary','check','privacy']){await m.go(v);assert.ok($('#view').innerHTML.length>200,v+' empty')}
await m.go('today');await new Promise(r=>setTimeout(r,20));assert.ok($('.big').textContent.includes('5°'),'weather');assert.equal(document.querySelectorAll('.stack .pc,.v-shoes .whole').length,3,'suggestion');
await m.go('wardrobe');assert.equal(document.querySelectorAll('.item').length,3);assert.ok(!$('.item i'),'names are escaped');assert.equal(document.querySelectorAll('.item .warn').length,1,'old shoe view flagged');
// form for clothes
const E=n=>$('dialog form').elements.namedItem(n),change=(n,v)=>{E(n).value=v;E(n).dispatchEvent(new w.Event('change'));E(n).oninput?.()},menu=k=>{$('#add').click();$(`dialog [data-a=${k}]`).click()},on=n=>[...document.querySelectorAll(`dialog [name=${n}]:checked`)].map(x=>x.value);
menu('p');assert.ok(E('kind')&&E('brand')&&E('size')&&E('len')&&E('chest')&&E('back')&&!E('sub')&&!E('view')&&!E('dirty'),'clothing form fields');
change('kind','coat');assert.equal(E('warmth').value,'5');assert.equal(E('formality').value,'4');assert.equal(E('len').placeholder,'100');change('size','L');assert.equal(E('len').placeholder,'103');assert.deepEqual(on('occ').sort(),[...KINDS.coat.occ].sort());assert.equal($('#flipl').hidden,true);
change('kind','raincoat');assert.equal(E('rain').checked,true,'rain follows the type');E('rain').checked=false;E('rain').oninput();change('kind','windbreaker');assert.equal(E('rain').checked,false,'a manual choice stays');
change('kind','sneakers');assert.equal($('#flipl').hidden,false);assert.equal($('#chestl').hidden,true);
assert.deepEqual([...document.querySelectorAll('dialog section')].map(s=>s.hidden),[false,true,true]);$('#next').click();assert.deepEqual([...document.querySelectorAll('dialog section')].map(s=>s.hidden),[true,false,true]);
$('dialog form').onsubmit({preventDefault(){},submitter:null});assert.ok($('#toast').textContent.includes('davant'),'asks for the photo');assert.equal(document.querySelector('dialog section').hidden,false,'and goes back to it');
$('dialog #x').click();assert.ok(!$('dialog'));
menu('a');assert.ok(E('sub')&&!E('kind')&&!E('back')&&!E('rain')&&!E('warmth'),'accessory form shows accessory type only');$('dialog #x').click();
// move with one tap and undo
const place=id=>state.items.find(i=>i.id===id).place,wait=async f=>{for(let i=0;i<100&&!f();i++)await new Promise(r=>setTimeout(r,10));assert.ok(f(),String(f))};
$('.item [data-to=laundry]').click();await wait(()=>place('tee-00001')==='laundry');await wait(()=>$('#toast button'));$('#toast button').click();await wait(()=>place('tee-00001')==='closet');
// logging an outfit leaves the clothes on the chair
state.outfit={top:'tee-00001',bottom:'jeans-001'};await m.go('outfit');assert.equal($('#ch').checked,true);$('#logb').click();await wait(()=>place('tee-00001')==='chair'&&place('jeans-001')==='chair');assert.equal(place('shoes-001'),'closet');assert.equal(state.log.length,1);
// adding the 1st layer to an outfit logged before layers existed: same entry, rating kept, and it can be undone
{const db=await import('../web/js/store.js'),logs=()=>state.log.find(e=>e.date==='2026-12-01'),V=q=>$('#view '+q),pick=(k,v)=>{const s=V(`[data-c=${k}]`);s.value=v;s.dispatchEvent(new w.Event('change'))};
 await add('swe-00001','sweater');await add('coat-0001','coat');await db.putLog({id:'2026-12-01|work',date:'2026-12-01',slot:'work',ids:{top:'swe-00001',bottom:'jeans-001'},template:'work',rating:4});await (await import('../web/js/state.js')).reloadLog();
 await m.go('diary');while(!V('[data-d="2026-12-01"]'))V('[data-m="-1"]').click();V('[data-d="2026-12-01"]').click();V('[data-edit]').click();await wait(()=>V('#noed'));
 assert.equal(V('[data-c=mid]').value,'swe-00001');assert.equal(V('[data-c=top]').value,'');assert.equal(V('#dt').value,'2026-12-01');assert.equal(V('#ch').checked,false);
 pick('top','tee-00001');pick('outer','coat-0001');assert.equal(document.querySelectorAll('#bd .pc').length,4);V('[data-l=outer]').checked=true;pick('top','swe-00001');assert.equal(V('[data-c=mid]').value,'','a piece is worn once');assert.equal(V('[data-l=outer]').checked,true,'a layer taken off stays off');pick('mid','swe-00001');pick('top','tee-00001');
 V('#logb').click();await wait(()=>logs()?.ids.mid);assert.deepEqual(logs(),{id:'2026-12-01|work',date:'2026-12-01',slot:'work',template:'work',look:'',rating:4,ids:{top:'tee-00001',mid:'swe-00001',outer:'coat-0001',bottom:'jeans-001'}});
 await wait(()=>$('#toast.on button'));$('#toast button').click();await wait(()=>logs()&&!logs().ids.mid);assert.equal(logs().ids.top,'swe-00001');assert.equal(state.edit,null)}
console.log('smoke ok');process.exit(0);
