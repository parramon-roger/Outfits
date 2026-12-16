// Optional encryption at rest. Password -> PBKDF2-SHA256 (310k iterations) -> AES-256-GCM key, kept only in memory.
// Records are stored as {id, d:<iv+ciphertext>}. Salt and a verifier live in localStorage; the password never does.
const te=new TextEncoder(),td=new TextDecoder();let K=null;
export const enabled=()=>!!localStorage.getItem('lock');
export const active=()=>!!K;
const derive=async(pw,salt)=>crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},await crypto.subtle.importKey('raw',te.encode(pw),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
export async function seal(o){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},K,te.encode(JSON.stringify(o)))),r=new Uint8Array(12+ct.length);r.set(iv);r.set(ct,12);return r}
export async function open(buf){const b=new Uint8Array(buf);return JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},K,b.slice(12))))}
export async function setup(pw){const salt=crypto.getRandomValues(new Uint8Array(16));K=await derive(pw,salt);localStorage.setItem('lock',JSON.stringify({s:[...salt],v:[...await seal('ok')]}))}
export async function unlock(pw){const l=JSON.parse(localStorage.getItem('lock'));K=await derive(pw,new Uint8Array(l.s));try{await open(new Uint8Array(l.v));return true}catch{K=null;return false}}
export const clear=()=>{K=null;localStorage.removeItem('lock')};
