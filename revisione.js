/* Cortex Review. Project media remains in private Drive; offline archives are opt-in. */
(() => {
'use strict';
const X=window.CX; if(!X)return;
const {esc:e}=X, reviewing=()=>/^#revisione(?:\/|$)/.test(location.hash);
const dbname='cortex-review-v1', cap=32*1024*1024, iv=/^[A-Za-z0-9_-]{1,140}$/;
let dbp, index=[], archive=null, own='', wanted='', busy='', msg='', queue=[], remoteNotes=[], checking=false, stale=false, rec=null, pending=false, mediaURLs=[], request=0, syncBusy=false;
const drafts=new Map(), selections=new Map(), notesRead={at:0};
const landingSections={L01:'open',L02:'shoes',L03:'evening',L04:'compare',L05:'product',L06:'calves',L07:'goals',L08:'home',L09:'faq',L10:'join'};
const landingAssets=new Map(), landingLoads=new Map(), landingErrors=new Map(), landingModes=new Map();
const landingModeKey=(c,v,pane)=>c.key+'|'+v.id+'|'+pane;
function wantsLandingMotion(c,v,pane){
 return landingModes.get(landingModeKey(c,v,pane))??(pane==='a'||(phone.matches&&!!c.s.phoneSecond));
}
function validPreview(p){
 return p&&iv.test(p.id||'')&&Number.isSafeInteger(p.bytes)&&p.bytes>0&&p.bytes<=12*1024*1024&&/^[a-f0-9]{64}$/.test(p.sha||'');
}
function landingInfo(c,v){
 if(c.single&&c.pid!=='NH'&&c.item.kind==='landing'&&v?.source&&Object.hasOwn(landingSections,c.item.id)){
  // An unchanged edition may reuse its private predecessor's exact source.
  const prior=c.item.versions.find(x=>x.id===v.previous);
  const file=/^https:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{20,100})\/view(?:\?[^#]*)?$/.exec(v.source);
  if(file&&(v.privateReview===true||(prior?.privateReview===true&&prior.source===v.source)))return {id:file[1],numbered:true};
 }
 if(archive?.data.release!=='BALAEN-C1-R4-PRIVATA'||c.pid!=='NH'||c.item?.kind!=='landing'||!Object.hasOwn(landingSections,c.item.id)||!v)return null;
 if(archive?.landingCandidate?.version===v.id&&validPreview(archive.landingCandidate.preview))return archive.landingCandidate.preview;
 if((v.privateReview||c.item.id==='L01'||['r64-landing-type','r65-qualita','r66-muso','r67-ritaglio','r7-blocker','r72-concept',review8Version].includes(v.id))&&validPreview(v.whalePreview))return v.whalePreview;
 if(v.id==='opus-r4-18dic'&&iv.test(archive.previewId||''))return {id:archive.previewId,bytes:3262880,sha:'8a86b638e90e2f859e66dd8bdd6ddb6392dc41ef762f13a7505823dc86650957'};
 return null;
}
function landingFrame(c,v,pane){
 const hash=v.privateReview?v.anchor:[conceptVersion,review8Version].includes(v?.id)&&c.item.id==='L06'?'goal':landingSections[c.item.id];
 const info=landingInfo(c,v);
 const asset=info&&landingAssets.get(info.id);
 return asset&&wantsLandingMotion(c,v,pane)?asset+'#'+(info.numbered?c.item.id:hash):'';
}
function addLandingCandidate(base, raw){
 const d=JSON.parse(raw);
 if(d.schema!==1||d.project!=='NH'||d.base!==base.release||d.version!=='astra-r5-foto'||!validPreview(d.preview)||!d.items||!Object.keys(d.items).length||Object.keys(d.items).length>10)throw Error('Indice della candidata non valido.');
 for(const [id,p] of Object.entries(d.items)){
  if(!Object.hasOwn(landingSections,id)||!Object.keys(p.sizes||{}).length||Object.keys(p.sizes).some(k=>!['320','390','1440'].includes(k)||!img(p.sizes[k])))throw Error('Anteprima della candidata non valida.');
 }
 const latest=base.items.map(item=>Object.hasOwn(d.items,item.id)?{...item,latest:d.version,versions:[...item.versions,{...d.items[item.id],id:d.version,label:'Astra · R5 foto',date:d.date,provenance:d.provenance}]}:item);
 return [{...base,items:latest},d];
}

// The whale-only proofs are archived in Drive, not offered as review versions.
const retiredWhaleVersion=id=>id==='r63-approved-whale'||/^r62-whale-[1-4]$/.test(id||'');
function hideWhaleProofs(base){
 if(base.project!=='NH')return base;
 return {...base,items:base.items.map(i=>{
  if(i.kind!=='landing'||!i.versions.some(v=>retiredWhaleVersion(v.id)))return i;
  const versions=i.versions.filter(v=>!retiredWhaleVersion(v.id));
  if(!versions.length)return i;
  return {...i,versions,latest:retiredWhaleVersion(i.latest)?versions.at(-1).id:i.latest};
 })};
}

const landingTypeEd='BALAEN-R64-20261218';
function addLandingType(base,raw){
 const d=JSON.parse(raw), ids=Object.keys(landingSections);
 if(d?.schema!==1||d.project!=='NH'||d.release!==landingTypeEd||d.base!==base.release||!validPreview(d.preview)
   ||!ids.every(id=>base.items.some(i=>i.kind==='landing'&&i.id===id)))throw Error('Indice tipografico non valido.');
 const version='r64-landing-type';
 return {...base,items:base.items.map(i=>!ids.includes(i.id)?i:{...i,latest:version,versions:[...i.versions,{id:version,edition:landingTypeEd,label:'R6.4 · Font e pulsante',date:d.date,provenance:d.provenance,whalePreview:d.preview}]})};
}

const qualityEd='BALAEN-R65-20261218', qualityVersion='r65-qualita';
const qualityCaption='R6.5 · Collaudo qualità';
function addQuality(base,raw){
 const d=JSON.parse(raw);
 if(d?.schema!==1||d.project!=='NH'||d.release!==qualityEd||d.base!==base.release||!validPreview(d.preview)
   ||!d.posts||!d.reels||Object.keys(d.posts).length!==16||Object.keys(d.reels).length!==13
   ||!Object.keys(landingSections).every(id=>base.items.some(i=>i.kind==='landing'&&i.id===id)))
   throw Error('Indice qualità non valido.');
 const validPieces=(p)=>Array.isArray(p)&&p.length>=1&&p.length<=12&&new Set(p.map(x=>x.id)).size===p.length&&p.every(x=>iv.test(x.id)&&typeof x.label==='string'&&img(x.image));
 for(const [id,p] of Object.entries(d.posts))if(!base.items.some(i=>i.kind==='post'&&i.id===id)||!validPieces(p))throw Error('Tavola non valida.');
 for(const [id,r] of Object.entries(d.reels))if(!base.items.some(i=>i.kind==='reel'&&i.id===id)||!iv.test(r.video||'')||!validPieces(r.pieces)||r.pieces[0].id!=='foglio')throw Error('Reel non valido.');
 const v={id:qualityVersion,edition:qualityEd,label:qualityCaption,date:d.date,provenance:d.provenance};
 return {...base,items:base.items.map(i=>{
  const extra=i.kind==='landing'?{whalePreview:d.preview}:i.kind==='post'&&d.posts[i.id]?{pieces:d.posts[i.id]}:i.kind==='reel'&&d.reels[i.id]?{...d.reels[i.id],videoPart:'foglio'}:null;
  return !extra?i:{...i,latest:qualityVersion,versions:[...i.versions.filter(x=>x.id!==qualityVersion),{...v,...extra}]};
 })};
}

const muzzleEd='BALAEN-R66-20261218', muzzleVersion='r66-muso', muzzleCaption='R6.6 · Solo il muso';
function addMuzzle(base,raw){
 const d=JSON.parse(raw);
 if(d?.schema!==1||d.project!=='NH'||d.release!==muzzleEd||d.base!==base.release||!validPreview(d.preview)
   ||d.cover?.id!=='01'||d.cover.label!=='Tavola 1'||!img(d.cover.image))throw Error('Indice primo piano non valido.');
 const coverItem=base.items.find(i=>i.kind==='post'&&i.id==='G01');
 const prior=coverItem?.versions.find(v=>v.id===qualityVersion);
 if(!prior?.pieces?.some(p=>p.id==='01'))throw Error('Carosello originale non trovato.');
 const v={id:muzzleVersion,edition:muzzleEd,label:muzzleCaption,date:d.date,provenance:d.provenance};
 return {...base,items:base.items.map(i=>{
  const extra=i.kind==='landing'?{whalePreview:d.preview}:i===coverItem?{pieces:prior.pieces.map(p=>p.id==='01'?d.cover:p)}:null;
  return !extra?i:{...i,latest:muzzleVersion,versions:[...i.versions.filter(x=>x.id!==muzzleVersion),{...v,...extra}]};
 })};
}

const framingEd='BALAEN-R67-20261219', framingVersion='r67-ritaglio', framingCaption='R6.7 · Inquadratura';
function addFraming(base,raw){
 const d=JSON.parse(raw);
 if(d?.schema!==1||d.project!=='NH'||d.release!==framingEd||d.base!==base.release||!validPreview(d.preview)
   ||!Object.keys(landingSections).every(id=>base.items.some(i=>i.kind==='landing'&&i.id===id)))
   throw Error('Indice inquadratura non valido.');
 const v={id:framingVersion,edition:framingEd,label:framingCaption,date:d.date,provenance:d.provenance,whalePreview:d.preview};
 return {...base,items:base.items.map(i=>i.kind!=='landing'?i:{...i,latest:framingVersion,versions:[...i.versions.filter(x=>![muzzleVersion,framingVersion].includes(x.id)),v]})};
}

// R7: a separate private edition. Missing images stay visible as blockers inside each board, sheet and preview.
const blockerEd='BALAEN-R7-20261219', blockerVersion='r7-blocker', blockerCaption='R7 · Blocker a vista';
function addBlocker(base,raw){
 const d=JSON.parse(raw);
 const sizesOk=s=>!!s&&typeof s==='object'&&Object.keys(s).length>=1&&Object.keys(s).every(k=>['320','390','1440'].includes(k)&&img(s[k]));
 if(d?.schema!==1||d.project!=='NH'||d.release!==blockerEd||d.base!==base.release||!validPreview(d.preview)
   ||!d.landing||!d.posts||!d.reels||!Object.keys(d.posts).length||!Object.keys(d.reels).length
   ||!Object.keys(landingSections).every(id=>base.items.some(i=>i.kind==='landing'&&i.id===id)&&sizesOk(d.landing[id]?.sizes)))
   throw Error('Indice R7 non valido.');
 const validPieces=(p)=>Array.isArray(p)&&p.length>=1&&p.length<=12&&new Set(p.map(x=>x.id)).size===p.length&&p.every(x=>iv.test(x.id)&&typeof x.label==='string'&&x.label.length<=80&&img(x.image));
 for(const [id,p] of Object.entries(d.posts))if(!base.items.some(i=>i.kind==='post'&&i.id===id)||!validPieces(p))throw Error('Tavola R7 non valida.');
 for(const [id,r] of Object.entries(d.reels))if(!base.items.some(i=>i.kind==='reel'&&i.id===id)||!iv.test(r.video||'')||!validPieces(r.pieces)||r.pieces[0].id!=='foglio')throw Error('Reel R7 non valido.');
 const v={id:blockerVersion,edition:blockerEd,label:blockerCaption,date:d.date,provenance:d.provenance};
 const piece=x=>({id:x.id,label:x.label,image:x.image});
 return {...base,items:base.items.map(i=>{
  const extra=i.kind==='landing'&&Object.hasOwn(landingSections,i.id)?{whalePreview:d.preview,sizes:d.landing[i.id].sizes}
   :i.kind==='post'&&d.posts[i.id]?{pieces:d.posts[i.id].map(piece)}
   :i.kind==='reel'&&d.reels[i.id]?{video:d.reels[i.id].video,pieces:d.reels[i.id].pieces.map(piece),videoPart:'foglio'}:null;
  return !extra?i:{...i,latest:blockerVersion,versions:[...i.versions.filter(x=>x.id!==blockerVersion),{...v,...extra}]};
 })};
}

const conceptEd='BALAEN-R72-20261219', conceptVersion='r72-concept', conceptCaption='R7.2 · Concept privati';
function addConcept(base,raw){
 const d=JSON.parse(raw);
 const sizesOk=s=>!!s&&typeof s==='object'&&Object.keys(s).length>=1&&Object.keys(s).every(k=>['320','390','1440'].includes(k)&&img(s[k]));
 if(d?.schema!==1||d.project!=='NH'||d.release!==conceptEd||d.base!==base.release||!validPreview(d.preview)
   ||!d.landing||!d.posts||!d.reels||!Object.keys(d.posts).length||!Object.keys(d.reels).length
   ||!Object.keys(landingSections).every(id=>base.items.some(i=>i.kind==='landing'&&i.id===id)&&sizesOk(d.landing[id]?.sizes)))
   throw Error('Indice R7 non valido.');
 const validPieces=(p)=>Array.isArray(p)&&p.length>=1&&p.length<=12&&new Set(p.map(x=>x.id)).size===p.length&&p.every(x=>iv.test(x.id)&&typeof x.label==='string'&&x.label.length<=80&&img(x.image));
 for(const [id,p] of Object.entries(d.posts))if(!base.items.some(i=>i.kind==='post'&&i.id===id)||!validPieces(p))throw Error('Tavola R7 non valida.');
 for(const [id,r] of Object.entries(d.reels))if(!base.items.some(i=>i.kind==='reel'&&i.id===id)||!iv.test(r.video||'')||!validPieces(r.pieces)||r.pieces[0].id!=='foglio')throw Error('Reel R7 non valido.');
 const v={id:conceptVersion,edition:conceptEd,label:conceptCaption,date:d.date,provenance:d.provenance};
 const piece=x=>({id:x.id,label:x.label,image:x.image});
 return {...base,items:base.items.map(i=>{
  const extra=i.kind==='landing'&&Object.hasOwn(landingSections,i.id)?{whalePreview:d.preview,sizes:d.landing[i.id].sizes}
   :i.kind==='post'&&d.posts[i.id]?{pieces:d.posts[i.id].map(piece)}
   :i.kind==='reel'&&d.reels[i.id]?{video:d.reels[i.id].video,pieces:d.reels[i.id].pieces.map(piece),videoPart:'foglio'}:null;
  return !extra?i:{...i,latest:conceptVersion,versions:[...i.versions.filter(x=>x.id!==conceptVersion),{...v,...extra}]};
 })};
}

const review8Ed='BALAEN-R8-20261219',review8Version='r8-revisione',review8Caption='R8 · Revisione privata';
function addReview8(base,raw){
 const d=JSON.parse(raw),bad=()=>{throw Error('Revisione R8 non valida')};
 if(d?.project!=='NH'||base.project!=='NH'||d.schema!==1||d.base!==base.release||d.release!==review8Ed||d.version!==review8Version||d.prior!==conceptEd||!validPreview(d.preview))bad();
 const ids=['landing','posts','reels'].flatMap(k=>Object.keys(d[k]));
 if(!ids.length||ids.length!==new Set(ids).size||Object.keys(d.changes).length!==ids.length)bad();
 const items=base.items.slice();
 for(const id of ids){
  const j=items.findIndex(i=>i.id===id),i=items[j],prev=i?.versions.find(v=>v.id===conceptVersion),changes=d.changes[id];
  if(!prev||i.latest!==conceptVersion||!Array.isArray(changes)||!changes.length||changes.some(c=>typeof c.why!=='string'||c.why.length>500||!Array.isArray(c.refs)||c.refs.some(r=>!Number.isSafeInteger(r.n)||!iv.test(r.id))))bad();
  const v={id:review8Version,edition:review8Ed,label:review8Caption,date:d.date,provenance:d.provenance,changes};
  if(i.kind==='landing'){
   v.sizes=d.landing[id]?.sizes;v.whalePreview=d.preview;
   if(!v.sizes||Object.keys(v.sizes).length!==3||!['320','390','1440'].every(k=>img(v.sizes[k])&&prev.sizes[k]!==v.sizes[k])||changes.some(c=>c.part!==''))bad();
  }else{
   const r=i.kind==='reel'?d.reels[id]:null,parts=r?r.pieces:d.posts[id];
   if(!Array.isArray(parts)||!parts.length||new Set(parts.map(p=>p.id)).size!==parts.length||changes.some(c=>!parts.some(p=>p.id===c.part)))bad();
   v.pieces=prev.pieces.slice();
   for(const p of parts){
    const idx=v.pieces.findIndex(t=>t.id===p.id);
    if(idx<0||!img(p.image)||p.image===v.pieces[idx].image||typeof p.label!=='string'||p.label.length>80||!changes.some(c=>c.part===p.id))bad();
    v.pieces[idx]={id:p.id,label:p.label,image:p.image};
   }
   if(r){
    if(!iv.test(r.video||'')||prev.video===r.video||parts[0].id!=='foglio')bad();
    v.video=r.video;v.videoPart='foglio';
   }
  }
  items[j]={...i,latest:v.id,versions:[...i.versions,v]};
 }
 const pos=items.findIndex(i=>i.id==='G03'&&i.latest===review8Version);
 if(pos>=0&&items.some(i=>i.id==='G06')){const [p]=items.splice(pos,1);items.splice(items.findIndex(i=>i.id==='G06')+1,0,p);}
 return {...base,items};
}
function privateIndex(row){
 return row?.Progetto==='NH'&&iv.test(row.Revisione_R8||'')&&iv.test(row.Concept_R72||'')&&iv.test(row.Edizione_privata||'')&&iv.test(row.Revisione_privata||'')?row.Revisione_privata:'';
}
function addPrivateReview(base,raw,edition){
 const d=JSON.parse(raw), fail=()=>{throw Error('Indice privato non valido')};
 const valid=(s,max)=>typeof s==='string'&&s.length>0&&s.length<=max;
 if(!iv.test(edition||'')||d?.release!==edition||d.schema!==1||d.project!==base.project||
    d.base!==base.release||d.prior!==review8Ed||!iv.test(d.version||'')||!validPreview(d.preview)||
    !valid(d.caption,90)||!/^\d{4}-\d{2}-\d{2}$/.test(d.date))fail();
 const rows=['landing','posts','reels'].flatMap(group=>Object.entries(d[group]).map(([id,data])=>({id,group,data})));
 if(new Set(rows.map(r=>r.id)).size!==rows.length||!Object.keys(landingSections).every(id=>Object.hasOwn(d.landing,id)))fail();
 const items=base.items.slice();
 for(const {id,group,data} of rows){
  const n=items.findIndex(i=>i.id===id),i=items[n],prior=i?.versions.find(v=>v.id===i.latest);
  if(!prior||![review8Version,conceptVersion].includes(i.latest)||i.versions.some(v=>v.id===d.version||v.edition===edition)||
     group!==({landing:'landing',post:'posts',reel:'reels'})[i.kind])fail();
  const v={id:d.version,edition,privateReview:true,previous:prior.id,label:d.caption,date:d.date,provenance:{model:'Concept · revisione privata'}};
  if(i.kind==='landing'){
   if(!iv.test(data.anchor||'')||!valid(data.title,120)||!['320','390','1440'].every(k=>img(data.sizes?.[k])))fail();
   v.anchor=data.anchor;v.whalePreview=d.preview;v.sizes=data.sizes;
  }else{
   const reel=i.kind==='reel',pieces=reel?data.pieces:data;
   if(!Array.isArray(pieces)||!pieces.length||pieces.length>16||new Set(pieces.map(p=>p.id)).size!==pieces.length)fail();
   v.pieces=reel?[]:prior.pieces.slice();
   v.startPiece=pieces[0].id;
   for(const p of pieces){
    if(!iv.test(p.id||'')||!valid(p.label,100)||!img(p.image)||(p.video&&(!reel||!iv.test(p.video))))fail();
    const piece={id:p.id,label:p.label,image:p.image,video:p.video||''};
    const index=v.pieces.findIndex(x=>x.id===p.id);
    if(index<0)v.pieces.push(piece);else v.pieces[index]=piece;
   }
   if(reel){
    if(v.startPiece!=='foglio'||!valid(data.status,180)||!iv.test(data.video||prior.video||''))fail();
    v.video=data.video||prior.video;v.videoPart=v.startPiece;v.label+=' · '+data.status;
   }
  }
  items[n]={...i,title:i.kind==='landing'?data.title:i.title,latest:v.id,versions:[...i.versions,v]};
 }
 return {...base,items,privateCaption:d.caption};
}
function review8List(v,part){
 if(v.id!==review8Version)return '';
 const lines=v.changes.filter(c=>!part||c.part===part.id);
 if(!lines.length)return '<p class="sub">Tavola invariata rispetto a R7.2</p>';
 return '<aside data-r8-changes style="padding:.55rem .8rem;border-left:4px solid #e1a63a"><b>Modificato · R8</b><ul style="padding-left:1rem;margin:.25em 0">'+lines.map(c=>'<li>'+e(c.why)+' '+c.refs.map(r=>'<small title="'+e(r.id)+'">'+e('№ '+r.n+' · '+r.item+(r.sec?' · '+r.sec+' s':r.part?' / '+r.part:'')+(r.v===conceptVersion?'':' · '+r.v))+'</small>').join(' ')+'</li>').join('')+'</ul></aside>';
}
const offlineRuns=new Map(), versionScroll=new Map(), openReviewTools=new Set();
const VOICE_CAP_SECONDS=600, VOICE_BITS_PER_SECOND=48000;
// 3.7 MB raw is ~4.94 MB encoded; leave headroom for the final chunk and multipart metadata.
const VOICE_STOP_BYTES=3700000;
let take=null;
const versionActions=new Set(['version-step','pick-version','pick-compare','remove-compare','flip']);
function onTakeCard(){
 const [,project,category,item]=parts();
 return !!take&&reviewing()&&project===take.anchor.project&&(item===take.anchor.item||
  (sequentialProject(project)&&category==='landing'&&take.anchor.kind==='landing'
   &&archive?.data.items.some(x=>x.kind==='landing'&&x.id===item)));
}
const phone=matchMedia('(max-width:760px)');

const views=[['landing','Landing'],['social','Instagram'],['other','Altri contenuti']];
function db(){
 if(!dbp) dbp=new Promise((ok,no)=>{
  const q=indexedDB.open(dbname,1);
  q.onupgradeneeded=()=>{ for(const k of ['archives','notes','media'])q.result.createObjectStore(k); };
  q.onsuccess=()=>ok(q.result);q.onerror=()=>{dbp=null;no(q.error);};
 });
 return dbp;
}
async function io(k,mode,op){const d=await db();return new Promise((ok,no)=>{const t=d.transaction(k,mode); const r=op(t.objectStore(k));t.oncomplete=()=>ok(r.result);t.onerror=()=>no(t.error||r.error);t.onabort=()=>no(t.error||r.error||new Error('Salvataggio interrotto'));});}
const get=(k,id)=>io(k,'readonly',s=>s.get(id)), all=k=>io(k,'readonly',s=>s.getAll()), save=(k,id,v)=>io(k,'readwrite',s=>s.put(v,id)), del=(k,id)=>io(k,'readwrite',s=>s.delete(id));
const parts=()=>location.hash.slice(1).split('/'), online=()=>navigator.onLine&&!!X.S.mcp;
const bt=(cmd,label,extra='')=>'<button type="button" class="btn" data-cxr="'+cmd+'" '+extra+'>'+e(label)+'</button>';
const url=(pid,kind,id)=>'#revisione'+(pid?'/'+encodeURIComponent(pid):'')+(kind?'/'+encodeURIComponent(kind):'')+(id?'/'+encodeURIComponent(id):'');
const human=d=>/^[0-9]{4}-[0-9]{2}-[0-9]{2}/.test(d||'')?new Intl.DateTimeFormat('it-IT',{dateStyle:'medium',timeStyle:d.includes('T')?'short':undefined,timeZone:'Europe/Berlin'}).format(new Date(d.length===10?d+'T12:00:00Z':d)):'data non indicata';
const timedISO=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;
function versionMeta(v){
 const pr=v.provenance&&typeof v.provenance==='object'?v.provenance:{};
 const when=[['Generata',pr.generatedAt],['Fonte',pr.sourceTimestamp]].find(([,t])=>typeof t==='string'&&timedISO.test(t)&&Number.isFinite(Date.parse(t)));
 const day=typeof v.date==='string'&&/^\d{4}-\d{2}-\d{2}/.test(v.date)?v.date.slice(0,10):'';
 const d=new Date(day+'T12:00:00Z');
 const validDay=day&&Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===day;
 const date=when?when[0]+': '+dated(when[1]):validDay?human(day):'Data non registrata';
 const model=typeof pr.model==='string'?pr.model.trim().slice(0,100):'';
 return {date,timeKnown:!!when,model:(model||'Modello non registrato')+' · sforzo '+(typeof pr.effort==='string'&&pr.effort.trim()?pr.effort.trim().slice(0,60):'non registrato')};
}
const safe=(u)=>{try {const x=new URL(u);return x.protocol==='https:'?x.href:'';}catch{return '';}};
const pe=(v)=>Number.isFinite(v)&&v>=0;
function parse(raw){
 const a=JSON.parse(raw);
 if(a.schema!==1||!iv.test(a.project)||!iv.test(a.release)||!Array.isArray(a.items)||a.items.length>300)throw new Error('Indice delle revisioni non valido.');
 for(const item of a.items){
  if(!iv.test(item.id)||!['landing','post','reel','other'].includes(item.kind)||typeof item.title!=='string'||!Array.isArray(item.versions)||item.versions.length>40||item.versions.some(v=>!iv.test(v.id))||new Set(item.versions.map(v=>v.id)).size!==item.versions.length)throw new Error('Versioni mancanti o con codici duplicati.');
  if(!item.versions.some(v=>v.id===item.latest))throw new Error('Il riferimento alla versione corrente non esiste.');
 }
 if(new Set(a.items.map(i=>i.id)).size!==a.items.length)throw new Error('Ci sono contenuti duplicati.');
 return a;
}
async function reviewIndexRows(){
 const result=await X.call('Google Sheets','get_values',{spreadsheetId:X.SHEET,range:'REVISIONI_INDICE!A:Z'},{cache:false});
 const [headers=[],...rows]=result?.values||[];
 return rows.map((cells,index)=>{
  const row={_row:index+2};
  headers.forEach((name,j)=>{if(name)row[name]=cells[j]??'';});
  if(row.Progetto==='NH'&&headers[21]==='Revisione_R8'&&!headers[22]&&!headers[23]&&!Object.hasOwn(row,'Revisione_privata')&&!Object.hasOwn(row,'Edizione_privata')){
   row.Revisione_privata=cells[22]||'';
   row.Edizione_privata=cells[23]||'';
  }
  return row;
 });
}
async function readIndex(){index=(await reviewIndexRows()).filter(x=>iv.test(x.Progetto)&&iv.test(x.Indice_Drive)&&iv.test(x.Cartella_audio));}
const isLeanCourse=()=>/^#revisione\/LL(?:\/(?:corso|landing|lab4-mockup|lab4-fasi|lab4))?\/?$/.test(location.hash);
const isHabitApp=()=>/^#revisione\/HAB(?:\/(?:app|landing|fable|x1|x1-arte|x1-arte-02|direzioni|fable-b1))?\/?$/.test(location.hash);
const isMusicReview=()=>/^#revisione\/MUSIC(?:\/(?:corso|landing|mockup))?\/?$/.test(location.hash);
const isBalaenR6=()=>/^#revisione\/NH\/r6(?:-1)?\/?$/.test(location.hash);
const isWorkspaceReview=()=>isLeanCourse()||isHabitApp()||isMusicReview()||isBalaenR6();
const projectReview=p=>p==='MUSIC-R1'?url('MUSIC','mockup'):url(p,p==='LL'||p==='MUSIC'?'corso':p==='HAB'?'x1-arte-02':'landing');
function deliveryLink(row){if(row?.Progetto==='NH'&&iv.test(row.Pacchetto_R6||''))return '<a class="card" href="'+url('NH',iv.test(row.Pacchetto_R61||'')?'r6-1':'r6')+'"><b>BALÆN · Pacchetto per Natasha</b><span>Archivio privato, separato dalla tua revisione</span></a>';const href=safe(row?.Consegna_privata||'');if(!href||!['claude.ai'].includes(new URL(href).hostname)||!new URL(href).pathname.startsWith('/artifact/'))return '';return '<a class="card" href="'+e(href)+'" target="_blank" rel="noopener noreferrer"><b>'+e(row.Titolo_consegna||'Consegna privata')+'</b><span>'+e(row.Nota_consegna||'Apri nella fonte privata')+'</span></a>';}

const catalogStatusKey='cortex-review-finished-v1';
function catalogDone(){
 try { return new Set(JSON.parse(localStorage.getItem(catalogStatusKey)||'[]').filter(x=>typeof x==='string')); }
 catch { return new Set(); }
}
const editionKey=(project,release)=>project+'/'+release;
let catalogNotes=new Set(), catalogNotesVerified=false;
const catalogFileDates=new Map();
const catalogFile=(row,edition)=>privateIndex(row)&&edition===row.Edizione_privata?privateIndex(row):edition===review8Ed?row?.Revisione_R8:edition===conceptEd?row?.Concept_R72:edition===blockerEd?row?.Blocker_R7:row?.Indice_Drive;
async function loadCatalogFileDates(epoch){
 if(!online())return;
 const ids=[...new Set(catalogProjects(index).flatMap(g=>[...g.visible,...g.archive]).map(it=>catalogFile(it.row,it.edition)).filter(id=>id&&iv.test(id)&&!catalogFileDates.has(id)))];
 await Promise.allSettled(ids.map(async id=>{
  const result=await X.call('Google Drive','get_review_file_date',{fileId:id},{cache:{staleTime:86400000,gcTime:86400000}});
  if(timedISO.test(result?.createdTime||'')&&Number.isFinite(Date.parse(result.createdTime)))catalogFileDates.set(id,result.createdTime);
 }));
 if(epoch!==request||parts()[1]||!reviewing())return;
 for(const el of document.querySelectorAll('[data-cxr-catalog-date]')){
  const row=index.find(r=>r.Progetto===el.dataset.cxrCatalogDate);
  if(row)el.textContent=catalogTime(row,el.dataset.edition,el.dataset.route);
 }
}
const catalogVersion=(rows,id)=>rows.find(r=>r.Progetto===id);
const dated=t=>human(t)+(t.includes('T')?' · Europe/Berlin':'');
function catalogTime(row,release,route){
 const created=reviewGuide(row,release,route)?.created;
 if(created)return 'Generata '+dated(created);
 const exact=String(row?.Data_creazione_revisione||'').split('|');
 const file=String(row?.Data_file_revisione||'').split('|');
 const fetched=catalogFileDates.get(catalogFile(row,release));
 for(const [entry,label] of [[exact,'Creata'],[file,'File creato']]){
  if(entry[0]===release && /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:[\d.]+(?:Z|[+-]\d{2}:\d{2}))?$/.test(entry[1]||'') && Number.isFinite(Date.parse(entry[1])))return label+' '+dated(entry[1]);
 }
 if(fetched)return 'File creato '+dated(fetched);
 return 'Data non registrata';
}
function catalogProjects(rows) {
 const row=id=>catalogVersion(rows,id), pick=(...ids)=>ids.map(row).find(Boolean);
 const item=(r,name,route,edition,extra)=>r?{row:r,name,route,edition:edition||r.Edizione,extra}:null;
 const h=pick('HAB-X1-ARTE-02','HAB-X1-ARTE','HAB-X1','HAB'), l=pick('LL-C1-FABLE-R1','LL-C1','LL'), n=row('NH'), m=row('MUSIC');
 const labRoute=url('LL','lab4')+'/';
 const labIds=['LL-LAB4-NAV4','LL-LAB4-FASI-G2','LL-LAB4-FASI-TESTI-G2','LL-LAB4-BANCO67-C3'];
 const labRows=labIds.map(row);
 const labOpen=labRows.filter(r=>r&&reviewGuide(r,r.Edizione,labRoute)?.role==='active');
 const lab=labOpen.length===1&&labRows.slice(0,labRows.indexOf(labOpen[0])).every(r=>r&&reviewGuide(r,r.Edizione,labRoute)?.role==='archive')?labOpen[0]:null;
 const course=item(l,'Corso · '+(l?.Progetto==='LL-C1-FABLE-R1'?'Fable R1':l?.Progetto==='LL-C1'?'C1':'V15'),url('LL','corso'),null,l?.Progetto==='LL-C1-FABLE-R1'?'12 lezioni · Per vedere le nuove immagini, apri Demo D → Dopo.':'12 lezioni');
 const labLegacy=item(l,'Lab 4 · Revisione unica',url('LL','lab4'),null,'Lezione intera · Barra attuale e A–E · Commenti precedenti');
 const hr={'HAB-X1-ARTE-02':'x1-arte-02','HAB-X1-ARTE':'x1-arte','HAB-X1':'x1','HAB':'app'};
 const hName={'HAB-X1-ARTE-02':'App X1 · Arte 02','HAB-X1-ARTE':'App X1 · Arte 01','HAB-X1':'App X1 · C1','HAB':'App · Vista smartphone'};
 const nhEdition=privateIndex(n)?n.Edizione_privata:n?(iv.test(n.Revisione_R8||'')&&iv.test(n.Concept_R72||'')?review8Ed:iv.test(n.Concept_R72||'')?conceptEd:iv.test(n.Blocker_R7||'')?blockerEd:iv.test(n.Inquadratura||'')?framingEd:iv.test(n.Primo_piano||'')?muzzleEd:iv.test(n.Collaudo_Qualita||'')?qualityEd:iv.test(n.Tipografia_landing||'')?landingTypeEd:n.Edizione):'';
 const groups=[
  {id:'HAB',name:'Habitnik', main:item(h,hName[h?.Progetto],url('HAB',hr[h?.Progetto]),null,'App in formato smartphone'), more:[item(row('HAB-DIREZIONI'),'Direzioni creative A–D',url('HAB','direzioni'),null,'Confronto privato'),item(row('HAB-FABLE-B1'),'Prototipo Fable B1',url('HAB','fable-b1'),null,'Prototipo distinto dall’app')], archive:['HAB-X1-ARTE','HAB-X1','HAB','HAB-FABLE'].filter(x=>x!==h?.Progetto).map(id=>item(row(id),hName[id]||'Prototipo Fable · 15 dicembre',url('HAB',hr[id]||'fable')))},
  {id:'LL',name:'Lean Up · Yellow Belt',main:lab?item(lab,lab.Titolo||'Lab 4 · Revisione attiva',labRoute):course,more:lab?[course,labLegacy]:[labLegacy],archive:[item(row('LL-LAB4-FASI'),'Lab 4 · Fasi integrate',url('LL','lab4-fasi'),null,'Mockup precedente · Orientamento, previsione e animazione'),item(row('LL-LAB4-MOCKUP'),'Lab 4 · Cinque mockup A–E',url('LL','lab4-mockup'),null,'7 schermate campione · Tutor al banco · Astra 6.3 Alto'),...['LL-C1','LL'].filter(x=>x!==l?.Progetto).map(id=>item(row(id),id==='LL'?'Corso V15':'Corso C1',url('LL','corso'),null,'Scegli questa edizione nel selettore del corso.'))]},
  {id:'MUSIC',name:'Dallo spartito all’orecchio',main:item(m,'Corso · C1',url('MUSIC','corso'),null,'Percorso e ascolto'),more:[item(row('MUSIC-R1'),'Mockup dello spartito · R1',url('MUSIC','mockup'),null,'Facoltativo · proposta grafica')],archive:[]},
  {id:'NH',name:'BALÆN',main:item(n,privateIndex(n)?'Revisione privata · '+nhEdition:nhEdition===review8Ed?review8Caption:nhEdition===conceptEd?conceptCaption:nhEdition===blockerEd?'R7 · Blocker a vista':'Revisione del progetto',url('NH','landing'),nhEdition,privateIndex(n)?'Confronto con la versione precedente':nhEdition===review8Ed?'Confronto con R7.2 · G09 e G16 richiedono riprese':nhEdition===conceptEd?'Revisione privata · G09 richiede ancora una ripresa reale':nhEdition===blockerEd?'Versione di lavoro · contiene elementi ancora da completare':'Landing, Instagram e reel'),more:[],links:n?[['Landing',url('NH','landing')],['Instagram e reel',url('NH','social')]]:[],archiveHtml:n?deliveryLink(n)+(iv.test(n.Pacchetto_R61||'')?'<a class="btn" href="'+url('NH','r6')+'">R6 · Consegna originale di Claude</a>':''):''}
 ];
 const known=/^(?:NH|LL|HAB|MUSIC)(?:-|$)/;
 for(const r of rows.filter(x=>!known.test(x.Progetto)))groups.push({id:r.Progetto,name:r.Titolo||r.Progetto,main:item(r,r.Titolo||r.Progetto,projectReview(r.Progetto)),more:[],archive:[]});
 return classifyCatalog(groups.filter(g=>g.main||g.more.some(Boolean)||g.archive?.some(Boolean)));
}
// Optional private instructions. Only an exact edition and existing route can match.
// The sheet never supplies a URL, markup, an engine name by inference or a note key.
function reviewGuide(row,edition,route){
 if(!row||!edition||!route||typeof row.Guida_revisione!=='string'||row.Guida_revisione.length>16000)return null;
 try{
  const list=JSON.parse(row.Guida_revisione);
  if(!Array.isArray(list)||list.length>30)return null;
  const matches=list.filter(q=>q?.edition===edition&&q.route===route);
  if(matches.length!==1)return null;
  const q=matches[0];
  if(!['active','base','archive','reference','comparison','unknown'].includes(q.role))return null;
  if(q.open!==undefined&&typeof q.open!=='boolean')return null;
  if(q.role==='archive'&&q.open===undefined)return null;
  const clean=(v,n=180)=>typeof v==='string'?v.trim().slice(0,n):'';
  const role=q.open===true?'active':q.role;
  const note=role==='active'&&q.role!=='active'?'Decisione riaperta. Verifica la domanda aggiornata.':clean(q.note,300);
  if(role==='active'&&!note)return null;
  const by=Array.isArray(q.by)?q.by.slice(0,8).filter(p=>p&&typeof p==='object').map(p=>[clean(p.job,50)||'Generazione','Modello '+(clean(p.model,90)||'non registrato'),'sforzo '+(clean(p.effort,40)||'non registrato')].join(' · ')):[];
  const created=clean(q.created,40);
  return {role,note,short:clean(q.short,32),source:clean(q.source),by,group:clean(q.group,90),created:timedISO.test(created)&&Number.isFinite(Date.parse(created))?created:'',priority:Number.isInteger(q.priority)&&q.priority>=0&&q.priority<=999?q.priority:100};
 }catch{return null;}
}
const guideOrder={active:0,unknown:1,base:2,comparison:3,reference:3,archive:4};
function classifyCatalog(groups){
 const buckets=new Map(groups.map(g=>[g.id,{...g,visible:[],archive:[]}]));
 for(const g of groups){
  for(const it of [g.main,...g.more,...(g.archive||[])].filter(Boolean)){
   it.project=g.id;
   const guide=reviewGuide(it.row,it.edition,it.route);
   it.guide=guide;
   // Preserve explicitly archived legacy entries. Never hide another by age.
   it.role=guide?.role||(g.archive?.includes(it)&&!it.row.Guida_revisione?'archive':'unknown');
   const target=['active','archive'].includes(it.role)&&buckets.get(guide?.group)||buckets.get(g.id);
   (it.role==='archive'?target.archive:target.visible).push(it);
  }
 }
 const result=[];
 for(const g of buckets.values()){
  if(!g.visible.length&&!g.archive.length&&!g.archiveHtml)continue;
  g.visible.sort((a,b)=>guideOrder[a.role]-guideOrder[b.role]||(a.guide?.priority??100)-(b.guide?.priority??100)||((Date.parse(b.guide?.created)||0)-(Date.parse(a.guide?.created)||0)));
  const current=g.visible.filter(it=>it.role==='active');
  if(current.length===1&&current[0].project!==g.id&&current[0].route===url(current[0].project,'landing')){
   g.archive.unshift(...g.visible.filter(it=>it.role==='comparison'));
   g.visible=g.visible.filter(it=>it.role!=='comparison');
   if(g.links?.length)g.links=[['Instagram e reel',url(current[0].project,'social')]];
  }
  [g.main,...g.more]=g.visible;
  result.push(g);
 }
 return result;
}
const roleLabel={active:'Revisione attiva',unknown:'Stato da verificare',base:'App di base',archive:'Storico',reference:'Consultazione',comparison:'Confronto'};
function catalogState(g,it,done){
 const key=editionKey(it.project,it.edition);
 const active=it.role==='active';
 const commented=!!it.edition&&catalogNotes.has(key);
 const local=active&&done.has(key);
 const status=local?'Conclusa qui':commented?'Commentato':active&&catalogNotesVerified&&online()?'Da rivedere':'';
 const style=local?'done':commented?'notes':status?'new':it.role;
 return [status,style,commented];
}
function disclosure(id){
 const key='cxr-disclosure-'+id;
 return ' id="'+e(key)+'"'+(document.getElementById(key)?.open?' open':'');
}
function catalogCard(g,it,done,primary=false){
 const [state,style,commented]=catalogState(g,it,done);
 const key=editionKey(it.project,it.edition);
 const edit=it.role==='active'&&it.edition&&!it.row.offline&&['notes','done'].includes(style);
 const guide=it.guide;
 const note=guide?.note||(!it.row.Guida_revisione&&it.extra)||'';
 const by=guide?.by.length?guide.by:['Modello non registrato · sforzo non registrato'];
 const label=it.role==='base'?'Apri app':it.role==='active'&&style!=='done'?'Apri revisione':'Apri';
 const comment=commented&&style==='done'?' · Commentato':'';
 const role=it.role==='active'&&style==='new'?'Da rivedere':roleLabel[it.role];
 return '<div class="cxr-catalog-entry'+(primary?' is-primary':'')+'"><div class="cxr-catalog-copy"><b>'+e(it.name||g.name)+'</b>'
  +(note?'<p class="sub">'+e(note)+'</p>':'')
  +'<details'+disclosure(it.project+'/'+it.edition+'/'+it.route)+'><summary class="cxr-catalog-meta">'+e(it.edition||'Edizione non registrata')+' · Origine e data</summary>'
  +'<p class="sub" data-cxr-catalog-date="'+e(it.row.Progetto)+'" data-edition="'+e(it.edition||'')+'" data-route="'+e(it.route)+'">'+e(catalogTime(it.row,it.edition,it.route))+'</p>'
  +'<p class="sub">Origine · '+e(guide?.source||'non registrata')+'</p>'+by.map(s=>'<p class="sub">'+e(s)+'</p>').join('')+'</details>'
  +(it.row.offline?'<p class="sub">Copia su questo dispositivo</p>':'')+'</div>'
  +'<div class="cxr-catalog-actions"><span class="cxr-catalog-chip '+(style==='new'?'new':it.role)+'">'+role+'</span>'
  +(state&&state!==role?'<span class="cxr-catalog-chip '+style+'">'+state+comment+'</span>':'')
  +'<a class="btn'+(primary?' cxr-catalog-open':'')+'" href="'+e(it.route)+'">'+label+'</a>'
  +(edit?'<button type="button" class="cxr-catalog-mark" data-catalog-edition="'+e(key)+'" title="Vale solo su questo dispositivo">'+(style==='done'?'Riapri revisione':'Segna conclusa')+'</button>':'')+'</div></div>';
}
function catalogView(){
 const done=catalogDone();
 const groups=catalogProjects(index);
 const needs=it=>it.role==='active'&&!done.has(editionKey(it.project,it.edition));
 const open=g=>g.visible.filter(needs);
 const priority=g=>Math.min(1000,...open(g).map(it=>it.guide?.priority??100));
 groups.sort((a,b)=>priority(a)-priority(b)||a.name.localeCompare(b.name,'it'));
 function block(g,active){
  const visible=active?open(g):[];
  const history=[...g.visible.filter(it=>!visible.includes(it)),...g.archive];
  const links=g.links?.length?'<nav class="cxr-catalog-links" aria-label="Sezioni di '+e(g.name)+'">'+g.links.map(([label,href])=>'<a href="'+e(href)+'">'+e(label)+'</a>').join('')+'</nav>':'';
  return '<section class="card cxr-catalog-project" aria-labelledby="cxr-catalog-'+e(g.id)+'"><h2 id="cxr-catalog-'+e(g.id)+'">'+e(g.name)+'</h2>'
   +visible.map((it,i)=>catalogCard(g,it,done,i===0)).join('')+(visible.length?links:'')
   +(history.length||g.archiveHtml?'<details class="cxr-catalog-history"'+disclosure(g.id)+'><summary>Consultazione e storico · '+e(g.name)+'</summary>'+history.map(it=>catalogCard(g,it,done)).join('')+(!visible.length?links:'')+(g.archiveHtml||'')+'</details>':'')+'</section>';
 }
 const pending=groups.filter(g=>open(g).length),rest=groups.filter(g=>!open(g).length);
 return '<div class="cxr-catalog"><p class="sub">Da rivedere, in ordine di priorità. Commentato non significa approvato.</p>'+(!catalogNotesVerified||!online()?'<p class="sub">I commenti sincronizzati non sono al momento verificabili.</p>':'')
  +(pending.map(g=>block(g,true)).join('')||'<p class="sub">Nessuna revisione aperta in questo indice'+(!online()?' offline':'')+'.</p>')
  +(rest.length?'<details class="cxr-catalog-history"'+disclosure('all-other-projects')+'><summary>Altri progetti · Consultazione e storico ('+rest.length+')</summary>'+rest.map(g=>block(g,false)).join('')+'</details>':'')
  +'<p class="sub">La chiusura manuale vale solo su questo dispositivo.</p></div>';
}
let pendingProjectIndex;
function updateReviewLink(){
 const link=document.querySelector('.ptabs [data-cxr-project]');
 if(!link||!online()||link.dataset.resolved)return;
 link.dataset.resolved='1';
 // Only a uniquely active edition may replace the project link. Existing
 // deep links still open the original material, including its comments.
 if(!pendingProjectIndex)pendingProjectIndex=reviewIndexRows().finally(()=>{pendingProjectIndex=null;});
 pendingProjectIndex.then(rows=>{
  if(!link.isConnected)return;
  const valid=rows.filter(r=>iv.test(r.Progetto)&&iv.test(r.Indice_Drive)&&iv.test(r.Cartella_audio));
  const group=catalogProjects(valid).find(g=>g.id===link.dataset.cxrProject);
  const current=group?.visible.filter(it=>it.role==='active');
  if(current?.length!==1)return;
  link.href=current[0].route;
  const short=current[0].guide?.short;
  if(short)link.textContent='Revisione · '+short;
 }).catch(()=>{}); // The catalog remains the fallback.
}

document.addEventListener('click',ev=>{
 const b=ev.target.closest?.('[data-catalog-edition]');
 if(!b||parts()[1])return;
 const key=b.dataset.catalogEdition;
 if(!catalogProjects(index).some(g=>g.visible.some(it=>it.edition&&editionKey(it.project,it.edition)===key)))return;
 const done=catalogDone();
 if(done.has(key))done.delete(key);else done.add(key);
 try{localStorage.setItem(catalogStatusKey,JSON.stringify([...done]));}
 catch{msg='Non è stato possibile salvare lo stato su questo dispositivo.';}
 rerender();
 document.querySelectorAll('[data-catalog-edition]').forEach(x=>{if(x.dataset.catalogEdition===key)x.focus({preventScroll:true});});
});

async function select(force=false){
 if(isWorkspaceReview())return;
 if(!reviewing()||(take&&onTakeCard()))return;
 const [_,pid]=parts(); const epoch=++request;
 if(!pid){
  msg='';catalogNotesVerified=false;catalogNotes=new Set();
  try{
   const [local,queued]=await Promise.all([all('archives'),all('notes')]);if(epoch!==request)return;
   archive=null;own='';index=local.map(x=>({Progetto:x.data.project,Titolo:x.data.name,Edizione:x.data.release,offline:true}));
   catalogNotes=new Set(queued.filter(n=>n.project&&n.release&&(n.text?.trim()||n.audio?.size||n.cloud)).map(n=>editionKey(n.project,n.release)));
   if(online()){
    const results=await Promise.allSettled([reviewIndexRows(),X.readTab('REVISIONI_NOTE',true)]);if(epoch!==request)return;
    const [indexes,notes]=results;
    if(indexes.status==='fulfilled')index=indexes.value.filter(x=>iv.test(x.Progetto)&&iv.test(x.Indice_Drive)&&iv.test(x.Cartella_audio));
    else msg='Indice online non disponibile. Mostro le eventuali copie locali.';
    if(notes.status==='fulfilled'){
     for(const n of notes.value)if(n.Progetto&&n.Edizione&&(String(n.Testo||'').trim()||n.Audio_Drive))catalogNotes.add(editionKey(n.Progetto,n.Edizione));
     catalogNotesVerified=true;
    }
   }
  }catch(err){msg=String(err.message||err);}
  rerender();loadCatalogFileDates(epoch).catch(()=>{});return;
 }
 if(!iv.test(pid)){msg='Progetto non valido.';rerender();return;}
 if(own===pid&&archive&&!force&&(!online()||Date.now()-archive.checked<60000)){rerender();return;}
 own=pid;archive=null;remoteNotes=[];notesRead.at=0;checking=true;stale=true;msg='';queue=[];rerender();
 try{
  const c=await get('archives',pid);if(epoch!==request)return;
  queue=(await all('notes')).filter(n=>n.project===pid);if(epoch!==request)return;
  if(c){archive={...c,data:hideWhaleProofs(c.data)};rerender();}
  if(online()){
   await readIndex();if(epoch!==request)return;
   const row=index.find(x=>x.Progetto===pid);
   if(row){
    const conceptId=pid==='NH'&&iv.test(row.Concept_R72||'')?row.Concept_R72:'';
    const review8Id=conceptId&&iv.test(row.Revisione_R8||'')?row.Revisione_R8:'';
    const blockerId=pid==='NH'&&iv.test(row.Blocker_R7||'')?row.Blocker_R7:'';
    const framingId=pid==='NH'&&iv.test(row.Inquadratura||'')?row.Inquadratura:'';
    const muzzleId=pid==='NH'&&iv.test(row.Primo_piano||'')?row.Primo_piano:'';
    const qualityId=pid==='NH'&&iv.test(row.Collaudo_Qualita||'')?row.Collaudo_Qualita:'';
    const typeId=pid==='NH'&&iv.test(row.Tipografia_landing||'')?row.Tipografia_landing:'';
    const nextCandidateId=pid==='NH'&&iv.test(row.Candidata_Landing||'')?row.Candidata_Landing:'';
    const privateId=privateIndex(row);
    const changed=!c||(c.privateId||'')!==privateId||(privateId&&c.privateEdition!==row.Edizione_privata)||(c.review8Id||'')!==review8Id||(c.conceptId||'')!==conceptId||c.fileId!==row.Indice_Drive||c.data.release!==row.Edizione||(c.blockerId||'')!==blockerId||(c.framingId||'')!==framingId||(c.muzzleId||'')!==muzzleId||(c.qualityId||'')!==qualityId||!!c.whaleId||!!c.approvedWhaleId||(c.landingTypeId||'')!==typeId||(c.candidateId||'')!==nextCandidateId;
    const data=changed?parse((await X.call('Google Drive','read_file_content',{fileId:row.Indice_Drive},{cache:false})).fileContent):c.data;
    if(epoch!==request||(take&&onTakeCard()))return;
    if(data.project!==pid||row.Edizione!==data.release)throw new Error('L’edizione in Drive non coincide con quella dichiarata.');
    const augment=pid==='NH'&&data.release==='BALAEN-C1-R4-PRIVATA'&&iv.test(row.Candidata_Landing||'')?row.Candidata_Landing:'';
    let combined=data,landingCandidate=null;
    if(!changed&&!augment&&c.landingCandidate){combined={...data,items:data.items.map(item=>({...item,latest:item.latest===c.landingCandidate.version?'opus-r4-18dic':item.latest,versions:item.versions.filter(v=>v.id!==c.landingCandidate.version)}))};}
    if(augment){
     if(!changed&&c.candidateId===augment&&c.landingCandidate){combined=c.data;landingCandidate=c.landingCandidate;}
     else try{
      const fixture=await X.call('Google Drive','read_file_content',{fileId:augment},{cache:false});
      const base=!changed&&c.landingCandidate?{...data,items:data.items.map(item=>({...item,latest:item.latest===c.landingCandidate.version?'opus-r4-18dic':item.latest,versions:item.versions.filter(v=>v.id!==c.landingCandidate.version)}))}:data;
      [combined,landingCandidate]=addLandingCandidate(base,fixture.fileContent);
     }catch(err){
      if(!changed&&c.landingCandidate){combined=c.data;landingCandidate=c.landingCandidate;}
      msg='Non riesco ad aggiornare la candidata della landing: '+String(err.message||err).slice(0,100);
     }
    }
    let mountedType=changed?'':c.landingTypeId||'';
    if(typeId&&changed){
     try{
      const fixture=await X.call('Google Drive','read_file_content',{fileId:typeId},{cache:false});
      combined=addLandingType(combined,fixture.fileContent);
      mountedType=typeId;
     }catch(err){msg='Non riesco ad aprire la versione con font e pulsante aggiornati. Riprova.';}
    }
    combined=hideWhaleProofs(combined);
    let mountedQuality=changed?'':c.qualityId||'';
    if(qualityId&&changed){
     try{
      const fixture=await X.call('Google Drive','read_file_content',{fileId:qualityId},{cache:false});
      combined=addQuality(combined,fixture.fileContent);
      mountedQuality=qualityId;
     }catch(err){msg='Non riesco ad aprire il collaudo qualità. Riprova.';}
    }
    let mountedMuzzle=changed?'':c.muzzleId||'';
    if(muzzleId&&changed){
     try{
      const fixture=await X.call('Google Drive','read_file_content',{fileId:muzzleId},{cache:false});
      combined=addMuzzle(combined,fixture.fileContent);
      mountedMuzzle=muzzleId;
     }catch(err){msg='Non riesco ad aprire la versione con il primo piano. Riprova.';}
    }
    let mountedFraming=changed?'':c.framingId||'';
    if(framingId&&changed){
     try{
      const fixture=await X.call('Google Drive','read_file_content',{fileId:framingId},{cache:false});
      combined=addFraming(combined,fixture.fileContent);
      mountedFraming=framingId;
     }catch(err){msg='Non riesco ad aprire l’inquadratura aggiornata. Riprova.';}
    }
    let mountedBlocker=changed?'':c.blockerId||'';
    if(blockerId&&changed){
     try{
      const fixture=await X.call('Google Drive','read_file_content',{fileId:blockerId},{cache:false});
      combined=addBlocker(combined,fixture.fileContent);
      mountedBlocker=blockerId;
     }catch(err){msg='Non riesco ad aprire l’edizione R7 con i blocker. Riprova.';}
    }
    if(epoch!==request||(take&&onTakeCard()))return;
    let mountedConcept=changed?'':c.conceptId||'';
    if(conceptId&&changed){
      try{
        const fixture=await X.call('Google Drive','read_file_content',{fileId:conceptId},{cache:false});
        combined=addConcept(combined,fixture.fileContent);
        mountedConcept=conceptId;
      }catch(err){msg='Non riesco ad aprire R7.2. Mostro la versione precedente. Riprova.';}

    }
    let mounted8=changed?'':c.review8Id||'';
    if(mountedConcept&&review8Id&&changed){
     try{
      let revision;
      try{
       const fixture=await X.call('Google Drive','read_file_content',{fileId:review8Id},{cache:false});
       revision=addReview8(combined,fixture.fileContent);
      }catch{
       const blob=await X.call('Google Drive','get_media',{fileId:review8Id},{cache:false});
       if(!(blob instanceof Blob)||blob.size<1||blob.size>8*1024*1024)throw Error('Manifest R8 non disponibile');
       revision=addReview8(combined,await blob.text());
      }
      combined=revision;
      mounted8=review8Id;
     }catch{msg='R8 non disponibile. Mostro R7.2.';}
    }
    if(epoch!==request||(take&&onTakeCard()))return;
    let mountedPrivate=changed?'':c.privateId||'';
    if(mounted8&&privateId&&changed){
     try{
      const blob=await X.call('Google Drive','get_media',{fileId:privateId},{cache:false});
      if(!(blob instanceof Blob)||blob.size<1||blob.size>8*1024*1024)throw Error('Dimensione non valida');
      combined=addPrivateReview(combined,await blob.text(),row.Edizione_privata);
      mountedPrivate=privateId;
     }catch{msg='Revisione privata non disponibile. Mostro la versione precedente.';}
    }
    if(epoch!==request||(take&&onTakeCard()))return;
    archive={data:combined,privateId:mountedPrivate,privateEdition:mountedPrivate?row.Edizione_privata:'',review8Id:mounted8,conceptId:mountedConcept,blockerId:mountedBlocker,framingId:mountedFraming,muzzleId:mountedMuzzle,qualityId:mountedQuality,landingTypeId:mountedType,fileId:row.Indice_Drive,audioFolder:row.Cartella_audio,previewId:iv.test(row.Anteprima_Drive)?row.Anteprima_Drive:'',landingCandidate,candidateId:landingCandidate?(landingCandidate===c?.landingCandidate?c.candidateId:augment):'',checked:Date.now(),offline:!!c};
    if(c) try{await save('archives',pid,archive)}catch{archive.offline=false;msg='La copia offline non è stata aggiornata. Libera spazio e risalva.';}
    stale=false;
   } else {msg='Non c’è ancora un indice verificato per questo progetto.';}
   readNotes().catch(()=>{}); sync().catch(()=>{});
  } else if(!c)msg='Prima apri la revisione con internet e scegli «Salva per offline».';
 }catch(err){if(epoch===request)msg='Non sono riuscito a verificare l’ultima edizione. '+String(err.message||err).slice(0,125);}
 finally{if(epoch===request){checking=false;rerender();}}
}
// The BALÆN archive and its numbered review projects share a sequential viewer.
const sequentialProject=pid=>pid==='NH'||/^BALAEN-R[0-9]+$/.test(pid);
const sequentialVersions=item=>[...item.versions.filter(v=>v.id!==item.latest),item.versions.find(v=>v.id===item.latest)];
const preferredSizes=new Map();
function singlePicker(c,opts,disabled){
 const versions=sequentialVersions(c.item),i=versions.indexOf(c.a);
 const step=(delta,label)=>bt('version-step',label,'aria-label="'+(delta<0?'Versione precedente':'Versione successiva')+'" data-delta="'+delta+'"'+(versions[i+delta]?disabled:' disabled'));
 const latest=c.a.id===c.item.latest;
 return '<section class="cxr-versions cxr-single" aria-label="Versioni disponibili">'
  +'<div class="cxr-current-version" role="status" aria-atomic="true"><div>Versione '+(i+1)+' di '+versions.length
  +(latest?' <span class="cxr-vlatest">'+(stale?'Ultima nella copia':'Ultima')+'</span>':' · Storico')
  +(hasSavedNote(c.item.id,c.a.id)?' '+commentedFlag():'')+'</div><strong>'+e(c.a.label)+'</strong></div>'
  +(versions.length>1?'<div class="cxr-version-steps">'+step(-1,'‹ Versione precedente')+step(1,'Versione successiva ›')+'</div>':'')
  +'<div class="cxr-pick-track" role="group" aria-label="Scegli la versione, dalla più recente">'+opts+'</div></section>';
}

function current(){
 const [_,pid,cat,itemId]=parts();
 const menu=archive?.data?.interactive;
 const defaultItem=cat==='landing'&&validPreview(menu)&&iv.test(menu.item||'')?menu.item:undefined;
 const item=archive?.data.items.find(x=>x.id===(itemId||defaultItem));
 if(!item||archive.data.project!==pid)return {};
 const key=pid+'/'+item.id;
 const r8=item.latest===review8Version&&item.versions.find(v=>v.id===review8Version);
 const currentPrivate=item.versions.find(v=>v.id===item.latest&&v.privateReview);
 const single=sequentialProject(pid)&&['landing','post','reel'].includes(item.kind);
 const prior=selections.get(key);
 const initial={primary:item.latest,secondary:single?'':currentPrivate?currentPrivate.previous:r8?conceptVersion:'',size:item.kind==='landing'?'390':'',piece:currentPrivate?currentPrivate.startPiece||'':r8?r8.changes[0].part:''};
 // Ignore stale pairs, even before hashchange has completed.
 const s=single?{...(prior?.singleLatest===item.latest&&!prior.secondary?prior:initial),
  singleLatest:item.latest,secondary:'',pickingB:false,notePane:'a',phoneSecond:false}:prior||initial;
 const a=item.versions.find(v=>v.id===s.primary)||item.versions.find(v=>v.id===item.latest);
 if(single&&a.sizes){
  const preferred=preferredSizes.get(pid)||s.size;
  s.size=a.sizes[preferred]?preferred:a.sizes['390']?'390':Object.keys(a.sizes)[0]||'';
 }
 const b=single?undefined:item.versions.find(v=>v.id===s.secondary);
 const pieces=a.pieces||[];
 const piece=pieces.find(p=>p.id===s.piece)||pieces[0];
 return {pid,cat,item,key,s,a,b,pieces,piece,single};
}
function selectedPane(c){
 const second=!!c.b&&(phone.matches?c.s.phoneSecond:c.s.notePane==='b');
 const v=second?c.b:c.a, other=second?c.a:c.b;
 const matching=(v?.pieces||[]).find(p=>p.id===c.piece?.id);
 return {pane:second?'b':'a',v,other,part:matching?.id||''};
}
function anchor(){
 const c=current();if(!c.item||!c.a)throw new Error('Apri una schermata prima di lasciare una nota.');
 const t=selectedPane(c);
 const video=document.querySelector('[data-cxr-pane="'+t.pane+'"] video');
 return {project:c.pid,item:c.item.id,title:c.item.title,kind:c.item.kind,release:t.v.edition||archive.data.release,
 version:t.v.id,versionLabel:t.v.label,compare:t.other?.id||'',compareLabel:t.other?.label||'',part:t.part,
 size:c.s.size,second:video&&pe(video.currentTime)?Math.round(video.currentTime*10)/10:null,
 audioFolder:archive.audioFolder};
}
// Review markers consider saved notes, including an offline queue, never a draft.
function hasSavedNote(item,version='',part=null){
 const match=(i,v,t)=>i===item&&(!version||v===version)&&(part===null||String(t??'').trim()===part);
 return remoteNotes.some(n=>match(n.Materiale,n.Versione,n.Tavola))
  ||queue.some(n=>n.project===own&&match(n.item,n.version,n.part));
}
const commentedFlag=(label='Commentato')=>'<span class="cxr-commented-flag">'+e(label)+'</span>';
const img=(v)=>typeof v==='string'&&v.length<500000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v)?v:'';
function renderVersion(v,c,primary){
 if(!v)return '';
 const part=(v.pieces||[]).find(p=>p.id===c.piece?.id);
 const p=c.item.kind==='landing'?v.sizes?.[c.s.size]:part?.image||v.poster;
 const link=safe(v.source);
 const pane=primary?'a':'b', preview=landingInfo(c,v), live=!!preview, inline=landingFrame(c,v,pane);
 const motion=live&&wantsLandingMotion(c,v,pane), issue=live&&landingErrors.get(preview.id);
 const previewText=inline?'Usa immagine statica':issue&&motion&&online()?'Riprova animazione':motion&&online()?'Usa immagine statica':'Mostra animazione';
 const previewStatus=inline?'':!motion?'':!online()?'Anteprima statica: collegati per caricare le animazioni.':issue?'Animazione non disponibile. L’immagine resta visibile.':'Carico l’anteprima animata…';

 const video=(v.privateReview&&part?.video)||(v.video&&(!v.videoPart||v.videoPart===part?.id)?v.video:'');
 const noted=hasSavedNote(c.item.id,v.id,part?.id||'');
 return '<article class="card cxr-version'+(noted?' cxr-commented':'')+'" data-cxr-pane="'+(primary?'a':'b')+'" data-cxr-media-key="'+e(c.key+'|'+v.id)+'" '+(primary?'data-cxr-main':'')+'><div class="ch"><h3>'+(c.b?'<span class="cxr-pane-tag">'+(primary?'A':'B')+'</span> ':'')+e(v.label)+'</h3><span class="chip">'+e(v.id===c.item.latest?(stale?'Ultima nella copia':'Ultima registrata'):'Storico')+'</span>'+(noted?commentedFlag(part?'Tavola commentata':'Commentato'):'')+'</div>'
   +review8List(v,part)
   +(live?'<div class="cxr-landing-motion-tools">'+bt('open-landing','Apri anteprima nel browser ↗',take||!online()?'disabled':'')+bt('toggle-landing',previewText,(!online()&&!inline?'disabled ':'')+'aria-pressed="'+(!!inline)+'"')+(previewStatus?'<span class="sub" role="status">'+e(previewStatus)+'</span>':'')+'</div>':'')
   +(inline?animatedLanding(c,v,inline,preview):img(p)?'<button type="button" class="cxr-zoom" data-cxr="zoom" aria-label="Ingrandisci anteprima '+e(v.label)+'"><img class="cxr-media" src="'+p+'" alt="'+e(c.item.title+' · '+v.label)+'"></button>':'')
  +(v.id===qualityVersion&&c.item.kind==='reel'?'<p class="sub">Montaggio di revisione · storyboard nella scheda Tavola · senza audio</p>':'')
  +([review8Version,conceptVersion,blockerVersion].includes(v.id)&&c.item.kind==='reel'?'<p class="sub">Montaggio di revisione · foglio con i tempi nella scheda Tavola · senza audio</p>':'')
  +(video&&iv.test(video)?c.single&&c.item.kind==='reel'?reelBox(video):'<div class="cxr-video" data-cxr-video="'+e(video)+'">'+bt('play','Carica video','data-file="'+e(video)+'"')+bt('video-offline','Salva video offline','data-file="'+e(video)+'"')+'</div>':'')
  +(!img(p)&&!video&&!live?'<p class="sub">Non presente in questa versione o in questo formato.</p>':'')
  +(link?'<a href="'+e(link)+'" target="_blank" rel="noopener noreferrer">'+(preview?.numbered?'File su Drive ↗':live?'Cartella sorgente ↗':'Apri la fonte ↗')+'</a>':'')+'</article>';
}
function noteRows(c){
 const xs=[...remoteNotes.filter(n=>n.Materiale===c.item.id).map(n=>({id:n.ID,version:n.Versione,part:n.Tavola,txt:n.Testo,cloud:n.Audio_Drive})),
 ...queue.filter(n=>n.item===c.item.id&&!remoteNotes.some(r=>r.ID===n.id)).map(n=>({id:n.id,version:n.version,part:n.part,txt:n.text,local:n.audio,status:n.status}))];
 return xs.length?'<details class="card"><summary>'+xs.length+' note su questo contenuto</summary>'+xs.map(n=>'<section class="cxr-letter"><b>'+e(n.version+' '+n.part)+'</b><p>'+e(n.txt||'Nota vocale')+'</p><p class="sub">'+e(n.status==='sent'||!n.status?'Sincronizzata':'Sul dispositivo · da sincronizzare')+'</p>'+(n.cloud&&iv.test(n.cloud)?bt('listen','Ascolta','data-file="'+e(n.cloud)+'"'):n.local?bt('listen-local','Ascolta','data-id="'+e(n.id)+'"'):'')+'<div class="cxr-audio"></div></section>').join('')+'</details>':'';
}
const format=(n)=>n==='1440'?'Desktop 1440 px':n==='390'?'Telefono 390 px':n==='320'?'Compatto 320 px':n;
function picker(c){
 const compare=!!c.s.pickingB;
 const disabled=pending&&!rec?' disabled':'';
 const reversed=c.item.versions.slice().reverse();
 const newer=reversed.find(v=>v.id===c.item.latest);
 const alternatives=reversed.filter(v=>v!==newer);

 const opts=[newer,...alternatives].map(v=>{
  const isA=v.id===c.a.id,isB=v.id===c.b?.id;
  const active=compare?isB:isA;
  const m=versionMeta(v);
  return '<button type="button" class="cxr-vbtn" data-cxr="pick-version" data-version="'+e(v.id)+'" aria-pressed="'+(active?'true':'false')+'"'+disabled+(compare&&isA?' disabled':'')+'>'
   +'<span class="cxr-vname">'+e(v.label)+'</span>'
   +'<small>'+e(m.date)+'</small><small>'+e(m.model)+'</small>'
   +(v.id===c.item.latest?'<span class="cxr-vlatest cxr-vlatest-small" aria-label="'+(stale?'Ultima nella copia':'Ultima registrata')+'">Ultima</span>':'')
   +(hasSavedNote(c.item.id,v.id)?commentedFlag():'')
   +(isB&&!compare?'<span class="cxr-vlatest cxr-vlatest-small">B</span>':'')+'</button>';
 }).join('');
 if(c.single)return singlePicker(c,opts,disabled);
 const compareBtn=c.item.versions.length>1?bt('pick-compare',compare?'Annulla':c.b?'Cambia confronto':'Confronta',disabled):'';
 return '<section class="cxr-versions" aria-label="Versioni disponibili"><div class="cxr-version-bar"><div><h3>'+ (compare?'Scegli un confronto':'Versioni · '+c.item.versions.length)+'</h3>'
  +'</div><div class="cxr-tools">'+compareBtn+(c.b?bt('remove-compare','Rimuovi confronto',disabled):'')+'</div></div>'
  +'<div class="cxr-pick-track" role="group" aria-label="'+(compare?'Seleziona la seconda versione':'Scegli la versione')+'">'+opts+'</div>'+(c.item.versions.some(v=>!versionMeta(v).timeKnown)?'<p class="sub cxr-time-note">Per le versioni storiche l’ora può non essere disponibile.</p>':'')+'</section>';
}
const mic='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 10.5v1a7 7 0 0 0 14 0v-1M12 18.5V22m-3 0h6"/></svg>';
const stopIcon='<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
const voiceLabel=()=>rec?'Ferma e salva il vocale':take?'Salvo il vocale…':'Commento vocale';
const counter=n=>[Math.floor(n/60),n%60].map(k=>String(k).padStart(2,'0')).join(':');
const elapsed=()=>Math.min(VOICE_CAP_SECONDS,Math.floor(take?Math.max(0,performance.now()-take.started)/1000:0));
function voiceDock(c,target){
 const n=queue.filter(q=>q.status!=='sent').length;
 const active=!!take&&onTakeCard();
 const context=[c.b?target.pane.toUpperCase():'',target.v.label,target.part?'tavola '+target.part:''].filter(Boolean).join(' · ');
 const dockTitle=active?'In vista: '+c.item.id+' · '+context+' · Vocale legato a '+take.anchor.item+' · '+take.anchor.versionLabel:context;
 const dockMsg=active?(rec?'In registrazione':'Salvataggio…'):(msg||(n?n+' in coda'+(!navigator.onLine?' · Offline':''):!navigator.onLine?'Offline':''));
 return '<div class="cxr-review-dock'+(active?' cxr-is-recording':'')+'" role="group" aria-label="'+(active?'Commento vocale continuo, la versione iniziale resta il riferimento':'Commenti alla versione visibile')+'">'
 +'<div class="cxr-dock-meta"><span data-cxr-dock-target title="'+e(dockTitle)+'">'+e(dockTitle)+'</span>'
 +'<span class="cxr-dock-status" role="status">'+e(dockMsg)+'</span>'
 +(active?'<span class="cxr-record-time" title="Salvataggio automatico dopo '+(VOICE_CAP_SECONDS/60)+' minuti"><span data-cxr-clock>'+counter(elapsed())+'</span> / '+counter(VOICE_CAP_SECONDS)+'</span>':'')+'</div>'
 +'<div class="cxr-review-actions"><button type="button" class="cxr-record" data-cxr="'+(active?'stop':'record')+'"'+(active&&!rec?' disabled':'')+'>'+(active?stopIcon:mic)+'<span>'+(active?voiceLabel():'Commento vocale')+'</span></button>'
 +bt('jump','Scrivi',active?'disabled':'')+'</div></div>';
}
function clockTick(){
 const el=document.querySelector('[data-cxr-clock]');
 if(el&&take&&onTakeCard()){const t=counter(elapsed());if(el.textContent!==t)el.textContent=t;}
}

function reviewPages(c){
 return c.single&&['landing','post'].includes(c.item.kind)?archive.data.items.filter(i=>i.kind===c.item.kind):[];
}
let pagerFocus='';
function landingPager(c){
 const pages=reviewPages(c), i=pages.indexOf(c.item);
 if(i<0)return '';
 const post=c.item.kind==='post', title=post?'Post':'Schermata', locked=post&&take;
 const step=(p,d)=>{
  const label=title+(d<0?' precedente':' successiv'+(post?'o':'a'));
  return bt('landing-step',d<0?'‹ '+title:title+' ›','data-step="'+d+'" data-item="'+e(p?.id||'')+'" aria-label="'+e(label+(p?' · '+p.title:''))+'"'+(!p||locked?' disabled':''));
 };
 return '<nav class="cxr-landing-pager" aria-label="'+(post?'Post':'Schermate della landing')+'">'+step(pages[i-1],-1)+
  '<span aria-live="polite">'+(i+1)+' di '+pages.length+'</span>'+step(pages[i+1],1)+'</nav>'+
  (locked?'<span class="sub">Ferma il vocale per cambiare post.</span>':'');
}
function landingStep(c,id){
 const pages=reviewPages(c), i=pages.indexOf(c.item), j=pages.findIndex(p=>p.id===id);
 if(i<0||j<0||Math.abs(j-i)!==1||(take&&c.item.kind!=='landing'))return;
 pagerFocus=String(j-i);
 location.hash=url(c.pid,c.cat,id);
}
function fitLanding(){
 const stage=document.querySelector('.cxr-landing-stage');
 if(!stage)return;
 const frame=stage.firstElementChild;
 const scale=Math.min(1,stage.clientWidth/frame.offsetWidth,window.innerHeight*.72/frame.offsetHeight);
 stage.style.height=Math.ceil(frame.offsetHeight*scale)+'px';
 frame.style.transform='scale('+scale+') translateX(-50%)';
}
function positionReview(){
 const track=document.querySelector('.cxr-single .cxr-pick-track');
 if(!track)return;
 const active=track.querySelector('[aria-pressed="true"]');
 if(active){
  const t=track.getBoundingClientRect(), a=active.getBoundingClientRect();
  if(a.left<t.left||a.right>t.right)track.scrollLeft+=(a.left+a.right-t.left-t.right)/2;
 }
 fitLanding();
 if(pagerFocus){
  const target=document.querySelector('.cxr-landing-pager [data-step="'+pagerFocus+'"]:enabled')||document.querySelector('.cxr-landing-pager button:enabled');
  pagerFocus='';
  target?.focus({preventScroll:true});
 }
}
window.addEventListener('resize',positionReview);
function animatedLanding(c,v,inline,preview){
 const frame='<iframe class="cxr-landing-frame" title="Anteprima animata · '+e(c.item.title)+' · '+e(v.label)+'" src="'+e(inline)+'" sandbox="allow-scripts" referrerpolicy="no-referrer" credentialless></iframe>';
 if(!preview.numbered)return frame;
 return '<div class="cxr-landing-stage" data-size="'+e(c.s.size)+'">'+frame+'</div>';
}
function prototypeInfo(){
 const info=archive?.data?.interactive;
 if(!validPreview(info)||!iv.test(info.item||'')||current().cat!=='landing'||current().item?.id!==info.item||!online()||stale||take||pending)return null;
 return info;
}
async function showPrototype(trigger){
 const info=prototypeInfo(), key=current().key;
 if(!info||!key||document.querySelector('[data-prototype-dialog][open]'))return;
 const dialog=document.createElement('dialog');
 dialog.dataset.prototypeDialog='';
 dialog.setAttribute('aria-label','Prototipo privato');
 dialog.style.cssText='border-radius:0;max-width:100vw;width:100vw;height:100dvh;max-height:100dvh;padding:0;border:0;margin:auto;background:white;color:#1a1b29';
 const close=document.createElement('button');
 close.type='button';close.className='btn';close.textContent='Chiudi prova';
 close.style.cssText='margin:5px 12px;min-height:44px';
 const status=document.createElement('p');
 status.setAttribute('role','status');status.textContent='Apro la copia privata…';
 status.style.padding='12px';
 dialog.append(close,status);
 const exit=()=>dialog.close();
 const onExit=event=>{
  const child=dialog.querySelector('iframe');
  if(dialog.open&&child&&event.source===child.contentWindow&&event.origin==='null'&&event.data==='close-private-prototype')exit();
 };
 window.addEventListener('message',onExit);
 close.addEventListener('click',exit);
 window.addEventListener('hashchange',exit);
 window.addEventListener('offline',exit);
 dialog.addEventListener('close',()=>{
  window.removeEventListener('message',onExit);
  window.removeEventListener('hashchange',exit);
  window.removeEventListener('offline',exit);
  dialog.remove();
  if(trigger.isConnected)trigger.focus({preventScroll:true});else document.querySelector('[data-cxr=open-prototype]')?.focus({preventScroll:true});
 },{once:true});
 document.body.append(dialog);dialog.showModal();
 try{
  const bytes=await landingBytes(info);
  if(!dialog.open)return;
  if(prototypeInfo()!==info||current().key!==key){exit();return;}
  const frame=document.createElement('iframe');
  frame.title='Prototipo privato';
  frame.setAttribute('sandbox','allow-scripts');
  frame.setAttribute('credentialless','');
  frame.setAttribute('allow','camera \'none\'; microphone \'none\'; geolocation \'none\'; clipboard-read \'none\'; clipboard-write \'none\'');
  frame.referrerPolicy='no-referrer';
  frame.style.cssText='display:block;width:100%;height:calc(100% - 58px);border:0';
  const policy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'; worker-src 'none'";
  const html=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  // Escape is handled by the focused document. Leave nested dialogs to the prototype.
  const escapeScript=`<script>addEventListener('keydown',e=>{
   if(e.isTrusted&&e.key==='Escape'&&!e.defaultPrevented&&!document.querySelector('dialog[open]')){
    e.preventDefault();
    parent.postMessage('close-private-prototype',${JSON.stringify(location.origin)});
   }
  });</script>`;
  frame.srcdoc='<!doctype html><meta http-equiv="Content-Security-Policy" content="'+policy+'">' +escapeScript+html.replace(/^\s*<!doctype html>/i,'');
  status.replaceWith(frame);
 }catch{status.textContent='Copia non verificata. Chiudi la prova per tornare al confronto.';}
}

let lastPrototype='';
function enterPrototype(){
 const info=prototypeInfo();
 if(!info||checking)return;
 const key=current().key+'|'+info.sha;
 const trigger=document.querySelector('[data-cxr=open-prototype]');
 if(!trigger||key===lastPrototype)return;
 lastPrototype=key;
 showPrototype(trigger).catch(()=>{lastPrototype='';});
}
function detailView(c,controls,info){
 const sizes=c.item.kind==='landing'?[...new Set(c.item.versions.flatMap(v=>Object.keys(v.sizes||{})))].sort((a,b)=>a-b):[];
 const choose=(key,title,opts)=>'<label><span class="cxr-filter-name">'+title+'</span><select data-cxr-select="'+key+'" aria-label="'+title+'"'+(take?' disabled':'')+'>'+opts+'</select></label>';
 const target=selectedPane(c);
 const qkey=[c.key,target.v.id,target.other?.id,target.part,c.s.size].join('|');
 const second=!!c.s.phoneSecond;
 const standalone=validPreview(archive.data.interactive)&&archive.data.interactive.item===c.item.id;
 const backHref=standalone?url(''):url(c.pid,c.cat,c.item.kind==='reel'?'reel':'');
 const routeLabel=standalone?'Revisioni':c.item.kind==='landing'?'Landing':c.item.kind==='reel'?'Reel':c.item.kind==='post'?'Post':'Revisione';
 return '<div class="cxr cxr-focus'+(c.single&&c.item.kind==='landing'?' cxr-landing-focus':'')+'">'
  +'<header class="cxr-focus-head"><a class="cxr-back" href="'+backHref+'" aria-label="Torna all’elenco '+routeLabel+'"'+(take?' aria-disabled="true" title="Ferma la registrazione prima di uscire"':'')+'>‹ '+routeLabel+'</a><h1>'+e(c.item.title)+'</h1>'
  +'<details class="cxr-review-tools" data-cxr-tools="'+e(c.key)+'" '+(openReviewTools.has(c.key)?'open':'')+'><summary'+(take?' aria-disabled="true"':'')+'>Opzioni</summary><div class="cxr-tools-panel">'+controls+info+'</div></details></header>'
  +(prototypeInfo()?bt('open-prototype','Apri app a schermo intero'):'')
  +landingPager(c)
  +picker(c)
  +'<div class="cxr-tools cxr-focus-filters">'
  +(sizes.length?choose('size','Dimensione',sizes.map(z=>'<option '+(z===c.s.size?'selected ':'')+'value="'+e(z)+'">'+e(format(z))+'</option>').join('')):'')
  +(c.pieces.length?choose('piece','Tavola',c.pieces.map(z=>'<option '+(z.id===c.piece?.id?'selected ':'')+'value="'+e(z.id)+'">'+e((z.label||z.id)+(c.a.id===review8Version&&c.a.changes.some(x=>x.part===z.id)?' · Modificata':'')+(hasSavedNote(c.item.id,c.a.id,z.id)?' · Commentata':''))+'</option>').join('')):'')
  +(c.b?bt('flip',second?'Mostra versione scelta':'Mostra confronto'):'')
  +(c.b&&!take?bt('pane-note',target.pane==='a'?'Commenta B':'Commenta A','data-pane="'+(target.pane==='a'?'b':'a')+'"'):'')
  +'</div>'
  +'<div class="cxr-compare '+(c.b?'two':'')+(second?' cxr-second':'')+'">'+renderVersion(c.a,c,true)+renderVersion(c.b,c,false)+'</div>'
  +voiceDock(c,target)
  +'<details class="card cxr-written" id="cxr-feedback"><summary>Commento scritto</summary><p class="sub">Legato a '+e(c.item.id+' · '+target.v.label+(target.other?' ↔ '+target.other.label:'')+(target.part?' · '+target.part:'')+(c.s.size?' · '+format(c.s.size):''))+'</p>'
  +'<label for="cxr-text">Cosa tenere o cambiare?</label><textarea id="cxr-text" rows="3" maxlength="8000" data-draft="'+e(qkey)+'">'+e(drafts.get(qkey)||'')+'</textarea><div class="cxr-tools">'
  +bt('text','Salva nota',take?'disabled':'')+'</div><p class="sub">La nota si salva sul dispositivo. Quando Cortex è aperto e connesso, la invia.</p></details>'+noteRows(c)+'</div>';
}

function view(){
 if(!reviewing())return '';
 if(isWorkspaceReview())return '';
 const [_,pid,kind,xid]=parts(), cat=kind||'landing', c=current();
 const waiting=queue.filter(n=>n.status!=='sent').length;
 const head='<div class="cxr-top"><a href="'+url('')+'">Tutti i progetti</a><a href="'+(pid?'#p-'+e(pid)+'/materiali':'#oggi')+'">'+(pid?'Materiali e approvazioni':'Oggi')+'</a></div><h1>Revisione</h1>';
 const info='<div class="cxr-status" role="status">'+(msg?'<p>'+e(msg)+'</p>':'')+(busy?'<p>'+e(busy)+'</p>':'')+(waiting?'<p>'+waiting+(waiting===1?' nota conservata':' note conservate')+' su questo dispositivo, da inviare.</p>':'')+'</div>';
 if(!pid)return '<div class="cxr">'+head+info+catalogView()+'</div>';
 if(!archive)return '<div class="cxr">'+head+info+(checking?'<p>Controllo l’indice…</p>':'')+bt('refresh','Riprova')+'</div>';
 const cats='<nav class="cxr-tools" aria-label="Tipo di materiale">'+views.map(([k,label])=>'<a class="btn" '+(cat===k?'aria-current="page"':'')+' href="'+url(pid,k)+'">'+label+'</a>').join('')+'</nav>';
 const selected=cat==='social'&&xid==='reel'?'reel':cat==='social'?'post':cat==='other'?'other':'landing';
 const packing=offlineRuns.get(pid), packingHere=packing?.release===archive.data.release;
 const hasReels=archive.data.items.some(i=>i.kind==='reel'&&i.versions.some(v=>v.video));
 const packStatus=packingHere?'<p class="sub" role="status">'+e(packing.line)+'</p>':'';
 const controls='<div class="card cxr-meta"><div><b>'+e(archive.data.name)+' · '+e(archive.privateId?archive.data.privateCaption:archive.review8Id?review8Caption:archive.conceptId?conceptCaption:archive.blockerId?blockerCaption:archive.framingId?framingCaption:archive.muzzleId?muzzleCaption:archive.qualityId?qualityCaption:archive.data.release)+'</b><p class="sub">'+e(stale?'Copia salvata; non posso verificare se è l’ultima.':checking?'Controllo in corso.':'Indice verificato '+human(new Date(archive.checked).toISOString()))+'</p></div><div class="cxr-tools">'+bt('refresh','Controlla aggiornamenti')+(archive.offline?bt('clear','Rimuovi copia offline',packing?.running?'disabled':''):'')+bt('offline-all',packing?.running?'Download in corso…':hasReels?'Salva tutto per offline':'Salva per offline',packing?.running||!online()?'disabled':'')+(waiting?bt('sync','Sincronizza note'):'')+(!X.S.mcp&&navigator.onLine?bt('connect','Entra con Google'):'')+'</div>'+packStatus+'</div>';
 if(c.item)return detailView(c,controls,info);
 const formatNav=cat==='social'?'<nav class="cxr-tools" aria-label="Instagram"><a href="'+url(pid,cat)+'" class="btn" '+(selected==='post'?'aria-current="page"':'')+'>Post e caroselli</a><a href="'+url(pid,cat,'reel')+'" class="btn" '+(selected==='reel'?'aria-current="page"':'')+'>Reel</a></nav>':'';
 const list=archive.data.items.filter(i=>i.kind===selected).map(i=>{
  const v=i.versions.find(v=>v.id===i.latest);
  const oldThumb=i.kind==='landing'&&['r64-landing-type',qualityVersion,muzzleVersion,framingVersion].includes(v?.id);
  const thumbV=oldThumb?i.versions.slice().reverse().find(x=>x.sizes?.['390']||x.sizes?.['1440']||x.sizes?.['320']):v;
  const thumb=i.kind==='landing'?img(thumbV?.sizes?.['390']||thumbV?.sizes?.['1440']||thumbV?.sizes?.['320']):img((v?.id===review8Version?v.pieces.find(p=>p.id===v.changes[0].part)?.image:v?.pieces?.[0]?.image)||v?.poster);
  const noted=hasSavedNote(i.id,i.latest), historic=!noted&&hasSavedNote(i.id);
  const latestHint=['r64-landing-type',qualityVersion,muzzleVersion,framingVersion,blockerVersion,conceptVersion,review8Version].includes(i.latest)&&!noted?'<span class="sub">'+(notesRead.at?'○ Ultima versione da commentare':'Stato da verificare')+'</span>':'';
  return '<a class="card cxr-tile'+(noted?' cxr-commented':historic?' cxr-commented-history':'')+'" href="'+url(pid,cat,i.id)+'">'
   +(thumb?'<div class="cxr-tile-image"><img loading="lazy" decoding="async" src="'+thumb+'" alt=""></div>':'')
   +'<div class="cxr-tile-label">'+(i.latest===review8Version?'<span class="chip" data-r8-badge>Modificato · R8</span>':'')+'<b>'+e(i.title)+'</b><span class="sub">'+i.versions.length+' versioni · '+e(v?.label||i.latest)+'</span>'+(noted?commentedFlag():historic?commentedFlag('Commentato nello storico'):'')+latestHint+(oldThumb&&thumb?'<span class="sub">Miniatura della versione precedente</span>':'')+'<span class="cxr-open">'+(sequentialProject(pid)?'Apri ultima versione':'Apri storico')+' ›</span></div></a>';
 }).join('');
 return '<div class="cxr">'+head+controls+info+deliveryLink(index.find(r=>r.Progetto===pid))+cats+formatNav+'<div class="cxr-grid cxr-gallery">'+(list||'<p class="sub">Nessun contenuto di questo tipo nell’indice.</p>')+'</div></div>';
}
let rendering=false;
function rerender(whileTaking=false){
 if(!reviewing()||rendering)return;
 if(take&&onTakeCard()&&!whileTaking){clockTick();return;}
 rendering=true;
 try{
  if(!take||whileTaking||!onTakeCard()){
   const key=current().key, oldTrack=document.querySelector('.cxr-pick-track');
   const oldTools=document.querySelector('[data-cxr-tools]');
   if(oldTools){if(oldTools.open)openReviewTools.add(oldTools.dataset.cxrTools);else openReviewTools.delete(oldTools.dataset.cxrTools);}
   const written=document.querySelector('#cxr-feedback[open] [data-draft]')?.dataset.draft;

   if(oldTrack&&oldTrack.dataset.cxrKey)versionScroll.set(oldTrack.dataset.cxrKey,oldTrack.scrollLeft);
   const live=new Map(), kept=new Set();
   for(const v of document.querySelectorAll('[data-cxr-media-key] video')){
    const root=v.closest('[data-cxr-media-key]'), holder=v.closest('[data-cxr-video]');
    if(root&&holder&&!holder.hasAttribute('data-cxr-reel'))live.set(root.dataset.cxrMediaKey+'|'+holder.dataset.cxrVideo,v);
   }
   X.render();
   const track=document.querySelector('.cxr-pick-track');
   if(written&&document.querySelector('#cxr-feedback [data-draft]')?.dataset.draft===written)document.getElementById('cxr-feedback').open=true;
   if(track&&key){track.dataset.cxrKey=key;track.scrollLeft=versionScroll.get(key)||0;}
   for(const root of document.querySelectorAll('[data-cxr-media-key]')){
    const holder=root.querySelector('[data-cxr-video]');
    const v=holder&&live.get(root.dataset.cxrMediaKey+'|'+holder.dataset.cxrVideo);
    if(v){holder.append(v);kept.add(v.src);}
   }
   for(const v of live.values())if(!kept.has(v.src))v.pause();
   for(const x of mediaURLs)if(!kept.has(x))URL.revokeObjectURL(x);
   mediaURLs=mediaURLs.filter(x=>kept.has(x));
  }
 }finally{rendering=false;}
}
async function add(target,text,blob,key){
 if(!text.trim()&&!blob)throw new Error('Scrivi o registra un commento prima di salvare.');
 const n={...target,id:'CXR-'+crypto.randomUUID(),date:new Date().toISOString(),text:text.trim(),audio:blob||null,status:'waiting'};
 await save('notes',n.id,n);
 if(key)drafts.delete(key);const f=document.querySelector('#cxr-text');if(f&&f.dataset.draft===key)f.value='';
 queue=(await all('notes')).filter(x=>x.project===own);msg=blob?'Vocale salvato sul dispositivo.':'Nota salvata sul dispositivo.';rerender();
 if(online())sync().catch(()=>{});
}
function b64(b){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=()=>no(r.error);r.readAsDataURL(b);});}
async function readNotes(){
 if(!online())return;
 const project=own;const rows=await X.readTab('REVISIONI_NOTE',true);
 if(own!==project)return;
 remoteNotes=rows.filter(n=>n.Progetto===project);notesRead.at=Date.now();rerender();
}
async function syncInner(){
 if(!online()||syncBusy)return;
 syncBusy=true;try{
 const notes=(await all('notes')).filter(n=>n.status!=='sent');
 if(!notes.length)return;
 const existing=new Set((await X.readTab('REVISIONI_NOTE',true)).map(n=>n.ID));
 for(const n of notes){
  if(!existing.has(n.id)){
   if(n.audio&&!n.cloud){
    if(!iv.test(n.audioFolder))throw new Error('La cartella privata dei vocali non risulta configurata.');
    if(!n.driveId){const a=await X.call('Google Drive','generate_id',{}, {cache:false});n.driveId=a.ids?.[0];if(!iv.test(n.driveId))throw new Error('Impossibile riservare un riferimento per il vocale.');await save('notes',n.id,n);}
    const type=n.audio.type.split(';')[0]||'audio/webm';
    let file;
    try{file=await X.call('Google Drive','create_file',{fileId:n.driveId,title:n.id+'.'+(type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm'),parentId:n.audioFolder,contentMimeType:type,base64Content:await b64(n.audio),disableConversionToGoogleType:true},{cache:false});}
    catch(err){if(err.status!==409)throw err;file=await X.call('Google Drive','get_meta',{fileId:n.driveId},{cache:false});if(file.parentId!==n.audioFolder)throw new Error('Riferimento vocale non verificato.');}
    n.cloud=file.id;if(!iv.test(n.cloud))throw new Error('Il vocale non è ancora confermato.');await save('notes',n.id,n);
   }
   const row=[n.id,n.project,n.item,n.title,n.kind,n.release,n.version,n.compare,n.part,n.size,n.second??'',n.date,n.text,n.cloud||'',n.audio?'vocale':'testo','NUOVA'];
   if((['LL','HAB','MUSIC'].includes(n.project)||n.kind==='r6')&&n.references)row.push(JSON.stringify(n.references));
   await X.call('Google Sheets','append_raw',{spreadsheetId:X.SHEET,range:'REVISIONI_NOTE!A:'+(row.length===17?'Q':'P'),values:[row]},{cache:false});
   existing.add(n.id);
  }
  await save('notes',n.id,{...n,status:'sent',audio:null});
 }
 msg='Note sincronizzate.';if(!isWorkspaceReview())await readNotes();
 }catch(err){msg='Le note restano sul dispositivo: sincronizzazione non conclusa. Riprova dopo l’accesso a Google.';}
 finally{syncBusy=false;queue=(await all('notes')).filter(n=>n.project===own);if(isWorkspaceReview())window.dispatchEvent(new Event((isHabitApp()||isMusicReview())?'cortex:habit-notes':'cortex:lean-notes'));else rerender();}
}
async function sync(){return navigator.locks?navigator.locks.request('cortex-review-sync',{ifAvailable:true},lock=>lock?syncInner():null):syncInner();}
async function record(){
 if(pending||rec||take)return;
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw new Error('Il microfono non è disponibile qui. Puoi usare la nota di testo.');
 const target=Object.freeze(anchor());
 msg='';
 const dockStatus=document.querySelector('.cxr-dock-status');if(dockStatus)dockStatus.textContent='Apro il microfono…';
 pending=true;let stream;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(!reviewing()||current().pid!==target.project||current().item?.id!==target.item){stream.getTracks().forEach(t=>t.stop());return;}
  const format=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(x=>MediaRecorder.isTypeSupported?.(x));
  let m;
  try{m=new MediaRecorder(stream,{...(format?{mimeType:format}:{}),audioBitsPerSecond:VOICE_BITS_PER_SECOND});}
  catch{m=new MediaRecorder(stream);}
  const chunks=[];
  let failed=false, bytes=0, stopReason='';
  const stopAt=reason=>{if(rec===m&&m.state==='recording'){stopReason=reason;m.stop();}};
  m.ondataavailable=ev=>{
   if(ev.data.size){chunks.push(ev.data);bytes+=ev.data.size;}
   if(bytes>=VOICE_STOP_BYTES)stopAt('size');
   else if(take&&elapsed()>=VOICE_CAP_SECONDS)stopAt('time');
  };
  m.onerror=()=>{failed=true;msg='Il microfono ha interrotto la registrazione. Il testo, se presente, resta in bozza.';};
  let timer=0, clock=0;
  m.onstop=async()=>{
   clearTimeout(timer);clearInterval(clock);stream.getTracks().forEach(t=>t.stop());
   rec=null;pending=true;
   try{
    rerender(true);
    const blob=new Blob(chunks,{type:m.mimeType||'audio/webm'});
    if(failed||!blob.size||blob.size>cap)throw new Error('Vocale non salvato: nessun audio valido. La bozza di testo resta disponibile.');
    await add(target,'',blob);
    if(own===target.project&&stopReason)msg=stopReason==='size'
     ?'Vocale salvato sul dispositivo. Ho raggiunto il limite di dimensione.'
     :'Vocale salvato sul dispositivo. Ho raggiunto il limite di 10 minuti.';
   }catch(err){msg=String(err.message||err);}
   finally{take=null;pending=false;rerender(true);}
  };
  m.start(1000);
  rec=m;take={anchor:target,started:performance.now()};
  pending=false;
  timer=setTimeout(()=>stopAt('time'),VOICE_CAP_SECONDS*1000);
  clock=setInterval(clockTick,250);
  rerender(true);
 }catch(err){
  if(stream)stream.getTracks().forEach(t=>t.stop());
  rec=null;take=null;
  throw new Error(err.name==='NotAllowedError'?'Microfono non autorizzato. Consentilo oppure usa Scrivi.':String(err.message||err));
 }finally{pending=false;}
}

// Only the displayed reel owns a player. No playback request or persistent
// write is made when opening it. The normal offline button remains opt-in.
let openReel=null;
const reelLoads=new Map();
function releaseReel(r){
 if(!r)return;
 if(r.player){
  r.player.onerror=r.player.onloadedmetadata=null;
  r.player.pause();r.player.remove();r.player.removeAttribute('src');r.player.load();
 }
 if(r.url)URL.revokeObjectURL(r.url);
 r.player=null;r.url='';r.blob=null;
}
function reelBox(file){
 return '<div class="cxr-video" data-cxr-reel data-cxr-video="'+e(file)+'"><span role="status" class="sub">Caricamento video…</span>'
  +bt('retry-reel','Riprova','hidden')+bt('video-offline','Salva video offline','hidden data-file="'+e(file)+'"')+'</div>';
}
function paintReel(r){
 if(openReel!==r||!r.box.isConnected)return;
 const box=r.box,ready=r.phase==='ready';
 const status=box.querySelector('[role=status]');
 status.textContent=ready?'':r.phase==='error'?(online()?'Video non disponibile. Controlla la connessione o l’accesso.':'Video non disponibile offline.'):'Caricamento video…';
 status.hidden=ready;
 box.querySelector('[data-cxr=retry-reel]').hidden=r.phase!=='error';
 box.querySelector('[data-cxr=video-offline]').hidden=!ready;
 if(r.player){
  r.player.hidden=!ready;
  if(r.player.parentNode!==box)box.prepend(r.player);
 }
 const poster=box.closest('[data-cxr-main]')?.querySelector('.cxr-zoom');
 if(poster){
  poster.hidden=ready&&r.cover;
  if(poster.parentNode===box.parentNode&&poster.previousElementSibling!==box)poster.before(box);
 }
}
async function prepareReel(r,refresh){
 const fail=()=>{
  if(openReel!==r)return;
  releaseReel(r);r.phase='error';paintReel(r);
 };
 try{
  const key=r.project+':'+r.file;
  let load=reelLoads.get(key);
  if(!load){
   load=media(r.file,false,r.project,refresh);
   reelLoads.set(key,load);
  }
  let blob;
  try{blob=await load;}finally{if(reelLoads.get(key)===load)reelLoads.delete(key);}
  if(openReel!==r||!r.box.isConnected)return;
  const player=document.createElement('video');
  player.controls=true;player.playsInline=true;player.autoplay=false;player.preload='auto';
  player.setAttribute('aria-label',r.title);
  r.blob=blob;r.url=URL.createObjectURL(blob);r.player=player;
  player.onloadedmetadata=()=>{
   if(openReel!==r||r.player!==player)return;
   r.phase='ready';paintReel(r);
  };
  player.onerror=fail;
  player.src=r.url;
  paintReel(r);
 }catch{fail();}
}
function showReel(retry=false){
 const box=document.querySelector('.cxr-focus [data-cxr-main] [data-cxr-reel]');
 const c=box&&reviewing()?current():null;
 const file=box?.dataset.cxrVideo;
 const key=c?.single&&c.item.kind==='reel'&&iv.test(file||'')?c.key+'|'+c.a.id+'|'+file:'';
 if(key&&openReel?.key===key&&!retry){
  openReel.box=box;paintReel(openReel);return;
 }
 releaseReel(openReel);openReel=null;
 if(!key||document.hidden||(checking&&online()))return;
 const r={key,box,file,project:c.pid,phase:'loading',title:c.item.title+' · '+c.a.label,cover:!c.piece||/^video(?:-|$)/.test(c.piece.id)};
 openReel=r;paintReel(r);prepareReel(r,retry&&online());
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)showReel();});

async function media(id,store=false,project=own,refresh=false){
 const key=project+':'+id;
 let b=store&&openReel?.project===project&&openReel.file===id?openReel.blob:null;
 if(!b&&!refresh)b=await get('media',key);
 if(!b){if(!online())throw new Error('File non salvato offline. Aprilo con internet e salvalo prima.'); b=await X.call('Google Drive','get_media',{fileId:id},{cache:false});}
 if(!(b instanceof Blob)||!b.size)throw new Error('File non disponibile.');
 if(store){if(b.size>cap)throw new Error('File troppo grande da conservare offline.');await save('media',key,b);}
 return b;
}
async function saveOfflineAll(){
 if(!archive||!online()||offlineRuns.get(own)?.running)return;
 const data=archive, project=own, release=data.data.release;
 const byId=new Map();
 for(const i of data.data.items)if(i.kind==='reel')for(const v of i.versions){
  if(v.video&&!byId.has(v.video))byId.set(v.video,i.title+' · '+v.label);
  if(v.privateReview)for(const p of v.pieces)if(p.video&&!byId.has(p.video))byId.set(p.video,i.title+' · '+p.label);
 }
 const total=byId.size;
 const run={release,running:true,line:'Preparo la copia offline…'};
 offlineRuns.set(project,run);
 const report=line=>{run.line=line;if(own===project&&archive?.data.release===release)rerender();};
 try{
  report('Preparo la copia offline…');
  const cached=await get('archives',project);
  if(own!==project||archive?.data.release!==release||!online())throw new Error('Il catalogo è cambiato o la connessione si è interrotta. Riprova.');
  if(!cached||cached.data.release!==release)await save('archives',project,{...data,offline:true});
  if(own===project&&archive?.data.release===release)archive.offline=true;
  const persisted=await navigator.storage?.persist?.().catch(()=>false);
  let done=0;const failures=[];const pending=[];
  for(const [id,label] of byId){
   try{
    if(!iv.test(id))throw new Error('Riferimento video non valido');
    const blob=await get('media',project+':'+id);
    if(blob instanceof Blob&&blob.size>0)done++;else pending.push([id,label]);
   }catch(err){failures.push([label,err.message||'Verifica offline non riuscita']);}
  }
  for(const [id,label] of pending){
   if(!online())break;
   report('Scarico i reel: '+done+' di '+total+' video salvati · consigliato Wi-Fi.');
   try{await media(id,true,project);done++;}
   catch(err){
    failures.push([label,err.name==='QuotaExceededError'?'spazio insufficiente':err.message||'download non riuscito']);
    if(err.name==='QuotaExceededError')break;
   }
  }
  if(done===total)report(total?'Catalogo e '+total+' di '+total+' video salvati offline.'+(persisted?'':' Il browser può liberare lo spazio in caso di necessità.'):'Catalogo salvato offline.');
  else report('Catalogo salvato. '+done+' di '+total+' video pronti offline. Riprova per i mancanti.'+
   (failures.length?' Primo problema: '+failures[0].join(' · ').slice(0,200)+'.':''));
 }catch(err){report('Copia offline non completata. '+(err.name==='QuotaExceededError'?'Spazio insufficiente sul dispositivo.':String(err.message||err).slice(0,140))+' I download precedenti non sono stati rimossi.');}
 finally{run.running=false;if(own===project&&archive?.data.release===release)rerender();}
}
document.addEventListener('input',ev=>{const f=ev.target;if(f.id==='cxr-text')drafts.set(f.dataset.draft,f.value);});
document.addEventListener('change',ev=>{
 const k=ev.target.dataset.cxrSelect;const c=current();if(!k||!c.key)return;
 if(take||pending){ev.target.value=c.s[k];return;}
 if(c.single&&c.item.kind==='landing'&&k==='size')preferredSizes.set(c.pid,ev.target.value);
 const s={...c.s,[k]:ev.target.value};if(k==='primary'){if(s.primary===s.secondary)s.secondary='';s.piece='';}selections.set(c.key,s);rerender();
});
document.addEventListener('click',ev=>{
 if(take&&onTakeCard()&&ev.target.closest?.('.cxr-focus .cxr-back,.cxr-focus .cxr-review-tools > summary,.cxr-focus .cxr-version a')){
  ev.preventDefault();ev.stopPropagation();
 }
},true);
async function landingBytes(info){
 if(!online())throw Error('Per aprire la landing privata, accedi a Google con internet.');
 if(info.numbered){
  const meta=await X.call('Google Drive','get_review_html_info',{fileId:info.id},{cache:false});
  if(meta.mimeType!=='text/html'||meta.shared!==false||!meta.ownedByMe||meta.trashed!==false||
     !(+meta.size>0&&+meta.size<=12000000)||!/^([0-9a-f]{64})$/.test(meta.sha256Checksum))throw Error('Fonte privata non verificabile.');
  info={...info,bytes:+meta.size,sha:meta.sha256Checksum};
 }
 const file=await X.call('Google Drive','get_media',{fileId:info.id},{cache:false});
 if(!(file instanceof Blob)||file.size!==info.bytes)throw Error('L’anteprima non corrisponde alla copia verificata.');
 const bytes=await file.arrayBuffer();
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(sha!==info.sha)throw Error('L’anteprima non corrisponde alla copia verificata.');
 return bytes;
}
function loadLandingMotion(info){
 const id=info.id;
 if(landingAssets.has(id)||landingLoads.has(id)||landingErrors.has(id))return;
 const task=landingBytes(info).then(bytes=>{
  // Scope the preview only, not the source: the recording anchor must match the visible section.
  const scope=`<script>(function(){
    const id=location.hash.slice(1), full=id.startsWith('full-');
    const sections=Array.from(document.querySelectorAll('main > section[id]'));
    const numbered=/^(full-)?L[0-9]{2}$/.test(id);
    const selected=numbered?sections[Number(id.slice(-2))-1]:document.getElementById(id);
    if(!selected)return;
    if(numbered)document.querySelector('#rv')?.style.setProperty('display','none','important');
    if(full){
     // Fragment navigation on an opaque blob can be rejected. Keep links inside the preview.
     document.addEventListener('click',ev=>{
      const href=ev.target.closest('a')?.getAttribute('href');
      if(ev.defaultPrevented||!href?.startsWith('#'))return;
      const target=sections.find(s=>s.id===href.slice(1));
      if(!target)return;
      ev.preventDefault();
      target.scrollIntoView({block:'start'});
     });
    }else if(sections.length>1&&sections.includes(selected)){
     const hide=node=>node?.style.setProperty('display','none','important');
     sections.filter(node=>node!==selected).forEach(hide);
     hide(document.querySelector('nav.dots'));
     hide(document.querySelector('footer'));
     document.addEventListener('click',ev=>{
      const href=ev.target.closest('a')?.getAttribute('href');
      if(href?.startsWith('#')&&href!=='#'+selected.id)ev.preventDefault();
     },true);
    }
    const position=()=>selected.scrollIntoView({block:'start',behavior:'instant'});
    if(document.readyState==='complete')position();
    else window.addEventListener('load',position,{once:true});
   })();<\/script>`;
  let html=new TextDecoder().decode(bytes);
  if(info.numbered){
   const sections=Array.from(html.matchAll(/<section\b[^>]*\sid=["']([^"']+)["']/gi),m=>m[1]);
   if(new Set(sections).size!==Object.keys(landingSections).length||sections.length!==new Set(sections).size||
      !/<head>/i.test(html)||!/<\/body>/i.test(html))throw Error('Struttura della landing non riconosciuta.');
   const policy="default-src 'none'; img-src data: blob:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'";
   html=html.replace(/<head>/i,'<head><meta http-equiv="Content-Security-Policy" content="'+policy+'">');
  }
  html=html.replace(/<\/body>/i,()=>scope+'</body>');
  landingAssets.set(id,URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'})));
 }).catch(()=>{landingErrors.set(id,true);}).finally(()=>{
  landingLoads.delete(id);
  const c=current();
  if([c.a,c.b].some(v=>v&&landingInfo(c,v)?.id===id))rerender(!!take);
 });
 landingLoads.set(id,task);
}
function loadVisibleLandingMotion(){
 if(!online())return;
 const c=current();
 if(!c.single||c.item?.kind!=='landing')return;
 for(const [pane,v] of [['a',c.a],['b',c.b]]){
  if(phone.matches&&!!c.b&&pane!==(c.s.phoneSecond?'b':'a'))continue;
  const info=v&&landingInfo(c,v);
  if(info&&wantsLandingMotion(c,v,pane))loadLandingMotion(info);
 }
}
function toggleLanding(b){
 const c=current(), pane=b.closest('[data-cxr-pane]')?.dataset.cxrPane==='b'?'b':'a', v=pane==='b'?c.b:c.a;
 const info=landingInfo(c,v);if(!info)return;
 const key=landingModeKey(c,v,pane);
 if(landingErrors.has(info.id)){landingErrors.delete(info.id);landingModes.set(key,true);}
 else landingModes.set(key,!wantsLandingMotion(c,v,pane));
 rerender(!!take);
}
async function openLanding(b){
 if(!online())throw Error('Per aprire la landing privata, accedi a Google con internet.');
 const c=current(), shown=b.closest('[data-cxr-pane]')?.dataset.cxrPane==='b'?c.b:c.a;
 const info=landingInfo(c,shown);if(!info)return;
 const popup=window.open('about:blank','_blank');if(!popup)throw Error('Consenti l’apertura di una nuova scheda e riprova.');
 popup.opener=null;
 try{
  popup.document.title='BALÆN · Anteprima privata';
  popup.document.body.textContent='Carico la landing privata…';
  if(info.numbered){
   loadLandingMotion(info);
   await landingLoads.get(info.id);
   if(popup.closed)return;
   const url=landingAssets.get(info.id);
   if(!url)throw Error('Anteprima non disponibile. Riprova l’animazione da Cortex.');
   const viewport=popup.document.createElement('meta');
   viewport.name='viewport';
   viewport.content='width=device-width, initial-scale=1';
   popup.document.head.append(viewport);
   const frame=popup.document.createElement('iframe');
   frame.setAttribute('sandbox','allow-scripts');
   frame.setAttribute('credentialless','');
   frame.referrerPolicy='no-referrer';
   frame.title='Anteprima privata · '+shown.label;
   frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0';
   frame.src=url+'#full-'+c.item.id;
   popup.document.body.replaceChildren(frame);
   return;
  }
  const bytes=await landingBytes(info);
  if(!popup.closed){
   const u=URL.createObjectURL(new Blob([bytes],{type:'text/html;charset=utf-8'}));
   popup.location.replace(u);setTimeout(()=>URL.revokeObjectURL(u),120000);
  }
 }catch(err){
  if(!popup.closed)popup.document.body.textContent='Non riesco ad aprire la landing privata. Chiudi questa scheda e riprova da Cortex.';
  throw err;
 }
}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-cxr]');if(!b||b.disabled)return; const cmd=b.dataset.cxr;
 if(pending||(take&&(!onTakeCard()||(!versionActions.has(cmd)&&!['stop','play','retry-reel','zoom','toggle-landing','landing-step'].includes(cmd)))))return;
 try{
  if(cmd==='retry-reel'){showReel(true);return;}
  if(cmd==='open-prototype'){await showPrototype(b);return;}
  if(cmd==='landing-step'){landingStep(current(),b.dataset.item);return;}
  if(cmd==='open-landing'){await openLanding(b);return;}
  if(cmd==='toggle-landing'){await toggleLanding(b);return;}
  if(cmd==='refresh'){if(!rec)await select(true);}
  if(cmd==='jump'){
   const f=document.getElementById('cxr-feedback');
   if(f){f.open=true;f.scrollIntoView({block:'start',behavior:'smooth'});f.querySelector('textarea')?.focus({preventScroll:true});}
  }
  if(cmd==='zoom'){
   const im=b.querySelector('img');if(!im||!img(im.src))return;
   const d=document.createElement('dialog');d.className='cxr-zoom-dialog';d.setAttribute('aria-label','Anteprima ingrandita'); 
   const copy=im.cloneNode(false);copy.removeAttribute('class');
   const form=document.createElement('form');form.method='dialog';
   const close=document.createElement('button');close.type='submit';close.className='btn';close.textContent='Chiudi';form.append(close);d.append(form,copy);
   d.addEventListener('close',()=>{d.remove();if(b.isConnected)b.focus({preventScroll:true});},{once:true});
   document.body.append(d);d.showModal();return;
  }
  if(!pending&&(versionActions.has(cmd)||cmd==='pane-note'&&!take)){
   const c=current();if(c.key){
    const sel={...c.s};
    if(c.single){
     if(cmd!=='version-step'&&cmd!=='pick-version')return;
     const versions=sequentialVersions(c.item);
     const choice=cmd==='version-step'?versions[versions.indexOf(c.a)+Number(b.dataset.delta)]:versions.find(v=>v.id===b.dataset.version);
     if(!choice)return;
     sel.primary=choice.id;
     const showingVideo=c.item.kind==='reel'&&c.a.videoPart&&c.piece?.id===c.a.videoPart;
     const wantedPart=showingVideo&&choice.videoPart||c.piece?.id;
     sel.piece=choice.pieces?.find(p=>p.id===wantedPart)?.id||choice.startPiece||choice.pieces?.[0]?.id||'';
     if(choice.sizes&&!choice.sizes[sel.size])sel.size=choice.sizes['390']?'390':Object.keys(choice.sizes)[0]||'';
     selections.set(c.key,sel);
     rerender(!!take);
     const step=cmd==='version-step'&&document.querySelector('.cxr-single [data-delta="'+b.dataset.delta+'"]:not(:disabled)');
     const focus=step||document.querySelector('.cxr-single [aria-pressed="true"]');
     focus?.focus({preventScroll:true});
     if(focus&&focus.getBoundingClientRect().top<0)focus.closest('.cxr-single').scrollIntoView({block:'start'});
     return;
    }
    if(cmd==='pick-version'){
     const choice=c.item.versions.find(v=>v.id===b.dataset.version);
     if(!choice)return;
     if(sel.pickingB){
      if(choice.id===c.a.id)return;
      sel.secondary=choice.id;sel.pickingB=false;sel.phoneSecond=false;sel.notePane='a';
     }else{
      if(choice.id===c.b?.id)sel.secondary=c.a.id;
      sel.primary=choice.id;sel.piece=c.piece?.id||'';sel.phoneSecond=false;sel.notePane='a';
     }
    }
    if(cmd==='pick-compare')sel.pickingB=!sel.pickingB;
    if(cmd==='remove-compare'){sel.secondary='';sel.phoneSecond=false;sel.pickingB=false;sel.notePane='a';}
    if(cmd==='flip')sel.phoneSecond=!sel.phoneSecond;
    if(cmd==='pane-note')sel.notePane=b.dataset.pane;
    selections.set(c.key,sel);rerender(!!take);
    if(cmd==='pick-version'){
     const focus=Array.from(document.querySelectorAll('[data-cxr="pick-version"]')).find(el=>el.dataset.version===b.dataset.version);
     focus?.focus({preventScroll:true});
    }
    if(cmd==='pane-note')document.querySelector('.cxr-record')?.focus({preventScroll:true});
   }
  }
  if(cmd==='connect'){await window.cortexGoogle?.connect();return;}
  if(cmd==='offline-all')await saveOfflineAll();
  if(cmd==='clear'&&archive&&!offlineRuns.get(own)?.running){offlineRuns.delete(own);await del('archives',own);const d=await db();await new Promise((ok,no)=>{const t=d.transaction('media','readwrite');const q=t.objectStore('media').openCursor();q.onsuccess=()=>{const c=q.result;if(!c)return;if(String(c.key).startsWith(own+':'))c.delete();c.continue();};t.oncomplete=ok;t.onerror=()=>no(t.error);});archive.offline=false;msg='Copia offline rimossa. Le note in coda sono conservate.';rerender();}
  if(cmd==='text'&&!rec){const f=document.querySelector('#cxr-text');await add(anchor(),f?.value||'',null,f?.dataset.draft);}
  if(cmd==='record')await record();
  if(cmd==='stop'&&rec?.state!=='inactive')rec?.stop();
  if(cmd==='sync')await sync();
  if(['play','video-offline','listen','listen-local'].includes(cmd)){
   b.disabled=true;const original=b.textContent;b.textContent='Caricamento…';
   try{
    const b0=cmd==='listen-local'?(await get('notes',b.dataset.id))?.audio:await media(b.dataset.file,cmd==='video-offline');
    if(!b0||!b.isConnected)return;
    if(cmd==='video-offline'){b.textContent='Video salvato offline';const q=document.querySelector('.cxr-meta');if(q&&archive&&!archive.offline){await save('archives',own,{...archive,offline:true});archive.offline=true;}return;}
    const v=document.createElement(cmd==='play'?'video':'audio');v.controls=true;v.playsInline=true;v.src=URL.createObjectURL(b0);mediaURLs.push(v.src);
    const zone=cmd==='play'?b.parentElement:b.closest('section')?.querySelector('.cxr-audio');if(zone){const old=zone.querySelector('video,audio');old?.remove();zone.append(v);}b.textContent=original;
   }finally{b.disabled=false;}
  }
 }catch(err){msg=String(err.message||err);rerender();}
});
function routeUpdate(event){
 lastPrototype='';
 if(event?.type==='hashchange'){
  const [,pid,,id]=parts();
  if(id&&sequentialProject(pid))selections.delete(pid+'/'+id);
 }
 if(take&&onTakeCard()){rerender(true);return;}
 if(rec&&rec.state!=='inactive')rec.stop();
 if(reviewing())select().catch(()=>{});
}
window.addEventListener('beforeunload',ev=>{if(rec&&rec.state!=='inactive'){ev.preventDefault();ev.returnValue='';}});
window.addEventListener('hashchange',routeUpdate);
phone.addEventListener?.('change',()=>rerender(!!take));
window.addEventListener('online',()=>{if(reviewing()){
 if(!X.S.mcp)X.S.mcp=window.cortexGoogle?.resumeIfValid()||null;
 select(true).catch(()=>{});sync().catch(()=>{});
}});
window.addEventListener('offline',()=>{if(reviewing()){stale=true;rerender();}});
let last=0;
function after(){showReel();updateReviewLink();window.CortexBalaenR6?.after();if(isBalaenR6())return;if(isHabitApp()||isMusicReview()){window.CortexHabitReview?.after();return;}if(isLeanCourse()){window.CortexLeanReview?.after();return;}if(!reviewing())return;loadVisibleLandingMotion();queueMicrotask(positionReview);queueMicrotask(enterPrototype);if(online()&&Date.now()-last>1000&&(!index.length||stale)){last=Date.now();if(!checking)select(true).catch(()=>{});} }
const privateReview=(project,kind)=>({
 async add(n){
  if(n.project!==project||n.kind!==kind||!iv.test(n.audioFolder)||!iv.test(n.release)||!iv.test(n.item)||!n.text?.trim()&&!n.audio?.size)throw new Error('Riferimento alla lezione non valido.');
  if(n.audio&&(!(n.audio instanceof Blob)||n.audio.size>cap))throw new Error('Vocale troppo grande.');
  const id='CXR-'+crypto.randomUUID();
  await save('notes',id,{...n,id,date:new Date().toISOString(),status:'waiting'});
  if(online())sync().catch(()=>{});
  return id;
 },
 async list(){
  const local=(await all('notes')).filter(n=>n.project===project&&n.kind===kind);
  if(!online())return local;
  let rows;
  try{rows=(await X.readTab('REVISIONI_NOTE',true)).filter(n=>n.Progetto===project&&n.Tipo===kind);}catch{return local;}
  const remote=rows.map(r=>{let references=null;try{references=JSON.parse(r.Riferimenti_percorso||'null');}catch{/* note text remains usable */}
   return {id:r.ID,release:r.Edizione,item:r.Materiale,part:r.Tavola,title:r.Titolo,date:r.Creato_il,text:r.Testo,cloud:r.Audio_Drive,status:'sent',references};
  });
  const result=new Map(local.map(n=>[n.id,n]));for(const n of remote)if(!result.has(n.id))result.set(n.id,n);
  return [...result.values()];
 },
 async audio(n){if(n.audio)return n.audio;if(n.cloud&&iv.test(n.cloud))return media(n.cloud,false,project);throw new Error('Audio non disponibile.');},
 sync
});
const lean=privateReview('LL','course'),habit=privateReview('HAB','app'),music=privateReview('MUSIC','app'),balaenR6=privateReview('NH','r6');
window.CortexReview={reviewGuide,view,after,lean,habit,music,balaenR6,recording:()=>!!take||pending,init:()=>{if(reviewing())routeUpdate();}};
window.CortexReview.init();
})();

