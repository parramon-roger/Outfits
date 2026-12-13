// Parametric mannequin. 1 unit = 1 metre. Proportions follow height; girth follows BMI x build; sex shifts shoulder/hip ratio.
import * as T from 'three';
export const BUILDS={skinny:.86,lean:.95,average:1,athletic:1.06,heavy:1.25};
export function dims({sex,height,weight,build}){
  const H=height/100,f=sex==='f',bmi=weight/(H*H);
  const g=Math.min(1.45,Math.max(.78,Math.sqrt(bmi/22.5)*(BUILDS[build]||1)));
  const rc=H*(f?.088:.1)*g,rh=H*(f?.1:.088)*g;
  return{H,f,g,rc,rw:rc*(f?.8:.9),rh,leg:H*.48,torso:H*.32,neck:H*.05,head:H*.15,sh:H*(f?.105:.12)*(.9+.1*g),thigh:rh*.56,calf:rh*.36,arm:H*.4,ua:rc*.28};
}
export const mat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.8,...o});
export function tube(r1,r2,len,x,y,m,zs=.72){const k=new T.Mesh(new T.CylinderGeometry(r1,r2,len,28),m);k.position.set(x,y,0);k.scale.z=zs;return k}
export function figure(d){
  const g=new T.Group(),m=mat(0xcfcfcb,{roughness:.6}),sho=d.leg+d.torso;
  g.add(tube(d.rc,d.rw,d.torso*.6,0,sho-d.torso*.3,m),tube(d.rw,d.rh,d.torso*.4,0,d.leg+d.torso*.2,m));
  const bar=tube(d.H*.03,d.H*.03,d.sh*2,0,sho-.03,m,1);bar.rotation.z=Math.PI/2;g.add(bar);
  for(const s of[-1,1]){
    g.add(tube(d.thigh,d.calf,d.leg*.98,s*d.rh*.5,d.leg/2,m,1));
    g.add(tube(d.ua,d.ua*.65,d.arm,s*(d.sh+d.ua*.3),sho-.02-d.arm/2,m,1));
    const ft=new T.Mesh(new T.BoxGeometry(d.rh*.5,d.H*.03,d.H*.15),m);ft.position.set(s*d.rh*.5,d.H*.015,d.H*.04);g.add(ft);
  }
  g.add(tube(d.H*.03,d.H*.034,d.neck+.02,0,sho+d.neck/2,m,1));
  const hd=new T.Mesh(new T.SphereGeometry(d.head*.42,28,20),m);hd.scale.y=1.2;hd.position.y=sho+d.neck+d.head/2;g.add(hd);
  return g;
}
