import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {state} from '../state.js';
import {garments} from '../garments.js';
import {t} from '../i18n.js';
export function mount(el,{go}){
  el.innerHTML=`<header><h1>${t('studio.title')}</h1><p class=mut>${t('studio.hint')}</p></header><div class=cv id=cv></div><div class=bar style="margin-top:12px"><button class=btn id=bk>${t('back')}</button><button class=btn id=fl>${t('flip')}</button><span class=mut id=em></span></div>`;
  const cv=el.querySelector('#cv'),r=new T.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio,2));cv.append(r.domElement);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,50),ctl=new OrbitControls(cam,r.domElement);
  scene.add(new T.HemisphereLight(0xffffff,0x666666,1.5));const sun=new T.DirectionalLight(0xffffff,1.3);sun.position.set(1.5,3,4);scene.add(sun);
  const back=new T.DirectionalLight(0xffffff,.6);back.position.set(-1.5,2,-4);scene.add(back);
  const ring=new T.Mesh(new T.RingGeometry(.42,.44,64),new T.MeshBasicMaterial({color:0xff2a1f,side:2}));ring.rotation.x=-Math.PI/2;ring.position.y=.003;scene.add(ring);
  ctl.enableDamping=true;ctl.enablePan=false;ctl.autoRotate=true;ctl.autoRotateSpeed=1.4;ctl.addEventListener('start',()=>ctl.autoRotate=false);
  const m=Object.fromEntries(state.items.map(i=>[i.id,i])),o=Object.fromEntries(['top','bottom','outer','shoes'].map(k=>[k,m[state.outfit[k]]]).filter(([,v])=>v));
  const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
  const ro=new ResizeObserver(size);ro.observe(cv);size();
  let raf,gref=null,rot=0;const loop=()=>{if(gref)gref.rotation.y+=(rot-gref.rotation.y)*.12;ctl.update();r.render(scene,cam);raf=requestAnimationFrame(loop)};loop();
  if(!Object.keys(o).length){el.querySelector('#em').textContent=t('nothing');cam.position.set(0,1,3)}
  else garments(o).then(({group,height})=>{scene.add(group);gref=group;ctl.target.set(0,height/2,0);cam.position.set(0,height*.55,height*2.3);ctl.minDistance=height*.8;ctl.maxDistance=height*5});
  el.querySelector('#bk').onclick=()=>go('outfit');
  el.querySelector('#fl').onclick=()=>{ctl.autoRotate=false;rot=rot?0:Math.PI};
  return()=>{cancelAnimationFrame(raf);ro.disconnect();ctl.dispose();r.dispose()};
}
