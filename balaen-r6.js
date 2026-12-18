/* BALÆN R6: owner-only Drive media in an opaque sandbox. No private assets or Drive IDs here. */
(()=>{
'use strict';
const X=window.CX, route=()=>/^#revisione\/NH\/r6(?:-1)?\/?$/.test(location.hash);
const wantNew=()=>/r6-1\/?$/.test(location.hash), r61='BALAEN-R6-1-20261218', OVER_SHA='f85f4e2ed4e0c90d629b6282a2b53879629df62e317e488b299d3d1a54db6b6b';
let edition='';const isNew=()=>edition===r61;const label=()=>isNew()?'R6.1':'R6';const itemPrefix=()=>isNew()?'NH-R61-':'NH-R6-';
const H='18eeb888d521222551a2d897826f4bdc1b2f9090a9caadd1151ffeb7830c9829', rel='BALAEN-R6-20261218', ID=/^[A-Za-z0-9_-]{10,140}$/, HEX=/^[0-9a-f]{64}$/;
let shell,frame,status,link,stamp=0,mode='',manifest,nonce='',audioFolder='',target='verdetto',clip,unsaved,frameURL;
const api=()=>window.CortexReview?.balaenR6;
const point=()=>String(target||'verdetto');
const note=(at,text,audio)=>({project:'NH',item:itemPrefix()+at,title:label()+' · '+at,kind:'r6',release:edition,version:label(),compare:'',part:'',size:'',second:null,audioFolder,text,audio,references:{schema:1,target:{path:at,step:at,label:at}}});
const stage=()=>{if(shell)return;shell=document.createElement('section');shell.className='cxl cxh cxh-music';shell.id='cx-balaen-r6';shell.hidden=true;const style=document.createElement('style');style.textContent='body:has(#cx-balaen-r6:not([hidden])) #view,body:has(#cx-balaen-r6:not([hidden])) #claude-go{display:none}#cx-balaen-r6{min-width:0}#cx-balaen-r6:fullscreen [data-status],#cx-balaen-r6.cxl-wide [data-status]{color:#252525}';document.head.append(style);
shell.innerHTML='<div class="cxl-controls"><a class="btn" href="#revisione">← Revisione</a><strong data-version>BALÆN · copia da rivedere</strong><span data-point class="cxr-commented-flag">Punto: verdetto</span><span data-seen class="cxr-commented-flag">Stato da verificare</span><a class="btn" data-source hidden target="_blank" rel="noopener noreferrer">Apri in Claude</a><button type="button" class="btn" data-comments disabled>Commenti</button><button type="button" class="btn" data-record disabled>🎙 Registra</button><button type="button" class="btn" data-full>Schermo intero</button></div><p data-status role="status"></p><div class="cxl-stage"><iframe class="cxl-frame" sandbox="allow-scripts" referrerpolicy="no-referrer" allow="autoplay" title="BALÆN R6 · anteprima privata" hidden></iframe></div><div class="cxr-tools"><button type="button" class="btn" data-retry hidden>Riprova</button><button type="button" class="btn" data-login hidden>Entra con Google</button></div><dialog class="cxl-dialog" data-dlg><header><h2>Commenti · BALÆN R6</h2><button class="btn" type="button" data-close>Chiudi</button></header><p data-anchor></p><label for="r6-note">Scrivi un commento</label><textarea id="r6-note" maxlength="8000"></textarea><button type="button" class="btn" data-save>Salva nota R6</button><p data-nstatus role="status"></p><ul data-notes></ul></dialog>';
document.getElementById('view').after(shell);frame=shell.querySelector('iframe');status=shell.querySelector('[data-status]');link=shell.querySelector('[data-source]');bindNotes();shell.querySelector('[data-retry]').onclick=()=>open(true);shell.querySelector('[data-login]').onclick=()=>window.cortexGoogle?.connect();shell.querySelector('[data-full]').onclick=()=>{if(document.fullscreenElement===shell)document.exitFullscreen();else if(shell.classList.contains('cxl-wide'))shell.classList.remove('cxl-wide');else if(shell.requestFullscreen)shell.requestFullscreen().catch(()=>shell.classList.add('cxl-wide'));else shell.classList.add('cxl-wide');};};
const message=(s,retry=false,login=false)=>{status.textContent=s;shell.querySelector('[data-retry]').hidden=!retry;shell.querySelector('[data-login]').hidden=!login;};
const media=id=>X.call('Google Drive','get_media',{fileId:id},{cache:false});
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const intact=async (b,size,sha)=>b.size===size&&await digest(await b.arrayBuffer())===sha;
function videoBridge(n){
 const inflight=new Set(),mapped=new Map();
 function split(e){if(!e||!e.dataset)return;const key=e.dataset.r6Video;if(!key)return;if(mapped.has(key)){e.src=mapped.get(key);return;}const b=document.createElement('button');b.type='button';b.textContent='Carica video';b.className='r6-video-request';b.setAttribute('aria-label','Carica il reel '+key.split('/').pop().split('.')[0]);b.dataset.r6Request=key;e.before(b);}
 function ready(){document.querySelectorAll('video[data-r6-video]').forEach(split);}
 addEventListener('DOMContentLoaded',ready);
 let lastPoint='',scheduled=false;
 const report=t=>{const key=t||location.hash.slice(1)||'verdetto';if(key===lastPoint)return;lastPoint=key;parent.postMessage({type:'cortex-r6-point',nonce:n,key},'*');};
 function visiblePoint(){
   const line=Math.round(innerHeight*.38);let best='',dist=Infinity;
   for(const el of document.querySelectorAll('[id^="p-"],[id^="r-"]')){
     if(!/^[pr]-[A-Z0-9][A-Z0-9._-]{0,40}$/i.test(el.id))continue;
     const r=el.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)continue;
     const score=line<r.top?r.top-line:line>r.bottom?line-r.bottom:0;
     if(score<dist){dist=score;best=el.id;}
   }
   report(best||undefined);
 }
 function plan(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;visiblePoint();});}
 addEventListener('DOMContentLoaded',plan);addEventListener('hashchange',()=>{report();plan();});addEventListener('scroll',plan,{passive:true});addEventListener('resize',plan);
 document.addEventListener('pointerup',e=>{const card=e.target.closest('[id^="p-"],[id^="r-"]');if(card)report(card.id);});
 document.addEventListener('click',e=>{const b=e.target.closest('button[data-r6-request]');if(!b)return;const key=b.dataset.r6Request;if(inflight.has(key))return;inflight.add(key);document.querySelectorAll('button[data-r6-request]').forEach(x=>{if(x.dataset.r6Request===key){x.disabled=true;x.textContent='Carico…';}});parent.postMessage({type:'cortex-r6-video',nonce:n,key},'*');});
 addEventListener('message',e=>{if(e.source!==parent||e.data?.type!=='cortex-r6-response'||e.data.nonce!==n)return;const {key,blob,error}=e.data;inflight.delete(key);if(blob instanceof Blob){const u=mapped.get(key)||URL.createObjectURL(blob);mapped.set(key,u);let first=null;document.querySelectorAll('video[data-r6-video]').forEach(v=>{if(v.dataset.r6Video===key){v.src=u;if(!first&&v.getClientRects().length)first=v;}});document.querySelectorAll('button[data-r6-request]').forEach(x=>{if(x.dataset.r6Request===key)x.remove();});first?.play?.().catch(()=>{});}else if(error){document.querySelectorAll('button[data-r6-request]').forEach(x=>{if(x.dataset.r6Request===key){x.disabled=false;x.textContent='Riprova: video non caricato';}});}});
}
function preview(files,n,startLanding=false){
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
 const out=html(entry('index.html')[1],'index.html');return startLanding?out.replace(/<head(?:\s[^>]*)?>/i,x=>x+'<script>window.location.hash="landing";<\/script>'):out;
}
const good=(d,max)=>d&&ID.test(d.id)&&HEX.test(d.sha)&&Number.isInteger(d.size)&&d.size>0&&d.size<=max;
const watch=new Map();
async function refreshBadge(){const b=shell?.querySelector('[data-seen]');if(!b||!api())return;try{const notes=await api().list();if(!route())return;let yes=notes.some(n=>n.release===edition&&(n.text||n.audio?.size||n.cloud));let checked=false;if(!yes&&navigator.onLine&&X.S.mcp){try{const cloud=await X.readTab('REVISIONI_NOTE',true);checked=true;yes=cloud.some(n=>n.Edizione===edition&&(n.Testo||n.Audio_Drive));}catch{}}if(!route())return;b.textContent=yes?'✓ Ultima versione commentata':checked?'○ Ultima versione da commentare':'Stato da verificare';b.style.color=yes?'#135b32':'#734914';b.style.background=yes?'#d8f6e2':'#fff2da';}catch{b.textContent='Stato da verificare';}}
function bindNotes(){
 const q=s=>shell.querySelector(s),dia=q('[data-dlg]'),field=q('#r6-note'),ns=q('[data-nstatus]'),rec=q('[data-record]');
 q('[data-comments]').onclick=()=>{dia.dataset.at=point();q('[data-anchor]').textContent='Punto: '+point();ns.textContent='';dia.showModal();list();};
 q('[data-close]').onclick=()=>dia.close();
 async function list(){const dest=q('[data-notes]'),at=dia.dataset.at;dest.replaceChildren();let all;try{all=await api().list();}catch{return;}if(!dia.open||at!==dia.dataset.at)return;
  for(const a of all.filter(x=>x.release===edition&&x.item===itemPrefix()+at)){const li=document.createElement('li');li.textContent=a.text||'Commento vocale';if(a.audio||a.cloud){const play=document.createElement('button');play.type='button';play.className='btn';play.textContent='Ascolta';play.onclick=async()=>{try{const blob=await api().audio(a);const el=document.createElement('audio');el.controls=true;el.src=URL.createObjectURL(blob);dia.addEventListener('close',()=>URL.revokeObjectURL(el.src),{once:true});li.append(el);play.remove();}catch{ns.textContent='Audio non disponibile.';}};li.append(play);}dest.append(li);}
 }
 q('[data-save]').onclick=async()=>{const t=field.value.trim();if(!t||!audioFolder)return;const b=q('[data-save]');b.disabled=true;try{await api().add(note(dia.dataset.at,t,null));field.value='';ns.textContent='Nota salvata. Si sincronizza quando sei online.';list();refreshBadge();}catch{ns.textContent='Non ho salvato la nota; puoi riprovare.';}finally{b.disabled=false;}};
 async function saveClip(){if(!unsaved)return;rec.disabled=true;try{await api().add(unsaved);unsaved=null;rec.textContent='🎙 Registra';message('Vocale salvato sulla R6. Si sincronizza quando sei online.');refreshBadge();}catch{rec.textContent='Riprova salvataggio';message('Vocale non sincronizzato: riprova il salvataggio prima di uscire.');}finally{rec.disabled=false;}}
 rec.onclick=async()=>{if(unsaved){saveClip();return;}if(clip){if(clip.m.state==='recording')clip.m.stop();return;}const at=point();rec.disabled=true;let stream;try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});if(!route()){stream.getTracks().forEach(x=>x.stop());return;}const m=new MediaRecorder(stream,{audioBitsPerSecond:40000});const parts=[];let size=0;const timer=setTimeout(()=>{if(m.state==='recording')m.stop();},600000);
  const recorded=note(at,'',null);clip={m,stream};m.ondataavailable=e=>{if(e.data.size){parts.push(e.data);size+=e.data.size;if(size>3400000&&m.state==='recording')m.stop();}};
  m.onstop=()=>{clearTimeout(timer);stream.getTracks().forEach(x=>x.stop());clip=null;rec.textContent='🎙 Registra';const data=new Blob(parts,{type:m.mimeType||'audio/webm'});if(data.size){unsaved={...recorded,audio:data};saveClip();}else message('Nessun audio ricevuto.');};m.start(500);rec.textContent='■ Ferma e salva';message('Vocale in registrazione, ancorato a '+at+'. Puoi navigare senza interromperlo.');
 }catch{stream?.getTracks().forEach(x=>x.stop());message('Microfono non disponibile. Puoi usare un commento scritto.');}finally{rec.disabled=false;}};
 shell.querySelector('a[href="#revisione"]').addEventListener('click',e=>{if(clip||unsaved){e.preventDefault();message('Ferma e salva il vocale prima di uscire.');}});
}
window.addEventListener('beforeunload',e=>{if(clip||unsaved){e.preventDefault();e.returnValue='';}});
window.addEventListener('message',async e=>{const p=e.data;if(route()&&e.source===frame?.contentWindow&&e.origin==='null'&&p?.type==='cortex-r6-point'&&p.nonce===nonce&&/^[a-zA-Z0-9_-]{1,60}$/.test(p.key)){target=p.key;const k=shell?.querySelector('[data-point]');if(k)k.textContent='Punto: '+p.key;return;}});
window.addEventListener('message',async e=>{const m=e.data;if(!route()||e.origin!=='null'||e.source!==frame?.contentWindow||m?.type!=='cortex-r6-video'||m.nonce!==nonce||typeof m.key!=='string'||!Object.hasOwn(manifest?.videos||{},m.key))return;
 const mark=stamp, info=manifest.videos[m.key];if(watch.has(m.key)||watch.size>=3)return;watch.set(m.key,mark);try{const b=await media(info.id);if(!await intact(b,info.size,info.sha))throw Error('Riferimento non verificato');if(mark===stamp&&route())frame.contentWindow.postMessage({type:'cortex-r6-response',nonce,key:m.key,blob:b.slice(0,b.size,'video/mp4')},'*');}catch{if(mark===stamp&&route())frame.contentWindow.postMessage({type:'cortex-r6-response',nonce,key:m.key,error:true},'*');}finally{if(watch.get(m.key)===mark)watch.delete(m.key);}
});
async function open(force=false){
 if(!route()||mode==='loading'||(!force&&(mode==='loaded'||mode==='error')))return;
 if(!X.S.mcp){message('Entra con Google per aprire la consegna privata.',false,true);return;}
 mode='loading';const newer=wantNew();edition=newer?r61:rel;shell.querySelector('[data-version]').textContent='BALÆN '+label()+' · copia da rivedere';shell.querySelector('[data-comments]').textContent='Commenti '+label();frame.title='BALÆN '+label()+' · anteprima privata';const s=++stamp;message('Carico l’indice privato…');
 try{const row=(await X.readTab('REVISIONI_INDICE',true)).find(r=>r.Progetto==='NH');if(!ID.test(row?.Pacchetto_R6||''))throw Error('Il pacchetto R6 non è ancora configurato.');
 const source=new URL(row.Consegna_privata||'','https://invalid.invalid');if(source.origin==='https://claude.ai'&&source.pathname.startsWith('/artifact/')){link.href=source.href;link.hidden=false;}
 const b=await media(row.Pacchetto_R6);
 if(b.size<100||b.size>12000||await digest(await b.arrayBuffer())!==H)throw Error('Indice R6 non verificato.');
 const data=JSON.parse(await b.text()); if(data.release!==rel||data.files!==187||data.parts?.length!==5||data.parts.some(p=>!good(p,6000000))||Object.keys(data.videos||{}).length!==13||Object.entries(data.videos).some(([p,v])=>!/^reel\/[A-Z0-9]{3}\.mp4$/.test(p)||!good(v,8000000)))throw Error('Pacchetto R6 non valido.');
 let done=0;message('Carico tavole, landing e storyboard: 0/5…');const blobs=[];
 for(let i=0;i<data.parts.length;i+=3){blobs.push(...await Promise.all(data.parts.slice(i,i+3).map(async p=>{const v=await media(p.id);if(!await intact(v,p.size,p.sha))throw Error('Una parte della R6 non è integra.');if(s===stamp)message('Carico tavole, landing e storyboard: '+(++done)+'/5…');return v;})));if(s!==stamp||!route())return;}
 const files=JSON.parse(await new Response(new Blob(blobs).stream().pipeThrough(new DecompressionStream('gzip'))).text());
 if(!files||Object.keys(files).length!==data.files)throw Error('Mancano file della R6.');
 if(s!==stamp||!route())return;
 if(newer){
   if(!ID.test(row.Pacchetto_R61||''))throw Error('La R6.1 non è ancora configurata.');
   const ov=await media(row.Pacchetto_R61);
   if(ov.size<100||ov.size>1500000||await digest(await ov.arrayBuffer())!==OVER_SHA)throw Error('Le correzioni R6.1 non coincidono con la copia verificata.');
   const obj=JSON.parse(await ov.text()), allowed=new Set(['landing/index.html','landing/alt_heroB.html','landing/r4.css','landing/a/whale-broad-07a.webp','landing/a/kickstarter-logo-green.webp']);
   if(obj.base!==rel||obj.release!==r61||Object.keys(obj.files||{}).length!==allowed.size||Object.entries(obj.files).some(([k,v])=>!allowed.has(k)||!Array.isArray(v)||v.length!==3||typeof v[1]!=='string'||typeof v[2]!=='boolean'))throw Error('Correzioni R6.1 non valide.');
   Object.assign(files,obj.files);delete files['landing/a/whale-head.webp'];delete files['landing/a/whale-faq.webp'];delete files['landing/a/whale-full.webp'];
 }
 if(s!==stamp||!route())return;nonce=crypto.randomUUID();manifest=data;if(frameURL)URL.revokeObjectURL(frameURL);frameURL=URL.createObjectURL(new Blob([preview(files,nonce,newer)],{type:'text/html;charset=utf-8'}));frame.src=frameURL;frame.hidden=false;mode='loaded';target='verdetto';shell.querySelector('[data-point]').textContent='Punto: verdetto';audioFolder=ID.test(row.Cartella_audio||'')?row.Cartella_audio:'';shell.querySelector('[data-comments]').disabled=!audioFolder;shell.querySelector('[data-record]').disabled=!audioFolder;message(newer?'Landing R6.1, con commenti separati. Post e reel invariati dalla R6.':'Consegna privata R6, con commenti separati. I video sono muti e si caricano uno alla volta.');refreshBadge();
 }catch(err){if(s!==stamp||!route())return;mode='error';message(err.message||'R6 non aperta.',true,!X.S.mcp);}
}
function after(){const visible=route();if(shell&&!shell.hidden&&(!visible||(edition&&edition!==(wantNew()?r61:rel)))){if(clip&&clip.m.state==='recording')clip.m.stop();if(shell.querySelector('[data-dlg]').open)shell.querySelector('[data-dlg]').close();++stamp;mode='';manifest=null;nonce='';watch.clear();frame.removeAttribute('src');if(frameURL)URL.revokeObjectURL(frameURL);frameURL=null;frame.hidden=true;shell.hidden=true;}if(visible){stage();shell.hidden=false;open();}}
window.CortexBalaenR6={after,recording:()=>!!clip||!!unsaved};addEventListener('hashchange',after);addEventListener('online',after);after();
})();
