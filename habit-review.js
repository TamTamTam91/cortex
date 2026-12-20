/* Private Drive Habitnik build, shared Cortex review sync. No course data belongs in this repo. */
(()=>{
'use strict';
const X=window.CX,RH=window.CortexReview?.habit,RM=window.CortexReview?.music;if(!X||!RH||!RM)return;
const reviewFor=project=>project==='MUSIC'?RM:RH;
const R={sync:()=>RH.sync(),add:n=>reviewFor(n.project).add(n),list:()=>reviewFor(projectOf(selected)).list(),audio:n=>reviewFor(projectOf(selected)).audio(n)};
const musicRoute=()=>/^#revisione\/MUSIC(?:\/(?:corso|landing|mockup))?\/?$/.test(location.hash);
const route=()=>musicRoute()||/^#revisione\/HAB(?:\/(?:app|landing|fable|x1|x1-arte|x1-arte-02|direzioni|fable-b1))?\/?$/.test(location.hash);
const isMusic=build=>build===music||build===musicR1;
const projectOf=build=>isMusic(build)?'MUSIC':'HAB';
const address=build=>'#revisione/'+projectOf(build)+'/'+build.path;
const pv={release:'HAB-PV3-CORTEX-01',version:'PV3',row:'HAB',label:'PV3 · app completa',path:'app',sha:'3ccb9bed13d922183df7cf88d06c161b69bc3530567f5194af730ddbaa7d5be7'};
const fable={release:'HAB-FABLE-20261215',version:'Fable-20261215',row:'HAB-FABLE',label:'Fable · 15 dic · mockup',path:'fable',sha:'54ed4b1f2b331651dd012ee7c06b8085251881ec2a9103854ac0f37a317b903d'};
const x1={release:'HAB-PV3-X1-C1',version:'X1-C1',row:'HAB-X1',label:'X1 · 18 dic · candidata privata',path:'x1',sha:'73a349847890610936250dc765cea7a151e95b7ce2ec2f9cf91b0ba81e2bc1dc'};
const art2={release:'HAB-PV3-X1-ARTE-02',version:'X1-ARTE-02',row:'HAB-X1-ARTE-02',label:'X1 · immagini 02 · app privata',path:'x1-arte-02',sha:'e0946232451ea2726db0c3d27abfa671256ea9c18b4f3c3460b185f79dc851e6'};
const creative={release:'HAB-CREATIVE-AD-01',version:'AD-01',row:'HAB-DIREZIONI',label:'Direzioni creative A–D',path:'direzioni',sha:'001c408032a1e407a64b5b64d2e872bdf5da34d1c2497f096a350125600a028c'};
const b1={release:'HAB-FABLE-20261219-B1',version:'Fable-B1',row:'HAB-FABLE-B1',label:'Fable B1 · prototipo immagini',path:'fable-b1',sha:'a019a80d9f089415c4ee277a1c524124e056f44190c01b8301e1590de2617b6d'};
const art={release:'HAB-PV3-X1-ARTE-01',version:'X1-ARTE-01',row:'HAB-X1-ARTE',label:'X1 · immagini · candidata privata',path:'x1-arte',sha:'02ac907c8b5d8b127c4020c4a93fcf556516c4f6daf0c996c442d0e68042ccdd'};
const music={release:'DSO-G1-C1',version:'C1',row:'MUSIC',label:'C1 · candidata privata',path:'corso',sha:'44ba095a13fc4a1029215f8249b2d94904ededc87ecf8cf748867276a47cf227'};
const musicR1={release:'DSO-R1-MOCKUP',version:'R1',row:'MUSIC-R1',label:'R1 · Mockup',path:'mockup',sha:'bdad161f00eee943cb675fbb147bebebdf2568edf0ca278642f83e5e2ff44a6c'};
const edition=()=>{if(musicRoute())return location.hash.replace(/\/$/,'').endsWith('/mockup')?musicR1:music;const h=location.hash.replace(/\/$/,'');return h.endsWith('/direzioni')?creative:h.endsWith('/x1-arte-02')?art2:h.endsWith('/fable-b1')?b1:h.endsWith('/fable')?fable:h.endsWith('/app')?pv:h.endsWith('/x1')?x1:art;};
let selected, fableTarget=null;
const fNames={promessa:'01 · Promessa', 'come-funziona':'02 · Come funziona',prova:'03 · Prova il timbro',nome:'04 · Nome',abitudine:'05 · Prima abitudine',piano:'06 · Piano e frequenza',oggi:'07 · Abitudini / Oggi',calendario:'08 · Calendario'};
const ID=/^[A-Za-z0-9_-]{1,140}$/;
const VOICE_SECS=600, VOICE_BYTES=3700000;
const clock=sec=>Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
const key=x=>x ? [x.path,x.step,x.page,x.view].join('|'):'';
let root,frame,source,sourceURL,current,loadState='',take,pending=false,recovery,notes=[],notesEpoch=0,localURLs=[],failed=0,lastSync=0;
const el=id=>root?.querySelector('#cxh-'+id);
const set=(id,t)=>{const a=el(id);if(a)a.textContent=t;};
const say=t=>{set('status',t);if(el('dialog')?.open)set('dialog-status',t);};
const online=()=>navigator.onLine&&!!X.S.mcp;
const now=()=>performance.now();

let textAnchor=null;
function sendPicks(message=''){
 if(source?.edition!==creative)return;
 const picks={};
 for(const n of notes){
  const r=n.references;
  if(r?.mode==='choice'&&Number.isInteger(r.target?.screen)&&!Object.hasOwn(picks,r.target.screen-1)&&/^[A-D]?$/.test(r.choice))picks[r.target.screen-1]=r.choice;
 }
 frame.contentWindow.postMessage({type:'creative-picks',picks,msg:message},'*');
}
async function setPick(data){
 const t=target();
 if(!t||t.screen!==data.screen||t.variant!==data.variant||!(/^[A-D]$/.test(t.variant))||![t.variant,''].includes(data.choice))return;
 const n=note(t,'choice',[],data.choice?'Preferisco '+data.choice:'Preferenza rimossa',null,source.audioFolder);
 n.references.choice=data.choice;
 try{await R.add(n);await refreshNotes();sendPicks('Preferenza salvata.');}
 catch{sendPicks('Preferenza non salvata. Riprova.');}
}
function mount(){
 if(root)return;
 root=document.createElement('section');root.className='cxl cxh';root.hidden=true;root.id='cxh-workspace';root.setAttribute('aria-label','Revisione dell’app Habitnik');
 const style=document.createElement('style');style.textContent='.cxh-comparison .cxl-stage{padding:0;background:#10171e}.cxh-comparison .cxl-frame{width:100%;height:max(560px,calc(100dvh - 119px));min-height:0;border-radius:0}.cxh-comparison .cxl-controls select{max-width:100%}@media(max-width:760px){.cxh-comparison:not([hidden]){position:fixed;inset:0;z-index:91;height:100dvh!important;min-height:0!important;overflow:hidden!important}.cxh-comparison .cxl-stage{overflow:hidden}.cxh-comparison .cxl-controls{position:relative;gap:4px;padding:4px;max-height:34dvh;overflow:auto}.cxh-comparison .cxl-frame{height:100%;flex:1;min-height:0}.cxh-comparison #cxh-back{font-size:0}.cxh-comparison #cxh-back:before{content:"←";font-size:19px}.cxh-comparison #cxh-full{display:none}.cxh-comparison #cxh-edition{flex:1 1 77%}.cxh-comparison #cxh-mode{width:37%}.cxh-comparison #cxh-comments,.cxh-comparison #cxh-record{flex:1}.cxh-comparison #cxh-location{flex:1 1 60%;min-width:0}.cxh-comparison #cxh-status{padding:3px 6px;font-size:11px}}';root.append(style);
 root.insertAdjacentHTML('beforeend',`
 <div class="cxl-controls" aria-label="Comandi della revisione">
  <a class="btn" id="cxh-back" href="#p-HAB">← Progetto Habitnik</a><strong class="cxl-toplabel">Habitnik</strong>
  <select id="cxh-edition" aria-label="Versione Habitnik"><option value="x1-arte">X1 · immagini · candidata privata</option><option value="x1">X1 · 18 dic · candidata privata</option><option value="fable">Fable · 15 dic · mockup</option><option value="app">PV3 · app completa</option></select>
  <select id="cxh-mode" aria-label="Modalità vocale"><option value="pin">Questa pagina</option><option value="track">Segui il percorso</option></select>
  <button class="btn" id="cxh-record" type="button" disabled>🎙 Registra</button>
  <button class="btn" id="cxh-mark" type="button" hidden>Segna punto</button>
  <span id="cxh-clock" hidden></span>
  <button class="btn" id="cxh-comments" type="button" disabled>Commenti</button>
  <button class="btn" id="cxh-full" type="button">Schermo intero</button>
  <label class="cxh-size">Schermo <select id="cxh-size" aria-label="Larghezza dello smartphone"><option value="360">360 px</option><option value="390" selected>390 px</option><option value="430">430 px</option></select></label>
  <span id="cxh-location">Carico l’anteprima…</span>
 </div>
 <p id="cxh-status" role="status"></p>
 <div class="cxl-stage">
  <div class="cxl-error" id="cxh-opening">
   <strong id="cxh-open-title">Revisione Habitnik</strong>
   <span id="cxh-open-note">Apro la copia privata dell’app…</span>
   <button class="btn" id="cxh-retry" type="button" hidden>Riprova</button>
   <button class="btn" id="cxh-login" type="button" hidden>Entra con Google</button>
  </div>
  <iframe class="cxl-frame" id="cxh-frame" title="Habitnik · vista smartphone" sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer" hidden></iframe>
 </div>
 <dialog class="cxl-dialog" id="cxh-dialog" aria-labelledby="cxh-dialog-title">
  <header><h2 id="cxh-dialog-title">Commenti di revisione</h2><button class="btn" id="cxh-close" type="button">Chiudi</button></header>
  <p id="cxh-anchor"></p><p>I commenti salvati si sincronizzano su Drive quando sei online. Il vocale resta un audio, non viene trascritto automaticamente.</p>
  <label for="cxh-text">Commento scritto</label><textarea id="cxh-text" maxlength="16000"></textarea>
  <button class="btn" id="cxh-save" type="button">Salva testo</button> <span id="cxh-dialog-status" role="status"></span>
  <footer><label>Mostra <select id="cxh-filter" aria-label="Mostra commenti"><option value="page">Questa pagina</option><option value="all">Tutti</option></select></label><button class="btn" id="cxh-sync" type="button">Sincronizza note</button></footer>
  <ul id="cxh-list"></ul>
 </dialog>`);
 document.getElementById('view').after(root);
 frame=el('frame'); frame.addEventListener('load',()=>{tick();if(source?.edition===creative)sendPicks();});
 el('edition').onchange=()=>{
  if(take||pending||recovery||loadState==='loading'){el('edition').value=selected.path;return;}
  location.hash='#revisione/'+projectOf(selected)+'/'+el('edition').value;
 };
 window.addEventListener('message',ev=>{
  if(source?.edition===creative&&ev.source===frame.contentWindow&&ev.origin==='null'){
   const d=ev.data;
   if(d?.type==='creative-choice'){setPick(d);return;}
   if(d?.type!=='creative-view'||!Number.isInteger(d.screen)||d.screen<1||d.screen>100||!['A','B','C','D','X1'].includes(d.variant)||typeof d.title!=='string')return;
   const step='creative-'+d.screen+'-'+d.variant;
   const view=String(d.state||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,40);
   fableTarget={path:'/direzioni/'+d.screen,step,page:d.screen,screen:d.screen,variant:d.variant,view,label:d.variant+' · '+d.screen+' · '+d.title.slice(0,70)};
   tick();return;
  }
  if(source?.edition===b1 && ev.source===frame.contentWindow && ev.origin==='null' && ev.data?.type==='hab-proto-b1'){
   const k=ev.data.scene;
   const titles={apertura:'Apertura',finale:'Fine di Primo volo',oggi:'Oggi',oggi3:'Tre abitudini',ritorno:'Ritorno',rapporto:'Rapporto'};
   if(!Object.hasOwn(titles,k))return;
   fableTarget={path:'/fable-b1/'+k,step:'fable-b1-'+k,page:null,view:'',label:'Prototipo · '+titles[k]};
   tick();return;
  }
  if(source?.edition!==fable || ev.source!==frame.contentWindow || ev.origin!=='null' || ev.data?.type!=='cortex-hab-fable-screen')return;
  const step=typeof ev.data.screen==='string'?ev.data.screen.slice(2):'';
  if(!Object.hasOwn(fNames,step))return;
  const view=ev.data.overlay===true?'pannello':'';
  fableTarget={path:'/fable/'+step,step:'fable-'+step,page:null,view,label:fNames[step]+(view?' · Pannello':'')};
  tick();
 });
 el('size').onchange=()=>root.style.setProperty('--cxh-width',el('size').value+'px');
 el('record').onclick=()=>recovery?saveTake(recovery):take?stop():start();
 el('mark').onclick=()=>{const t=target();if(t&&take){mark(t,'punto');say('Punto segnato: '+t.label);}};
 el('comments').onclick=()=>{if(selected===creative&&!textAnchor)textAnchor=target();const d=el('dialog');if(!d.open)d.showModal();draw();refreshNotes();};
 el('close').onclick=()=>el('dialog').close();
 el('dialog').addEventListener('close',()=>{clearAudio();if(!el('text').value.trim())textAnchor=null;});
 el('filter').onchange=draw;
 el('save').onclick=saveText;
 el('sync').onclick=async()=>{if(!online()){say('La rete o l’accesso a Google mancano: le note restano sul dispositivo.');return;}say('Sincronizzo…');await R.sync();await refreshNotes();if(!notes.some(n=>n.status!=='sent'))say('Note sincronizzate.');else say('Ci sono ancora note in coda.');};
 el('full').onclick=toggleFull;
 el('retry').onclick=()=>openCourse(true);
 el('login').onclick=()=>window.cortexGoogle?.connect();
 el('back').onclick=ev=>{if(take||pending||recovery){ev.preventDefault();say('Prima ferma e salva il vocale, poi torna al progetto.');}};
 document.addEventListener('fullscreenchange',fullLabel);
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&root.classList.contains('cxl-wide')&&!el('dialog').open){root.classList.remove('cxl-wide');fullLabel();}});
}
function opening(note,retry=false,login=false){
 el('opening').hidden=false;set('open-note',note);el('retry').hidden=!retry;el('login').hidden=!login;el('frame').hidden=true;
}
function toggleFull(){
 if(document.fullscreenElement===root){document.exitFullscreen().catch(()=>{});return;}
 if(root.classList.contains('cxl-wide')){root.classList.remove('cxl-wide');fullLabel();return;}
 function maximize(){if(!route())return;root.classList.add('cxl-wide');fullLabel();say('Finestra ingrandita. Il browser non offre lo schermo intero.');}
 if(root.requestFullscreen)root.requestFullscreen().catch(maximize);else maximize();
}
function fullLabel(){
 const on=document.fullscreenElement===root||root.classList.contains('cxl-wide');
 set('full',on?'Esci da schermo intero':'Schermo intero');el('full').setAttribute('aria-pressed',String(on));
}
const RES=new URL('https://habitnik.local/');
let bundleURLs=[];
function destroyBundle(){ for(const u of bundleURLs)URL.revokeObjectURL(u);bundleURLs=[]; }
function makeURL(data,type){const u=URL.createObjectURL(new Blob([data],{type}));bundleURLs.push(u);return u;}
const fromBase64=s=>Uint8Array.fromBase64?.(s)||Uint8Array.from(atob(s),x=>x.charCodeAt(0));
function hrefKey(ref,base='index.html'){
 if(!ref||/^(?:#|data:|blob:)/i.test(ref))return '';
 try{const u=new URL(ref,new URL(base,RES));return u.origin===RES.origin?decodeURIComponent(u.pathname.slice(1)):'';}catch{return '';}
}
function bootHabitnik(assets,pre,isMusic,isArt){
 const base='https://habitnik.local/';
 const route=a=>{try{return decodeURIComponent(new URL(String(a),base).pathname.slice(1));}catch{return '';}};
 const asset=a=>assets[route(a)]||a;
 const css=s=>String(s).replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi,(all,x,y,z)=>{const a=(x??y??z??'').trim(),u=asset(a);return u===a?all:isArt?'url('+u+')':'url("'+u+'")';});
 const html=s=>typeof s!=='string'?s:css(s.replace(/(\b(?:src|poster|href|xlink:href)\s*=\s*)(["'])(.*?)\2/gi,(all,lead,q,a)=>{const u=asset(a);return u===a?all:lead+q+u+q;}));
 const E=Element.prototype;
 const attr=E.setAttribute;
 E.setAttribute=function(k,v){const n=String(k).toLowerCase();return attr.call(this,k,/^(src|poster|href|xlink:href)$/.test(n)?asset(v):n==='style'?css(v):v);};
 const aNS=E.setAttributeNS;
 E.setAttributeNS=function(ns,k,v){return aNS.call(this,ns,k,/^(?:xlink:)?href$/i.test(k)?asset(v):v);};
 const attrSetter=(p,k,f)=>{
  while(p&&!Object.prototype.hasOwnProperty.call(p,k))p=Object.getPrototypeOf(p);
  const d=p&&Object.getOwnPropertyDescriptor(p,k);if(d?.set&&d.configurable)Object.defineProperty(p,k,{...d,set(v){return d.set.call(this,f(v));}});
 };
 attrSetter(E,'innerHTML',html);attrSetter(E,'outerHTML',html);
 const insert=E.insertAdjacentHTML;E.insertAdjacentHTML=function(pos,s){return insert.call(this,pos,html(s));};
 for(const n of ['HTMLImageElement','HTMLVideoElement','HTMLAudioElement','HTMLSourceElement','SVGImageElement'])for(const k of ['src','poster'])attrSetter(window[n]?.prototype,k,asset);
 if(isMusic)attrSetter(window.HTMLAnchorElement?.prototype,'href',asset);
 const style=Object.getPrototypeOf(document.documentElement.style);
 for(const k of ['background','backgroundImage','cssText','maskImage','webkitMaskImage','borderImage'])attrSetter(style,k,css);
 const prop=CSSStyleDeclaration.prototype.setProperty;CSSStyleDeclaration.prototype.setProperty=function(k,v,p){return prop.call(this,k,typeof v==='string'?css(v):v,p);};
 if(isMusic){const NativeAudio=window.Audio;function ReviewAudio(src){return src===undefined?new NativeAudio():new NativeAudio(asset(src));}ReviewAudio.prototype=NativeAudio.prototype;window.Audio=ReviewAudio;}
 const nativeFetch=window.fetch;window.fetch=function(input,init){return nativeFetch.call(this,typeof input==='string'||input instanceof URL?asset(String(input)):input,init);};
 for(const type of ['localStorage','sessionStorage']){
  const store=window[type];
  const keys=()=>Array.from({length:store.length},(_,i)=>store.key(i)).filter(k=>k?.startsWith(pre));
  const box={get length(){return keys().length;},getItem:k=>store.getItem(pre+k),setItem:(k,v)=>store.setItem(pre+k,v),removeItem:k=>store.removeItem(pre+k),key:i=>keys()[i]?.slice(pre.length)??null,clear:()=>keys().forEach(k=>store.removeItem(k))};
  Object.defineProperty(window,type,{value:box,configurable:true});
 }
 // Blob history permits fragment-only changes. Keep Habitnik's own back stack.
 for(const k of ['pushState','replaceState']){
  const change=history[k].bind(history);
  history[k]=(data,title,url)=>{const h=typeof url==='string'?url.indexOf('#'):-1;return h<0?change(data,title):change(data,title,url.slice(h));};
 }
}
async function loadHabitnik(indexId,onProgress,build){
 const get=id=>X.call('Google Drive','get_media',{fileId:id},{cache:false});
 const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 const filesFrom=async(id,def,overlay=false)=>{
  const index=await get(id);
  if(index.size<150||index.size>3000)throw Error('Indice della prova non valido.');
  const indexBytes=await index.arrayBuffer();
  if(await hash(indexBytes)!==def.sha)throw Error('Indice della prova non verificato.');
  const m=JSON.parse(new TextDecoder().decode(indexBytes));
  if(m.project!==projectOf(def)||m.release!==def.release||!Array.isArray(m.parts)||((def===music||overlay)?(m.parts.length<1||m.parts.length>3):m.parts.length!==7)||typeof DecompressionStream!=='function')throw Error('Versione o formato della prova non compatibile.');
  if(overlay&&!ID.test(m.base||''))throw Error('Versione di base non valida.');
  const data=[];let done=0;
  for(let start=0;start<m.parts.length;start+=3){
   const batch=await Promise.all(m.parts.slice(start,start+3).map(async p=>{
    if(!ID.test(p.id)||!Number.isInteger(p.size)||p.size<1||p.size>8000000||!/^[a-f0-9]{64}$/.test(p.sha))throw Error('Riferimento della prova non valido.');
    const blob=await get(p.id);
    if(blob.size!==p.size||await hash(await blob.arrayBuffer())!==p.sha)throw Error('Una parte della prova non coincide con la copia verificata.');
    onProgress(++done,m.parts.length,overlay?'immagini':'app');return blob;
   }));
   data.push(...batch);
  }
  const f=await new Response(new Blob(data).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  return {f,base:m.base};
 };
 let files;
 if(build===art||build===art2){
  const overlay=await filesFrom(indexId,build,true);
  const allow=/^(?:index\.html|rifinitura\/rf-(?:core|primo|storia)\.js|rifinitura\/rf\.css|asset-x1\/[A-Za-z0-9_-]+\.(?:webp|png|css))$/;
  const entries=Object.entries(overlay.f);
  if(!entries.length||entries.length>48||entries.some(([k,v])=>!allow.test(k)||!Array.isArray(v)||v.length!==3||typeof v[1]!=='string'||typeof v[2]!=='boolean'))throw Error('Pacchetto delle immagini non valido.');
  files=Object.assign(Object.create(null),(await filesFrom(overlay.base,x1)).f,overlay.f);
 }else files=(await filesFrom(indexId,build)).f;
 const assets=Object.create(null);
 for(const [k,v] of Object.entries(files))if(v[2])assets[k]=makeURL(fromBase64(v[1]),v[0]);
 for(const [k,v] of Object.entries(files)) if(!v[2]&&k!=='index.html'){
  const source=k.endsWith('.css')?v[1].replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi,(all,x,y,z)=>{const k2=hrefKey((x??y??z??'').trim(),k);return assets[k2]?'url("'+assets[k2]+'")':all;}):v[1];
  assets[k]=makeURL(source,v[0]);
 }
 const csp='default-src none; script-src blob: unsafe-inline; style-src blob: unsafe-inline; img-src blob: data:; font-src blob: data:; media-src blob: data:; connect-src blob: data:; worker-src blob:; form-action none; base-uri none; object-src none'.replaceAll('none',"'none'").replaceAll('unsafe-inline',"'unsafe-inline'");
 const markup=files['index.html'][1].replace(/(\b(?:src|href)\s*=\s*)(["'])(.*?)\2/gi,(s,x,q,k)=>assets[hrefKey(k)]?x+q+assets[hrefKey(k)]+q:s).replace(/<head>/i,'<head><meta http-equiv="Content-Security-Policy" content="'+csp+'"><script>('+bootHabitnik.toString()+')('+JSON.stringify(assets).replaceAll('<','\\u003c')+','+JSON.stringify(build===music?'cortex-music-c1.':build===art2?'cortex-hab-x1-arte-02.':build===art?'cortex-hab-x1-arte.':build===x1?'cortex-hab-x1-c1.':'cortex-hab-pv3.')+','+String(build===music)+','+String(build===art||build===art2)+');<\/script>');
 return makeURL(markup,'text/html;charset=utf-8');
}

async function loadFable(id,def=fable){
 const b=await X.call('Google Drive','get_media',{fileId:id},{cache:false});
 if(b.size<100000||b.size>3500000)throw Error('Dimensione del mockup non valida.');
 const bytes=await b.arrayBuffer();
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!==def.sha)throw Error('Il mockup non coincide con la copia verificata.');
 return new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
function resetEdition(next){
 selected=next;const m=isMusic(next);const title=m?'Dallo spartito all’orecchio':'Habitnik';root.classList.toggle('cxh-music',m);root.setAttribute('aria-label','Revisione · '+title);
 el('back').href=m?'#revisione':'#p-HAB';el('back').textContent=m?'← Revisione':'← Progetto Habitnik';
 root.querySelector('.cxl-toplabel').textContent=title;frame.title=m?title+' · '+next.version:'Habitnik · vista smartphone';
 const ed=el('edition');ed.setAttribute('aria-label',m?'Versione del corso':'Versione Habitnik');ed.replaceChildren(...(m?[musicR1,music]:[art2,creative,b1,art,x1,fable,pv]).map(b=>new Option(b.label,b.path)));ed.hidden=false;ed.value=next.path;el('mode').options[0].textContent=next===creative?'Qui':'Questa pagina';el('mode').options[1].textContent=next===creative?'Percorso':'Segui il percorso';root.querySelector('.cxh-size').hidden=m||next===creative;root.classList.toggle('cxh-comparison',next===creative);frame.title=next===creative?creative.label:frame.title;textAnchor=null;fableTarget=null;source=null;sourceURL=null;current=null;notes=[];notesEpoch++;failed=0;loadState='';
 if(el('dialog').open)el('dialog').close();
 frame.removeAttribute('srcdoc');frame.removeAttribute('src');destroyBundle();el('text').value='';
 set('comments','Commenti');say('');tick();
}
async function loadMusicR1(id){
 const b=await X.call('Google Drive','get_media',{fileId:id},{cache:false});
 if(b.size<1000||b.size>150000)throw Error('Dimensione del mockup non valida.');
 const bytes=await b.arrayBuffer();
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==musicR1.sha)throw Error('Il mockup non coincide con la copia verificata.');
 const html=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
 const csp="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'";
 return makeURL(html.replace(/<html lang="it">/,'<html lang="it"><head><meta http-equiv="Content-Security-Policy" content="'+csp+'">'),'text/html;charset=utf-8');
}
function groupEditions(rows,build){
 const menu=el('edition'),history=document.createElement('optgroup');
 history.label='Storico';
 const list=isMusic(build)?[musicR1,music]:[art2,creative,b1,art,x1,fable,pv];
 const visible=[];
 for(const b of list){
  const records=rows.filter(r=>r.Progetto===b.row&&r.Edizione===b.release);
  const guide=records.length===1&&window.CortexReview.reviewGuide(records[0],b.release,address(b));
  const prefix=guide?.role==='base'?'App di base · ':guide?.role==='archive'?'Storico · ':'';
  const option=new Option(prefix+b.label,b.path);
  if(guide?.role==='archive')history.append(option);
  else visible.push(option);
 }
 menu.replaceChildren(...visible,...(history.children.length?[history]:[]));
 menu.value=build.path;
}
async function openCourse(force=false){
 if(!route()||loadState==='loading'||sourceURL&&!force)return;
 if(!online()){
  if(!sourceURL)opening(navigator.onLine?'Accedi a Google per aprire l’app privata.':'Per aprire l’app per la prima volta serve una connessione.',false,navigator.onLine);
  return;
 }
 if(loadState==='error'&&!force&&now()-failed<10000)return;
 loadState='loading';opening('Apro la copia privata dell’app…');set('location','Carico l’anteprima…');
 try{
  const rows=await X.readTab('REVISIONI_INDICE',true);
  const build=selected;if(route()&&edition()===build)groupEditions(rows,build);const a=rows.filter(v=>v.Progetto===build.row);
  const v=a[0];
  if(a.length!==1||!v||v.Edizione!==build.release||!ID.test(v.Indice_Drive)||!ID.test(v.Cartella_audio))throw new Error('La revisione dell’app non è ancora configurata.');
  const payload=await ((build===creative||build===b1||build===fable)?loadFable(v.Indice_Drive,build):build===musicR1?loadMusicR1(v.Indice_Drive):loadHabitnik(v.Indice_Drive,(n,t,k)=>opening('Carico '+k+': '+n+'/'+t+' parti…'),build));
  if(!route()||edition()!==build){destroyBundle();sourceURL=null;loadState='';after();return;}
  source={audioFolder:v.Cartella_audio,edition:build};
  if(build===creative||build===fable||build===b1){
   frame.setAttribute('sandbox','allow-scripts');sourceURL='srcdoc';frame.srcdoc=payload;
  }else{
   frame.setAttribute('sandbox','allow-scripts allow-same-origin');sourceURL=payload;frame.src=sourceURL;
  }
  frame.hidden=false;el('opening').hidden=true;loadState='loaded';
  say(build===creative?'Qui fissa la schermata iniziale. Percorso segna anche i passaggi.':build===b1?'Prototipo Fable con dati fittizi. Usa Regia per cambiare scena.':build===fable?'Mockup navigabile: da Primo volo a Oggi e Calendario. L’app completa è in X1 o PV3.':'Puoi navigare e registrare senza interrompere il vocale.');
  refreshNotes();R.sync().catch(()=>{});
 }catch(err){
  loadState='error';failed=now();source=null;sourceURL=null;destroyBundle();set('location','Corso non aperto');
  if(route())opening((err.message||'Accesso non riuscito').slice(0,200),true,!X.S.mcp);
 }
}
function target(){
 try{
  if(!source||!sourceURL)return null;
  if(source.edition===creative||source.edition===fable||source.edition===b1)return fableTarget;
  if(source.edition===musicR1){const doc=frame.contentDocument;const label=doc?.querySelector('main h1')?.textContent?.trim().slice(0,120), phase=doc?.querySelector('main .eyebrow')?.textContent?.trim();if(!label||!phase)return null;const p=(phase+'-'+label).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,78);return {path:p,step:p,page:null,view:'',label:phase+' · '+label};}
  if(source.edition===music){const w=frame.contentWindow;const title=w.document.querySelector('main h1, h1')?.textContent?.trim().slice(0,120);if(!title)return null;const p=(w.location.hash.slice(1)||'home');return {path:p,step:p.replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,80),page:null,view:'',label:title};}
  const w=frame.contentWindow,a=w.HabitnikApp;
  if(!a)return null;
  const modal=[...w.document.querySelectorAll('dialog[open], [role="dialog"]')].reverse().find(e=>e.getClientRects().length);
  const title=(modal?.querySelector('h1,h2,h3,[role="heading"]')||w.document.querySelector('#habitnik h1,#habitnik h2,#habitnik h3'))?.textContent?.trim().replace(/\s+/g,' ');
  const clean=(v,n)=>String(v||'').replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,n);
  const view=clean(a.view||'oggi',40);
  const welcome=view==='welcome'?clean(a.pvWelcome||'video',20):'';
  const inner=clean(a.stack?.at(-1)||(view==='cal'&&a.calMode)||'',35);
  const stage=(view==='welcome'&&welcome==='habit'||inner.startsWith('new'))?clean(a.pvDraft?.step||1,3):'';
  const step=[view,welcome,inner,stage].filter(Boolean).join('-');
  const dialog=modal?(modal.id||title||'overlay').replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,45):'';
  const names={welcome:'Primo volo',oggi:'Oggi',cal:'Calendario',storia:'Diario',uni:'Universo',pvbrevetto:'Brevetto di volo'};
  return {path:'/'+view,step,page:null,view:dialog,label:((names[view]||view)+(title&&title!==names[view]?' · '+title:'')).slice(0,120)};
 }catch{return null;}
}
function mark(t,kind){
 if(!take||!t||take.events.length>=240)return;
 const e={ms:Math.max(0,Math.round(now()-take.started)),kind,target:t};
 const tail=take.events.at(-1);
 if(kind==='pagina'&&tail?.kind==='pagina'&&key(tail.target)===key(t))return;
 take.events.push(e);
}
function tick(){
 if(!root||root.hidden)return;
 const t=target();
 if(t&&key(t)!==key(current)){
  current=t;set('location',t.label);el('location').title=t.label;
  if(take?.mode==='track')mark(t,'pagina');
  if(el('dialog').open)draw();
 }
 el('record').disabled=!!pending||(!recovery&&(!take&&!t));
 el('comments').disabled=!t&&!notes.length;
 el('mode').disabled=!!take||!!pending||!!recovery;
 el('edition').disabled=!!take||!!pending||!!recovery||loadState==='loading';
 if(take){
  const sec=Math.min(VOICE_SECS,Math.floor((now()-take.started)/1000));
  set('clock','REC '+clock(sec)+' / 10:00');
  if(sec>=VOICE_SECS)stop('time');
 }
}
function note(t,mode,references,text,audio,audioFolder,build=selected){
 const tid=String(t.step||'mappa').replace(/[^A-Za-z0-9_-]/g,'-').slice(0,90)||'page';
 return {project:projectOf(build),item:projectOf(build)+'-'+tid+(t.view?'-'+t.view:''),title:t.label,kind:'app',release:build.release,version:build.version,compare:build===creative?t.variant:'',part:t.page==null?'':String(t.page),size:'',second:null,audioFolder,text,audio,
  references:{schema:1,mode,target:t,points:references||[]}};
}
async function start(){
 if(take||pending||recovery||!source)return;
 const anchor=target();
 if(!anchor||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){say('Microfono non disponibile qui. Puoi usare un commento scritto.');return;}
 const mode=el('mode').value,audioFolder=source.audioFolder,build=source.edition;
 pending=true;tick();say('Apro il microfono…');let stream,m;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(!route()){stream.getTracks().forEach(x=>x.stop());return;}
  const format=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(x=>MediaRecorder.isTypeSupported?.(x));
  try{m=new MediaRecorder(stream,{...(format?{mimeType:format}:{}),audioBitsPerSecond:48000});}catch{m=new MediaRecorder(stream);}
  const s={m,stream,mode,anchor,started:now(),events:[],chunks:[],size:0,audioFolder,stopWhy:''};
  take=s;mark(anchor,'inizio');const here=target();if(mode==='track'&&here&&key(here)!==key(anchor))mark(here,'pagina');
  m.ondataavailable=ev=>{if(ev.data.size){s.chunks.push(ev.data);s.size+=ev.data.size;}if(s.size>=VOICE_BYTES&&take===s)stop('size');};
  m.onerror=()=>{if(take===s){say('Il microfono si è interrotto. Provo a salvare l’audio ricevuto.');stop('error');}};
  m.onstop=async()=>{
   clearTimeout(s.timer);stream.getTracks().forEach(x=>x.stop());if(take===s)take=null;
   const audio=new Blob(s.chunks,{type:m.mimeType||'audio/webm'});
   el('clock').hidden=true;el('mark').hidden=true;
   if(!audio.size){pending=false;set('record','🎙 Registra');say('Non è stato ricevuto audio. Nessun commento salvato.');tick();return;}
   await saveTake({...note(anchor,mode,s.events,'',audio,audioFolder,build),stopWhy:s.stopWhy});
  };
  m.start(750);s.timer=setTimeout(()=>{if(take===s)stop('time');},VOICE_SECS*1000);
  el('clock').hidden=false;el('mark').hidden=false;set('record','■ Ferma e salva');
  say(mode==='track'?'Vocale continuo: i cambi di schermata vengono segnati.':'Vocale ancorato alla schermata iniziale. Puoi continuare a navigare.');
 }catch(err){
  if(take?.m===m)take=null;stream?.getTracks().forEach(x=>x.stop());
  say(err.name==='NotAllowedError'?'Microfono non autorizzato. Consentilo e riprova.':'Microfono non disponibile. Riprova in Chrome o Edge.');
 }finally{pending=false;tick();}
}
function stop(why=''){
 if(!take||take.m.state!=='recording')return;
 if(take.mode==='track'){const t=target();if(t&&key(t)!==key(current))mark(t,'pagina');}
 take.stopWhy=why;pending=true;tick();say('Salvo il vocale…');take.m.stop();
}
async function saveTake(data){
 pending=true;tick();
 try{
  const {stopWhy,...n}=data;await R.add(n);recovery=null;set('record','🎙 Registra');
  say(stopWhy==='time'?'Vocale salvato. Hai raggiunto il limite di 10 minuti.':stopWhy==='size'?'Vocale salvato. Hai raggiunto il limite di dimensione.':'Vocale salvato. Si sincronizza quando sei online.');
  await refreshNotes();
 }catch{recovery=data;say('Salvataggio locale non riuscito. L’audio è ancora qui: riprova prima di chiudere.');set('record','Riprova salvataggio');}
 finally{pending=false;tick();}
}
async function saveText(){
 const area=el('text'),t=textAnchor||target(),s=area.value.trim();if(!source||!t||!s)return;
 el('save').disabled=true;
 try{await R.add(note(t,'text',[],s,null,source.audioFolder));area.value='';textAnchor=selected===creative?target():null;say('Commento scritto salvato.');await refreshNotes();}
 catch{say('Salvataggio non riuscito. Il testo è ancora qui.');}
 finally{el('save').disabled=false;}
}
async function refreshNotes(){
 const seq=++notesEpoch;
 try{
  const result=await R.list();if(seq!==notesEpoch)return;
  notes=result.filter(n=>n.release===selected?.release).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  sendPicks();set('comments','Commenti'+(notes.length?' ('+notes.length+')':''));
  if(el('dialog')?.open)draw();
 }catch{/* no comments removed on transient failure */}
}
function clearAudio(){for(const u of localURLs)URL.revokeObjectURL(u);localURLs=[];}
function draw(){
 const t=textAnchor||target()||current,$list=el('list'),mode=el('filter').value;
 const n=t&&source&&note(t,'text',[],'',null,source.audioFolder);
 set('anchor',t?t.label:'Nessuna schermata aperta');
 $list.replaceChildren();clearAudio();el('save').disabled=!n;
 const list=notes.filter(x=>mode==='all'||(x.references?.target?key(x.references.target)===key(t)||x.references.points?.some?.(p=>key(p.target)===key(t)):(n&&x.item===n.item&&String(x.part)===n.part)));
 if(!list.length){const li=document.createElement('li');li.textContent='Nessun commento per questa selezione.';$list.append(li);}
 for(const x of list){
  const li=document.createElement('li'),head=document.createElement('strong'),meta=document.createElement('small');
  head.textContent=x.title;meta.textContent=[x.references?.mode==='track'?'Percorso':x.references?.mode==='pin'?'Questa pagina':'Nota scritta',new Date(x.date).toLocaleString('it-IT'),x.status==='sent'?'Sincronizzato':'Sul dispositivo'].join(' · ');
  li.append(head,meta);
  if(x.text){const p=document.createElement('p');p.textContent=x.text;li.append(p);}
  if(x.audio||x.cloud){
   const b=document.createElement('button');b.type='button';b.className='btn';b.textContent='Ascolta il vocale';li.append(b);
   b.onclick=async()=>{b.disabled=true;try{const blob=await R.audio(x);if(!b.isConnected)return;const a=document.createElement('audio');a.controls=true;a.preload='metadata';a.src=URL.createObjectURL(blob);localURLs.push(a.src);b.replaceWith(a);}catch{say('Non riesco ad aprire il vocale. Riprova quando sei online.');b.disabled=false;}};
  }
  if(Array.isArray(x.references?.points)&&x.references.points.length>1){
   const d=document.createElement('details'),h=document.createElement('summary'),ol=document.createElement('ol');h.textContent='Riferimenti nel vocale';d.append(h,ol);li.append(d);
   for(const p of x.references.points){const a=document.createElement('li');a.textContent=clock(Math.floor(p.ms/1000))+' · '+p.target.label;ol.append(a);}
  }
  $list.append(li);
 }
}
function after(){
 const visible=route();
 if(!visible&&!root)return;
 if(visible)mount();
 document.body.classList.toggle('cxh-active',visible);root.hidden=!visible;
 if(!visible){
  if(take)stop('leave');
  if(el('dialog').open)el('dialog').close();
  if(document.fullscreenElement===root)document.exitFullscreen().catch(()=>{});
  root.classList.remove('cxl-wide');fullLabel();return;
 }
 const next=edition();
 if(selected!==next){
  if(take||pending||recovery){location.replace(address(selected));return;}
  if(loadState==='loading')return;
  resetEdition(next);
 }
 if(!sourceURL&&!['loading','error'].includes(loadState))openCourse();
 if(online()&&Date.now()-lastSync>15000){lastSync=Date.now();R.sync().catch(()=>{});}
 tick();
}
window.CortexHabitReview={after,recording:()=>!!take||pending||!!recovery};
window.addEventListener('hashchange',after);
window.addEventListener('online',()=>{if(!route())return;if(!sourceURL)openCourse(true);if(!take&&!pending)R.sync().catch(()=>{});});
window.addEventListener('offline',()=>{if(route()&&source)say('Sei offline: puoi continuare sull’app aperta. I commenti restano sul dispositivo fino alla sincronizzazione.');});
window.addEventListener('cortex:habit-notes',()=>{if(route())refreshNotes();});
window.addEventListener('beforeunload',ev=>{if(take||pending||recovery){ev.preventDefault();ev.returnValue='';}});
setInterval(tick,160);
after();
})();
