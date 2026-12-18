/* BALÆN R6: owner-only Drive media in an opaque sandbox. No private assets or Drive IDs here. */
(()=>{
'use strict';
const X=window.CX, route=()=>/^#revisione\/NH\/r6\/?$/.test(location.hash);
const H='18eeb888d521222551a2d897826f4bdc1b2f9090a9caadd1151ffeb7830c9829', rel='BALAEN-R6-20261218', ID=/^[A-Za-z0-9_-]{10,140}$/, HEX=/^[0-9a-f]{64}$/;
let shell,frame,status,link,stamp=0,mode='',manifest,nonce='';
const stage=()=>{if(shell)return;shell=document.createElement('section');shell.className='cxl cxh cxh-music';shell.hidden=true;
shell.innerHTML='<div class="cxl-controls"><a class="btn" href="#revisione/NH/landing">← BALÆN</a><strong>BALÆN R6 · copia da rivedere</strong><a class="btn" data-source hidden target="_blank" rel="noopener noreferrer">Apri in Claude</a><button type="button" class="btn" data-full>Schermo intero</button></div><p data-status role="status"></p><div class="cxl-stage"><iframe class="cxl-frame" sandbox="allow-scripts" referrerpolicy="no-referrer" allow="autoplay" title="BALÆN R6 · anteprima privata" hidden></iframe></div><div class="cxr-tools"><button type="button" class="btn" data-retry hidden>Riprova</button><button type="button" class="btn" data-login hidden>Entra con Google</button></div>';
document.getElementById('view').after(shell);frame=shell.querySelector('iframe');status=shell.querySelector('[data-status]');link=shell.querySelector('[data-source]');shell.querySelector('[data-retry]').onclick=()=>open(true);shell.querySelector('[data-login]').onclick=()=>window.cortexGoogle?.connect();shell.querySelector('[data-full]').onclick=()=>{if(document.fullscreenElement===shell)document.exitFullscreen();else if(shell.classList.contains('cxl-wide'))shell.classList.remove('cxl-wide');else if(shell.requestFullscreen)shell.requestFullscreen().catch(()=>shell.classList.add('cxl-wide'));else shell.classList.add('cxl-wide');};};
const message=(s,retry=false,login=false)=>{status.textContent=s;shell.querySelector('[data-retry]').hidden=!retry;shell.querySelector('[data-login]').hidden=!login;};
const media=id=>X.call('Google Drive','get_media',{fileId:id},{cache:false});
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const intact=async (b,size,sha)=>b.size===size&&await digest(await b.arrayBuffer())===sha;
function videoBridge(n){
 const inflight=new Set(),mapped=new Map();
 function split(e){if(!e||!e.dataset)return;const key=e.dataset.r6Video;if(!key)return;if(mapped.has(key)){e.src=mapped.get(key);return;}const b=document.createElement('button');b.type='button';b.textContent='Carica video';b.className='r6-video-request';b.setAttribute('aria-label','Carica il reel '+key.split('/').pop().split('.')[0]);b.dataset.r6Request=key;e.before(b);}
 function ready(){document.querySelectorAll('video[data-r6-video]').forEach(split);}
 addEventListener('DOMContentLoaded',ready);
 document.addEventListener('click',e=>{const b=e.target.closest('button[data-r6-request]');if(!b)return;const key=b.dataset.r6Request;if(inflight.has(key))return;inflight.add(key);document.querySelectorAll('button[data-r6-request]').forEach(x=>{if(x.dataset.r6Request===key){x.disabled=true;x.textContent='Carico…';}});parent.postMessage({type:'cortex-r6-video',nonce:n,key},'*');});
 addEventListener('message',e=>{if(e.source!==parent||e.data?.type!=='cortex-r6-response'||e.data.nonce!==n)return;const {key,blob,error}=e.data;inflight.delete(key);if(blob instanceof Blob){const u=mapped.get(key)||URL.createObjectURL(blob);mapped.set(key,u);let first=null;document.querySelectorAll('video[data-r6-video]').forEach(v=>{if(v.dataset.r6Video===key){v.src=u;if(!first&&v.getClientRects().length)first=v;}});document.querySelectorAll('button[data-r6-request]').forEach(x=>{if(x.dataset.r6Request===key)x.remove();});first?.play?.().catch(()=>{});}else if(error){document.querySelectorAll('button[data-r6-request]').forEach(x=>{if(x.dataset.r6Request===key){x.disabled=false;x.textContent='Riprova: video non caricato';}});}});
}
function preview(files,n){
 const urls=Object.create(null), host='https://r6.invalid/';
 const u=(s,p)=>{if(!s||/^(?:#|data:|blob:)/i.test(s))return '';try{const a=new URL(s,new URL(p,host));return a.origin===new URL(host).origin?decodeURIComponent(a.pathname.slice(1)):'';}catch{return '';}};
 const allowed=new Set(['text/html','text/css','text/javascript','image/jpeg','image/webp','font/woff2']);
 function entry(p){const a=files[p];if(!Array.isArray(a)||a.length!==3||!allowed.has(a[0])||typeof a[1]!=='string'||typeof a[2]!=='boolean')throw Error('Asset di revisione non valido.');return a;}
 const b64=t=>{const a=new TextEncoder().encode(t);let s='';for(let i=0;i<a.length;i+=16000)s+=String.fromCharCode(...a.subarray(i,i+16000));return btoa(s);};
 const csp="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline' data:; font-src data:; img-src data:; media-src blob:; frame-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'";
 const cspTag='<meta http-equiv="Content-Security-Policy" content="'+csp+'">';
 function asURL(p){
  if(urls[p])return urls[p];
  const [m,source,bin]=entry(p);
  const t=bin?source:b64(m==='text/css'?css(source,p):m==='text/html'?html(source,p):source);
  return urls[p]='data:'+m+';base64,'+t;
 }
 function css(s,p){return s.replace(/url\(\s*(?:["']([^"']*)["']|([^)]*?))\s*\)/gi,(all,x,y)=>{const a=u((x??y??'').trim(),p);return files[a]?'url("'+asURL(a)+'")':all;});}
 function html(s,p){
  s=s.replace(/<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/gi,'').replace(/<(?:img|iframe|video|link|script|a|source)\b[^>]*>/gi,tag=>tag.replace(/\b(src|href|poster)\s*=\s*(["'])(.*?)\2/gi,(all,attr,q,ref)=>{
    const a=u(ref,p);
    if(attr==='src'&&/^reel\/[A-Z0-9]{3}\.mp4$/.test(a))return 'data-r6-video='+q+a+q;
    if(/^<a\b/i.test(tag)&&attr==='href'&&files[a]?.[0]==='text/html')return 'data-r6-open='+q+asURL(a)+q+' href="#"';
    if(/^<a\b/i.test(tag)&&attr==='href'&&/^reel\/[A-Z0-9]{3}\.mp4$/.test(a))return 'data-r6-goto='+q+a.match(/([A-Z0-9]+)\.mp4$/)[1]+q+' href="#reel"';
    return files[a]?attr+'='+q+asURL(a)+q:all;
  }));
  if(p==='index.html')s=s.replace(/<\/body>/i,'<style>.r6-video-request{margin:.5rem 0;padding:.6rem 1rem;border-radius:.4rem;border:1px solid currentColor}.r6-dialog{width:min(94vw,1100px);height:90vh;padding:.4rem}.r6-dialog iframe{display:block;width:100%;height:calc(100% - 2.8rem);border:0}</style><script>('+videoBridge.toString()+')('+JSON.stringify(n)+');('+function(){
     document.addEventListener('click',e=>{const a=e.target.closest('a[data-r6-open],a[data-r6-goto]');if(!a)return;e.preventDefault();if(a.dataset.r6Goto){location.hash='r-'+a.dataset.r6Goto;return;}const d=document.createElement('dialog');d.className='r6-dialog';const close=document.createElement('button');close.type='button';close.textContent='Chiudi anteprima';close.onclick=()=>d.close();const f=document.createElement('iframe');f.title=a.textContent.trim()||'Anteprima R6';f.setAttribute('sandbox','allow-scripts');f.src=a.dataset.r6Open;d.append(close,f);document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();});
  }.toString()+')();<\/script></body>');
  return s.replace(/<head(?:\s[^>]*)?>/i,x=>x+cspTag);
 }
 return html(entry('index.html')[1],'index.html');
}
const good=(d,max)=>d&&ID.test(d.id)&&HEX.test(d.sha)&&Number.isInteger(d.size)&&d.size>0&&d.size<=max;
const watch=new Map();
window.addEventListener('message',async e=>{const m=e.data;if(!route()||e.origin!=='null'||e.source!==frame?.contentWindow||m?.type!=='cortex-r6-video'||m.nonce!==nonce||typeof m.key!=='string'||!Object.hasOwn(manifest?.videos||{},m.key))return;
 const mark=stamp, info=manifest.videos[m.key];if(watch.has(m.key)||watch.size>=3)return;watch.set(m.key,mark);try{const b=await media(info.id);if(!await intact(b,info.size,info.sha))throw Error('Riferimento non verificato');if(mark===stamp&&route())frame.contentWindow.postMessage({type:'cortex-r6-response',nonce,key:m.key,blob:b.slice(0,b.size,'video/mp4')},'*');}catch{if(mark===stamp&&route())frame.contentWindow.postMessage({type:'cortex-r6-response',nonce,key:m.key,error:true},'*');}finally{if(watch.get(m.key)===mark)watch.delete(m.key);}
});
async function open(force=false){
 if(!route()||mode==='loading'||(!force&&(mode==='loaded'||mode==='error')))return;
 if(!X.S.mcp){message('Entra con Google per aprire la consegna privata.',false,true);return;}
 mode='loading';const s=++stamp;message('Carico l’indice privato R6…');
 try{const row=(await X.readTab('REVISIONI_INDICE',true)).find(r=>r.Progetto==='NH');if(!ID.test(row?.Pacchetto_R6||''))throw Error('Il pacchetto R6 non è ancora configurato.');
 const source=new URL(row.Consegna_privata||'','https://invalid.invalid');if(source.origin==='https://claude.ai'&&source.pathname.startsWith('/artifact/')){link.href=source.href;link.hidden=false;}
 const b=await media(row.Pacchetto_R6);
 if(b.size<100||b.size>12000||await digest(await b.arrayBuffer())!==H)throw Error('Indice R6 non verificato.');
 const data=JSON.parse(await b.text()); if(data.release!==rel||data.files!==187||data.parts?.length!==5||data.parts.some(p=>!good(p,6000000))||Object.keys(data.videos||{}).length!==13||Object.entries(data.videos).some(([p,v])=>!/^reel\/[A-Z0-9]{3}\.mp4$/.test(p)||!good(v,8000000)))throw Error('Pacchetto R6 non valido.');
 let done=0;message('Carico tavole, landing e storyboard: 0/5…');const blobs=[];
 for(let i=0;i<data.parts.length;i+=3){blobs.push(...await Promise.all(data.parts.slice(i,i+3).map(async p=>{const v=await media(p.id);if(!await intact(v,p.size,p.sha))throw Error('Una parte della R6 non è integra.');if(s===stamp)message('Carico tavole, landing e storyboard: '+(++done)+'/5…');return v;})));if(s!==stamp||!route())return;}
 const files=JSON.parse(await new Response(new Blob(blobs).stream().pipeThrough(new DecompressionStream('gzip'))).text());
 if(!files||Object.keys(files).length!==data.files)throw Error('Mancano file della R6.');
 if(s!==stamp||!route())return;nonce=crypto.randomUUID();manifest=data;frame.srcdoc=preview(files,nonce);frame.hidden=false;mode='loaded';message('Consegna privata di Claude. I video sono muti e si caricano uno alla volta.');
 }catch(err){if(s!==stamp||!route())return;mode='error';message(err.message||'R6 non aperta.',true,!X.S.mcp);}
}
function after(){if(route()){stage();shell.hidden=false;open();}else if(shell&&!shell.hidden){++stamp;mode='';manifest=null;nonce='';watch.clear();frame.removeAttribute('srcdoc');frame.hidden=true;shell.hidden=true;}}
window.CortexBalaenR6={after};addEventListener('hashchange',after);addEventListener('online',after);after();
})();
