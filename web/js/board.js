// 2D outfit at real relative scale: each piece's height follows its real length in cm (kinds.js imgCm); shoulders aligned, trousers overlap the top hem.
import {t} from './i18n.js';
import {imgCm} from './kinds.js';
export const board=s=>{const a=['acc1','acc2','acc3'].filter(x=>s[x]),src=x=>x.tr||x.cut||x.photo;
  if(!['top','outer','bottom','shoes'].some(k=>s[k])&&!a.length)return`<p class=mut>${t('nothing')}</p>`;
  const up=[s.top,s.outer].filter(Boolean),uh=Math.max(0,...up.map(imgCm)),bh=s.bottom?imgCm(s.bottom):0,sh=s.shoes?imgCm(s.shoes):0,ov=bh&&uh?12:0,tot=(uh+bh-ov+sh)||1,P=v=>(v/tot*100).toFixed(2)+'%';
  const im=(x,top,h,left,mw)=>`<img src="${src(x)}" alt="" style="top:${top};height:${h};left:${left};max-width:${mw}${x.flip?';transform:translateX(-50%) scaleX(-1)':''}">`;
  let h='';up.forEach((x,i)=>{h+=im(x,'0%',P(imgCm(x)),up.length>1?(i?'75%':'25%'):'50%',up.length>1?'48%':'100%')});
  if(s.bottom)h+=im(s.bottom,P(uh-ov),P(bh),'50%','100%');
  if(s.shoes)h+=im(s.shoes,P(uh-ov+bh),P(sh),'50%','100%');
  const acc=a.map(x=>`<figure><img src="${src(s[x])}" alt="" style="height:${Math.min(100,imgCm(s[x])/30*100).toFixed(0)}%"></figure>`).join('');
  return`<div class=bw>${up.length||bh||sh?`<div class=stack><div class=cvs>${h}</div></div>`:''}${a.length?`<div class=accs>${acc}</div>`:''}</div>`};
