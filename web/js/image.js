// Photo helpers: downscale, background cut-out (corner-colour key), dominant colour.
const load=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=src});
export const shrink=(file,max=640)=>new Promise((res,rej)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=img.width*k|0;c.height=img.height*k|0;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(img.src);res(c.toDataURL('image/jpeg',.82))};img.onerror=rej;img.src=URL.createObjectURL(file)});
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
export async function toCanvas(src){const i=await load(src),c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);return c}
// Crop to the garment and centre it on a fixed 520x640 transparent frame (consistent "catalogue" size).
function frame(c){const x=c.getContext('2d'),{width:W,height:H}=c,p=x.getImageData(0,0,W,H).data;let a=W,b=H,e=0,f=0;
  for(let y=0;y<H;y++)for(let i=0;i<W;i++)if(p[(y*W+i)*4+3]>40){if(i<a)a=i;if(i>e)e=i;if(y<b)b=y;if(y>f)f=y}
  if(e<a)return c;const w=e-a+1,h=f-b+1,o=document.createElement('canvas');o.width=520;o.height=640;
  const k=Math.min(440/w,540/h);o.getContext('2d').drawImage(c,a,b,w,h,(520-w*k)/2,(640-h*k)/2,w*k,h*k);return o}
// Photo -> clean cut-out PNG. AI background removal in the browser (downloads a model once); falls back to colour keying.
export async function standardize(file,o={straight:true}){
  const src=await shrink(file,1000);let c;
  try{const {removeBackground}=await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm');
    c=await toCanvas(URL.createObjectURL(await removeBackground(src,{model:'isnet_quint8'})))}
  catch(e){console.warn('bg removal failed, using colour key',e);c=await cutout(src,800)}
  if(o.straight)c=straighten(c);return frame(c).toDataURL('image/png')}
// Tight crop of the garment (alpha bounding box) so the 2D board can scale pieces by real relative size. Cached per item.
const TR=new Map();
export async function trim(it){const src=it.cut||it.photo,k=it.id+src.length;if(TR.has(k))return TR.get(k);
  const c=await toCanvas(src),W=c.width,H=c.height,a=c.getContext('2d').getImageData(0,0,W,H).data;let x0=W,x1=-1,y0=H,y1=-1;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(a[(y*W+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  let r=src;if(x1>=0&&(x1-x0+1<W||y1-y0+1<H)){const o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(c,x0,y0,o.width,o.height,0,0,o.width,o.height);r=o.toDataURL('image/png')}
  TR.set(k,r);return r}
// Straighten by symmetry: find the rotation (+-maxDeg) that makes the silhouette most mirror-symmetric about its vertical axis.
export function bestAngle(a,w,h,maxDeg=15){
  let sx=0,sy=0,n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>60){sx+=x;sy+=y;n++}
  if(n<50)return 0;const cx=sx/n,cy=sy/n;let best=0,bs=-1;
  for(let d=-maxDeg;d<=maxDeg;d++){const r=d*Math.PI/180,co=Math.cos(r),si=Math.sin(r),g=new Uint8Array(w*h);let x0=w,x1=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=x-cx,dy=y-cy,u=Math.round(cx+dx*co+dy*si),v=Math.round(cy-dx*si+dy*co);
      if(u>=0&&u<w&&v>=0&&v<h&&a[(v*w+u)*4+3]>60){g[y*w+x]=1;if(x<x0)x0=x;if(x>x1)x1=x}}
    const ax=x0+x1;let I=0,U=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const j=ax-x,p=g[y*w+x],q=j>=0&&j<w?g[y*w+j]:0;if(p&&q)I++;if(p||q)U++}
    const s=I/U;if(s>bs){bs=s;best=d}}
  return best}
export function straighten(c){
  const k=140/Math.max(c.width,c.height),w=Math.max(8,c.width*k|0),h=Math.max(8,c.height*k|0),m=document.createElement('canvas');m.width=w;m.height=h;
  const x=m.getContext('2d');x.drawImage(c,0,0,w,h);const d=bestAngle(x.getImageData(0,0,w,h).data,w,h);if(!d)return c;
  const r=d*Math.PI/180,W=c.width,H=c.height,nw=Math.ceil(Math.abs(W*Math.cos(r))+Math.abs(H*Math.sin(r))),nh=Math.ceil(Math.abs(W*Math.sin(r))+Math.abs(H*Math.cos(r))),o=document.createElement('canvas');
  o.width=nw;o.height=nh;const ox=o.getContext('2d');ox.translate(nw/2,nh/2);ox.rotate(r);ox.drawImage(c,-W/2,-H/2);return o}
