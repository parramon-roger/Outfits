// Logic without a screen: migration, import, scale, pictures, stylist, and the consistency of the files that ship.
import 'fake-indexeddb/auto';import assert from 'node:assert/strict';import {readFileSync,existsSync,readdirSync} from 'node:fs';import {join,dirname,relative} from 'node:path';
const mem={};globalThis.localStorage=new Proxy({getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=String(v),removeItem:k=>delete mem[k]},{get:(o,k)=>o[k]??mem[k],set:(o,k,v)=>(mem[k]=String(v),true)});
const {upgradeItem,upgradeLog}=await import('../web/js/migrate.js'),{cleanItem,cleanLog}=await import('../web/js/validate.js'),K=await import('../web/js/kinds.js'),{recommend}=await import('../web/js/recommend.js'),db=await import('../web/js/store.js'),I=await import('../web/js/image.js'),{layout,board}=await import('../web/js/board.js');
const PNG='data:image/png;base64,iVBORw0KGgo=';
const old={id:'abcdefgh',name:'Vella',cat:'top',kind:'shirt',warmth:2,styles:['casual','work','sport','night'],looks:['classic'],rain:false,dirty:true,cut:PNG,color:{hex:'#112233',h:1,s:.5,l:.2}};

// dirty -> place, tags -> occasions, formality from the type
{const n=upgradeItem(old);assert.equal(n.place,'laundry');assert.equal(upgradeItem({...old,dirty:false}).place,'closet');assert.equal(upgradeItem({...old,dirty:undefined}).place,'closet');
 assert.deepEqual(n.occ,['daily','work','sport','out']);assert.equal(n.formality,4);assert.ok(!('dirty'in n)&&!('styles'in n));assert.ok(n.cut instanceof Blob);assert.deepEqual(n.looks,['classic']);
 assert.equal(upgradeItem(n),n,'a migrated item is left alone');assert.deepEqual(upgradeItem({...old,styles:[]}).occ,K.KINDS.shirt.occ,'no tags: deduced from the type');
 assert.equal(upgradeItem({...old,cut:undefined,photo:PNG}).cut.type,'image/png','very old items only had a photo');
 assert.equal(upgradeItem({...old,cut:'data:image/png;base64,***'}).cut,'data:image/png;base64,***','unreadable pictures are kept');
 assert.equal(upgradeItem({...old,cat:'shoes',kind:'boots'}).rain,true);assert.equal(upgradeItem({...old,cat:'outer',kind:'windbreaker',rain:false}).rain,false,'an explicit choice is respected');
 assert.deepEqual(['casual','work','training','night','travel'].map(t=>upgradeLog({template:t}).template),['daily','work','sport','out','travel'])}
// shoes: only a side view is trusted
{const sh=v=>upgradeItem({...old,cat:'shoes',kind:'sneakers',view:v}).view;assert.deepEqual(['side','top','front',undefined].map(sh),[undefined,'top','front','top'])}

// a real version 3 database is upgraded in place, once
{await new Promise((ok,ko)=>{const r=indexedDB.open('outfits',3);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('items',{keyPath:'id'}).put(old);d.createObjectStore('log2',{keyPath:'id'}).put({id:'2026-12-01|out',date:'2026-12-01',slot:'out',ids:{top:'abcdefgh'},template:'night',rating:4})};r.onsuccess=()=>{r.result.close();ok()};r.onerror=ko});
 const [i]=await db.all(),[l]=await db.logs();assert.equal(i.place,'laundry');assert.ok(i.cut instanceof Blob);assert.equal(l.template,'out');assert.equal(l.rating,4);
 // same data with encryption on
 const cr=await import('../web/js/crypto.js');await cr.setup('contrasenya');await db.put(i);const [e]=await db.all();assert.equal(await db.dataUrl(e.cut),PNG,'pictures survive encryption');cr.clear();await db.del(i.id)}

