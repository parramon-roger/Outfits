// Guided capture for flat-lay photos: live preview, framing guide and a level indicator (phone must be flat above the piece).
import {t} from './i18n.js';
export function capture(){return new Promise((res,rej)=>{
  const o=document.createElement('div');o.className='cam';
  o.innerHTML=`<video playsinline muted autoplay></video><div class=guide></div><div class=lvl><i></i></div><p class=hint>${t('cam.hint')}</p><div class=camb><button type=button class=btn id=cx>${t('cancel')}</button><button type=button class="btn pri" id=cs>●</button></div>`;
  document.body.append(o);const v=o.querySelector('video'),dot=o.querySelector('.lvl i');let stream;
  const ori=e=>{const b=e.beta??0,g=e.gamma??0,c=z=>Math.max(-40,Math.min(40,z*2));dot.style.transform=`translate(${c(g)}px,${c(b)}px)`;o.classList.toggle('ok',Math.hypot(b,g)<4)};
  const end=()=>{removeEventListener('deviceorientation',ori);stream&&stream.getTracks().forEach(x=>x.stop());o.remove()};
  addEventListener('deviceorientation',ori);
  o.querySelector('#cx').onclick=()=>{end();rej(new Error('cancel'))};
  navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1440}},audio:false}).then(s=>{stream=s;v.srcObject=s;return v.play()}).catch(e=>{end();rej(e)});
  o.querySelector('#cs').onclick=()=>{const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);
    c.toBlob(b=>{end();res(new File([b],'capture.jpg',{type:'image/jpeg'}))},'image/jpeg',.92)};
})}
