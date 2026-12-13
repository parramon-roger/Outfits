// 2D flat-lay of an outfit: {top,bottom,outer,shoes} -> HTML
export const board=s=>{const k=['top','outer','bottom','shoes'].filter(x=>s[x]);
  if(!k.length)return'<p class=mut>Nothing selected yet.</p>';
  const pos={top:`1/1/${s.outer?2:3}/2`,outer:'2/1/3/2',bottom:`1/2/${s.shoes?2:3}/3`,shoes:'2/2/3/3'};
  return`<div class=board>${k.map(x=>`<figure style="grid-area:${pos[x]}"><img src="${s[x].cut||s[x].photo}" alt="${x}"></figure>`).join('')}</div>`};
export const toSet=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v));