// import: a file from an older version, the current format, and hostile input
{const n=cleanItem(old);assert.equal(n.place,'laundry');assert.deepEqual(n.occ,['daily','work','sport','out']);assert.ok(n.cut instanceof Blob);
 const {cut,...r}=n,back=cleanItem(JSON.parse(JSON.stringify(await db.inline({...r,cut,place:'chair',chest:54,occ:['home'],formality:3}))));assert.equal(back.place,'chair');assert.equal(back.chest,54);assert.deepEqual(back.occ,['home']);assert.equal(back.formality,3);assert.equal(await db.dataUrl(back.cut),PNG);
 assert.equal(cleanItem({...old,cat:'shoes',kind:'sneakers'}).view,'top','an old shoe with no view was taken from above');
 assert.equal(cleanItem({...old,cut:'javascript:alert(1)'}),null);assert.equal(cleanItem({...old,cut:PNG+'"onerror="x'}),null);assert.equal(cleanItem({...old,id:'<img>'}),null);assert.equal(cleanItem({...old,id:['abcdefgh']}),null);
 const h=cleanItem({...old,place:'<b>',occ:['x','work','work'],looks:'nope',kind:'constructor',len:'abc',warmth:99,evil:1});assert.equal(h.place,'closet');assert.deepEqual(h.occ,['work']);assert.deepEqual(h.looks,[]);assert.equal(h.kind,undefined);assert.equal(h.len,undefined);assert.equal(h.warmth,5);assert.ok(!('evil'in h));
 assert.equal(cleanLog({date:'2026-12-01',slot:'out',template:'night',ids:{top:'abcdefgh',x:'abcdefgh'}}).template,'out');assert.equal(cleanLog({date:'x'}),null)}

// scale: shoes by length, T-shirts by chest, then by length
{const near=(a,b,m)=>assert.ok(Math.abs(a-b)<.1,`${m}: ${a} != ${b}`),tee={cat:'top',kind:'tshirt',m:{ar:1.35,hood:0,hem:1,chest:.62}},W=i=>K.imgCm(i)*i.m.ar;
 const shoe={cat:'shoes',kind:'sneakers',size:'43',m:{ar:2.5}};near(W(shoe),43*.68,'shoe length');near(K.imgCm(shoe),43*.68/2.5,'shoe height');near(K.imgCm({...shoe,size:''}),29/2.5,'no size');
 const front={...shoe,view:'front',m:{ar:1}};assert.ok(K.imgCm(front)<=43*.68/2.6+.1,'an old front view never outgrows a side view');assert.ok(board({shoes:front}).includes('class=warn'),'and it is flagged');
 near(W({...tee,chest:52})*.62,52,'chest given');near(W({...tee,chest:52,len:90})*.62,52,'chest wins over length');near(K.imgCm({...tee,len:70}),70,'length given');
 assert.ok(K.imgCm(tee)<72&&W(tee)*.62>51&&W(tee)*.62<57,'default: between the usual chest and the usual length');assert.equal(K.imgCm({...tee,m:{ar:.5,hood:0,hem:1,chest:.6}}),72,'a narrow picture never makes the piece longer');
 near(K.imgCm({cat:'top',kind:'hoodie',len:69,m:{ar:.94,hood:.25,hem:1,chest:.8}}),92,'the hood is not body length');
 assert.equal(K.lenCm({cat:'acc',sub:'watch'}),5);assert.equal(K.lenCm({cat:'top',kind:'tshirt',size:'l'}),75);assert.equal(K.chestCm({cat:'top',kind:'tshirt',size:'L'}),55)}
// layers: shoulders aligned, coat in front, the top keeps only its torso, trousers do not depend on the coat
{const m={ar:1.2,hood:0,hem:1,chest:.6},top={cat:'top',kind:'tshirt',cut:'x',m},bottom={cat:'bottom',kind:'jeans',cut:'x',m:{ar:.5}},coat={cat:'outer',kind:'coat',cut:'x',m},at=(s,k)=>layout(s).pieces.find(p=>p.slot===k);
 assert.deepEqual(layout({top,bottom,outer:coat}).pieces.map(p=>p.slot),['bottom','top','outer']);assert.equal(at({top,bottom,outer:coat},'bottom').y,at({top,bottom},'bottom').y);assert.ok(at({top,outer:coat},'top').keep<1);assert.equal(at({top},'top').keep,1);
 assert.ok(board({top,outer:coat}).includes('type=checkbox')&&!board({top}).includes('type=checkbox'));
 const shoe={id:'shoe',cat:'shoes',kind:'sneakers',m:{ar:2.4}},all=board({top,shoes:shoe,acc1:{...shoe,cat:'acc',kind:undefined,sub:'watch',m:{ar:.2}}});assert.equal(all.split('class="pc ').length,2,'only clothes on the stage');assert.ok(all.includes('v-shoes')&&all.includes('v-acc')&&all.includes('class="dial"'),'a frame each for shoes and accessories');assert.ok(!board({shoes:shoe}).includes('class=stack'));assert.equal(at({outer:{...coat,m:{...m,hood:.25}}},'outer').y<0,true,'a hood rises above the shoulders')}

