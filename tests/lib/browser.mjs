// Drives an installed Chrome or Edge over the DevTools protocol, with no dependencies. Also serves web/ on a random local port.
import {spawn} from 'node:child_process';import {createServer} from 'node:http';import {readFile,rm,mkdtemp} from 'node:fs/promises';import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join,extname,normalize} from 'node:path';
const PATHS=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
// `edit` may change a file on its way out: (path, buffer) => buffer.
export async function serve(root='web',edit=(_,b)=>b){
  const srv=createServer(async(q,r)=>{const p=normalize(decodeURIComponent(new URL(q.url,'http://x').pathname)).replace(/^[\\/]+/,'')||'index.html';
    try{const b=edit(p,await readFile(join(typeof root==='string'?root:root(),p)));r.writeHead(200,{'content-type':MIME[extname(p)]||'application/octet-stream','cache-control':'no-store'});r.end(b)}catch{r.writeHead(404);r.end()}});
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));return{url:`http://127.0.0.1:${srv.address().port}/`,close:()=>{srv.close();srv.closeAllConnections()}}}
export async function launch(){
  const exe=PATHS.find(p=>p&&existsSync(p));if(!exe)throw new Error('No Chrome or Edge found: set BROWSER to its path');
  const dir=await mkdtemp(join(tmpdir(),'outfits-'));
  const child=spawn(exe,['--headless=new','--remote-debugging-port=0','--no-first-run','--no-default-browser-check','--enable-unsafe-swiftshader','--user-data-dir='+dir,'about:blank'],{stdio:['ignore','ignore','pipe']});
  const ws=await new Promise((ok,ko)=>{let s='';child.stderr.on('data',d=>{s+=d;const m=s.match(/ws:\/\/\S+/);if(m)ok(m[0])});child.on('exit',()=>ko(new Error('browser exited: '+s)))});
  const sock=new WebSocket(ws);await new Promise(ok=>sock.onopen=ok);let id=0;const wait=new Map(),subs=[];
  sock.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){const w=wait.get(d.id);wait.delete(d.id);d.error?w.ko(new Error(d.error.message)):w.ok(d.result)}else subs.forEach(f=>f(d))};
  const send=(method,params={},sessionId)=>new Promise((ok,ko)=>{const tm=setTimeout(()=>ko(new Error('no answer to '+method)),20000);wait.set(++id,{ok:v=>{clearTimeout(tm);ok(v)},ko:e=>{clearTimeout(tm);ko(e)}});sock.send(JSON.stringify({id,method,params,sessionId}))});
  // One isolated page (own storage). `errors` collects uncaught exceptions, console errors and failed resource loads; `requests` every URL asked for.
  async function page({width=360,height=800,mobile=true,scheme='light',dpr=2}={}){
    const {browserContextId}=await send('Target.createBrowserContext'),{targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId}),{sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
    const S=(m,p)=>send(m,p,sessionId),errors=[],requests=[];
    subs.push(d=>{if(d.sessionId!==sessionId)return;const p=d.params;
      if(d.method==='Runtime.exceptionThrown')errors.push(p.exceptionDetails.exception?.description||p.exceptionDetails.text);
      if(d.method==='Runtime.consoleAPICalled'&&p.type==='error')errors.push(p.args.map(a=>a.value??a.description).join(' '));
      if(d.method==='Log.entryAdded'&&p.entry.level==='error')errors.push(p.entry.text+' '+(p.entry.url||''));
      if(d.method==='Network.requestWillBeSent')requests.push(p.request.url)});
    await Promise.all([S('Page.enable'),S('Runtime.enable'),S('Log.enable'),S('Network.enable'),S('DOM.enable'),
      S('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile}),S('Emulation.setTouchEmulationEnabled',{enabled:mobile}),S('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:scheme}]})]);
    const ev=async(fn,...args)=>{const r=await S('Runtime.evaluate',{expression:typeof fn==='string'?fn:`(${fn})(...${JSON.stringify(args)})`,awaitPromise:true,returnByValue:true,userGesture:true});
      if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
    const until=async(fn,...args)=>{const t0=Date.now();for(;;){let v;try{v=await ev(fn,...args)}catch(e){if(Date.now()-t0>9000)throw e}if(v)return v;if(Date.now()-t0>9000)throw new Error('timeout: '+fn+' '+JSON.stringify(args));await new Promise(r=>setTimeout(r,40))}};
    return{S,ev,until,errors,requests,
      goto:async u=>{await S('Page.navigate',{url:u});await until(()=>document.readyState==='complete'&&!!document.querySelector('#view')?.children.length)},
      click:async q=>{await until(q=>{const e=document.querySelector(q);return e&&!e.disabled},q);await ev(q=>{document.querySelector(q).click()},q)},
      files:async(q,paths)=>{const {root}=await S('DOM.getDocument'),{nodeId}=await S('DOM.querySelector',{nodeId:root.nodeId,selector:q});await S('DOM.setFileInputFiles',{files:paths,nodeId})},
      // The first capture can hold a stale frame.
      shot:async f=>{await S('Page.captureScreenshot',{format:'png'});const {data}=await S('Page.captureScreenshot',{format:'png'});const {writeFile}=await import('node:fs/promises');await writeFile(f,Buffer.from(data,'base64'))},
      close:()=>send('Target.disposeBrowserContext',{browserContextId})}}
  return{page,close:async()=>{const gone=new Promise(ok=>child.on('exit',ok));send('Browser.close').catch(()=>{});await Promise.race([gone,new Promise(r=>setTimeout(r,4000))]);child.kill();sock.close();await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{})}}}
