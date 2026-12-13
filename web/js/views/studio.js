import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {state,save} from '../state.js';
import {dims,figure} from '../body.js';
import {garments} from '../garments.js';
import {recommend,TEMPLATES} from '../recommend.js';
import {esc} from '../ui.js';
const CATS={top:'Top',bottom:'Bottom',outer:'Outer',shoes:'Shoes'};
export function mount(el){
  const b=state.settings.body;
  el.innerHTML=`<header><h1>Studio</h1><p class=mut>Drag to rotate, scroll or pinch to zoom.</p></header><div class=studio><div class=cv id=cv></div><aside class=panel>
  <h3>Body</h3><div class=chips>${[['m','Male'],['f','Female']].map(([s,t])=>`<button class="chip ${b.sex===s?'on':''}" data-sex=${s}>${t}</button>`).join('')}</div>
  <label>Height <output id=oh>${b.height}</output> cm<input type=range id=h min=140 max=210 value=${b.height}></label>
  <label>Weight <output id=ow>${b.weight}</output> kg<input type=range id=w min=40 max=150 value=${b.weight}></label>
  <label>Build<select id=bd>${['skinny','lean','average','athletic','heavy'].map(x=>`<option ${b.build===x?'selected':''}>${x}</option>`).join('')}</select></label>
  <h3>Outfit</h3><div class=chips>${Object.entries(TEMPLATES).map(([k,v])=>`<button class="chip ${state.settings.template===k?'on':''}" data-t=${k}>${v}</button>`).join('')}</div>
  <button class="btn pri" id=auto>● Suggest for current weather</button>
  <div id=sel>${Object.entries(CATS).map(([k,t])=>`<label>${t}<select data-c=${k}><option value="">None</option>${state.items.filter(i=>i.cat===k).map(i=>`<option value="${i.id}" ${state.outfit[k]===i.id?'selected':''}>${esc(i.name)}</option>`).join('')}</select></label>`).join('')}</div></aside></div>`;
  const $=s=>el.querySelector(s),cv=$('#cv');
  const r=new T.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio,2));cv.append(r.domElement);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,50),ctl=new OrbitControls(cam,r.domElement);
  scene.add(new T.HemisphereLight(0xffffff,0x555555,1.7));const sun=new T.DirectionalLight(0xffffff,1.6);sun.position.set(2,4,3);scene.add(sun);
  const ring=new T.Mesh(new T.RingGeometry(.45,.47,64),new T.MeshBasicMaterial({color:0xff2a1f,side:2}));ring.rotation.x=-Math.PI/2;ring.position.y=.002;scene.add(ring);
  ctl.enableDamping=true;ctl.enablePan=false;ctl.minDistance=1.2;ctl.maxDistance=6;
  let fig,worn,tok=0,framed=false;
  const rebuild=async()=>{const d=dims(state.settings.body);fig&&scene.remove(fig);fig=figure(d);scene.add(fig);
    if(!framed){cam.position.set(0,d.H*.55,d.H*2.7);framed=true}ctl.target.set(0,d.H*.5,0);await dress(d)};
  const dress=async d=>{const t=++tok,m=Object.fromEntries(state.items.map(i=>[i.id,i]));
    const o=Object.fromEntries(Object.entries(state.outfit).map(([k,id])=>[k,m[id]]).filter(([,v])=>v));
    const g=await garments(d||dims(state.settings.body),o);if(t!==tok)return;worn&&scene.remove(worn);worn=g;scene.add(g)};
  const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
  const ro=new ResizeObserver(size);ro.observe(cv);size();
  let raf;const loop=()=>{ctl.update();r.render(scene,cam);raf=requestAnimationFrame(loop)};loop();
  const syncSel=()=>el.querySelectorAll('[data-c]').forEach(s=>s.value=state.outfit[s.dataset.c]||'');
  const body=(k,v)=>{state.settings.body[k]=v;save();rebuild()};
  $('#h').oninput=e=>{$('#oh').textContent=e.target.value;body('height',+e.target.value)};
  $('#w').oninput=e=>{$('#ow').textContent=e.target.value;body('weight',+e.target.value)};
  $('#bd').onchange=e=>body('build',e.target.value);
  el.querySelectorAll('[data-c]').forEach(s=>s.onchange=()=>{s.value?state.outfit[s.dataset.c]=s.value:delete state.outfit[s.dataset.c];dress()});
  el.onclick=e=>{const c=e.target.closest('.chip');if(!c)return;
    if(c.dataset.sex){state.settings.body.sex=c.dataset.sex;save();el.querySelectorAll('[data-sex]').forEach(x=>x.classList.toggle('on',x===c));rebuild()}
    if(c.dataset.t){state.settings.template=c.dataset.t;save();el.querySelectorAll('[data-t]').forEach(x=>x.classList.toggle('on',x===c))}};
  $('#auto').onclick=()=>{const [x]=recommend(state.items,state.cond,state.settings.template,1);if(!x)return;
    state.outfit=Object.fromEntries(Object.entries(x.set).filter(([,v])=>v).map(([k,v])=>[k,v.id]));syncSel();dress()};
  rebuild();
  return()=>{cancelAnimationFrame(raf);ro.disconnect();ctl.dispose();r.dispose()};
}
