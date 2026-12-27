// Rule-based stylist. recommend() is a pure function: (items, conditions, occasion) -> ranked outfits. Swap for ML later without touching views.
import {t} from './i18n.js';
import {LOOKS,formality,nameOf,OCCS} from './kinds.js';
import {options} from './ui.js';
const upperT=f=>f<0?8:f<5?7:f<10?6:f<15?5:f<20?3.5:f<25?2:1;   // wanted warmth of top + outer layer
const lowerT=f=>f<8?4:f<16?3:f<24?2:1;
const cols=i=>[i.color,i.colorB].filter(Boolean),neutral=i=>cols(i).every(c=>c.s<.2);
const hues=(i,a,b)=>cols(i).every(c=>c.s<.2||(c.h>=a&&c.h<=b)),bold=s=>s.filter(i=>!neutral(i)).length,vivid=(s,x)=>s.filter(i=>cols(i).some(c=>c.s>x)).length;
// Formality range of each occasion, and rule of each style: f = formality range, mix = widest formality gap it accepts, c = colour score of the outfit.
const RANGE={daily:[1,4],work:[2,5],sport:[1,2],out:[2,5],formal:[4,5],travel:[1,4],home:[1,3],outdoor:[1,3]};
const RULES={
 classic:{f:[2,5],c:s=>-2*Math.max(0,bold(s)-1)},
 minimalist:{f:[2,4],c:s=>-3*bold(s)},
 old_money:{f:[3,5],c:s=>-3*vivid(s,.45)},
 smart_casual:{f:[2,4],c:s=>-1.5*Math.max(0,bold(s)-1)},
 streetwear:{f:[1,3],mix:4,c:s=>bold(s)},
 sporty:{f:[1,2],c:()=>0},
 workwear:{f:[2,3],c:s=>-2*s.filter(i=>!hues(i,20,60)&&!hues(i,190,250)).length},
 preppy:{f:[3,4],c:s=>bold(s)<=2?bold(s):4-bold(s)*2},
 vintage:{f:[2,4],c:s=>s.filter(i=>!neutral(i)&&hues(i,10,60)).length-2*vivid(s,.65)},
 gorpcore:{f:[1,3],c:s=>bold(s)===1?2:-2*Math.max(0,bold(s)-2)}};
