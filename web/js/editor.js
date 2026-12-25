// Tiny eraser for the cut-out (removes leftover hanger/background). Works with mouse and touch.
import {toCanvas} from './image.js';
export async function eraser(host,src){
  let orig=await toCanvas(src);const c=document.createElement('canvas');c.width=orig.width;c.height=orig.height;
  const x=c.getContext('2d'),draw=()=>{x.clearRect(0,0,c.width,c.height);x.drawImage(orig,0,0)};draw();
  c.className='erase';host.replaceChildren(c);let on=false,r=22;
  const at=e=>{const b=c.getBoundingClientRect(),k=c.width/b.width;x.save();x.globalCompositeOperation='destination-out';x.beginPath();x.arc((e.clientX-b.left)*k,(e.clientY-b.top)*k,r*k,0,7);x.fill();x.restore()};
  c.onpointerdown=e=>{on=true;c.setPointerCapture(e.pointerId);at(e)};c.onpointermove=e=>on&&at(e);c.onpointerup=()=>on=false;
  return{get:()=>c.toDataURL('image/png'),size:v=>r=+v,reset:draw,fix:fn=>{orig=fn(orig);c.width=orig.width;c.height=orig.height;draw()}}}
