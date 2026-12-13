// 2D outfit stacked like a shop flat-lay. Row heights follow real relative garment sizes (HT), pieces use their tight crop (it.tr).
import {t} from './i18n.js';
const HT={top:.62,outer:.72,bottom:.95,shoes:.24};
export const board=s=>{const a=['acc1','acc2','acc3'].filter(x=>s[x]),im=x=>`<img src="${x.tr||x.cut||x.photo}" alt="">`;
  if(!['top','outer','bottom','shoes'].some(k=>s[k])&&!a.length)return`<p class=mut>${t('nothing')}</p>`;
  const two=s.top&&s.outer,rows=[];
  if(s.top||s.outer)rows.push(['r1'+(two?' two':''),s.top&&!s.outer?HT.top:HT.outer,two?im(s.top)+im(s.outer):im(s.outer||s.top)]);
  if(s.bottom)rows.push(['r2',HT.bottom,im(s.bottom)]);
  if(s.shoes)rows.push(['r3',HT.shoes,im(s.shoes)]);
  return`<div class=bw><div class=stack>${rows.map(([c,h,x])=>`<div class="${c}" style="flex:${h}">${x}</div>`).join('')}</div>${a.length?`<div class=accs>${a.map(x=>`<figure>${im(s[x])}</figure>`).join('')}</div>`:''}</div>`};
