// Garment types. cat = group used by the recommender; w = default warmth 1-5; st = default occasions; rain = water-resistant.
const K=(cat,w,st,rain)=>({cat,w,st,rain:!!rain});
export const KINDS={
 tshirt:K('top',1,['casual','sport']),tank:K('top',1,['sport','casual']),polo:K('top',1,['casual','work']),sportshirt:K('top',1,['sport']),
 longsleeve:K('top',2,['casual','sport']),shirt:K('top',2,['work','night','casual']),sweater:K('top',3,['casual','work','night']),
 sweatshirt:K('top',3,['casual','sport']),hoodie:K('top',3,['casual','sport']),fleece:K('top',4,['casual','sport']),
 jacket:K('outer',3,['casual']),denimjacket:K('outer',3,['casual','night']),bomber:K('outer',3,['casual','night']),blazer:K('outer',2,['work','night']),
 vest:K('outer',2,['casual','sport']),windbreaker:K('outer',2,['sport','casual'],1),raincoat:K('outer',3,['casual','work'],1),coat:K('outer',5,['work','night','casual']),puffer:K('outer',5,['casual','sport']),
 jeans:K('bottom',3,['casual','night']),chinos:K('bottom',2,['casual','work']),trousers:K('bottom',2,['work','night']),cargo:K('bottom',3,['casual']),
 joggers:K('bottom',3,['casual','sport']),tracksuit:K('bottom',3,['sport']),leggings:K('bottom',2,['sport']),shorts:K('bottom',1,['casual']),sportshorts:K('bottom',1,['sport']),skirt:K('bottom',1,['casual','night']),
 sneakers:K('shoes',2,['casual','sport','night']),running:K('shoes',2,['sport']),boots:K('shoes',4,['casual','night']),dressshoes:K('shoes',2,['work','night']),loafers:K('shoes',2,['work','casual']),sandals:K('shoes',1,['casual'])};
export const GROUPS={top:[],outer:[],bottom:[],shoes:[]};
for(const [k,v] of Object.entries(KINDS))GROUPS[v.cat].push(k);
// Dressing order. Tops are worn as 1st layer ('top': T-shirt, shirt...) or 2nd layer ('mid': sweater, hoodie...); 'outer' is the jacket.
// Every layer is optional. Tops saved without a type are placed by warmth.
const MID=['sweater','sweatshirt','hoodie','fleece'];
export const UPPER=['top','mid','outer'];
export const layerOf=i=>i.cat==='top'&&(i.kind?MID.includes(i.kind):i.warmth>=3)?'mid':i.cat;
// What a slot accepts: `usual` pieces first, then `other` possible ones (e.g. an open shirt or a vest as 2nd layer).
export const choices=(items,slot)=>{const usual=items.filter(i=>layerOf(i)===slot);
  return{usual,other:slot==='top'||slot==='mid'?items.filter(i=>!usual.includes(i)&&(i.cat==='top'||slot==='mid'&&i.kind==='vest')):[]}};
// Outfits logged before layers existed keep a lone sweater in 'top': read it as the 2nd layer, which leaves the 1st free to fill in.
export const relayer=(ids,byId)=>{const x=byId[ids.top];if(!x||ids.mid||layerOf(x)!=='mid')return{...ids};const {top,...r}=ids;return{...r,mid:top}};
// Real-world size: used to scale pieces against each other. Lengths in cm for size M (top/outer: shoulder to hem; bottom: outseam).
const LEN={tshirt:70,tank:68,polo:71,sportshirt:70,longsleeve:70,shirt:74,sweater:66,sweatshirt:68,hoodie:69,fleece:68,jacket:68,denimjacket:62,bomber:62,blazer:74,vest:66,windbreaker:70,raincoat:85,coat:100,puffer:75,jeans:104,chinos:102,trousers:104,cargo:104,joggers:100,tracksuit:100,leggings:98,shorts:50,sportshorts:42,skirt:50};
const SZ={XXS:.9,XS:.94,S:.97,M:1,L:1.03,XL:1.06,XXL:1.09,'3XL':1.12};
const ACC={watch:5,scarf:30,gloves:24,cap:12,bag:30,earrings:2.5,bracelet:7,ring:2,piercing:1.5,sunglasses:5,other:10};
export function lenCm(i){
  if(i.len>0)return i.len;
  if(i.cat==='acc')return ACC[i.sub]||10;
  if(i.cat==='shoes'){const e=parseFloat(i.size);return e>=30&&e<=50?+(e*.68).toFixed(1):29}
  return Math.round((LEN[i.kind]||{top:70,outer:75,bottom:100}[i.cat]||70)*(SZ[String(i.size||'').toUpperCase()]||1))}
// Real height (cm) of what the photo shows. Shoes shot from above show their length; from the front or side they show their height.
const SHOEH={sneakers:10,running:11,boots:16,dressshoes:9,loafers:8,sandals:6};
// Shoes: from above the image height is the shoe length; from the side the image WIDTH is the length (height = length / aspect); from the front it is the shoe height.
export const imgCm=i=>{if(i.cat!=='shoes'||!i.view||i.view==='top')return lenCm(i);return i.view==='side'?lenCm(i)/(i.ar||2.6):(SHOEH[i.kind]||10)};