// 1st layer, 2nd layer and coat: all optional, nested from the outside in, and every outer one can be taken off
{const m={ar:1.2,hood:0,hem:1,chest:.6},mk=(id,kind,cat,o)=>({id,cat,kind,cut:'x',m,...o}),top=mk('tee-00001','tshirt','top'),mid=mk('swe-00001','sweater','top'),outer=mk('coat-0001','coat','outer'),vest=mk('vest-0001','vest','outer'),bottom=mk('jean-0001','jeans','bottom',{m:{ar:.5},cutB:'behind'}),by=Object.fromEntries([top,mid,outer].map(i=>[i.id,i]));
 const l=layout({top,mid,outer,bottom}).pieces,[b,a1,a2,a3]=l;assert.deepEqual(l.map(p=>p.slot),['bottom','top','mid','outer']);assert.equal(b.y,layout({top,bottom}).pieces[0].y);
 assert.ok(a1.keep*a1.w<a2.keep*a2.w&&a2.keep<1&&a3.keep===1,'each layer shows less than the one over it');assert.ok(layout({top,mid}).pieces[0].keep<1);
 const n=s=>board(s).split('type=checkbox').length-1;assert.deepEqual([n({top,mid,outer}),n({top,mid}),n({mid,outer}),n({mid}),n({outer})],[2,1,1,0,0]);
 assert.ok(!board({bottom}).includes('data-turn')&&board({bottom},{turn:true}).includes('data-turn')&&!board({top},{turn:true}).includes('data-turn'),'front/back only with a back photo');assert.ok(board({bottom},{back:true}).includes('src="behind"'));
 assert.deepEqual([top,mid,outer,{cat:'top',warmth:4},{cat:'top',warmth:1}].map(K.layerOf),['top','mid','outer','mid','top']);assert.deepEqual(K.choices([top,mid,outer,vest],'mid'),{usual:[mid],other:[top,vest]});
 assert.deepEqual(K.relayer({top:mid.id,bottom:'x'},by),{mid:mid.id,bottom:'x'},'old log: a lone sweater is the 2nd layer');assert.deepEqual(K.relayer({top:mid.id,mid:top.id},by),{top:mid.id,mid:top.id},'a chosen order is kept');
 assert.deepEqual(cleanLog({date:'2026-12-01',ids:{top:top.id,mid:mid.id}}).ids,{top:top.id,mid:mid.id},'the 2nd layer survives export and import')}

