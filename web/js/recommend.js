import {t} from './i18n.js';
// Rule-based stylist. Pure function: (items, conditions, template) -> ranked outfits. Swap for ML later without touching views.
export const TEMPLATES={casual:'Casual',work:'Work',training:'Training',night:'Going out',travel:'Travel'};
const TAG={casual:'casual',work:'work',training:'sport',night:'night',travel:'casual'};
const upperT=f=>f<0?8:f<5?7:f<10?6:f<15?5:f<20?3.5:f<25?2:1;   // wanted warmth of top + outer layer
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
const SL=['top','bottom','outer','shoes'];
const hs=i=>[i.color,i.colorB].filter(c=>c&&c.s>=.2).map(c=>c.h),hc=(x,y)=>{const d=Math.min(Math.abs(x-y),360-Math.abs(x-y));return d>35&&d<150};
export const clash=(a,b)=>hs(a).some(x=>hs(b).some(y=>hc(x,y))); // front and back colours both count
export function recommend(items,{feels,pop,last={}},tpl='casual',n=3,must=null,look=''){
  items=items.filter(i=>!i.dirty);
  const by=c=>items.filter(i=>i.cat===c),tag=TAG[tpl],wet=pop>=50;
  const tops=by('top'),bots=by('bottom'),outs=[null,...by('outer')],shoes=by('shoes');
  if(!tops.length||!bots.length)return[];
  const res=[];
  for(const t of tops)for(const b of bots)for(const o of outs)for(const s of shoes.length?shoes:[null]){
    if(must&&![t,b,o,s].some(i=>i?.id===must))continue;const set=[t,b,o,s].filter(Boolean);let sc=0;
    sc-=Math.abs(t.warmth+(o?o.warmth:0)-upperT(feels))*2;
    sc-=Math.abs(b.warmth-lowerT(feels));
    for(const i of set)sc+=i.styles?.includes(tag)?3:(tpl==='training'?-6:-2);
    for(const i of set){const d=last[i.id]?(Date.now()-new Date(last[i.id]))/864e5:99;sc+=d<2?-3:d>30?1:0} // rotate: avoid what was just worn
    if(look){for(const i of set)if(i.looks?.includes(look))sc+=3;sc+=PAL[look]?.(set)||0}
    if(wet){if(o?.rain)sc+=3;if(s?.rain)sc+=2}
    const bold=set.filter(i=>!neutral(i));
    for(let a=0;a<bold.length;a++)for(let c=a+1;c<bold.length;c++){if(clash(bold[a],bold[c]))sc-=2}
    res.push({set:{top:t,bottom:b,outer:o,shoes:s},score:sc+Math.random()*.5});
  }
  res.sort((a,b)=>b.score-a.score);const out=[];
  for(const r of res){if(out.every(p=>SL.filter(k=>p.set[k]?.id!==r.set[k]?.id).length>=2))out.push(r);if(out.length>=n)break}
  return(out.length?out:res.slice(0,n)).map(r=>({...r,set:{...r.set,...accs(items,r.set,{feels,pop},look)}}));
}
export const note=(s,c)=>{const b=[`${t('feels')} ${Math.round(c.feels)}°`];
  if(c.pop>=50)b.push(s.outer?.rain||s.shoes?.rain?t('n.rain1'):t('n.rain2'));
  b.push(s.outer?t('n.under',{a:s.top.name,b:s.outer.name}):t('n.plus',{a:s.top.name,b:s.bottom.name}));return b.join(' · ')};
export const lookSel=v=>`<select id=look><option value="">${t('look.any')}</option>${Object.keys(LOOKS).map(k=>`<option value=${k} ${v===k?'selected':''}>${t('look.'+k)}</option>`).join('')}</select>`;
