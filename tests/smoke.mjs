// Boots the app in a simulated browser, opens every screen and exercises the add-item forms.
import {JSDOM} from 'jsdom';import 'fake-indexeddb/auto';import assert from 'node:assert/strict';
const dom=new JSDOM('<!doctype html><body><nav id="nav"><button data-v="today"></button><button data-v="outfit"></button><button data-v="wardrobe"></button><button data-v="diary"></button><button data-v="check"></button><button id="lang"></button><button id="theme"></button></nav><main id="view"></main></body>',{url:'http://localhost/Outfits/',pretendToBeVisual:true});
const w=dom.window;w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
Object.assign(globalThis,{window:w,document:w.document,localStorage:w.localStorage,location:w.location,history:w.history,matchMedia:()=>({matches:false})});
Object.defineProperty(globalThis,'navigator',{value:w.navigator,configurable:true});
const hours=Array.from({length:12},(_,i)=>`2026-12-16T${String(i).padStart(2,'0')}:00`);
const wx={current:{temperature_2m:5,apparent_temperature:3,weather_code:0,wind_speed_10m:4},hourly:{time:hours,temperature_2m:Array(12).fill(5),apparent_temperature:Array(12).fill(3),precipitation_probability:Array(12).fill(0),weather_code:Array(12).fill(0)}};
globalThis.fetch=async u=>({ok:true,json:async()=>String(u).includes('geocoding')?{results:[{name:'X',latitude:41.1,longitude:2.1,country_code:'ES'}]}:wx});
const m=await import('../web/js/main.js');
assert.equal(document.querySelectorAll('#nav [data-v]')[0].textContent,'Avui');
for(const v of ['today','outfit','wardrobe','diary','check','privacy']){await m.go(v);assert.ok(document.getElementById('view').innerHTML.length>200,v+' empty')}
await m.go('wardrobe');
document.querySelector('#add').click();let f=document.querySelector('dialog form'),E=n=>f.elements.namedItem(n);
assert.ok(E('kind')&&E('brand')&&E('size')&&E('len')&&E('photob')&&!E('sub'),'clothing form fields');
E('kind').value='coat';E('kind').dispatchEvent(new w.Event('change'));assert.equal(E('warmth').value,'5');
assert.equal(E('len').placeholder,'100');E('size').value='L';E('size').dispatchEvent(new w.Event('input'));assert.equal(E('len').placeholder,'103');
document.querySelector('dialog #x').click();
document.querySelector('#addacc').click();f=document.querySelector('dialog form');E=n=>f.elements.namedItem(n);
assert.ok(E('sub')&&!E('kind')&&!E('photob'),'accessory form shows accessory type only');
document.querySelector('dialog #x').click();
// pure logic
const {bestAngle}=await import('../web/js/image.js'),{lenCm,imgCm,KINDS}=await import('../web/js/kinds.js'),{cleanItem}=await import('../web/js/validate.js');
const W=140,A=new Uint8ClampedArray(W*W*4),r0=7*Math.PI/180,inside=(x,y)=>(x>=40&&x<=100&&y>=40&&y<=110)||(x>=15&&x<=125&&y>=40&&y<=62);
for(let y=0;y<W;y++)for(let x=0;x<W;x++){const dx=x-70,dy=y-75;if(inside(70+dx*Math.cos(r0)+dy*Math.sin(r0),75-dx*Math.sin(r0)+dy*Math.cos(r0)))A[(y*W+x)*4+3]=255}
const ang=bestAngle(A,W,W,15);assert.ok(Math.abs(ang+7)<=1,'straighten angle '+ang);
assert.equal(lenCm({cat:'shoes',size:'43'}),29.2);assert.equal(lenCm({cat:'acc',sub:'watch'}),5);assert.equal(lenCm({cat:'top',kind:'tshirt',len:66}),66);
assert.equal(cleanItem({id:'abcdefgh',cat:'top',cut:'data:image/png;base64,AAAA',brand:'<b>x',len:'abc'}).len,undefined);
assert.equal(imgCm({cat:'shoes',kind:'sneakers',view:'front'}),10);assert.equal(imgCm({cat:'shoes',size:'43'}),29.2);
const {readFileSync,existsSync}=await import('node:fs');const demo=JSON.parse(readFileSync('web/demo/demo.json','utf8'));
for(const d of demo){assert.ok(KINDS[d.kind]&&existsSync('web/demo/'+d.front)&&existsSync('web/demo/'+d.back),'demo '+d.name)}
console.log('smoke ok, straighten angle',ang);process.exit(0);
