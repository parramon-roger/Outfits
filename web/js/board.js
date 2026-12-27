// 2D outfit at real relative scale. layout() places every piece in cm on the same axis: y = 0 is the shoulder line and x = 0 the centre.
import {t} from './i18n.js';
import {imgCm,torso,nameOf} from './kinds.js';
import {url,esc} from './ui.js';
const ACC=['acc1','acc2','acc3'];
// Pieces from back to front. `keep` is the centred share of the width that shows when the piece is under a coat: sleeves spread flat would stick out of it.
export function layout(s){
  const out=[],put=(slot,y)=>{const it=s[slot],h=imgCm(it),w=h*(it.m?.ar||.9);out.push({slot,it,y,h,w,keep:1});return out.at(-1)};
  const upper=slot=>{const it=s[slot],m=it.m||{hood:0,hem:1},p=put(slot,0);p.y=-m.hood*p.h;p.body=(m.hem-m.hood)*p.h;p.chest=p.w*torso(it).share;return p};
  const top=s.top&&upper('top'),outer=s.outer&&upper('outer');
  // Trousers hang from the waist, 12 cm above a normal hem, however long the coat is.
  let y=top?Math.min(top.body,80)-12:outer?Math.min(outer.body,70)-12:0;
  if(s.bottom){const b=put('bottom',y);y+=b.h}else if(top||outer)y=Math.max(top?.body||0,outer?.body||0);
  if(s.shoes)put('shoes',y+(out.length?1:0));
  if(top&&outer){top.y+=3;top.keep=Math.min(1,Math.min(top.chest,outer.chest*.9)/top.w)} // collars nest: the inner one sits a little lower
  const Z=['shoes','bottom','top','outer'];out.sort((a,b)=>Z.indexOf(a.slot)-Z.indexOf(b.slot));
  const y0=Math.min(0,...out.map(p=>p.y)),y1=Math.max(1,...out.map(p=>p.y+p.h)),w=Math.max(1,...out.map(p=>p.w));
  return{pieces:out,y0,h:y1-y0,w}}
export const board=s=>{
  const a=ACC.filter(x=>s[x]),{pieces,y0,h,w}=layout(s);if(!pieces.length&&!a.length)return`<p class=mut>${t('nothing')}</p>`;
  const P=v=>(v*100).toFixed(2)+'%';
  const im=p=>`<img class="pc ${p.slot}" src="${url(p.it.cut)}" alt="${esc(nameOf(p.it))}" style="top:${P((p.y-y0)/h)};height:${P(p.h/h)};width:${P(p.w/w)};--cut:${p.keep<1?P((1-p.keep)/2):'-6%'}${p.it.flip?';--flip:-1':''}">`;
  const coat=s.top&&s.outer?`<label class=lay><input type=checkbox><span class=a>${t('coat.on')}</span><span class=b>${t('coat.off')}</span></label>`:'';
  const warn=s.shoes?.view?`<span class=warn>${t('fixphoto')}</span>`:'';
  return`<div class=bw>${pieces.length?`<div class=stack>${coat}${warn}<div class=cvs style="--w:${w.toFixed(1)};--h:${h.toFixed(1)}">${pieces.map(im).join('')}</div></div>`:''}${a.length?`<div class=accs>${a.map(x=>`<figure><img src="${url(s[x].cut)}" alt="${esc(nameOf(s[x]))}" style="height:${Math.min(100,imgCm(s[x])/30*100).toFixed(0)}%"></figure>`).join('')}</div>`:''}</div>`};
