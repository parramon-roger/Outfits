// Photo -> 3D, free and in-browser: each cut-out is "inflated" into a pillow-like shell from its own silhouette
// (distance transform -> depth), textured with the photo on the front and a darkened copy on the back. A ghost-mannequin look.
// Contract for better back-ends: async garments({top,bottom,outer,shoes}) -> {group,height}
import * as T from 'three';
import {cutout,toCanvas} from './image.js';
const HT={top:.62,outer:.72,bottom:.95,shoes:.2},DP={top:.1,outer:.13,bottom:.09,shoes:.07},cache=new Map();
async function prep(it){const src=it.cut||it.photo,k=it.id+src.length+(it.cutB?it.cutB.length:0);if(cache.has(k))return cache.get(k);
  const c=it.cut?await toCanvas(it.cut):await cutout(it.photo,512),W=c.width,H=c.height,a=c.getContext('2d').getImageData(0,0,W,H).data;
  let x0=W,x1=0,y0=H,y1=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(a[(y*W+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
  let txB=null;if(it.cutB){txB=new T.CanvasTexture(await toCanvas(it.cutB));txB.colorSpace=T.SRGBColorSpace;txB.anisotropy=4}
  const r={c,tx,txB,W,H,bh:Math.max(1,y1-y0+1),cy:(y0+y1)/2/H,cx:(x0+x1)/2/W};cache.set(k,r);return r}
function shell(p,cat,h){
  const k=h/p.bh,pw=p.W*k,ph=p.H*k,gw=80,gh=Math.round(gw*p.H/p.W),cv=document.createElement('canvas');cv.width=gw;cv.height=gh;
  const cx=cv.getContext('2d');cx.drawImage(p.c,0,0,gw,gh);const a=cx.getImageData(0,0,gw,gh).data,N=gw*gh,d=new Float32Array(N);
  for(let i=0;i<N;i++)d[i]=a[i*4+3]>100?1e4:0;
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const i=y*gw+x;let v=d[i];if(!v)continue;if(x)v=Math.min(v,d[i-1]+1);if(y){v=Math.min(v,d[i-gw]+1);if(x)v=Math.min(v,d[i-gw-1]+1.4);if(x<gw-1)v=Math.min(v,d[i-gw+1]+1.4)}d[i]=v}
  for(let y=gh-1;y>=0;y--)for(let x=gw-1;x>=0;x--){const i=y*gw+x;let v=d[i];if(!v)continue;if(x<gw-1)v=Math.min(v,d[i+1]+1);if(y<gh-1){v=Math.min(v,d[i+gw]+1);if(x<gw-1)v=Math.min(v,d[i+gw+1]+1.4);if(x)v=Math.min(v,d[i+gw-1]+1.4)}d[i]=v}
  const mk=(s,fl)=>{const pos=new Float32Array(N*3),uv=new Float32Array(N*2),idx=[];
    for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const i=y*gw+x;pos.set([(x/(gw-1)-.5)*pw,(.5-y/(gh-1))*ph,s*DP[cat]*Math.sqrt(Math.max(Math.min(d[i],13)-1,0)/12)],i*3);uv.set([fl?1-x/(gw-1):x/(gw-1),1-y/(gh-1)],i*2)}
    for(let y=0;y<gh-1;y++)for(let x=0;x<gw-1;x++){const A=y*gw+x,B=A+1,C=A+gw,D=C+1;if(d[A]||d[B]||d[C]||d[D])s>0?idx.push(A,C,B,B,C,D):idx.push(A,B,C,B,D,C)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g};
  const grp=new T.Group(),f=new T.Mesh(mk(1),new T.MeshStandardMaterial({map:p.tx,alphaTest:.5,roughness:.9})),b=new T.Mesh(mk(-1,!!p.txB),new T.MeshStandardMaterial({map:p.txB||p.tx,alphaTest:.5,roughness:.95,color:p.txB?0xffffff:0x9a9a9a}));
  for(const m of[f,b])m.position.set(-(p.cx-.5)*pw,-(.5-p.cy)*ph,0);grp.add(f,b);return grp}
export async function garments(o){
  const out=new T.Group();let cur=0;
  const add=async(it,cat,h,z,ov)=>{const g=shell(await prep(it),cat,h);g.position.set(0,cur-h/2,z);out.add(g);if(ov!==null)cur-=h*(1-ov)};
  if(o.top&&o.outer){await add(o.outer,'outer',HT.outer,-.12,null);await add(o.top,'top',HT.top,.02,.06)}
  else if(o.top||o.outer)await add(o.top||o.outer,o.top?'top':'outer',o.top?HT.top:HT.outer,0,.06);
  if(o.bottom)await add(o.bottom,'bottom',HT.bottom,0,.04);
  if(o.shoes)await add(o.shoes,'shoes',HT.shoes,.03,0);
  out.position.y=-cur;return{group:out,height:-cur};
}
