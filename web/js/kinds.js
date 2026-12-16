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