const off=(f,[a,b])=>f<a?a-f:f>b?f-b:0;
function accs(items,set,{feels,pop},occ,look){
  const worn=Object.values(set).filter(Boolean),r={},jw=['watch','bracelet','ring','earrings','piercing'];
  const sc=a=>(feels<10&&['scarf','gloves','cap'].includes(a.sub)?4:0)+(pop>=50&&a.sub==='bag'?2:0)+(feels>=22&&pop<30&&['sunglasses','cap'].includes(a.sub)?3:0)+(jw.includes(a.sub)?1:0)+(look&&a.looks.includes(look)?2:0)-(a.occ.includes(occ)?0:3)-(worn.some(w=>clash(a,w))?2:0);
  const c=items.filter(i=>i.cat==='acc').map(a=>[a,sc(a)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),seen=new Set(),pick=[];
  for(const [a] of c)if(!seen.has(a.sub)&&pick.length<3){seen.add(a.sub);pick.push(a)}
  pick.forEach((a,i)=>r['acc'+(i+1)]=a);return r}
const SL=['top','bottom','outer','shoes'];
const hs=i=>cols(i).filter(c=>c.s>=.2).map(c=>c.h),hc=(x,y)=>{const d=Math.min(Math.abs(x-y),360-Math.abs(x-y));return d>35&&d<150};
export const clash=(a,b)=>hs(a).some(x=>hs(b).some(y=>hc(x,y))); // front and back colours both count
export function recommend(items,{feels,pop,last={}},occ='daily',n=3,must=null,look=''){
  items=items.filter(i=>i.place!=='laundry');
  const by=c=>items.filter(i=>i.cat===c),wet=pop>=50,rule=RULES[look];
  const tops=by('top'),bots=by('bottom'),shoes=by('shoes');
  if(!tops.length||!bots.length)return[];
  // A piece on the chair is meant to be worn again: being worn recently only counts against it when the closet has no equivalent (same type and warmth).
  const twin=i=>items.some(x=>x.id!==i.id&&x.place!=='chair'&&x.cat===i.cat&&x.kind===i.kind&&x.warmth===i.warmth);
  const rotate=i=>{const d=last[i.id]?(Date.now()-new Date(last[i.id]))/864e5:99;return d>30?1:d<2&&(i.place!=='chair'||!twin(i))?-3:0};
  // What each piece scores by itself, worked out once; clashes between two pieces are remembered too. A full wardrobe has over 100,000 combinations.
  const own=i=>({i,f:formality(i),bold:!neutral(i),sc:(i.occ.includes(occ)?3:occ==='sport'?-6:-2)-off(formality(i),RANGE[occ])+rotate(i)+(rule?(i.looks.includes(look)?3:0)-off(formality(i),rule.f):0),hit:new Map()});
  const pair=(x,y)=>{if(!x.bold||!y.bold)return 0;let v=x.hit.get(y);if(v===undefined)x.hit.set(y,v=clash(x.i,y.i)?2:0);return v};
  const T=tops.map(own),B=bots.map(own),O=[null,...by('outer').map(own)],S=shoes.length?shoes.map(own):[null],res=[],uT=upperT(feels),lT=lowerT(feels),gap=rule?.mix||2;
  for(const t of T)for(const b of B){const tb=t.sc+b.sc-pair(t,b)-Math.abs(b.i.warmth-lT);
    for(const o of O){const tbo=tb-Math.abs(t.i.warmth+(o?o.i.warmth:0)-uT)*2+(o?o.sc-pair(t,o)-pair(b,o)+(wet&&o.i.rain?3:0):0),lo=Math.min(t.f,b.f,o?o.f:5),hi=Math.max(t.f,b.f,o?o.f:1);
      for(const s of S){
        if(must&&t.i.id!==must&&b.i.id!==must&&o?.i.id!==must&&s?.i.id!==must)continue;
        let sc=tbo-5*Math.max(0,Math.max(hi,s?s.f:1)-Math.min(lo,s?s.f:5)-gap); // a blazer with tracksuit trousers
        if(s)sc+=s.sc-pair(t,s)-pair(b,s)-(o?pair(o,s):0)+(wet&&s.i.rain?2:0);
        if(rule)sc+=rule.c([t,b,o,s].filter(Boolean).map(x=>x.i));
        res.push({top:t.i,bottom:b.i,outer:o&&o.i,shoes:s&&s.i,sc:sc+Math.random()*.5})}}}
  // The best outfit, then the best one that differs from the chosen ones in at least two pieces.
  const out=[],apart=(p,r)=>{let d=0;for(const k of SL)if(p[k]!==r[k])d++;return d>=2};
  while(out.length<n){let best=null;for(const r of res)if((!best||r.sc>best.sc)&&out.every(p=>apart(p,r)))best=r;if(!best)break;out.push(best)}
  return out.map(({sc,...set})=>({score:sc,set:{...set,...accs(items,set,{feels,pop},occ,look)}}))}
export const note=(s,c)=>{const b=[`${t('feels')} ${Math.round(c.feels)}°`];
  if(c.pop>=50)b.push(s.outer?.rain||s.shoes?.rain?t('n.rain1'):t('n.rain2'));
  b.push(s.outer?t('n.under',{a:nameOf(s.top),b:nameOf(s.outer)}):t('n.plus',{a:nameOf(s.top),b:nameOf(s.bottom)}));return b.join(' · ')};
// The two pickers shared by Today and Outfit.
export const pickers=S=>`<div class=pick><label>${t('occ')}<select id=occ>${options(OCCS,S.occ,k=>t('occ.'+k))}</select></label><label>${t('look')}<select id=look><option value="">${t('look.any')}</option>${options(LOOKS,S.look,k=>t('look.'+k))}</select></label></div>`;
