// Photo helpers: loading, background removal, straightening, framing. Clean cut-outs (PNG with transparency) are kept as they are.
const load=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src});
export async function toCanvas(src){const i=await load(src),c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);return c}
// Decode a file onto a canvas WITHOUT flattening transparency (a JPEG round-trip would turn transparent pixels black).
export async function fileCanvas(file,max=1400){const url=URL.createObjectURL(file);
  try{const i=await load(url),k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.max(1,i.width*k|0);c.height=Math.max(1,i.height*k|0);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c}
  finally{URL.revokeObjectURL(url)}}
// True if the picture is already a cut-out: transparent corners, or at least 1% transparent pixels.
export function hasAlpha(c){const W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]<200)n++;
  const corners=[0,(W-1)*4,(H-1)*W*4,((H-1)*W+W-1)*4].filter(k=>d[k+3]<30).length;return corners>=3||n>d.length/4*.01}
// Simple corner-colour key (fallback when the AI model is unavailable).
export async function cutout(src,size=320){
  const img=await load(src),k=size/Math.max(img.width,img.height),c=document.createElement('canvas');
  c.width=img.width*k|0;c.height=img.height*k|0;const x=c.getContext('2d');x.drawImage(img,0,0,c.width,c.height);
  const d=x.getImageData(0,0,c.width,c.height),p=d.data,W=c.width,H=c.height;
  const cs=[0,(W-1)*4,(H-1)*W*4,((H-1)*W+W-1)*4],bg=[0,1,2].map(j=>cs.reduce((a,i)=>a+p[i+j],0)/4);
  for(let i=0;i<p.length;i+=4){const dd=Math.hypot(p[i]-bg[0],p[i+1]-bg[1],p[i+2]-bg[2]);if(dd<55)p[i+3]=0;else if(dd<80)p[i+3]=(dd-55)*10}
  x.putImageData(d,0,0);return c}
export function dominant(c){
  const {data}=c.getContext('2d').getImageData(0,0,c.width,c.height);let r=0,g=0,b=0,n=0;
  for(let i=0;i<data.length;i+=4)if(data[i+3]>200){r+=data[i];g+=data[i+1];b+=data[i+2];n++}
  if(!n)return{hex:'#888888',h:0,s:0,l:.5};r/=n;g/=n;b/=n;
  const hex='#'+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  const R=r/255,G=g/255,B=b/255,mx=Math.max(R,G,B),mn=Math.min(R,G,B),l=(mx+mn)/2,dl=mx-mn,s=dl?dl/(1-Math.abs(2*l-1)):0;
  let h=0;if(dl){h=mx===R?((G-B)/dl)%6:mx===G?(B-R)/dl+2:(R-G)/dl+4;h=(h*60+360)%360}
  return{hex,h,s,l}}
// Crop to the garment and centre it on a fixed transparent frame.
function frame(c){const x=c.getContext('2d'),{width:W,height:H}=c,p=x.getImageData(0,0,W,H).data;let a=W,b=H,e=0,f=0;
  for(let y=0;y<H;y++)for(let i=0;i<W;i++)if(p[(y*W+i)*4+3]>40){if(i<a)a=i;if(i>e)e=i;if(y<b)b=y;if(y>f)f=y}
  if(e<a)return c;const w=e-a+1,h=f-b+1,o=document.createElement('canvas');o.width=700;o.height=860;
  const k=Math.min(600/w,740/h);o.getContext('2d').drawImage(c,a,b,w,h,(700-w*k)/2,(860-h*k)/2,w*k,h*k);return o}
// Tight crop of the garment (alpha bounding box) so the 2D board can scale pieces by real relative size. Cached per item.
const TR=new Map();
export async function trim(it){const src=it.cut||it.photo,k=it.id+src.length;if(TR.has(k)){const v=TR.get(k);it.ar=v.ar;return v.r}
  const c=await toCanvas(src),W=c.width,H=c.height,a=c.getContext('2d').getImageData(0,0,W,H).data;let x0=W,x1=-1,y0=H,y1=-1;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(a[(y*W+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  let r=src;if(x1>=0&&(x1-x0+1<W||y1-y0+1<H)){const o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(c,x0,y0,o.width,o.height,0,0,o.width,o.height);r=o.toDataURL('image/png')}
  const ar=x1>=0?(x1-x0+1)/(y1-y0+1):W/H;it.ar=ar;TR.set(k,{r,ar});return r}
// Straighten by symmetry: the rotation (+-maxDeg) that makes the silhouette most mirror-symmetric. Only used if it clearly beats "no rotation".
export function bestAngle(a,w,h,maxDeg=15){
  let sx=0,sy=0,n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>60){sx+=x;sy+=y;n++}
  if(n<50)return 0;const cx=sx/n,cy=sy/n;let best=0,bs=-1,s0=0;
  for(let d=-maxDeg;d<=maxDeg;d++){const r=d*Math.PI/180,co=Math.cos(r),si=Math.sin(r),g=new Uint8Array(w*h);let x0=w,x1=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=x-cx,dy=y-cy,u=Math.round(cx+dx*co+dy*si),v=Math.round(cy-dx*si+dy*co);
      if(u>=0&&u<w&&v>=0&&v<h&&a[(v*w+u)*4+3]>60){g[y*w+x]=1;if(x<x0)x0=x;if(x>x1)x1=x}}
    const ax=x0+x1;let I=0,U=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const j=ax-x,p=g[y*w+x],q=j>=0&&j<w?g[y*w+j]:0;if(p&&q)I++;if(p||q)U++}
    const s=I/U;if(d===0)s0=s;if(s>bs){bs=s;best=d}}
  return bs-s0>.01?best:0}
