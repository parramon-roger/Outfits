import {t} from './i18n.js';
import {layerOf,UPPER} from './kinds.js';
// Rule-based stylist. Pure function: (items, conditions, template) -> ranked outfits. Swap for ML later without touching views.
export const TEMPLATES={casual:'Casual',work:'Work',training:'Training',night:'Going out',travel:'Travel'};
const TAG={casual:'casual',work:'work',training:'sport',night:'night',travel:'casual'};
const upperT=f=>f<0?8:f<5?7:f<10?6:f<15?5:f<20?3.5:f<25?2:1;   // wanted warmth of all upper layers together
const lowerT=f=>f<8?4:f<16?3:f<24?2:1;
const neutral=i=>[i.color,i.colorB].filter(Boolean).every(c=>c.s<.2);
export const LOOKS={classic:1,minimalist:1,old_money:1,streetwear:1,sporty:1,smart_casual:1};
export const SUBS=['watch','scarf','gloves','cap','bag','earrings','bracelet','ring','piercing','sunglasses','other'];
// palette rule per look: score added to a whole outfit
const nb=s=>s.filter(i=>!neutral(i)).length;
const PAL={minimalist:s=>-3*nb(s),old_money:s=>-3*s.filter(i=>[i.color,i.colorB].some(c=>c&&c.s>.45)).length,classic:s=>-2*Math.max(0,nb(s)-1),streetwear:s=>nb(s)};
function accs(items,set,{feels,pop},look){
  const worn=Object.values(set).filter(Boolean),r={},jw=['watch','bracelet','ring','earrings','piercing'];
  const sc=a=>(feels<10&&['scarf','gloves','cap'].includes(a.sub)?4:0)+(pop>=50&&a.sub==='bag'?2:0)+(feels>=22&&pop<30&&['sunglasses','cap'].includes(a.sub)?3:0)+(jw.includes(a.sub)?1:0)+(look&&a.looks?.includes(look)?2:0)-(worn.some(w=>clash(a,w))?2:0);
  const c=items.filter(i=>i.cat==='acc').map(a=>[a,sc(a)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),seen=new Set(),pick=[];
  for(const [a] of c)if(!seen.has(a.sub)&&pick.length<3){seen.add(a.sub);pick.push(a)}
  pick.forEach((a,i)=>r['acc'+(i+1)]=a);return r}
const SL=['top','mid','outer','bottom','shoes'];
const hs=i=>[i.color,i.colorB].filter(c=>c&&c.s>=.2).map(c=>c.h),hc=(x,y)=>{const d=Math.min(Math.abs(x-y),360-Math.abs(x-y));return d>35&&d<150};
export const clash=(a,b)=>hs(a).some(x=>hs(b).some(y=>hc(x,y))); // front and back colours both count
const KEEP=120; // best halves that get combined: keeps big wardrobes fast now that there are three upper layers
export function recommend(items,{feels,pop,last={}},tpl='casual',n=3,must=null,look=''){
  items=items.filter(i=>!i.dirty);
  const by=k=>items.filter(i=>layerOf(i)===k),opt=k=>[null,...by(k)],tag=TAG[tpl],wet=pop>=50;
  const own=i=>{const d=last[i.id]?(Date.now()-new Date(last[i.id]))/864e5:99; // rotate: avoid what was just worn
    return(i.styles?.includes(tag)?3:tpl==='training'?-6:-2)+(look&&i.looks?.includes(look)?3:0)+(d<2?-3:d>30?1:0)};
  const mix=set=>{let sc=look&&PAL[look]?PAL[look](set):0;for(let a=0;a<set.length;a++)for(let c=a+1;c<set.length;c++)if(clash(set[a],set[c]))sc-=2;return sc};
  const has=l=>l.filter(x=>x.all.some(i=>i.id===must)),best=l=>{const m=must?has(l):[];return(m.length?m:l).map(x=>({...x,rank:x.sc+mix(x.all)})).sort((a,b)=>b.rank-a.rank).slice(0,KEEP)};
  // Upper half: any 1st and/or 2nd layer, with or without jacket. Style points are averaged so that extra layers are added for warmth, not for points.
  // A 1st layer hidden under a 2nd one counts half; a sweater with nothing underneath is possible but less likely.
  let up=[],low=[];
  for(const top of opt('top'))for(const mid of opt('mid'))if(top||mid)for(const outer of opt('outer')){const all=[top,mid,outer].filter(Boolean);
    const warm=(top?top.warmth*(mid?.5:1):0)+(mid?.warmth||0)+(outer?.warmth||0);
    up.push({set:{top,mid,outer},all,sc:2*all.reduce((a,i)=>a+own(i),0)/all.length-Math.abs(warm-upperT(feels))*2-(top?0:1.5)+(wet&&outer?.rain?3:0)})}
  const shoes=by('shoes');
  for(const bottom of by('bottom'))for(const s of shoes.length?shoes:[null]){const all=[bottom,s].filter(Boolean);
    low.push({set:{bottom,shoes:s},all,sc:all.reduce((a,i)=>a+own(i),0)-Math.abs(bottom.warmth-lowerT(feels))+(wet&&s?.rain?2:0)})}
  if(must&&!has(up).length&&!has(low).length)return[];
  up=best(up);low=best(low);
  const res=[];for(const u of up)for(const l of low)res.push({set:{...u.set,...l.set},score:u.sc+l.sc+mix([...u.all,...l.all])+Math.random()*.5});
  res.sort((a,b)=>b.score-a.score);const out=[];
  for(const r of res){if(out.every(p=>SL.filter(k=>p.set[k]?.id!==r.set[k]?.id).length>=2))out.push(r);if(out.length>=n)break}
  return(out.length?out:res.slice(0,n)).map(r=>({...r,set:{...r.set,...accs(items,r.set,{feels,pop},look)}}));
}
export const note=(s,c)=>{const b=[`${t('feels')} ${Math.round(c.feels)}°`],up=UPPER.map(k=>s[k]).filter(Boolean).map(i=>i.name);
  if(c.pop>=50)b.push(s.outer?.rain||s.shoes?.rain?t('n.rain1'):t('n.rain2'));
  b.push(up.length>1?t('n.under',{a:up.slice(0,-1).join(' + '),b:up.at(-1)}):t('n.plus',{a:up[0],b:s.bottom.name}));return b.join(' · ')};
export const lookSel=v=>`<select id=look><option value="">${t('look.any')}</option>${Object.keys(LOOKS).map(k=>`<option value=${k} ${v===k?'selected':''}>${t('look.'+k)}</option>`).join('')}</select>`;
