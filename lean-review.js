/* Private Drive course, shared Cortex review sync. No course data belongs in this repo. */
(()=>{
'use strict';
const X=window.CX,R=window.CortexReview?.lean;if(!X||!R)return;
const route=()=>/^#revisione\/LL(?:\/(?:corso|landing|lab4-mockup|lab4-fasi|lab4))?\/?$/.test(location.hash);
const reviewMode=()=>location.hash==='#revisione/LL/lab4/'?'nav4':location.hash.replace(/\/$/,'').endsWith('/lab4-fasi')?'fasi':location.hash.replace(/\/$/,'').endsWith('/lab4-mockup')?'ae':location.hash.replace(/\/$/,'').endsWith('/lab4')?'unico':'corso';
const reviewPath=mode=>'#revisione/LL/'+({nav4:'lab4/',corso:'corso',ae:'lab4-mockup',fasi:'lab4-fasi',unico:'lab4'}[mode]||'corso');
const NAV4={row:'LL-LAB4-NAV4',release:'LEAN-YB-L4-NAV4-20261220',version:'LAB4-NAV4-G2',label:'Lab 4 · Quattro navigazioni',sha:'0134172f923832b4f83d6f7427b6a26ff9b9c4f6dcf2a95450b7f08745659e03'};
const G2={row:'LL-LAB4-FASI-G2',release:'LEAN-YB-L4-FASI-G2-20261221',version:'FASI-G2',label:'Lab 4 · Fasi del laboratorio',sha:'fb23a181b01d6cca25c7289c9c73994e3dfad98ddd02472ad692a95569915837'};
const inLab=mode=>mode==='unico'||mode==='nav4';
const TESTI={row:"LL-LAB4-FASI-TESTI-G2",release:"LEAN-YB-L4-FASI-TESTI-G2-20261221",version:'FASI-TESTI-G2',label:'Lab 4 · Testi G2',sha:"45955c01874db6a942965e64f23448c13852af77d9e0677aace3c18d572b15b0"};
const BANCO67={row:'LL-LAB4-BANCO67-C3',release:'LEAN-YB-L4-BANCO67-C3-20261225',version:'BANCO67-C3',label:'Lab 4 · Banco Fasi 6 e 7 (C3)',sha:'9cb974a722d0f6e2a767943362d82c2fc86131d5a87aaea6f7cdcb622ae34f73',total:80};
const navEditions=[NAV4,G2,TESTI,BANCO67];
const PHASE={row:'LL-LAB4-FASI',release:'LEAN-YB-L4-FASI-20261220',version:'LAB4-FASI-01',label:'Lab 4 · Fasi integrate',sha:'88b55d9b1ed97201bab8107adc92345f5e8f553784f02faf8a4a69f07bb4009a'};
const MOCKUP={row:'LL-LAB4-MOCKUP',release:'LEAN-YB-L4-MOCKUP-20261219',version:'LAB4-ASTRA-AE',label:'Lab 4 · Cinque mockup A–E',sha:'8df4fb1a8649d881e022e9d349ba7ebfa77169d6034b856c622fdd79e352e0c6'};
const mockLabel={a:'Taccuino a margine',b:'Linea del turno',c:'Schede sul banco',d:'Manuale di campo',e:'Bussola compatta',all:'Confronto A–E'};
const LAB4='/lezioni/lab04-fila/index.html';
const R1='LEAN-YB-C1-07211A8-FABLE-R1';
const directions=['Attuale','Taccuino a margine','Linea del turno','Schede sul banco','Manuale di campo','Bussola compatta'];
const phases=['Osserva','Misura','Sperimenta','Verifica'];
const meanings=['Segui la fila al banco','Cronometra e confronta','Cambia una cosa alla volta','Spiega cosa ha cambiato il risultato'];
const parts=['Apertura','La fila','Il banco','La cassa','Il turno di Nico','Il cartello','Il centro prelievi','Ripasso','Verifica','Conclusione'];
const phaseOf=part=>part<3?0:part===3?1:part<8?2:3;
let direction=2,phaseDoc=null,phaseKey='',mockPoint=null, loadingMock=false;
function drawDirection(nav,t){
 if(source?.mode!=='unico'||!['04','4'].includes(String(t?.lab))||!nav?.w)return;
 const d=nav.w.document, hdr=d.querySelector('header.testa');
 if(!hdr)return;
 if(phaseDoc!==d){phaseDoc=d;phaseKey='';}
 const part=Number(nav.current.parte);
 if(!Number.isInteger(part)||part<1||part>10)return;
 const phase=phaseOf(part),stamp=[direction,part].join(':');
 if(phaseKey===stamp&&(direction===0||hdr.querySelector('.cxl-course-nav')))return;
 phaseKey=stamp;
 hdr.querySelector('.cxl-course-nav')?.remove();
 hdr.classList.toggle('cxl-course-custom',direction!==0);
 if(!direction)return;
 if(!d.getElementById('cxl-course-style')){
  const style=d.createElement('style');style.id='cxl-course-style';
  style.textContent=`
   .testa.cxl-course-custom>.parte,.testa.cxl-course-custom>.avanz{display:none!important}
   .cxl-course-nav{min-width:0;flex:1;background:#edf5f2;color:#253d36;border:1px solid #b7cfc5;border-radius:8px;padding:.3rem .55rem;box-sizing:border-box;font:600 .77rem/1.26 system-ui,sans-serif}
   .cxl-course-nav strong{font-weight:770;color:#153a30}.cxl-course-nav small{display:block;color:#38594f;font-size:.72rem}
   .cxl-course-nav[data-v="1"]{border:0;border-left:4px solid #1e6d54;border-radius:0;background:#f6f7ee;color:#313e33}
   .cxl-course-rail{display:flex;flex-wrap:wrap;gap:.22rem .42rem}
   .cxl-course-rail span[aria-current="step"]{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:3px;font-weight:800}
   .cxl-course-nav[data-v="3"]{border:0;background:transparent;padding:.1rem}
   .cxl-course-nav[data-v="3"] .cxl-course-rail span{padding:.17rem .35rem;border:1px solid #cad6ce;border-radius:6px;color:#294d40;background:#f8faf8}
   .cxl-course-nav[data-v="3"] .cxl-course-rail span[aria-current="step"]{background:#214d3d;color:#fff;text-decoration:none}
   .cxl-course-nav[data-v="4"]{background:#f8efdf;border-color:#dbc6a0;color:#513711}
   .cxl-course-nav[data-v="4"] strong,.cxl-course-nav[data-v="4"] small{color:#513711}
   .cxl-course-nav[data-v="5"]{border:0;background:none;color:#214d3d}
   .cxl-course-nav[data-v="5"] strong{border-radius:1rem;background:#daede4;padding:.17rem .45rem;display:inline-block}
   @media(max-width:470px){.cxl-course-nav{font-size:.67rem;padding:.23rem .34rem}.cxl-course-nav small{font-size:.64rem}.cxl-course-rail{gap:.15rem .3rem}.cxl-course-nav[data-v="3"] .cxl-course-rail span{padding:.12rem .24rem}}
  `;d.head.append(style);
 }
 const box=d.createElement('div');box.className='cxl-course-nav';box.dataset.v=direction;
 box.setAttribute('role','group');box.setAttribute('aria-label','Orientamento nella lezione');
 const add=(parent,tag,value)=>{const a=d.createElement(tag);a.textContent=value;parent.append(a);return a;};
 const next=phases[phase+1]?('Poi: '+phases[phase+1]):'Ultima fase';
 if(direction===1){add(box,'strong','Taccuino · '+phases[phase]);add(box,'small',meanings[phase]+' · '+parts[part-1]);}
 else if(direction===2||direction===3){
  const rail=add(box,'div','');rail.className='cxl-course-rail';
  phases.forEach((v,i)=>{const a=add(rail,'span',v);if(i===phase)a.setAttribute('aria-current','step');});
  add(box,'small',direction===2?'Ora: '+phases[phase]+' · '+next:parts[part-1]+' · '+meanings[phase]);
 }else if(direction===4){add(box,'strong','Scheda '+String(phase+1).padStart(2,'0')+' / 04 · '+phases[phase]);add(box,'small',parts[part-1]+' · '+meanings[phase]);}
 else{add(box,'strong','Ora: '+phases[phase]);add(box,'small',next);}
 (hdr.querySelector('.parte')||hdr.querySelector('.btn-corso')).after(box);
}
const isMock=mode=>mode==='nav4'||mode==='fasi'||mode==='ae';
const isLabNote=n=>navEditions.some(edition=>edition.release===n.release)||n.release===PHASE.release||n.release===MOCKUP.release||
 /^YB-L0?4(?:-|$)/.test(n.item||'')||[n.references?.target,...(Array.isArray(n.references?.points)?n.references.points.map(p=>p?.target):[])].some(t=>['04','4'].includes(String(t?.lab)));
const noteOrigin=n=>navEditions.find(edition=>edition.release===n.release)?.label||(n.release===PHASE.release?'Prototipo Fasi integrate':n.release===MOCKUP.release?'Mockup A–E':EDITIONS[n.release]?.label||n.release||'Edizione non indicata');
// Only the integrity-verified C3 private review receives the phase-menu adapter.
// Keep the frozen lesson bytes, release, IDs and learner-mode gating unchanged.
function banco67PhaseMenu(bytes){
 const edits=[
  ["ids.indexOf(j+1)>phaseMax||j+1===n?'disabled':''", "(!attached&&!Kit.revisione.attiva&&ids.indexOf(j+1)>phaseMax)||j+1===n?'disabled':''"],
  ["skip(+b.dataset.i,false);if(schermoStretto.matches)", "skip(+b.dataset.i,attached||Kit.revisione.attiva);if(schermoStretto.matches)"],
  ["cta.textContent='Revisione  ▾';tell(true)","cta.textContent='Revisione  ▾';paint();tell(true)"]
 ];
 let html=new TextDecoder().decode(bytes);
 for(const [old,replacement] of edits){
  if(html.split(old).length!==2)throw new Error('Adattatore navigazione C3 non compatibile.');
  html=html.replace(old,replacement);
 }
 return html;
}
function mockHtml(bytes,mode){
 const html=new TextDecoder().decode(bytes);
 const lock=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'">`;
 // Review controls only in the verified private iframe. Leave the source and the lesson intact.
 if(mode==='nav4'){
  const selector=`<script>(function(){
   const footer=document.querySelector('.deffin .def-piede');
   const originals=Array.from(document.querySelectorAll('.nv-rev button[data-v]'));
   if(!footer||originals.length!==4)return;
   const bar=document.createElement('div');
   bar.setAttribute('role','group');bar.setAttribute('aria-label','Navigazione in revisione');
   bar.style.cssText='display:flex;gap:5px;margin-right:auto;align-items:center';
   const sync=()=>originals.forEach((b,i)=>bar.children[i].setAttribute('aria-pressed',b.getAttribute('aria-pressed')));
   const watch=new MutationObserver(sync);
   for(const b of originals){
    const o=document.createElement('button');
    o.type='button';o.title=b.title;o.textContent=b.dataset.v;
    o.setAttribute('aria-label',b.title);o.setAttribute('aria-keyshortcuts','Alt+'+b.dataset.v);
    o.style.cssText='padding:0;width:46px';
    o.onclick=()=>b.click();bar.append(o);
    watch.observe(b,{attributes:true,attributeFilter:['aria-pressed']});
   }
   const style=document.createElement('style');
   style.textContent='.deffin .def-piede [aria-pressed="true"]{background:#202632;color:white}.deffin .def-piede button:focus-visible{outline:3px solid #005ca8;outline-offset:1px}';
   document.head.append(style);footer.prepend(bar);sync();
  })();<\/script>`;
  return html.replace(/<\/body>/i,()=>selector+'</body>');
 }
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


// Lab 4 only. The canonical R1 URL remains unchanged. The slash-ending URL
// opens the private comparison in the same workspace, including after login.
function activeNav(rows){
 const entries=navEditions.map(item=>navEntry(rows,item)).filter(Boolean);
 const active=entries.filter(x=>x.role==='active');
 if(active.length!==1)return null;
 const archives=entries.filter(x=>x.role==='archive');
 const predecessors=navEditions.slice(0,navEditions.indexOf(active[0].item));
 if(!predecessors.every(item=>archives.some(entry=>entry.item===item)))return null;
 return {...active[0],archives};
}
function navEntry(rows,item){
 const hits=rows.filter(r=>r.Progetto===item.row);
 if(hits.length!==1)return null;
 const r=hits[0];
 if(r.Edizione!==item.release||!ID.test(r.Indice_Drive)||!ID.test(r.Cartella_audio))return null;
 try{
  const guides=JSON.parse(r.Guida_revisione);
  const list=guides.filter(q=>q.edition===item.release&&q.route===reviewPath('nav4')&&['active','archive'].includes(q.role));
  return list.length===1&&typeof list[0].note==='string'?{...list[0],item}:null;
 }catch{return null;}
}
async function labCard(){
 if(location.hash!=='#revisione'||!online())return;
 const group=document.getElementById('cxr-catalog-LL')?.closest('.cxr-catalog-project');
 const historyBlock=group?.querySelector('.cxr-catalog-history');
 if(group?.querySelector('a[href="#revisione/LL/lab4/"]')||!historyBlock?.querySelector('a[href="#revisione/LL/lab4"]')||group.dataset.nav4)return;
 group.dataset.nav4='pending';
 try{
  const guide=activeNav(await X.readTab('REVISIONI_INDICE',true));
  if(!guide||location.hash!=='#revisione'||!group.isConnected||!online()){delete group.dataset.nav4;return;}
  const add=(p,tag,css,value)=>{const el=document.createElement(tag);el.className=css;el.textContent=value;p.append(el);return el;};
  const card=document.createElement('div');card.className='cxr-catalog-entry';
  const copy=add(card,'div','cxr-catalog-copy','');
  add(copy,'b','',guide.item.label);add(copy,'p','sub',guide.note.slice(0,300));
  const controls=add(card,'div','cxr-catalog-actions','');
  add(controls,'span','cxr-catalog-chip active','Revisione attiva');
  add(controls,'a','btn','Apri revisione').href=reviewPath('nav4');
  historyBlock.before(card);group.dataset.nav4='shown';
 }catch{delete group.dataset.nav4;}
}
const view=document.getElementById('view');
if(view)new MutationObserver(labCard).observe(view,{childList:true,subtree:true});
window.addEventListener('online',labCard);
labCard();

const isPhaseReader=()=>[G2,TESTI,BANCO67].some(edition=>edition.release===source?.release);
function postPhaseReader(type,extra={}){
 if(isPhaseReader())frame.contentWindow.postMessage({type,release:source.release,...extra},'*');
}
function mount(){
 if(root)return;
 root=document.createElement('section');root.className='cxl';root.hidden=true;root.id='cxl-workspace';root.setAttribute('aria-label','Revisione del corso Lean Up');
 root.innerHTML=`
 <style>
 .cxl.g2 .cxl-controls{flex-wrap:nowrap;overflow-x:auto;gap:5px;padding:4px 6px}
 .cxl.g2 .cxl-controls>*{flex-shrink:0;white-space:nowrap}
 .cxl.g2 .cxl-controls :is(.btn,select){font-size:13px;min-height:34px;padding:4px 7px}
 .cxl.g2 #cxl-toplabel,.cxl.g2.closed #cxl-status,.cxl.g2.closed:not(.busy) .cxl-controls,.cxl.g2.closed .cxl-controls>:not(#cxl-record,#cxl-clock){display:none}
 .cxl.g2 #cxl-status{min-height:0;padding:2px 8px}
 .cxl.g2 #cxl-edition{max-width:180px}
 .cxl.g2.busy :is(#cxl-edition,#cxl-mode):disabled{display:none}
 .cxl.g2 #cxl-location{flex:1 1 90px}
 @media(max-width:760px){
  body:has(#cxl-workspace.banco67:not([hidden],:fullscreen,.cxl-wide)){display:flex;flex-direction:column;height:100dvh;overflow:hidden}
  body:has(#cxl-workspace.banco67:not([hidden],:fullscreen,.cxl-wide))>.shell{min-height:0;flex:1 1 0}
  body:has(#cxl-workspace.banco67:not([hidden],:fullscreen,.cxl-wide)) #cxl-workspace{height:auto;min-height:0;flex:1 1 0}
  body:has(#cxl-workspace.banco67:not([hidden],:fullscreen,.cxl-wide))>#tabbar{flex:none;position:static}
 }
 @media(max-width:1199px){
  .cxl.g2 .cxl-controls{flex-wrap:wrap;overflow-x:hidden;overflow-y:auto;max-height:min(38dvh,192px);scroll-padding-block:4px}
  .cxl.g2 .cxl-controls>:is(.btn,select){flex-shrink:1;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;min-height:40px}
  .cxl.g2 #cxl-edition{max-width:min(180px,100%)}
  .cxl.g2 #cxl-location{flex:1 1 100%;min-width:0;white-space:normal;overflow-wrap:anywhere}
 }

 </style>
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
 <div id="cxl-direction-bar" class="cxl-direction-bar" hidden>
 <label for="cxl-direction"><strong>Confronta l’orientamento</strong></label>
 <select id="cxl-direction" aria-label="Orientamento del Lab 4"></select>
 <span>Stessa schermata, stessi esercizi. Cambia solo la barra.</span>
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
 frame=el('frame'); frame.addEventListener('load',()=>{
  if(isPhaseReader()){postPhaseReader('lean-review-connect');postPhaseReader('lean-review-visible',{open:!root.classList.contains('closed')});}
  tick();
 });
 el('direction').replaceChildren(...directions.map((label,i)=>new Option((i?String.fromCharCode(64+i)+' · ':'')+label,String(i))));
 el('direction').value=String(direction);
 el('direction').onchange=()=>{
  direction=Number(el('direction').value);tick();
  if(take?.mode==='track'&&current)mark(current,'orientamento');
 };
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
  if(reviewMode()==='nav4'){openCourse(true,el('edition').value);return;}
  chosen=el('edition').value;current=null;openCourse(true);
 };
 el('retry').onclick=()=>openCourse(true);
 el('login').onclick=()=>window.cortexGoogle?.connect();
 for(const id of ['back','switch'])el(id).onclick=ev=>{if(take||pending||recovery){ev.preventDefault();say('Prima ferma e salva il vocale, poi cambia vista.');}};
 window.addEventListener('message',ev=>{
  if(ev.source!==frame.contentWindow||!source?.mock||source.mode!==reviewMode())return;
  if(isPhaseReader()){
   const d=ev.data;
   if(d?.release!==source.release)return;
   if(d.type==='lean-review-toggle'){
    const open=!root.classList.toggle('closed');
    postPhaseReader('lean-review-visible',{open});return;
   }
   if(d.type!=='lean-lab4-fasi-g2'||typeof d.id!=='string'||!ID.test(d.id)||typeof d.titolo!=='string'||
     d.totale!==source.total||!Number.isInteger(d.indice)||d.indice<0||d.indice>=source.total||!Number.isInteger(d.phase)||d.phase<1||d.phase>10)return;
   mockPoint={id:d.id,page:d.indice,title:d.titolo.slice(0,120),phase:d.phase};
   tick();return;
  }
  if(source.mode==='nav4'&&ev.data?.type==='lean-lab4-nav'){
   const {id,indice,totale,titolo,variante,varianteNome}=ev.data;
   if(!ID.test(id)||typeof id!=='string'||typeof titolo!=='string'||typeof varianteNome!=='string'||
      ![1,2,3,4].includes(variante)||totale!==88||!Number.isInteger(indice)||indice<0||indice>=totale)return;
   mockPoint={id,page:indice,title:titolo.slice(0,100),variant:variante,orientation:variante+' · '+varianteNome.slice(0,64)};
   tick();return;
  }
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
async function openCourse(force=false,requested=''){
 const mode=reviewMode(), mock=isMock(mode);
 if(!route()||loadState==='loading'||sourceURL&&source?.mode===mode&&!force)return;
 loadingMock=mode;root.classList.remove('g2','closed','busy','banco67');
 if(!online()){
  if(!sourceURL||source?.mode!==mode)opening(navigator.onLine?'Accedi a Google per aprire questa revisione privata.':'Per aprire questa revisione serve una connessione.',false,navigator.onLine);
  return;
 }
 if(loadState==='error'&&loadingMock===mode&&!force&&now()-failed<10000)return;
 loadState='loading';opening('Apro la copia privata del corso…');set('location','Carico il corso…');
 try{
  const rows=await X.readTab('REVISIONI_INDICE',true);
  const active=activeNav(rows);
  if(mode==='nav4'&&!active)throw new Error('La revisione del Lab 4 non è attiva nell’indice privato.');
  if(active){
   el('switch').dataset.nav4=active.item.label;
   if(!inLab(mode)){el('switch').href=reviewPath('nav4');el('switch').textContent=active.item.label;}
  }else delete el('switch').dataset.nav4;
  const available=Object.keys(EDITIONS).filter(release=>rows.filter(r=>r.Progetto===EDITIONS[release].row&&r.Edizione===release&&ID.test(r.Indice_Drive)&&ID.test(r.Cartella_audio)).length===1);
  if(!mock&&!available.length)throw new Error('La revisione del corso non è ancora configurata.');
  const archives=mode==='nav4'?active.archives:[];
  const candidate=mode==='nav4'?(archives.find(x=>x.item.release===requested)?.item||active.item):mode==='fasi'?PHASE:MOCKUP;
  const release=mock?candidate.release:mode==='unico'?R1:available.includes(chosen)?chosen:available.at(-1),edition=mock?candidate:EDITIONS[release];
  const matching=rows.filter(r=>r.Progetto===edition.row&&r.Edizione===release&&ID.test(r.Indice_Drive)&&ID.test(r.Cartella_audio));
  if(matching.length!==1)throw new Error(mock?'I mockup non sono ancora nel catalogo privato.':'Indice della revisione non valido.');
  const v=matching[0];if(!mock&&mode!=='unico')chosen=release;
  el('edition').replaceChildren(...available.reverse().map(k=>new Option(EDITIONS[k].label,k)));
  el('edition').value=chosen;
  if(mode==='nav4'){
   set('toplabel',candidate.label);
   el('edition').hidden=!archives.length;
   el('edition').replaceChildren(new Option(active.item.label,active.item.release),...archives.map(x=>new Option('Storico · '+x.item.label,x.item.release)));
   el('edition').value=release;
  }
  const raw=await X.call('Google Drive','get_media',{fileId:v.Indice_Drive},{cache:false});
  if(!(raw instanceof Blob)||raw.size<1024||raw.size>24*1024*1024)throw new Error('La copia del corso non ha un formato valido.');
  const bytes=await raw.arrayBuffer();
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(sha!==edition.sha)throw new Error('Copia non verificata: non la apro.');
  if(!route()||mode!==reviewMode()){loadState='';after();return;}
  if(sourceURL)URL.revokeObjectURL(sourceURL);
  source={audioFolder:v.Cartella_audio,release,version:edition.version,label:edition.label,mock,mode,total:edition.total||88};current=null;mockPoint=null;notes=[];notesEpoch++;frame.title='Lean Up · '+edition.label;
  frame.setAttribute('sandbox',mock?'allow-scripts':'allow-scripts allow-same-origin');
  if(mode==='nav4'&&active.item===BANCO67)el('edition').hidden=!archives.length;
  root.classList.toggle('banco67',release===BANCO67.release);
  if(isPhaseReader()){root.classList.add('g2','closed');el('mode').value='track';}
  sourceURL=URL.createObjectURL(new Blob([release===BANCO67.release?banco67PhaseMenu(bytes):mock&&!isPhaseReader()?mockHtml(bytes,mode):bytes],{type:'text/html;charset=utf-8'}));
  // The trusted, SHA-pinned bundle has a nested iframe and requires same origin to run.
  // Never run arbitrary Drive HTML. The course itself has connect-src 'none'.
  frame.src=sourceURL+(mode==='unico'?'#'+LAB4+'?revisione=1&passo=orientamento':'');frame.hidden=false;el('opening').hidden=true;loadState='loaded';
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
   if(isPhaseReader())return {path:LAB4,lab:'04',step:mockPoint.id,page:1,view:'',label:title,phase:mockPoint.phase,release:source.release};
   if(source.mode==='nav4')return {path:LAB4,lab:'04',step:mockPoint.id,page:1,view:'',
     label:'Lab 04 · '+title,orientation:mockPoint.orientation,variant};
   if(source.mode==='fasi'){
    return {path:'/lab4-fasi',lab:'4',step:variant==='reference'?'FASI-CONFRONTO':['FASI-MISURA','FASI-PASSAGGIO','FASI-PREVISIONE','FASI-RISULTATO'][page],
     page:variant==='reference'?null:page+1,view:variant,label:variant==='reference'?'Lab 4 · Confronto con la barra R1':'Lab 4 · '+title,canNext};
   }
   return {path:'/lab4-mockup',lab:'4',step:'MOCKUP-'+variant.toUpperCase(),page:variant==='all'?null:page+1,view:variant,
    label:variant==='all'?'Lab 4 · Confronto A–E':'Lab 4 · '+variant.toUpperCase()+' · '+title};
  }
  const w=frame.contentWindow,d=w.LeanOffline.diagnostics();
  if(source.mode==='unico'){
   const wrapper=w.document.getElementById('edition')?.closest('nav');
   const nested=w.document.getElementById('course');
   if(wrapper&&!wrapper.hidden){wrapper.hidden=true;if(nested)nested.style.height='100%';}
  }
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
 if(source?.mode==='nav4')return {pos:mockPoint.page,total:source.total,prev:mockPoint.page>0,next:mockPoint.page<source.total-1};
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
 if(isPhaseReader()){postPhaseReader('lean-lab4-step',{dir:dir==='prev'?-1:1});return;}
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
 const e={ms:Math.max(0,Math.round(now()-take.started)),kind,target:source?.mode==='unico'?{...t,orientation:directions[direction]}:t};
 const tail=take.events.at(-1);
 if(kind==='pagina'&&tail?.kind==='pagina'&&key(tail.target)===key(t))return;
 take.events.push(e);
}
function tick(){
 if(!root||root.hidden)return;
 if(isPhaseReader())root.classList.toggle('busy',!!(take||pending||recovery));
 const t=target();
 if(t&&key(t)!==key(current)){
  current=t;set('location',t.label);el('location').title=t.label;
  if(take?.mode==='track')mark(t,'pagina');
  if(el('dialog').open)draw();
 }
 if(t&&source?.mode==='nav4'&&current?.variant!==t.variant){
  current=t;
  if(take?.mode==='track')mark(t,'variante');
 }
 const nav=reviewNavigation(t);
 drawDirection(nav,t);
 if(source?.mode==='unico')el('direction').disabled=!nav||!['04','4'].includes(String(t?.lab));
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
  references:{schema:1,mode,target:t,points:references||[],...(source.mode==='nav4'&&!isPhaseReader()?{orientation:t.orientation,varianteFinale:target()?.orientation||t.orientation}:source.mode==='unico'?{orientation:directions[direction]}:{})}};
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
  const chosenNotes=result.filter(n=>inLab(source?.mode)?isLabNote(n):n.release===source?.release);
  if(inLab(source?.mode)&&!online()){
   notes=[...new Map([...notes,...chosenNotes].map(n=>[n.id,n])).values()];
  }else notes=chosenNotes;
  notes.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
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
 const sameStep=v=>v&&v.step===t?.step&&(v.path===LAB4||Number(v.lab)===4);
 const list=notes.filter(x=>mode==='all'||(source?.mode==='nav4'&&t&&(
  sameStep(x.references?.target)||x.references?.points?.some?.(p=>sameStep(p.target))||
  x.item==='YB-L04-'+t.step||x.item==='YB-L4-'+t.step))||(source?.mode!=='unico'||x.release===source.release)&&(x.references?.target?key(x.references.target)===key(t)||x.references.points?.some?.(p=>key(p.target)===key(t)):(n&&x.item===n.item&&String(x.part)===n.part)));
 if(!list.length){const li=document.createElement('li');li.textContent='Nessun commento per questa selezione.';$list.append(li);}
 for(const x of list){
  const li=document.createElement('li'),head=document.createElement('strong'),meta=document.createElement('small');
  head.textContent=x.title;meta.textContent=[...(inLab(source?.mode)?[noteOrigin(x),x.references?.orientation].filter(Boolean):[]),x.references?.mode==='track'?'Percorso':x.references?.mode==='pin'?'Questa pagina':'Nota scritta',new Date(x.date).toLocaleString('it-IT'),x.status==='sent'?'Sincronizzato':'Sul dispositivo'].join(' · ');
  li.append(head,meta);
  if(x.text){const p=document.createElement('p');p.textContent=x.text;li.append(p);}
  if(x.audio||x.cloud){
   const b=document.createElement('button');b.type='button';b.className='btn';b.textContent='Ascolta il vocale';li.append(b);
   b.onclick=async()=>{b.disabled=true;try{const blob=await R.audio(x);if(!b.isConnected)return;const a=document.createElement('audio');a.controls=true;a.preload='metadata';a.src=URL.createObjectURL(blob);localURLs.push(a.src);b.replaceWith(a);}catch{say('Non riesco ad aprire il vocale. Riprova quando sei online.');b.disabled=false;}};
  }
  if(Array.isArray(x.references?.points)&&x.references.points.length>1){
   const d=document.createElement('details'),h=document.createElement('summary'),ol=document.createElement('ol');h.textContent='Riferimenti nel vocale';d.append(h,ol);li.append(d);
   for(const p of x.references.points){const a=document.createElement('li');a.textContent=clock(Math.floor(p.ms/1000))+' · '+p.target.label+(p.target.orientation?' · '+p.target.orientation:'');ol.append(a);}
  }
  $list.append(li);
 }
}
function after(){
 const visible=route(),entering=visible&&root?.hidden;
 if(!visible&&!root)return;
 if(visible)mount();
 document.body.classList.toggle('cxl-active',visible);root.hidden=!visible;
 if(!visible){
  if(take)stop('leave');
  if(el('dialog').open)el('dialog').close();
  if(document.fullscreenElement===root)document.exitFullscreen().catch(()=>{});
  root.classList.remove('cxl-wide');fullLabel();return;
 }
 const mode=reviewMode(), mock=isMock(mode), link=el('switch');
 if(source&&source.mode!==mode&&(take||pending||recovery)){
  history.replaceState(null,'',reviewPath(source.mode));
  say('Prima ferma e salva il vocale, poi cambia vista.');return;
 }
 const navAvailable=!!el('switch').dataset.nav4;
 link.href=reviewPath(inLab(mode)?'corso':navAvailable?'nav4':'unico');
 link.textContent=inLab(mode)?'Corso completo':navAvailable?el('switch').dataset.nav4:'Lab 4 · Revisione unica';
 el('direction-bar').hidden=mode!=='unico';
 if(el('filter').dataset.view!==mode){
  el('filter').dataset.view=mode;
  el('filter').options[1].textContent=inLab(mode)?'Tutti del Lab 4 (anche precedenti)':'Tutti';
  el('filter').value=mode==='unico'?'all':'page';
 }
 set('toplabel',mode==='nav4'?(source?.mode==='nav4'?(source.label||NAV4.label):NAV4.label):mode==='unico'?'Lab 4 · Revisione unica':mode==='fasi'?'Lab 4 · Fasi integrate':mock?'Lab 4 · Proposte da rivedere':'Revisione Lean Up');
 if(mode!=='nav4'||source?.mode!==mode)el('edition').hidden=mock||mode==='unico';
 if(loadState!=='loading'&&(!sourceURL||source?.mode!==mode||(mode==='nav4'&&entering&&!take&&!pending&&!recovery))&&!(loadState==='error'&&loadingMock===mode))openCourse(true);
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