// pictures: a transparent cut-out keeps every pixel, even when tilted
{class C{constructor(w,h){this.width=w;this.height=h}get px(){return this.d??=new Uint8ClampedArray(this.width*this.height*4)}getContext(){const c=this;return{getImageData:()=>({data:c.px}),drawImage(s,x,y,w,h,_a,_b,W,H){for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=((y+Math.floor(j*h/H))*s.width+x+Math.floor(i*w/W))*4;c.px.set(s.px.subarray(k,k+4),(j*W+i)*4)}}}}toBlob(cb){const b=new Blob(['x'],{type:'image/webp'});b.src=this;cb(b)}}
 globalThis.document={createElement:()=>new C(0,0)};
 const c=new C(300,400);for(let y=60;y<360;y++)for(let x=0;x<160;x++){const X=x+40+Math.round((y-60)*.2);c.px.set([x,y,(x*y)%256,255],(y*300+X)*4)}
 const before=c.px.slice(),p=await I.prepare(c),o=p.cut.src;assert.deepEqual(c.px,before,'the original is untouched');assert.equal(p.m.opaque,false);assert.deepEqual([o.width,o.height],[220,300]);
 let bad=0;for(let y=0;y<300;y++)for(let x=0;x<220;x++)for(let k=0;k<4;k++)if(o.px[(y*220+x)*4+k]!==c.px[((y+60)*300+x+40)*4+k])bad++;assert.equal(bad,0,'cropped, never straightened or resized');
 const big=new C(1000,1720);for(let i=0;i<big.px.length;i++)big.px[i]=i%4===3&&(i>>2)%1000<10?0:200;assert.ok((await I.prepare(big)).cut.src.height<=860,'only a picture larger than the frame is reduced');
 assert.equal((await I.prepare(Object.assign(new C(50,50),{d:new Uint8ClampedArray(1e4).fill(255)}))).m.opaque,true,'a photo with a background is flagged');delete globalThis.document}
{const mk=(W,H,f)=>{const d=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4;d[k]=d[k+1]=d[k+2]=120;d[k+3]=f(x,y)?255:0}return d},cv=(W,H,f)=>({width:W,height:H,getContext:()=>({getImageData:()=>({data:mk(W,H,f)})})});
 assert.equal(I.hasAlpha(cv(100,100,()=>1)),false,'opaque photo');assert.equal(I.hasAlpha(cv(100,100,(x,y)=>x>20&&x<80&&y>10&&y<90)),true,'cut-out');assert.equal(I.hasAlpha(cv(100,100,(x,y)=>!(x>=50&&x<55&&y>=50&&y<52))),false,'tiny transparent patch is not a cut-out');
 const m=(f)=>I.measure(mk(200,200,f),200,200).m,body=(x,y)=>x>=60&&x<140&&y>=20&&y<180,arms=(x,y)=>x>=10&&x<190&&y>=20&&y<60;
 const t=m((x,y)=>body(x,y)||arms(x,y));assert.ok(Math.abs(t.chest-80/180)<.02&&t.hood===0&&t.hem===1,'T-shirt '+JSON.stringify(t));
 const h=m((x,y)=>body(x,y)&&y>=60||arms(x,y)&&y>=60||x>=85&&x<115&&y>=10&&y<60||(x>=10&&x<30||x>=170&&x<190)&&y>=60&&y<196);assert.ok(Math.abs(h.hood-50/186)<.02&&h.hem<.95,'hood and hanging sleeves '+JSON.stringify(h));
 const j=m((x,y)=>(body(x,y)||arms(x,y))&&!(x>=92&&x<108));assert.ok(Math.abs(j.chest-80/180)<.03,'open jacket '+JSON.stringify(j));assert.equal(I.measure(new Uint8ClampedArray(400),10,10),null)}
// tools for opaque photos
{const W=140,A=new Uint8ClampedArray(W*W*4),r0=7*Math.PI/180,inside=(x,y)=>(x>=40&&x<=100&&y>=40&&y<=110)||(x>=15&&x<=125&&y>=40&&y<=62);
 for(let y=0;y<W;y++)for(let x=0;x<W;x++){const dx=x-70,dy=y-75;if(inside(70+dx*Math.cos(r0)+dy*Math.sin(r0),75-dx*Math.sin(r0)+dy*Math.cos(r0)))A[(y*W+x)*4+3]=255}
 assert.ok(Math.abs(I.bestAngle(A,W,W,15)+7)<=1,'straighten angle');const U=new Uint8ClampedArray(W*W*4);for(let y=0;y<W;y++)for(let x=0;x<W;x++)if(inside(x,y))U[(y*W+x)*4+3]=255;assert.equal(I.bestAngle(U,W,W,15),0,'an upright symmetric shape is left alone')}
{const W2=200,H2=240,p=new Uint8ClampedArray(W2*H2*4);let g=0; // page margin + white card + dark garment -> only the garment stays; textured floor -> untouched
 for(let y=0;y<H2;y++)for(let x=0;x<W2;x++){const k=(y*W2+x)*4,card=x>=20&&x<180&&y>=20&&y<220,gar=(x>=60&&x<140&&y>=100&&y<200)||(x>=40&&x<160&&y>=60&&y<100),v=gar?20:card?250:190;p[k]=p[k+1]=p[k+2]=v;p[k+3]=255;if(gar)g++}
 const passes=I.peelData(p,W2,H2);let left=0;for(let i=3;i<p.length;i+=4)if(p[i]>40)left++;assert.equal(passes,2);assert.equal(left,g,'only the garment remains');
 let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,q=new Uint8ClampedArray(W2*H2*4);for(let i=0;i<q.length;i++)q[i]=i%4==3?255:rnd()*255;assert.equal(I.peelData(q,W2,H2),0,'textured background is left alone')}

