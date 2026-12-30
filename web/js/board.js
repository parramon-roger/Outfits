// Outfit on screen. layout() places every piece in cm on the same axis: y = 0 is the shoulder line and x = 0 the centre.
import {t} from './i18n.js';
import {imgCm,torso,nameOf,UPPER} from './kinds.js';
import {url,esc} from './ui.js';
const ACC=['acc1','acc2','acc3'];
// Pieces from back to front. `keep` is the centred share of the width that shows when the piece is under another layer: sleeves spread flat would stick out of it.
export function layout(s){
  const out=[],put=(slot,y)=>{const it=s[slot],h=imgCm(it),w=h*(it.m?.ar||.9);out.push({slot,it,y,h,w,keep:1});return out.at(-1)};
  const upper=slot=>{const it=s[slot],m=it.m||{hood:0,hem:1},p=put(slot,0);p.y=-m.hood*p.h;p.body=(m.hem-m.hood)*p.h;p.chest=p.w*torso(it).share;return p};
  const ups=UPPER.filter(k=>s[k]).map(upper),outer=s.outer&&ups.at(-1),inner=s.top||s.mid?ups[0]:null;
  // Trousers hang from the waist, 12 cm above a normal hem, however long the coat is.
  let y=inner?Math.min(inner.body,80)-12:outer?Math.min(outer.body,70)-12:0;
  if(s.bottom){const b=put('bottom',y);y+=b.h}else y=Math.max(0,...ups.map(p=>p.body));
  if(s.shoes)put('shoes',y+(out.length?1:0));
  // From the outside in: each layer shows less than the one over it, and collars nest, the inner one a little lower.
  for(let i=ups.length-2,room=ups.at(-1)?.chest;i>=0;i--){const p=ups[i];p.y+=3*(ups.length-1-i);room=Math.min(p.chest,room*.9);p.keep=Math.min(1,room/p.w)}
  const Z=['shoes','bottom',...UPPER];out.sort((a,b)=>Z.indexOf(a.slot)-Z.indexOf(b.slot));
  const y0=Math.min(0,...out.map(p=>p.y)),y1=Math.max(1,...out.map(p=>p.y+p.h)),w=Math.max(1,...out.map(p=>p.w));
  return{pieces:out,y0,h:y1-y0,w}}
// Clothes share one stage, at scale. Shoes (seen from the side) and accessories would look odd there: each group has its own frame, fitted to it.
// Any layer with something under it can be taken off with a switch. `turn` adds the front/back button and `back` shows the clothes from behind.
export const board=(s,{turn=false,back=false}={})=>{
  const a=ACC.filter(x=>s[x]),{pieces,y0,h,w}=layout({top:s.top,mid:s.mid,outer:s.outer,bottom:s.bottom});if(!pieces.length&&!s.shoes&&!a.length)return`<p class=mut>${t('nothing')}</p>`;
  const P=v=>(v*100).toFixed(2)+'%',img=(i,cls,st,pic=i.cut)=>`<img class="${cls}" src="${url(pic)}" alt="${esc(nameOf(i))}" style="${st}">`;
  const im=(p,n)=>img(p.it,'pc '+p.slot,`--n:${n};top:${P((p.y-y0)/h)};height:${P(p.h/h)};width:${P(p.w/w)};--cut:${p.keep<1?P((1-p.keep)/2):'-30%'}`,back&&p.it.cutB||p.it.cut);
  const lay=(k,on,off)=>`<label class="lay l-${k}"><input type=checkbox data-l=${k}><span class=a>${on}</span><span class=b>${off}</span></label>`;
  const sw=(s.top&&s.mid?lay('mid',t('mid.on'),t('mid.off')):'')+((s.top||s.mid)&&s.outer?lay('outer',t('coat.on'),t('coat.off')):''),lays=sw?`<div class=lays>${sw}</div>`:'';
  const tn=turn&&pieces.some(p=>p.it.cutB)?`<button class=turn data-turn aria-pressed=${back}>⇄ ${t(back?'seefront':'seeback')}</button>`:'';
  const frame=(k,label,body)=>`<section class="vig ${k}"><h4>${label}</h4><div class=cells>${body}</div></section>`;
  // A watch with its strap laid open is a long strip: it is enlarged around the dial and the strap runs out of the frame.
  const cell=i=>`<figure>${img(i,i.sub==='watch'&&i.m?.ar<.4?'dial':'whole',i.flip?'--flip:-1':'')}</figure>`;
  const side=(s.shoes?frame('v-shoes',t('cat.shoes'),cell(s.shoes)+(s.shoes.view?`<span class=warn>${t('fixphoto')}</span>`:'')):'')+(a.length?frame('v-acc',t('cat.acc'),a.map(x=>cell(s[x])).join('')):'');
  return`<div class=bw><div class=bg>${pieces.length?`<div class=stack>${lays}${tn}<div class=cvs style="--w:${w.toFixed(1)};--h:${h.toFixed(1)}">${pieces.map(im).join('')}</div></div>`:''}${side?`<div class=side>${side}</div>`:''}</div></div>`};
