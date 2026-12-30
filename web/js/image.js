// Photo helpers. A picture with a transparent background is only cropped (and reduced if it is larger than the storage frame): its pixels are never
// retouched. The background tools below are for opaque photos, and only run when the user asks for them.
const load=src=>new Promise((res,rej)=>{const url=src instanceof Blob?URL.createObjectURL(src):src,i=new Image(),end=f=>x=>{if(url!==src)URL.revokeObjectURL(url);f(x)};i.onload=end(()=>res(i));i.onerror=end(rej);i.src=url});
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const pixels=c=>c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;
// Decode a file or data URL onto a canvas WITHOUT flattening transparency (a JPEG round-trip would turn transparent pixels black).
export async function toCanvas(src,max=Infinity){const i=await load(src),k=Math.min(1,max/Math.max(i.width,i.height)),c=canvas(Math.max(1,Math.round(i.width*k)),Math.max(1,Math.round(i.height*k)));
  const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);return c}
// Proportions of the silhouette. box = bounding box; ar = its width / height; hood = share of the height above the shoulders (only if it is a hood);
// hem = where the body ends (sleeves may hang lower); chest = torso width as a share of the box, measured below the armpits.
export function measure(p,W,H){
  const A=(x,y)=>p[(y*W+x)*4+3]>40;let x0=W,x1=-1,y0=H,y1=-1;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(A(x,y)){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return null;
  const w=x1-x0+1,h=y1-y0+1,cx=(x0+x1)>>1,gap=Math.round(w*.15);
  const span=y=>{let l=x0,r=x1;while(l<r&&!A(l,y))l++;while(r>l&&!A(r,y))r--;return r-l+1};
  // Contiguous width around the centre line, jumping over the opening of an unbuttoned jacket.
  const side=(y,d)=>{let x=cx,n=0;while(!A(x,y)&&n<gap){x+=d;n++}if(!A(x,y))return 0;while(x+d>=x0&&x+d<=x1&&A(x+d,y))x+=d;return Math.abs(x-cx)};
  let top=0;while(top<h&&span(y0+top)<w*.45)top++;
  const hood=top/h>=.15&&top/h<.5?top/h:0,mid=Math.max(1,Math.round(w*.12));
  let bot=y1;const body=y=>{for(let x=cx-mid;x<=cx+mid;x++)if(x>=x0&&x<=x1&&A(x,y))return true;return false};while(bot>y0&&!body(bot))bot--;
  let hem=(bot-y0+1)/h;if(hem-hood<.5)hem=1;
  const rows=[];for(let k=.45;k<=.95;k+=.02){const y=y0+Math.min(h-1,Math.round((hood+k*(hem-hood))*h)),n=side(y,-1)+side(y,1)+1;if(n>w*.2)rows.push(n/w)}
  rows.sort((a,b)=>a-b);
  return{box:[x0,y0,w,h],m:{ar:w/h,hood,hem,chest:rows.length?rows[Math.floor(rows.length*.2)]:.6}}}
// True if the picture is already a cut-out: transparent corners, or at least 1% transparent pixels.
export function hasAlpha(c){const W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]<200)n++;
  const corners=[0,(W-1)*4,(H-1)*W*4,((H-1)*W+W-1)*4].filter(k=>d[k+3]<30).length;return corners>=3||n>d.length/4*.01}
// Storage frame: a cut-out larger than this is reduced; a smaller one keeps its exact pixels.
const MAXW=700,MAXH=860,THUMB=360;
const encode=(c,q)=>new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('encode')),'image/webp',q)); // quality 1 = lossless
function crop(c,[x,y,w,h],mw,mh){const k=Math.min(1,mw/w,mh/h),o=canvas(Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))),g=o.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(c,x,y,w,h,0,0,o.width,o.height);return o}
// Canvas -> what the wardrobe stores: tight lossless cut-out, thumbnail for grids, measurements and average colour.
// `stored` = the picture's own file: if it is already tight and fits the frame, its bytes are kept instead of encoding them again.
export async function prepare(c,stored){
  const r=measure(pixels(c),c.width,c.height)||{box:[0,0,c.width,c.height],m:{ar:c.width/c.height,hood:0,hem:1,chest:.6}},tight=stored instanceof Blob&&c.width<=MAXW&&c.height<=MAXH&&c.width-r.box[2]<=2&&c.height-r.box[3]<=2,o=tight?c:crop(c,r.box,MAXW,MAXH);
  const [cut,thumb]=await Promise.all([tight?stored:encode(o,1),encode(crop(o,[0,0,o.width,o.height],THUMB,THUMB),.85)]);
  return{cut,thumb,m:{...r.m,opaque:!hasAlpha(c)},color:dominant(o)}}
// Fill in whatever a stored or imported item lacks. A picture that cannot be read never blocks the rest of the wardrobe.
export async function complete(i){
  if(i.m)return i;
  try{const f=await prepare(await toCanvas(i.cut),i.cut),o={...i,...f};if(i.cutB){const b=await prepare(await toCanvas(i.cutB),i.cutB);o.cutB=b.cut;o.colorB=b.color}return o}
  catch(e){console.warn('unreadable picture',i.id,e);return{...i,m:{ar:.9,hood:0,hem:1,chest:.6,opaque:false}}}}
// Simple corner-colour key, for backdrops that peel() cannot follow.
export function cutout(img,size=1000){
  const k=size/Math.max(img.width,img.height),c=canvas(img.width*k|0,img.height*k|0),x=c.getContext('2d');x.drawImage(img,0,0,c.width,c.height);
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
// AI background removal. Downloads the library and a ~40 MB model the first time, so it only runs from its own button.
export async function removeBg(c){
  const {removeBackground}=await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm');
  return toCanvas(await removeBackground(c.toDataURL('image/jpeg',.92),{model:'isnet_fp16'}))}
