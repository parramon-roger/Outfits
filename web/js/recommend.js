// Rule-based stylist. recommend() is a pure function: (items, conditions, occasion) -> ranked outfits. Swap for ML later without touching views.
import {t} from './i18n.js';
import {LOOKS,formality,nameOf,OCCS,UPPER,layerOf} from './kinds.js';
import {options} from './ui.js';
const upperT=f=>f<0?8:f<5?7:f<10?6:f<15?5:f<20?3.5:f<25?2:1;   // wanted warmth of all upper layers together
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
const SL=['top','mid','outer','bottom','shoes'];
const KEEP=150; // best upper and lower halves that get combined: with three upper layers, trying everything would be too slow on a phone
const hs=i=>cols(i).filter(c=>c.s>=.2).map(c=>c.h),hc=(x,y)=>{const d=Math.min(Math.abs(x-y),360-Math.abs(x-y));return d>35&&d<150};
export const clash=(a,b)=>hs(a).some(x=>hs(b).some(y=>hc(x,y))); // front and back colours both count
export function recommend(items,{feels,pop,last={}},occ='daily',n=3,must=null,look=''){
  items=items.filter(i=>i.place!=='laundry');
  const wet=pop>=50,rule=RULES[look];
  // A piece on the chair is there to be worn again, so having been worn recently does not count against it.
  const rotate=i=>{const d=last[i.id]?(Date.now()-new Date(last[i.id]))/864e5:99;return d>30?1:d<2&&i.place!=='chair'?-3:0};
  // What each piece scores by itself, worked out once; clashes between two pieces are remembered too.
  const own=i=>({i,f:formality(i),bold:!neutral(i),sc:(i.occ.includes(occ)?3:occ==='sport'?-6:-2)-off(formality(i),RANGE[occ])+rotate(i)+(rule?(i.looks.includes(look)?3:0)-off(formality(i),rule.f):0),hit:new Map()});
  const pair=(x,y)=>{if(!x.bold||!y.bold)return 0;let v=x.hit.get(y);if(v===undefined)x.hit.set(y,v=clash(x.i,y.i)?2:0);return v};
  const by=k=>items.filter(i=>layerOf(i)===k).map(own),opt=k=>[null,...by(k)],uT=upperT(feels),lT=lowerT(feels),gap=rule?.mix||2;
  // Score of a set as a whole: clashes, mixed formality (a blazer with tracksuit trousers) and the colour rule of the style.
  const whole=l=>{let sc=rule?rule.c(l.map(x=>x.i)):0,lo=5,hi=1;for(let a=0;a<l.length;a++){lo=Math.min(lo,l[a].f);hi=Math.max(hi,l[a].f);for(let b=a+1;b<l.length;b++)sc-=pair(l[a],l[b])}return sc-5*Math.max(0,hi-lo-gap)};
  const half=(set,sc)=>{const l=Object.values(set).filter(Boolean);return{set,l,sc,rank:sc+whole(l)}},has=h=>h.l.some(x=>x.i.id===must);
  const best=(hs,must)=>(must?hs.filter(has):hs).sort((a,b)=>b.rank-a.rank).slice(0,KEEP);
  // The 1st and 2nd layers count as one piece (their average), so layers are added for warmth and not to collect points.
  // Under a 2nd layer the 1st warms half as much. A sweater with nothing underneath is possible, but less likely.
  const up=[],low=[],shoes=by('shoes'),O=opt('outer'),M=opt('mid');
  for(const top of opt('top'))for(const mid of M)if(top||mid){const n=top&&mid?(top.sc+mid.sc)/2:(top||mid).sc-(top?0:1.5),w=(top?top.i.warmth*(mid?.5:1):0)+(mid?mid.i.warmth:0);
    for(const outer of O)up.push(half({top,mid,outer},n-Math.abs(w+(outer?outer.i.warmth:0)-uT)*2+(outer?outer.sc+(wet&&outer.i.rain?3:0):0)))}
  for(const bottom of by('bottom'))for(const s of shoes.length?shoes:[null])low.push(half({bottom,shoes:s},bottom.sc-Math.abs(bottom.i.warmth-lT)+(s?s.sc+(wet&&s.i.rain?2:0):0)));
  const inUp=must&&up.some(has),inLow=must&&low.some(has);if(must&&!inUp&&!inLow)return[];
  const U=best(up,inUp),L=best(low,inLow),res=[];
  for(const u of U)for(const l of L){const r={sc:u.sc+l.sc+whole([...u.l,...l.l])+Math.random()*.5};for(const k in u.set)r[k]=u.set[k]&&u.set[k].i;for(const k in l.set)r[k]=l.set[k]&&l.set[k].i;res.push(r)}
  // The best outfit, then the best one that differs from the chosen ones in at least two pieces.
  const out=[],apart=(p,r)=>{let d=0;for(const k of SL)if(p[k]!==r[k])d++;return d>=2};
  while(out.length<n){let best=null;for(const r of res)if((!best||r.sc>best.sc)&&out.every(p=>apart(p,r)))best=r;if(!best)break;out.push(best)}
  return out.map(({sc,...set})=>({score:sc,set:{...set,...accs(items,set,{feels,pop},occ,look)}}))}
export const note=(s,c)=>{const b=[`${t('feels')} ${Math.round(c.feels)}°`],up=UPPER.map(k=>s[k]).filter(Boolean).map(nameOf);
  if(c.pop>=50)b.push(s.outer?.rain||s.shoes?.rain?t('n.rain1'):t('n.rain2'));
  b.push(up.length>1?t('n.under',{a:up.slice(0,-1).join(' + '),b:up.at(-1)}):t('n.plus',{a:up[0],b:nameOf(s.bottom)}));return b.join(' · ')};
// The two pickers shared by Today and Outfit.
export const pickers=S=>`<div class=pick><label>${t('occ')}<select id=occ>${options(OCCS,S.occ,k=>t('occ.'+k))}</select></label><label>${t('look')}<select id=look><option value="">${t('look.any')}</option>${options(LOOKS,S.look,k=>t('look.'+k))}</select></label></div>`;
