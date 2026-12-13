// Photo -> 3D (stylised): a parametric garment shell in the item's dominant colour, with the cut-out photo wrapped on the front.
// Contract for future reconstruction back-ends: async garments(dims, {top,bottom,outer,shoes}) -> THREE.Group
import * as T from 'three';
import {tube,mat} from './body.js';
import {cutout,toCanvas} from './image.js';
const cache=new Map();
async function tex(it){if(!(it.cut||it.photo))return null;const k=it.id+(it.cut||it.photo).length;
  if(!cache.has(k)){const t=new T.CanvasTexture(it.cut?await toCanvas(it.cut):await cutout(it.photo));t.colorSpace=T.SRGBColorSpace;cache.set(k,t)}return cache.get(k)}
export async function garments(d,o){
  const out=new T.Group(),hip=d.leg,sho=d.leg+d.torso;
  const upper=async(it,pad)=>{
    const m=mat(it.color?.hex||'#888'),rb=Math.max(d.rw,d.rh*.95)+pad*.8;
    out.add(tube(d.rc+pad,rb,d.torso,0,hip+d.torso/2,m));
    const len=d.arm*(it.warmth<=1?.35:.95);
    for(const s of[-1,1])out.add(tube(d.ua+pad,d.ua*.8+pad,len,s*(d.sh+d.ua*.3),sho-.02-len/2,m,1));
    const t=await tex(it);
    if(t){const dm=new T.Mesh(new T.CylinderGeometry(d.rc+pad+.004,rb+.004,d.torso*.92,32,1,true,-Math.PI*.42,Math.PI*.84),
      new T.MeshStandardMaterial({map:t,transparent:true,alphaTest:.05,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2}));
      dm.position.y=hip+d.torso/2;dm.scale.z=.72;out.add(dm)}
  };
  if(o.top)await upper(o.top,.012);
  if(o.outer)await upper(o.outer,.03);
  if(o.bottom){const b=o.bottom,m=mat(b.color?.hex||'#555'),len=d.leg*(b.warmth<=1?.5:.97);
    out.add(tube(d.rh+.012,d.rw+.012,d.torso*.22,0,hip+d.torso*.11,m));
    for(const s of[-1,1])out.add(tube(d.thigh+.012,(d.thigh+d.calf)/(b.warmth<=1?2:1.6)+(b.warmth<=1?0:-d.thigh*.1)+.012,len,s*d.rh*.5,d.leg-len/2,m,1))}
  if(o.shoes){const m=mat(o.shoes.color?.hex||'#222');
    for(const s of[-1,1]){const k=new T.Mesh(new T.BoxGeometry(d.rh*.56,d.H*.05,d.H*.17),m);k.position.set(s*d.rh*.5,d.H*.025,d.H*.045);out.add(k)}}
  return out;
}