// stylist. Scores carry a random tie-break below 0.5, so every check needs a wider margin and is repeated.
{const day=n=>new Date(Date.now()-n*864e5).toISOString().slice(0,10),mk=(id,kind,o)=>{const d=K.KINDS[kind];return{id,kind,cat:d.cat,warmth:d.w,formality:d.f,occ:d.occ,looks:d.looks,rain:d.rain,place:'closet',color:{h:0,s:0,l:.5},...o}},cond={feels:18,pop:0};
 const best=(l,c,occ='daily',look='')=>recommend(l,c,occ,1,null,look)[0]?.set,always=(f,m)=>{for(let i=0;i<25;i++)assert.ok(f(),m)};
 const jeans=mk('jeans','jeans'),track=mk('track','tracksuit'),trous=mk('trous','trousers'),shirt=mk('shirt','shirt'),shirt2=mk('shirt2','shirt'),sneak=mk('sneak','sneakers'),sweat=mk('sweat','sweatshirt');
 always(()=>best([{...shirt,place:'laundry'},shirt2,jeans],cond).top.id==='shirt2','laundry is never suggested');assert.deepEqual(recommend([{...shirt,place:'laundry'},jeans],cond),[]);
 always(()=>best([shirt,shirt2,jeans],{...cond,last:{shirt:day(0)}}).top.id==='shirt2','just worn, in the closet: rest it');
 {const s=l=>recommend(l,{...cond,last:{shirt:day(0)}},'daily',1,'shirt')[0].score,twin={...shirt,id:'shirt2',warmth:2};
  const chair=s([{...shirt,place:'chair'},twin,jeans]),alone=s([{...shirt,place:'chair'},jeans]),closet=s([shirt,jeans]);assert.ok(chair-closet>2.4&&alone-closet>2.4,`on the chair it is not rested: ${chair}, ${alone}, closet ${closet}`)}
 // a blazer does not go with tracksuit trousers, unless the style is streetwear
 {const l=[shirt,mk('blazer','blazer'),track,trous,sneak];always(()=>{const s=best(l,{feels:17,pop:0},'work');return !(s.outer&&s.bottom.id==='track')},'blazer with tracksuit trousers');
  const sc=look=>recommend([shirt,mk('blazer','blazer'),track],{feels:17,pop:0},'daily',9,'blazer',look)[0].score;assert.ok(sc('streetwear')-sc('')>2,'streetwear allows the mix')}
 always(()=>best([mk('t','tshirt'),mk('sp','sportshirt'),track,trous],cond,'sport').top.id==='sp','sport');
 always(()=>best([sweat,jeans,mk('bm','bomber'),mk('wb','raincoat',{warmth:3})],{feels:12,pop:90}).outer?.id==='wb','rain: the raincoat');assert.equal(K.KINDS.boots.rain,true);
 assert.ok(recommend([mk('n','tshirt',{formality:undefined}),jeans],cond).length,'items without formality still work');
 // layers follow the temperature; the coat is not needed; the shop check always shows the candidate
 {const l=['tshirt','sweater','coat','jeans','sneakers'].map(k=>mk(k,k)),ids=s=>[s.top,s.mid,s.outer].map(i=>i?.id);always(()=>ids(best(l,{feels:-3,pop:0})).join()==='tshirt,sweater,coat','cold: three layers');always(()=>ids(best(l,{feels:28,pop:0})).join()===',,'.replace(/^/,'tshirt'),'hot: a T-shirt');
  assert.ok(recommend(l,{feels:28,pop:0},'daily',3,'coat').every(r=>r.set.outer.id==='coat'));assert.equal(best([mk('sweater','sweater'),jeans],cond).mid.id,'sweater','a sweater alone is enough');
  const {note}=await import('../web/js/recommend.js');assert.ok(note(best([mk('sweater','sweater'),jeans],cond),cond).length>5)}
 // speed with a full wardrobe
 const big=[];for(let i=0;i<80;i++)big.push(mk('i'+i,['tshirt','shirt','sweater','hoodie','polo','jeans','chinos','trousers','jacket','coat','sneakers','boots'][i%12],{color:{h:i*37%360,s:i%3/3,l:.5}}));const t0=performance.now();recommend(big,cond);const ms=performance.now()-t0;assert.ok(ms<3000,'80 items: '+ms);console.log('80 items ranked in',Math.round(ms),'ms')}

