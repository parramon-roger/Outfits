// Photo -> 3D, free and in-browser: each cut-out is "inflated" into a pillow-like shell from its own silhouette
// (distance transform -> depth), textured with the photo on the front and a darkened copy on the back. A ghost-mannequin look.
// Contract for better back-ends: async garments({top,bottom,outer,shoes}) -> {group,height}
import * as T from 'three';
import {cutout,toCanvas} from './image.js';
import {layout} from './board.js';
const DP={top:.1,under:.055,outer:.14,bottom:.09,shoes:.05},cache=new WeakMap();
// Cut-outs are stored tight: a margin lets the shell close at the edges. Front and back are drawn into the same frame, so their outlines meet.
const PAD=1.08;
async function prep(it){if(cache.has(it.cut))return cache.get(it.cut);
  const raw=await toCanvas(it.cut),W=Math.round(raw.width*PAD),H=Math.round(raw.height*PAD);
  const tex=src=>{const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(src,(W-raw.width)/2,(H-raw.height)/2,raw.width,raw.height);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
  const tx=tex(it.m?.opaque?cutout(raw,512):raw),txB=it.cutB?tex(await toCanvas(it.cutB)):null,r={c:tx.image,tx,txB,W,H};cache.set(it.cut,r);return r}
function shell(p,cat,h,keep){
  const ph=h*PAD,pw=ph*p.W/p.H,gw=80,gh=Math.round(gw*p.H/p.W),cv=document.createElement('canvas');cv.width=gw;cv.height=gh;
  const cx=cv.getContext('2d');cx.drawImage(p.c,0,0,gw,gh);const a=cx.getImageData(0,0,gw,gh).data,N=gw*gh,d=new Float32Array(N);
  for(let i=0;i<N;i++)d[i]=a[i*4+3]>100&&Math.abs(i%gw/(gw-1)-.5)<=keep/PAD/2?1e4:0;
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const i=y*gw+x;let v=d[i];if(!v)continue;if(x)v=Math.min(v,d[i-1]+1);if(y){v=Math.min(v,d[i-gw]+1);if(x)v=Math.min(v,d[i-gw-1]+1.4);if(x<gw-1)v=Math.min(v,d[i-gw+1]+1.4)}d[i]=v}
  for(let y=gh-1;y>=0;y--)for(let x=gw-1;x>=0;x--){const i=y*gw+x;let v=d[i];if(!v)continue;if(x<gw-1)v=Math.min(v,d[i+1]+1);if(y<gh-1){v=Math.min(v,d[i+gw]+1);if(x<gw-1)v=Math.min(v,d[i+gw+1]+1.4);if(x)v=Math.min(v,d[i+gw-1]+1.4)}d[i]=v}
  const mk=(s,fl)=>{const pos=new Float32Array(N*3),uv=new Float32Array(N*2),idx=[];
    for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const i=y*gw+x;pos.set([(x/(gw-1)-.5)*pw,(.5-y/(gh-1))*ph,s*DP[cat]*Math.sqrt(Math.max(Math.min(d[i],13)-1,0)/12)],i*3);uv.set([fl?1-x/(gw-1):x/(gw-1),1-y/(gh-1)],i*2)}
    for(let y=0;y<gh-1;y++)for(let x=0;x<gw-1;x++){const A=y*gw+x,B=A+1,C=A+gw,D=C+1;if(d[A]||d[B]||d[C]||d[D])s>0?idx.push(A,C,B,B,C,D):idx.push(A,B,C,B,D,C)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g};
  const grp=new T.Group(),f=new T.Mesh(mk(1),new T.MeshStandardMaterial({map:p.tx,alphaTest:.5,roughness:.9})),b=new T.Mesh(mk(-1,!!p.txB),new T.MeshStandardMaterial({map:p.txB||p.tx,alphaTest:.5,roughness:.95,color:p.txB?0xffffff:0x9a9a9a}));
  grp.add(f,b);return grp}
// Same positions as the 2D board (cm -> m). Pieces share one axis, so a coat is a deeper shell around a thinner, sleeveless top.
export async function garments(o){
  const out=new T.Group(),{pieces,y0,h}=layout(o);
  for(const p of pieces){const g=shell(await prep(p.it),p.keep<1?'under':p.slot,p.h/100,p.keep);if(p.it.flip)g.scale.x=-1;g.position.y=-(p.y+p.h/2)/100;out.add(g)}
  out.position.y=(y0+h)/100;return{group:out,height:h/100}}
