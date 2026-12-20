/* Private Drive course, shared Cortex review sync. No course data belongs in this repo. */
(()=>{
'use strict';
const X=window.CX,R=window.CortexReview?.lean;if(!X||!R)return;
const route=()=>/^#revisione\/LL(?:\/(?:corso|landing|lab4-mockup|lab4-fasi))?\/?$/.test(location.hash);
const reviewMode=()=>location.hash.replace(/\/$/,'').endsWith('/lab4-fasi')?'fasi':location.hash.replace(/\/$/,'').endsWith('/lab4-mockup')?'ae':'corso';
const reviewPath=mode=>'#revisione/LL/'+({corso:'corso',ae:'lab4-mockup',fasi:'lab4-fasi'}[mode]||'corso');
const PHASE={row:'LL-LAB4-FASI',release:'LEAN-YB-L4-FASI-20261220',version:'LAB4-FASI-01',label:'Lab 4 · Fasi integrate',sha:'88b55d9b1ed97201bab8107adc92345f5e8f553784f02faf8a4a69f07bb4009a'};
const MOCKUP={row:'LL-LAB4-MOCKUP',release:'LEAN-YB-L4-MOCKUP-20261219',version:'LAB4-ASTRA-AE',label:'Lab 4 · Cinque mockup A–E',sha:'8df4fb1a8649d881e022e9d349ba7ebfa77169d6034b856c622fdd79e352e0c6'};
const mockLabel={a:'Taccuino a margine',b:'Linea del turno',c:'Schede sul banco',d:'Manuale di campo',e:'Bussola compatta',all:'Confronto A–E'};
let mockPoint=null, loadingMock=false;
function mockHtml(bytes,mode){
 const html=new TextDecoder().decode(bytes);
 const lock=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'">`;
 const bridge=mode==='fasi'?`<script>(function(){
  const report=()=>parent.postMessage({type:'lean-lab4-phases',page:screen,title:text[screen][4],onCompare:!old.hidden,canNext:screen<3&&!demo.querySelector('.solid')?.disabled},'*');
  window.addEventListener('message',ev=>{
   if(ev.source!==parent||ev.data?.type!=='lean-lab4-step'||!old.hidden||![-1,1].includes(ev.data.dir))return;
   const dest=screen+ev.data.dir;
   if(dest<0||dest>=text.length||dest>screen&&demo.querySelector('.solid')?.disabled)return;
   screen=dest;render(true);report();
  });
  document.addEventListener('click',()=>queueMicrotask(report));
  report();
 })();<\/script>`:`<script>(function(){
  const report=()=>parent.postMessage({type:'lean-lab4-state',variant:v,page:s,title:scenes[s].title},'*');
  window.addEventListener('message',ev=>{
   if(ev.source!==parent||ev.data?.type!=='lean-lab4-step'||v==='all'||![-1,1].includes(ev.data.dir))return;
   const dest=s+ev.data.dir;
   if(dest>=0&&dest<scenes.length){s=dest;render(true);document.getElementById('view').scrollIntoView({block:'start'});report();}
  });
  document.addEventListener('click',()=>queueMicrotask(report));
  report();
 })();<\/script>`;
 return html.replace(/<meta charset="utf-8">/i,m=>m+lock).replace(/<\/body>/i,bridge+'</body>');
}
const PROJECT='LL';
const EDITIONS={
 'LEAN-YB-V15':{row:'LL',version:'V15',label:'V15 · precedente',sha:'d0ca57c074f115d00ae648b3c8beb6515a67282573a0c89860d4bbcdcc19ed6d'},
 'LEAN-YB-C1-07211A8':{row:'LL-C1',version:'C1-07211A8',label:'C1 · 18 dicembre · Opus 5.5 Extra',sha:'a7c43210f6e7b0150392a3ddaa38384f3f97f0b9bf93243c1da2e0e16065ce32'},
 'LEAN-YB-C1-07211A8-FABLE-R1':{row:'LL-C1-FABLE-R1',version:'C1-07211A8-FABLE-R1',label:'C1 · Revisione Fable R1 · Demo A–D',sha:'18f2df05e7351e8364b7dc0a5c47c885106e996976404431fc37cb49d7f9e325'}
};
let chosen=''; 
const ID=/^[A-Za-z0-9_-]{1,140}$/;
const VOICE_SECS=600, VOICE_BYTES=3700000;
const clock=sec=>Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
const key=x=>x ? [x.path,x.step,x.page,x.view].join('|'):'';
let root,frame,source,sourceURL,current,loadState='',take,pending=false,recovery,notes=[],notesEpoch=0,localURLs=[],failed=0,lastSync=0;
const el=id=>root?.querySelector('#cxl-'+id);
const set=(id,t)=>{const a=el(id);if(a)a.textContent=t;};
const say=t=>{set('status',t);if(el('dialog')?.open)set('dialog-status',t);};
const online=()=>navigator.onLine&&!!X.S.mcp;
const now=()=>performance.now();

function mount(){
 if(root)return;
 root=document.createElement('section');root.className='cxl';root.hidden=true;root.id='cxl-workspace';root.setAttribute('aria-label','Revisione del corso Lean Up');
 root.innerHTML=`
 <div class="cxl-controls" aria-label="Comandi della revisione">
  <a class="btn" id="cxl-back" href="#p-LL">← Progetto Lean-up</a><strong class="cxl-toplabel" id="cxl-toplabel">Revisione Lean Up</strong>
  <a class="btn" id="cxl-switch" href="#revisione/LL/lab4-mockup">Lab 4 · Cinque mockup</a>
  <select id="cxl-edition" aria-label="Edizione da rivedere" disabled></select>
  <select id="cxl-mode" aria-label="Modalità vocale"><option value="pin">Questa pagina</option><option value="track">Segui il percorso</option></select>
  <button class="btn" id="cxl-record" type="button" disabled>🎙 Registra</button>
  <button class="btn" id="cxl-mark" type="button" hidden>Segna punto</button>
  <span id="cxl-clock" hidden></span>
  <button class="btn" id="cxl-comments" type="button" disabled>Commenti</button>
  <button class="btn" id="cxl-full" type="button">Schermo intero</button>
  <button class="btn" id="cxl-prev" type="button" disabled title="Solo revisione: non conta come esercizio svolto" style="border-color:currentColor;font-weight:750"><span aria-hidden="true">←</span> Pagina precedente</button>
  <button class="btn" id="cxl-next" type="button" disabled title="Solo revisione: non conta come esercizio svolto" style="border-color:currentColor;font-weight:750">Pagina successiva <span aria-hidden="true">→</span></button>
  <span id="cxl-location">Carico il corso…</span>
 </div>
 <p id="cxl-status" role="status"></p>
 <div class="cxl-stage">
  <div class="cxl-error" id="cxl-opening">
   <strong id="cxl-open-title">Revisione Lean Up</strong>
   <span id="cxl-open-note">Apro la copia privata del corso…</span>
   <button class="btn" id="cxl-retry" type="button" hidden>Riprova</button>
   <button class="btn" id="cxl-login" type="button" hidden>Entra con Google</button>
  </div>
  <iframe class="cxl-frame" id="cxl-frame" title="Lean Up · Yellow Belt" sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer" hidden></iframe>
 </div>
 <dialog class="cxl-dialog" id="cxl-dialog" aria-labelledby="cxl-dialog-title">
  <header><h2 id="cxl-dialog-title">Commenti di revisione</h2><button class="btn" id="cxl-close" type="button">Chiudi</button></header>
  <p id="cxl-anchor"></p><p>I commenti salvati si sincronizzano su Drive quando sei online. Il vocale resta un audio, non viene trascritto automaticamente.</p>
  <label for="cxl-text">Commento scritto</label><textarea id="cxl-text" maxlength="16000"></textarea>
  <button class="btn" id="cxl-save" type="button">Salva testo</button> <span id="cxl-dialog-status" role="status"></span>
  <footer><label>Mostra <select id="cxl-filter" aria-label="Mostra commenti"><option value="page">Questa pagina</option><option value="all">Tutti</option></select></label><button class="btn" id="cxl-sync" type="button">Sincronizza note</button></footer>
  <ul id="cxl-list"></ul>
 </dialog>`;
 document.getElementById('view').after(root);
 frame=el('frame'); frame.addEventListener('load',tick);
 el('record').onclick=()=>recovery?saveTake(recovery):take?stop():start();
 el('mark').onclick=()=>{const t=target();if(t&&take){mark(t,'punto');say('Punto segnato: '+t.label);}};
 el('comments').onclick=()=>{const d=el('dialog');if(!d.open)d.showModal();draw();refreshNotes();};
 el('close').onclick=()=>el('dialog').close();
 el('dialog').addEventListener('close',clearAudio);
 el('filter').onchange=draw;
 el('save').onclick=saveText;
 el('sync').onclick=async()=>{if(!online()){say('La rete o l’accesso a Google mancano: le note restano sul dispositivo.');return;}say('Sincronizzo…');await R.sync();await refreshNotes();if(!notes.some(n=>n.status!=='sent'))say('Note sincronizzate.');else say('Ci sono ancora note in coda.');};
 el('full').onclick=toggleFull;
 el('prev').onclick=()=>moveReviewPage('prev');
 el('next').onclick=()=>moveReviewPage('next');
 el('edition').onchange=()=>{
  if(take||pending||recovery||loadState==='loading'||!online()){el('edition').value=source?.release||chosen;say('Prima salva il commento e verifica la connessione.');return;}
  chosen=el('edition').value;current=null;openCourse(true);
 };
 el('retry').onclick=()=>openCourse(true);
 el('login').onclick=()=>window.cortexGoogle?.connect();
 for(const id of ['back','switch'])el(id).onclick=ev=>{if(take||pending||recovery){ev.preventDefault();say('Prima ferma e salva il vocale, poi cambia vista.');}};
 window.addEventListener('message',ev=>{
  if(ev.source!==frame.contentWindow||!source?.mock||source.mode!==reviewMode())return;
  if(source.mode==='fasi'&&ev.data?.type==='lean-lab4-phases'){
   const {page,title,onCompare,canNext}=ev.data;
   if(!Number.isInteger(page)||page<0||page>=4||typeof title!=='string')return;
   mockPoint={variant:onCompare?'reference':'phases',page,title:title.slice(0,100),canNext:canNext===true};tick();return;
  }
  if(source.mode!=='ae'||ev.data?.type!=='lean-lab4-state')return;
  const {variant,page,title}=ev.data;
  if(!Object.hasOwn(mockLabel,variant)||!Number.isInteger(page)||page<0||page>=7||typeof title!=='string')return;
  mockPoint={variant,page,title:title.slice(0,100)};tick();
 });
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
async function openCourse(force=false){
 const mode=reviewMode(), mock=mode!=='corso';
 if(!route()||loadState==='loading'||sourceURL&&source?.mode===mode&&!force)return;
 loadingMock=mode;
 if(!online()){
  if(!sourceURL||source?.mode!==mode)opening(navigator.onLine?'Accedi a Google per aprire questa revisione privata.':'Per aprire questa revisione serve una connessione.',false,navigator.onLine);
  return;
 }
 if(loadState==='error'&&loadingMock===mode&&!force&&now()-failed<10000)return;
 loadState='loading';opening('Apro la copia privata del corso…');set('location','Carico il corso…');
 try{
  const rows=await X.readTab('REVISIONI_INDICE',true);
  const available=Object.keys(EDITIONS).filter(release=>rows.filter(r=>r.Progetto===EDITIONS[release].row&&r.Edizione===release&&ID.test(r.Indice_Drive)&&ID.test(r.Cartella_audio)).length===1);
  if(!mock&&!available.length)throw new Error('La revisione del corso non è ancora configurata.');
  const candidate=mode==='fasi'?PHASE:MOCKUP;
  const release=mock?candidate.release:available.includes(chosen)?chosen:available.at(-1),edition=mock?candidate:EDITIONS[release];
  const matching=rows.filter(r=>r.Progetto===edition.row&&r.Edizione===release&&ID.test(r.Indice_Drive)&&ID.test(r.Cartella_audio));
  if(matching.length!==1)throw new Error(mock?'I mockup non sono ancora nel catalogo privato.':'Indice della revisione non valido.');
  const v=matching[0];if(!mock)chosen=release;
  el('edition').replaceChildren(...available.reverse().map(k=>new Option(EDITIONS[k].label,k)));
  el('edition').value=chosen;
  const raw=await X.call('Google Drive','get_media',{fileId:v.Indice_Drive},{cache:false});
  if(!(raw instanceof Blob)||raw.size<1024||raw.size>24*1024*1024)throw new Error('La copia del corso non ha un formato valido.');
  const bytes=await raw.arrayBuffer();
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(sha!==edition.sha)throw new Error('Copia non verificata: non la apro.');
  if(!route()||mode!==reviewMode()){loadState='';after();return;}
  if(sourceURL)URL.revokeObjectURL(sourceURL);
  source={audioFolder:v.Cartella_audio,release,version:edition.version,mock,mode};current=null;mockPoint=null;notes=[];notesEpoch++;frame.title='Lean Up · '+edition.label;
  frame.setAttribute('sandbox',mock?'allow-scripts':'allow-scripts allow-same-origin');
  sourceURL=URL.createObjectURL(new Blob([mock?mockHtml(bytes,mode):bytes],{type:'text/html;charset=utf-8'}));
  // The trusted, SHA-pinned bundle has a nested iframe and requires same origin to run.
  // Never run arbitrary Drive HTML. The course itself has connect-src 'none'.
  frame.src=sourceURL;frame.hidden=false;el('opening').hidden=true;loadState='loaded';
  say('Puoi navigare e registrare senza interrompere il vocale.');
  refreshNotes();R.sync().catch(()=>{});
 }catch(err){
  if(!route()||mode!==reviewMode()){loadState='';after();return;}
  loadState='error';failed=now();source=null;set('location','Corso non aperto');
  if(route())opening((err.message||'Accesso non riuscito').slice(0,200),true,!X.S.mcp);
 }
}
function target(){
 try{
  if(!source||!sourceURL||source.mode!==reviewMode())return null;
  if(source.mock){
   if(!mockPoint)return null;
   const {variant,page,title,canNext}=mockPoint;
   if(source.mode==='fasi'){
    return {path:'/lab4-fasi',lab:'4',step:variant==='reference'?'FASI-CONFRONTO':['FASI-MISURA','FASI-PASSAGGIO','FASI-PREVISIONE','FASI-RISULTATO'][page],
     page:variant==='reference'?null:page+1,view:variant,label:variant==='reference'?'Lab 4 · Confronto con la barra R1':'Lab 4 · '+title,canNext};
   }
   return {path:'/lab4-mockup',lab:'4',step:'MOCKUP-'+variant.toUpperCase(),page:variant==='all'?null:page+1,view:variant,
    label:variant==='all'?'Lab 4 · Confronto A–E':'Lab 4 · '+variant.toUpperCase()+' · '+title};
  }
  const w=frame.contentWindow,d=w.LeanOffline.diagnostics();
  if(!d.ready||!d.route)return null;
  const u=new URL(d.route,'https://offline.invalid');
  const lab=u.pathname.match(/\/lab(\d+)/)?.[1];
  const inner=w.document.getElementById('course').contentWindow;
  const k=inner.Kit?.revisione?.corrente?.();
  if(lab&&!k)return null;
  const h=inner.document.querySelector('#scena h2,#guida h2,main h1,h1');
  const title=lab?(inner.YB_INDEX_V15?.[String(Number(lab))]?.[k.id]||h?.textContent?.trim()||k.id||'Apertura'):(h?.textContent?.trim()||'Mappa');
  const label=(lab?'Lab '+lab+' · ':'')+String(title).slice(0,100)+(k?.pagine>1?' · p. '+k.pagina:'');
  return {path:u.pathname,lab:lab||null,step:k?.id||null,page:k?.pagina||null,view:lab?'':u.hash||u.search,label};
 }catch{return null;}
}
// The review index lists all steps, and the guide reports its own page count.
function reviewNavigation(t){
 if(!t?.lab)return null;
 if(source?.mode==='fasi')return t.page?{pos:t.page-1,total:4,prev:t.page>1,next:t.canNext}:null;
 if(source?.mock)return t.page?{pos:t.page-1,total:7,prev:t.page>1,next:t.page<7}:null;
 try{
  const w=frame.contentWindow.document.getElementById('course').contentWindow;
  const kit=w.Kit?.revisione, current=kit?.corrente();
  if(!current)return null;
  const list=kit.indice(), pos=list.findIndex(p=>p.id===current.id);
  if(pos<0)return null;
  return {w,kit,current,pos,total:list.length,
   prev:current.pagina>1?[current.id,current.pagina-1]:pos>0?[list[pos-1].id,999]:null,
   next:current.pagina<current.pagine?[current.id,current.pagina+1]:list[pos+1]?[list[pos+1].id,1]:null};
 }catch{return null;}
}
function moveReviewPage(dir){
 const nav=reviewNavigation(target()), dest=nav?.[dir];
 if(!dest){tick();return;}
 if(source?.mock){frame.contentWindow.postMessage({type:'lean-lab4-step',dir:dir==='prev'?-1:1},'*');return;}
 const {w,kit}=nav;
 const address=(step,page)=>{
  const u=new URL(w.__LY_location.href);
  for(const key of ['da','revisione','passo','pagina'])u.searchParams.delete(key);
  u.searchParams.set('revisione','1');u.searchParams.set('passo',step);
  if(page!==1)u.searchParams.set('pagina',String(page));
  return u;
 };
 if(kit.attiva){
  if(kit.vai(...dest)){
   const c=kit.corrente();
   w.__LY_history.replaceState(w.__LY_history.state,'',address(c.id,c.pagina));
   tick();
  }
 }else{
  el('prev').disabled=true;el('next').disabled=true;
  w.__LY_location.assign(address(...dest));
 }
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
 const nav=reviewNavigation(t);
 for(const [id,end] of [['prev','Prima'],['next','Ultima']]){
  const button=el(id),enabled=!!nav?.[id];
  button.disabled=!enabled;
  button.title=enabled?'Solo revisione: non conta come esercizio svolto':source?.mode==='fasi'&&t?.step==='FASI-PREVISIONE'&&id==='next'?'Scegli una risposta per vedere il risultato':t?.lab?end+' schermata del laboratorio':'Apri un laboratorio per sfogliare le schermate';
 }
 if(t){
  const label=nav?t.label+' · schermata '+(nav.pos+1)+'/'+nav.total:t.label;
  if(el('location').textContent!==label){set('location',label);el('location').title=label;}
 }
 el('edition').disabled=(el('edition').options.length<2)||!!(take||pending||recovery)||loadState==='loading'||!online();
 el('record').disabled=!!pending||(!recovery&&(!take&&!t));
 el('comments').disabled=!t&&!notes.length;
 el('mode').disabled=!!take||!!pending||!!recovery;
 if(take){
  const sec=Math.min(VOICE_SECS,Math.floor((now()-take.started)/1000));
  set('clock','REC '+clock(sec)+' / 10:00');
  if(sec>=VOICE_SECS)stop('time');
 }
}
function note(t,mode,references,text,audio,audioFolder){
 const tid=String(t.step||'mappa').replace(/[^A-Za-z0-9_-]/g,'-').slice(0,90)||'page';
 return {project:PROJECT,item:'YB-'+(t.lab?'L'+t.lab:'MAP')+'-'+tid,title:t.label,kind:'course',release:source.release,version:source.version,compare:'',part:t.page==null?'':String(t.page),size:'',second:null,audioFolder,text,audio,
  references:{schema:1,mode,target:t,points:references||[]}};
}
async function start(){
 if(take||pending||recovery||!source)return;
 const anchor=target();
 if(!anchor||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){say('Microfono non disponibile qui. Puoi usare un commento scritto.');return;}
 const mode=el('mode').value,audioFolder=source.audioFolder;
 pending=true;tick();say('Apro il microfono…');let stream,m;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(!route()||source?.mode!==reviewMode()){stream.getTracks().forEach(x=>x.stop());return;}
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
   await saveTake({...note(anchor,mode,s.events,'',audio,audioFolder),stopWhy:s.stopWhy});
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
 const area=el('text'),t=target(),s=area.value.trim();if(!source||!t||!s)return;
 el('save').disabled=true;
 try{await R.add(note(t,'text',[],s,null,source.audioFolder));area.value='';say('Commento scritto salvato.');await refreshNotes();}
 catch{say('Salvataggio non riuscito. Il testo è ancora qui.');}
 finally{el('save').disabled=false;}
}
async function refreshNotes(){
 const seq=++notesEpoch;
 try{
  const result=await R.list();if(seq!==notesEpoch)return;
  notes=result.filter(n=>n.release===source?.release).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  set('comments','Commenti'+(notes.length?' ('+notes.length+')':''));
  if(el('dialog')?.open)draw();
 }catch{/* no comments removed on transient failure */}
}
function clearAudio(){for(const u of localURLs)URL.revokeObjectURL(u);localURLs=[];}
function draw(){
 const t=target()||current,$list=el('list'),mode=el('filter').value;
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
 document.body.classList.toggle('cxl-active',visible);root.hidden=!visible;
 if(!visible){
  if(take)stop('leave');
  if(el('dialog').open)el('dialog').close();
  if(document.fullscreenElement===root)document.exitFullscreen().catch(()=>{});
  root.classList.remove('cxl-wide');fullLabel();return;
 }
 const mode=reviewMode(), mock=mode!=='corso', link=el('switch');
 if(source&&source.mode!==mode&&(take||pending||recovery)){
  history.replaceState(null,'',reviewPath(source.mode));
  say('Prima ferma e salva il vocale, poi cambia vista.');return;
 }
 link.href=reviewPath(mock?'corso':'fasi');
 link.textContent=mock?'Torna al corso':'Lab 4 · Fasi integrate';
 set('toplabel',mode==='fasi'?'Lab 4 · Fasi integrate':mock?'Lab 4 · Proposte da rivedere':'Revisione Lean Up');
 el('edition').hidden=mock;
 if(loadState!=='loading'&&(!sourceURL||source?.mode!==mode)&&!(loadState==='error'&&loadingMock===mode))openCourse(true);
 if(online()&&Date.now()-lastSync>15000){lastSync=Date.now();R.sync().catch(()=>{});}
 tick();
}
window.CortexLeanReview={after,recording:()=>!!take||pending||!!recovery};
window.addEventListener('hashchange',after);
window.addEventListener('online',()=>{if(!route())return;if(!sourceURL||source?.mode!==reviewMode())openCourse(true);if(!take&&!pending)R.sync().catch(()=>{});});
window.addEventListener('offline',()=>{if(route()&&source)say('Sei offline: puoi continuare sul corso aperto. I commenti restano sul dispositivo fino alla sincronizzazione.');});
window.addEventListener('cortex:lean-notes',()=>{if(route())refreshNotes();});
window.addEventListener('beforeunload',ev=>{if(take||pending||recovery){ev.preventDefault();ev.returnValue='';}});
setInterval(tick,160);
after();
})();