// bulk upload: pairing by name and guessing the type
{const {pairFiles,guessKind}=await import('../web/js/views/bulk.js'),P=(...n)=>pairFiles(n.map(name=>({name}))).map(r=>[r.base,r.front?.name,r.back?.name]);
 assert.deepEqual(P('Camisa Blava_davant.png','x.png','camisa blava_darrere.PNG','tee-front.webp','tee-back.webp'),[['Camisa Blava','Camisa Blava_davant.png','camisa blava_darrere.PNG'],['x','x.png',undefined],['tee','tee-front.webp','tee-back.webp']]);
 assert.deepEqual(P('a_back.png'),[['a',undefined,'a_back.png']]);assert.equal(P('a_front.png','a_front.png').length,2);assert.equal(P('a_front (1).png','a_front (2).png','a_back (2).png').length,2);assert.equal(P('img.png','img.jpg').length,2,'files without a suffix are never merged');
 assert.deepEqual(['samarreta de tirants blanca','Hoodie_negra','dessuadora amb caputxa','bufanda','IMG_123','texans zara'].map(guessKind),['tank','hoodie','hoodie','scarf','','jeans'])}

// what ships: translations, offline list, no inline scripts, demo files, licences
{const ROOT='web/js',seen=new Set(),walk=f=>{if(seen.has(f))return;seen.add(f);for(const m of readFileSync(f,'utf8').matchAll(/(?:from|import\()\s*'(\.[^']+)'/g))walk(join(dirname(f),m[1]))};walk(join(ROOT,'main.js'));
 const code=[...seen].filter(f=>!f.endsWith('i18n.js')).map(f=>readFileSync(f,'utf8')).join('\n'),src=readFileSync(join(ROOT,'i18n.js'),'utf8'),keys=[...src.matchAll(/'([\w.]+)':\['/g)].map(m=>m[1]),used=new Set([...code.matchAll(/'([\w.]+)'/g)].map(m=>m[1]));
 for(const p of ['nav','cat'])for(const k of keys)if(k.startsWith(p+'.'))used.add(k);const dyn={kind:Object.keys(K.KINDS),sub:Object.keys(K.ACCS),occ:K.OCCS,look:[...K.LOOKS,'any'],place:K.PLACES,lay:K.UPPER,slot:['work','gym','out','home','other'],form:[1,2,3,4,5],warm:[1,2,3,4,5],sort:['type','recent','name','idle'],empty:['all','find',...K.PLACES]};
 for(const [p,l] of Object.entries(dyn))for(const k of l){assert.ok(keys.includes(`${p}.${k}`),`missing ${p}.${k}`);used.add(`${p}.${k}`)}
 for(const k of ['acc1','acc2','acc3','step1','step2','step3'])used.add(k);
 assert.deepEqual(keys.filter(k=>!used.has(k)),[],'orphan translations');assert.equal(new Set(keys).size,keys.length,'repeated translations');
 assert.deepEqual([...code.matchAll(/\bt\('([\w.]+)'/g)].map(m=>m[1]).filter(k=>!keys.includes(k)&&!/^(nav|kind|sub|cat|occ|look|sort|place|lay|empty|form|warm|slot)\.$|^step$/.test(k)),[],'missing translations');
 const {both}=await import('../web/js/i18n.js');for(const k of keys)assert.ok(both(k).length===2&&both(k).every(Boolean),k+' needs both languages');
 const sw=readFileSync('web/sw.js','utf8'),shell=new Function(sw.match(/const SHELL=[\s\S]*?\];/)[0]+'return SHELL')();for(const f of shell)assert.ok(f==='./'||existsSync('web/'+f),'offline list: '+f);
 for(const f of seen)assert.ok(shell.includes(relative('web',f).replaceAll('\\','/')),'not available offline: '+f);
 const html=readFileSync('web/index.html','utf8');assert.ok([...html.matchAll(/<script([^>]*)>/g)].every(m=>m[1].includes('src=')),'the security policy blocks inline scripts');
 const demo=JSON.parse(readFileSync('web/demo/demo.json','utf8')),files=demo.flatMap(d=>[d.front,d.back].filter(Boolean));for(const d of demo)assert.ok(K.KINDS[d.kind],d.name);assert.deepEqual(readdirSync('web/demo').filter(f=>f!=='demo.json').sort(),[...files].sort(),'demo files');
 assert.ok(readFileSync('web/vendor/fonts/LICENSE-doto.txt','utf8').includes('SIL Open Font License'))}
console.log('unit ok');