export function straighten(c){
  const k=140/Math.max(c.width,c.height),w=Math.max(8,c.width*k|0),h=Math.max(8,c.height*k|0),m=document.createElement('canvas');m.width=w;m.height=h;
  const x=m.getContext('2d');x.drawImage(c,0,0,w,h);const d=bestAngle(x.getImageData(0,0,w,h).data,w,h);if(!d)return c;
  const r=d*Math.PI/180,W=c.width,H=c.height,nw=Math.ceil(Math.abs(W*Math.cos(r))+Math.abs(H*Math.sin(r))),nh=Math.ceil(Math.abs(W*Math.sin(r))+Math.abs(H*Math.cos(r))),o=document.createElement('canvas');
  o.width=nw;o.height=nh;const ox=o.getContext('2d');ox.translate(nw/2,nh/2);ox.rotate(r);ox.drawImage(c,-W/2,-H/2);return o}
// Plain-backdrop removal (manual "Plain bg" button): flood-fill inward from the outer edge while the edge is one flat colour.
// Unsafe for light garments on light backdrops, so peel() rejects results that look like hollow outlines.
export function peelData(p,W,H,tol=26,maxPass=3){
  let passes=0;
  for(;passes<maxPass;passes++){
    let x0=W,x1=-1,y0=H,y1=-1;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(p[(y*W+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    if(x1<0)break;
    const ring=[],add=(x,y)=>{const k=(y*W+x)*4;if(p[k+3]>40)ring.push(k)};
    for(let x=x0;x<=x1;x++){add(x,y0);add(x,y1)}for(let y=y0;y<=y1;y++){add(x0,y);add(x1,y)}
    if(ring.length<.9*2*((x1-x0+1)+(y1-y0+1)))break;
    const med=ch=>ring.map(k=>p[k+ch]).sort((a,b)=>a-b)[ring.length>>1],bg=[med(0),med(1),med(2)];
    const near=k=>Math.hypot(p[k]-bg[0],p[k+1]-bg[1],p[k+2]-bg[2])<tol;
    if(ring.filter(near).length<.9*ring.length)break;
    const st=[];for(const k of ring)if(near(k)){p[k+3]=0;st.push(k>>2)}
    const go=(nx,ny)=>{if(nx<0||ny<0||nx>=W||ny>=H)return;const k=(ny*W+nx)*4;if(p[k+3]>40&&near(k)){p[k+3]=0;st.push(ny*W+nx)}};
    while(st.length){const i=st.pop(),x=i%W,y=(i/W)|0;go(x+1,y);go(x-1,y);go(x,y+1);go(x,y-1)}
  }
  return passes}
export function solidity(p,W,H){let n=0,x0=W,x1=-1,y0=H,y1=-1;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(p[(y*W+x)*4+3]>40){n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  return n?{area:n/(W*H),fill:n/((x1-x0+1)*(y1-y0+1))}:{area:0,fill:0}}
export function peel(c){
  const d=c.getContext('2d').getImageData(0,0,c.width,c.height);if(!peelData(d.data,c.width,c.height))return{canvas:c,ok:false};
  const s=solidity(d.data,c.width,c.height);if(s.area<.12||s.area>.95||s.fill<.5)return{canvas:c,ok:false};
  const o=document.createElement('canvas');o.width=c.width;o.height=c.height;o.getContext('2d').putImageData(d,0,0);return{canvas:o,ok:true}}
// File -> clean transparent cut-out. Pictures that are ALREADY cut out (transparent background) are never touched by background removal,
// whatever the mode; they are only framed (and straightened if clearly tilted). `info.kept` tells the UI which case happened.
export const info={kept:false};
export async function standardize(file,opt){
  const o={straight:true,mode:'auto',...opt};let c=await fileCanvas(file);info.kept=hasAlpha(c);
  if(!info.kept){
    const src=c.toDataURL('image/jpeg',.92);
    if(o.mode==='flat'){const r=peel(c);c=r.ok?r.canvas:await cutout(src,1000)}
    else{try{const {removeBackground}=await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm');
        c=await toCanvas(URL.createObjectURL(await removeBackground(src,{model:'isnet_fp16'})))}
      catch(e){console.warn('bg removal failed, using colour key',e);c=await cutout(src,1000)}}}
  if(o.straight)c=straighten(c);return frame(c).toDataURL('image/webp',.92)}
