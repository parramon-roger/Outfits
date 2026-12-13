// 2D flat-lay of an outfit {top,bottom,outer,shoes,acc1..acc3} -> HTML
import {t} from './i18n.js';
export const board=s=>{const k=['top','outer','bottom','shoes'].filter(x=>s[x]),a=['acc1','acc2','acc3'].filter(x=>s[x]);
  if(!k.length&&!a.length)return`<p class=mut>${t('nothing')}</p>`;
  const pos={top:`1/1/${s.outer?2:3}/2`,outer:'2/1/3/2',bottom:`1/2/${s.shoes?2:3}/3`,shoes:'2/2/3/3'},im=x=>`<img src="${s[x].cut||s[x].photo}" alt="">`;
  return`<div class=bw><div class=board>${k.map(x=>`<figure style="grid-area:${pos[x]}">${im(x)}</figure>`).join('')}</div>${a.length?`<div class=accs>${a.map(x=>`<figure>${im(x)}</figure>`).join('')}</div>`:''}</div>`};
