// Garment types: everything the app deduces from the type, and the real-world size used to scale pieces against each other.
import {t} from './i18n.js';
export const OCCS=['daily','work','sport','out','formal','travel','home','outdoor'];
export const LOOKS=['classic','minimalist','old_money','smart_casual','streetwear','sporty','workwear','preppy','vintage','gorpcore'];
export const PLACES=['closet','chair','laundry'];
const O={d:'daily',w:'work',s:'sport',n:'out',f:'formal',t:'travel',h:'home',o:'outdoor'},
  Y={c:'classic',m:'minimalist',l:'old_money',a:'smart_casual',s:'streetwear',p:'sporty',w:'workwear',y:'preppy',v:'vintage',g:'gorpcore'};
const ex=(s,m)=>[...s].map(c=>m[c]);
// cat = slot in an outfit; w = warmth 1-5; f = formality 1-5; occ / looks = default occasions / styles (one letter each, see above);
// len, chest = size M in cm, laid flat (top/outer: high shoulder to hem and armpit to armpit; bottom: outseam); rain = keeps rain out.
const K=(cat,w,f,occ,looks,len,chest,rain=false)=>({cat,w,f,occ:ex(occ,O),looks:ex(looks,Y),len,chest,rain});
export const KINDS={
 tshirt:K('top',1,2,'dth','ms',72,51),tank:K('top',1,1,'sh','p',69,48),polo:K('top',1,3,'dwt','yla',72,52),sportshirt:K('top',1,1,'so','p',71,51),
 longsleeve:K('top',2,2,'dth','ms',72,51),shirt:K('top',2,4,'wnf','cla',76,55),sweater:K('top',3,3,'dwnt','cmly',67,54),
 sweatshirt:K('top',3,2,'dth','ms',69,56),hoodie:K('top',3,2,'dth','sp',69,56),fleece:K('top',4,2,'dot','gw',69,56),
 jacket:K('outer',3,2,'dt','mw',69,57),denimjacket:K('outer',3,2,'dn','vsw',63,54),bomber:K('outer',3,2,'dn','sm',66,58),blazer:K('outer',2,4,'wnf','clay',74,53),
 vest:K('outer',2,2,'do','gw',68,54),windbreaker:K('outer',2,1,'dot','gp',71,58,true),raincoat:K('outer',3,3,'dwot','mg',85,58,true),coat:K('outer',5,4,'dwnf','cml',100,57),puffer:K('outer',5,2,'dot','sg',72,60),
 jeans:K('bottom',3,2,'dnt','svw',104),chinos:K('bottom',2,3,'dwt','aly',103),trousers:K('bottom',2,4,'wnf','cml',104),cargo:K('bottom',3,2,'dot','swg',104),
 joggers:K('bottom',3,1,'dsh','ps',101),tracksuit:K('bottom',3,1,'sh','ps',101),leggings:K('bottom',2,1,'so','p',95),shorts:K('bottom',1,2,'dth','ms',50),sportshorts:K('bottom',1,1,'sh','p',44),skirt:K('bottom',1,3,'dn','cv',55),
 sneakers:K('shoes',2,2,'dnt','msa'),running:K('shoes',2,1,'so','pg'),boots:K('shoes',4,3,'dnot','wvg',undefined,undefined,true),dressshoes:K('shoes',2,5,'wnf','cl'),loafers:K('shoes',2,4,'wn','lya'),sandals:K('shoes',1,1,'dht','m')};
export const GROUPS={top:[],outer:[],bottom:[],shoes:[]};
for(const [k,v] of Object.entries(KINDS))GROUPS[v.cat].push(k);
// Dressing order. Tops are worn as 1st layer ('top': T-shirt, shirt...) or 2nd layer ('mid': sweater, hoodie...); 'outer' is the coat.
// Every layer is optional. Tops with no type are placed by warmth.
const MID=['sweater','sweatshirt','hoodie','fleece'];
export const UPPER=['top','mid','outer'];
export const layerOf=i=>i.cat==='top'&&(i.kind?MID.includes(i.kind):i.warmth>=3)?'mid':i.cat;
// What a slot accepts: the usual pieces, then other possible ones (e.g. an open shirt or a vest as 2nd layer).
export const choices=(items,slot)=>{const usual=items.filter(i=>layerOf(i)===slot);
  return{usual,other:slot==='top'||slot==='mid'?items.filter(i=>!usual.includes(i)&&(i.cat==='top'||slot==='mid'&&i.kind==='vest')):[]}};
