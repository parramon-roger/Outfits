// Rule-based stylist. Pure function: (items, conditions, template) -> ranked outfits. Swap for ML later without touching views.
export const TEMPLATES={casual:'Casual',work:'Work',training:'Training',night:'Going out',travel:'Travel'};
const TAG={casual:'casual',work:'work',training:'sport',night:'night',travel:'casual'};
const upperT=f=>f<0?8:f<5?7:f<10?6:f<15?5:f<20?3.5:f<25?2:1;   // wanted warmth of top + outer layer
const lowerT=f=>f<8?4:f<16?3:f<24?2:1;
const neutral=i=>(i.color?.s??0)<.2;
const SL=['top','bottom','outer','shoes'];
export const clash=(a,b)=>{if(neutral(a)||neutral(b))return false;const dh=Math.abs(a.color.h-b.color.h),d=Math.min(dh,360-dh);return d>35&&d<150};
export function recommend(items,{feels,pop},tpl='casual',n=3,must=null){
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
    if(wet){if(o?.rain)sc+=3;if(s?.rain)sc+=2}
    const bold=set.filter(i=>!neutral(i));
    for(let a=0;a<bold.length;a++)for(let c=a+1;c<bold.length;c++){const dh=Math.abs(bold[a].color.h-bold[c].color.h),d=Math.min(dh,360-dh);if(d>35&&d<150)sc-=2}
    res.push({set:{top:t,bottom:b,outer:o,shoes:s},score:sc+Math.random()*.5});
  }
  res.sort((a,b)=>b.score-a.score);const out=[];
  for(const r of res){if(out.every(p=>SL.filter(k=>p.set[k]?.id!==r.set[k]?.id).length>=2))out.push(r);if(out.length>=n)break}
  return out.length?out:res.slice(0,n);
}
export const note=(s,c)=>{const b=[`Feels ${Math.round(c.feels)}°`];
  if(c.pop>=50)b.push(s.outer?.rain||s.shoes?.rain?'rain covered':'rain likely, bring an umbrella');
  b.push(s.outer?`${s.top.name} under ${s.outer.name}`:`${s.top.name} + ${s.bottom.name}`);return b.join(' · ')};