// Outfits logged before layers existed keep a lone sweater in 'top': it is read as the 2nd layer, which leaves the 1st free to fill in.
export const relayer=(ids,byId)=>{const x=byId[ids.top];if(!x||ids.mid||layerOf(x)!=='mid')return{...ids};const {top,...r}=ids;return{...r,mid:top}};
// Accessories: typical size in cm plus the same defaults.
const A=(len,occ,looks)=>({cat:'acc',w:2,f:2,occ:ex(occ,O),looks:ex(looks,Y),len,rain:false});
export const ACCS={watch:A(5,'dwnf','cml'),scarf:A(30,'dwt','cl'),gloves:A(24,'dto','cg'),cap:A(12,'dtos','sp'),bag:A(30,'dwt','cm'),earrings:A(2.5,'dnf','cv'),bracelet:A(7,'dn','cs'),ring:A(2,'dnf','cs'),piercing:A(1.5,'dn','s'),sunglasses:A(5,'dto','cm'),other:A(10,'d','m')};
const BYCAT={top:{w:2,f:2,len:70,chest:54},outer:{w:3,f:3,len:75,chest:57},bottom:{w:2,f:2,len:103},shoes:{w:2,f:2},acc:ACCS.other};
export const defaults=i=>KINDS[i.kind]||ACCS[i.sub]||{occ:['daily'],looks:[],rain:false,...BYCAT[i.cat]};
export const formality=i=>i.formality||defaults(i).f;
export const nameOf=i=>i.name||[i.kind?t('kind.'+i.kind):i.sub?t('sub.'+i.sub):t('cat.'+i.cat),i.brand].filter(Boolean).join(' ');
// Letter sizes: a step changes the chest about twice as much as the length.
const STEP={XXS:-3,XS:-2,S:-1,M:0,L:1,XL:2,XXL:3,'3XL':4},step=i=>STEP[String(i.size||'').trim().toUpperCase()]||0;
export function lenCm(i){
  if(i.len>0)return i.len;
  if(i.cat==='shoes'){const e=parseFloat(i.size);return e>=30&&e<=50?+(e*.68).toFixed(1):29}
  return i.cat==='acc'?defaults(i).len:Math.round(defaults(i).len*(1+step(i)*.035))}
export const chestCm=i=>i.chest>0?i.chest:Math.round((defaults(i).chest||54)*(1+step(i)*.07));
// Picture proportions, used until image.js has measured the silhouette.
const FLAT={ar:.9,hood:0,hem:1,chest:.6},SLEEVELESS=['tshirt','tank','polo','sportshirt','vest'];
// Width of the torso as a share of the picture. Long sleeves lying against the body merge with it: then a typical share is used.
export function torso(i){const m=i.m||FLAT,merged=!SLEEVELESS.includes(i.kind)&&m.chest>.72;return{share:merged?.6:m.chest,sure:!merged}}
// Height in cm of what the picture shows (a hood or sleeves hanging past the hem count as picture, not as body length).
export function imgCm(i){
  const m=i.m||FLAT,L=lenCm(i);
  if(i.cat==='shoes')return i.view?Math.min(L/m.ar,L/2.6):L/m.ar;
  if(i.cat!=='top'&&i.cat!=='outer')return L;
  const byLen=L/(m.hem-m.hood),w=torso(i),byChest=chestCm(i)/w.share/m.ar;
  // With no measurement at all, a boxy silhouette means a shorter piece than usual: meet halfway, but never go over the usual length.
  return i.chest>0?byChest:i.len>0||!w.sure?byLen:Math.min(byLen,Math.sqrt(byLen*byChest))}
