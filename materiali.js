/* Cortex · Materiali (passo 1, 4/12/2026). A separate piece: if this file fails, the rest of Cortex keeps working.
   Data: CORTEX_DB › MATERIALI (one row per material), VERSIONI (one row per delivered version), NOTE (every note and every
   outcome Giacomo gives, one row each). Files stay on Drive; previews are light JPEGs read with Giacomo's own Google access.
   Rules kept here: every tap writes at once; an approved material never comes back unless «Riapri»; one review task per
   project (PER_TE › Origine MATERIALI), closed by itself with a summary when nothing is left to review; notes read from the
   reMarkable pass to the assistants only after «Confermo». */
(function () {
  'use strict';
  const CX = window.CX; if (!CX) return;
  const { S, esc, safeUrl, T } = CX;
  const CFG = { NH: { brand: 'BALÆN', revisioni: '1g4tzKLzndj0DW2TnRQXzX104wvA1cjMA', cartella: 'https://drive.google.com/drive/folders/1-VjqOCMnlel7DQmsN6fm672V2tI30YpF', rm: 'My files › Business › Negative Heel Slippers › __LAST' } };
  const CH = [['', 'Tutti'], ['Instagram', 'Instagram'], ['Facebook', 'Facebook'], ['Landing', 'Landing'], ['Annunci', 'Annunci']];
  const ESITO = { Approvo: 'Approvato', 'Da cambiare': 'In correzione', 'Decidi tu': 'Decidi tu' };
  const M = { tab: {}, at: 0, loading: false, err: null, ch: '', blobs: {}, pend: {}, form: null, pd: false, sess: null, fix: null, undo: null, vt: null, vid: null, asking: null, weeks: 4, confirmPub: null };

  /* ---------- reading ---------- */
  async function load(fresh) {
    if (M.loading) return; M.loading = true;
    try {
      const [a, b, c] = await Promise.all(['MATERIALI', 'VERSIONI', 'NOTE'].map((t) => CX.readTab(t, fresh)));
      let g = []; try { g = await CX.readTab('REGOLE_MATERIALI', fresh); } catch (e) { g = []; }
      M.tab = { MATERIALI: a, VERSIONI: b, NOTE: c, REGOLE: g }; M.err = null;
    } catch (e) { M.err = CX.errText(e); }
    M.at = Date.now(); M.loading = false; CX.render();
  }
  function ensure() { if (!M.loading && (!M.at || M.at < (S.readMs || 0))) setTimeout(() => load(true), 0); return M.at > 0; }
  const mats = (pid) => (M.tab.MATERIALI || []).filter((m) => m.ID && CX.pidOf(m.Progetto) === pid && String(m.Archiviato || '').toUpperCase() !== 'SI')
    .sort((x, y) => (Number(x.Ordine) || 9999) - (Number(y.Ordine) || 9999));
  const mat = (id) => (M.tab.MATERIALI || []).find((m) => m.ID === id);
  const vers = (id) => (M.tab.VERSIONI || []).filter((v) => v.Materiale === id).sort((a, b) => (String(a.Data) + a.Versione < String(b.Data) + b.Versione ? -1 : 1));
  const verOf = (m) => vers(m.ID).filter((v) => v.Versione === m.Versione).pop() || vers(m.ID).pop() || {};
  const notesOf = (id, ver) => (M.tab.NOTE || []).filter((n) => n.Materiale === id && (!ver || n.Versione === ver) && n.Stato !== 'SCARTATA');
  const toReview = (pid) => mats(pid).filter((m) => m.Stato === 'Da rivedere');
  const taskOf = (pid) => T('PER_TE').filter((r) => r.Origine === 'MATERIALI' && CX.pidOf(r.Progetto) === pid && r.Stato !== 'Fatto' && r.Stato !== 'Tolta').pop();
  const rmPending = (pid) => (M.tab.NOTE || []).filter((n) => n.Fonte === 'REMARKABLE' && n.Stato === 'DA_CONFERMARE' && mat(n.Materiale) && CX.pidOf(mat(n.Materiale).Progetto) === pid);
  const kind = (m) => [m.Canale, m.Tipo].filter(Boolean).join(' · ');
  const short = (m) => String(m.Nome || m.ID).replace(/\s*\((alternativa[^)]*|carosello[^)]*|Reel)\)\s*$/i, '');
  const vw = (v) => String(v || '').replace(/^R/, 'versione ');
  const secW = (s) => { const n = Number(s) || 0; return Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0'); };

  /* ---------- writing: rows found again by ID just before each write ---------- */
  const now = () => CX.today() + ' ' + CX.hm();
  async function matRow(id) { const rows = await CX.readTab('MATERIALI', true); M.tab.MATERIALI = rows; const r = rows.find((x) => x.ID === id); if (!r) throw CX.gone; return r; }
  async function put(tab, range, values) { await CX.call('Google Sheets', 'update_values', { spreadsheetId: CX.SHEET, range: tab + '!' + range, values }, { cache: false }); }
  async function setMat(r, stato, ver) {
    const ok = stato === 'Approvato';
    await put('MATERIALI', 'F' + r._row + ':F' + r._row, [[stato]]);
    if (stato !== 'Pubblicato' && stato !== 'In programma') await put('MATERIALI', 'I' + r._row + ':J' + r._row, [[ok ? CX.txt(CX.today()) : '', ok ? (ver || r.Versione) : '']]);
    await put('MATERIALI', 'L' + r._row + ':M' + r._row, [[CX.txt(now()), 'GIACOMO']]);
  }
  async function addNote(o) {
    const rows = await CX.readTab('NOTE', true); const n = rows.reduce((x, r) => Math.max(x, r._row), 1) + 1;
    const id = 'NOTA-' + CX.today().replace(/-/g, '') + CX.hm().replace(':', '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    await put('NOTE', 'A' + n + ':S' + n, [[id, o.mat, o.ver, o.tipo, CX.txt(o.testo || ''), o.x ?? '', o.y ?? '', o.sec ?? '', o.pag ?? '', o.fonte || 'TELEFONO', o.stato || 'CONFERMATA', o.sicuro || 'SI', CX.txt(now()), 'GIACOMO', '', '', '', o.giro || '', '']]);
    return id;
  }
  async function noteRow(id) { const rows = await CX.readTab('NOTE', true); M.tab.NOTE = rows; const r = rows.find((x) => x.ID === id); if (!r) throw CX.gone; return r; }
  function summary(pid, giro) {
    const ms = mats(pid).filter((m) => !giro || m.Giro === giro);
    const c = (s) => ms.filter((m) => m.Stato === s).length;
    const a = c('Approvato'); const d = c('In correzione'); const t = c('Decidi tu');
    return { a, d, t, w: [a + (a === 1 ? ' approvato' : ' approvati'), d + ' da cambiare', t + ' «decidi tu»'].join(', ') };
  }
  async function closeTaskIfDone(pid) {
    if (toReview(pid).length || rmPending(pid).length) return false;
    const t = taskOf(pid); if (!t) return false;
    const giro = (String(t.Codice || '').match(/GIRO-[A-Z]+-\d{8}/) || [])[0] || '';
    const s = summary(pid, giro);
    const r = await CX.rowNow(t.ID); if (r.Stato === 'Fatto' || r.Stato === 'Tolta') return false;
    await CX.writeRow(r, { H: 'Fatto', J: CX.txt(CX.today()), K: 'GIACOMO', L: CX.txt('Revisione chiusa ' + now() + ': ' + s.w + '. Chi guida il progetto rifà solo i materiali da cambiare.') });
    await CX.afterWrite('PER_TE');
    return s;
  }
  async function giveEsito(id, esito, testo) {
    await CX.guard(async () => {
      const r = await matRow(id); if (r.Stato !== 'Da rivedere') throw { message: 'Questo materiale non aspetta più la tua revisione: forse è cambiato altrove.' };
      const pid = CX.pidOf(r.Progetto);
      if (testo) await addNote({ mat: id, ver: r.Versione, tipo: 'NOTA', testo, giro: r.Giro });
      const nid = await addNote({ mat: id, ver: r.Versione, tipo: 'ESITO', testo: esito, giro: r.Giro });
      await setMat(r, ESITO[esito], r.Versione);
      M.undo = { id, nid, prev: r.Stato }; M.form = null; M.asking = null; M.pd = false; M.vid = null;
      if (M.sess) M.sess.done += 1;
      await load(true);
      const s = await closeTaskIfDone(pid);
      CX.toast(s ? 'Finito: ' + s.w + '. Il task si è chiuso da solo.' : esito === 'Approvo' ? 'Approvato: non te lo ripropongo più.' : esito === 'Da cambiare' ? 'Segnato da cambiare: gli assistenti rifanno solo questo.' : 'Decidono gli assistenti e ti scrivono il perché.', false, s ? '' : 'Annulla');
      S.undo = null; M.undoArmed = !s;
    });
  }
  async function undoEsito() {
    const u = M.undo; if (!u) return; M.undo = null; M.undoArmed = false; document.getElementById('toast').hidden = true;
    await CX.guard(async () => {
      const r = await matRow(u.id); const n = await noteRow(u.nid);
      await put('NOTE', 'K' + n._row + ':K' + n._row, [['SCARTATA']]);
      await setMat(r, u.prev, r.Versione);
      if (M.sess && M.sess.done > 0) M.sess.done -= 1;
      location.hash = '#p-' + CX.pidOf(r.Progetto) + '/materiali/rivedi/' + u.id;
      await load(true); CX.toast('Annullato: il materiale è tornato da rivedere.');
    });
  }
  async function saveNote(id, f) {
    const testo = String(f.testo || '').trim(); if (!testo) return;
    await CX.guard(async () => {
      const r = await matRow(id);
      await addNote({ mat: id, ver: r.Versione, tipo: 'NOTA', testo, x: f.x, y: f.y, sec: f.sec, giro: r.Giro });
      M.form = null; await load(true); CX.toast('Nota salvata. Puoi lasciarne altre, poi scegli in fondo.');
    });
  }
  async function dropNote(nid) {
    await CX.guard(async () => { const n = await noteRow(nid); await put('NOTE', 'K' + n._row + ':K' + n._row, [['SCARTATA']]); await load(true); CX.toast('Nota tolta.'); });
  }
  async function reopen(id) {
    await CX.guard(async () => {
      const r = await matRow(id); if (r.Stato !== 'Approvato') throw CX.gone;
      await addNote({ mat: id, ver: r.Versione, tipo: 'ESITO', testo: 'Riapri', giro: r.Giro });
      await setMat(r, 'Da rivedere', r.Versione); M.confirmRe = null;
      await load(true); CX.toast('Riaperto: è di nuovo da rivedere.');
    });
  }
  /* passo 2: Giacomo publishes by hand, then says so here; rules proposed by the assistants wait for his yes */
  async function published(id) {
    await CX.guard(async () => {
      const r = await matRow(id); if (r.Stato !== 'In programma') throw { message: 'Questo materiale non è più in programma: forse è cambiato altrove.' };
      await addNote({ mat: id, ver: r.Versione, tipo: 'ESITO', testo: 'Pubblicato', giro: r.Giro });
      await setMat(r, 'Pubblicato', r.Versione); M.confirmPub = null;
      await load(true); CX.toast('Segnato come pubblicato. Grazie.');
    });
  }
  async function ruleSet(id, ok) {
    await CX.guard(async () => {
      const rows = await CX.readTab('REGOLE_MATERIALI', true); M.tab.REGOLE = rows; const r = rows.find((x) => x.ID === id); if (!r) throw CX.gone;
      if (r.Stato !== 'Proposta') throw { message: 'Questa regola è già stata decisa.' };
      await put('REGOLE_MATERIALI', 'G' + r._row + ':G' + r._row, [[ok ? 'Approvata' : 'Tolta']]);
      await put('REGOLE_MATERIALI', 'I' + r._row + ':I' + r._row, [[CX.txt(now())]]);
      await load(true); CX.toast(ok ? 'Regola approvata: il Controllore la usa da adesso.' : 'Regola tolta: non si usa.');
    });
  }
  async function finishedRm(pid) {
    const t = taskOf(pid); if (!t) return;
    await CX.answerThing(t.ID, 'Ho finito sul reMarkable: prendete le note.');
  }
  async function uploadPdf(pid, file) {
    const c = CFG[pid]; if (!c || !file) return;
    if (file.size > 30 * 1024 * 1024) { CX.toast('Il PDF è troppo grande da qui (massimo 30 MB): mandalo in Drive dalla tavoletta.', true); return; }
    await CX.guard(async () => {
      const b64 = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = rej; fr.readAsDataURL(file); });
      const name = 'NOTE_GIACOMO_' + CX.today().replace(/-/g, '') + '_' + CX.hm().replace(':', '') + '_' + (file.name || 'revisione.pdf');
      const f = await CX.call('Google Drive', 'create_file', { title: name, parentId: c.revisioni, base64Content: b64, contentMimeType: 'application/pdf', disableConversionToGoogleType: true }, { cache: false });
      const t = taskOf(pid);
      if (t) { const r = await CX.rowNow(t.ID); await CX.writeRow(r, { H: 'Risposto', J: CX.txt(CX.today()), K: 'GIACOMO', N: CX.txt('Ho caricato il PDF con le mie note: ' + name + (f && f.viewUrl ? ' ' + f.viewUrl : '')), O: CX.txt(CX.today()) }); await CX.afterWrite('PER_TE'); }
      CX.toast('PDF caricato in Drive. Chi guida il progetto legge le note e te le fa confermare qui.');
    });
  }
  /* «Correggi» on a note read from the reMarkable: written at once, confirmed later with «Confermo» */
  async function saveFix(key, f) {
    const g = rmGroups(M.fixPid).find((x) => x.key === key); if (!g) return;
    await CX.guard(async () => {
      for (const n of g.notes) { const t = String(f['t-' + n.ID] ?? n.Testo).trim(); const nr = await noteRow(n.ID); if (!t) await put('NOTE', 'K' + nr._row + ':L' + nr._row, [['SCARTATA', 'SI']]); else await put('NOTE', 'E' + nr._row + ':E' + nr._row, [[CX.txt(t)]]); await put('NOTE', 'L' + nr._row + ':L' + nr._row, [['SI']]); }
      if (f.esito) { if (g.esito) { const er = await noteRow(g.esito.ID); await put('NOTE', 'E' + er._row + ':E' + er._row, [[f.esito]]); await put('NOTE', 'L' + er._row + ':L' + er._row, [['SI']]); }
        else await addNote({ mat: g.m.ID, ver: g.ver, tipo: 'ESITO', testo: f.esito, fonte: 'REMARKABLE', stato: 'DA_CONFERMARE', pag: g.pag, giro: g.m.Giro }); }
      if (String(f.nuova || '').trim()) await addNote({ mat: g.m.ID, ver: g.ver, tipo: 'NOTA', testo: String(f.nuova).trim(), fonte: 'REMARKABLE', stato: 'DA_CONFERMARE', pag: g.pag, giro: g.m.Giro });
      M.fix = null; await load(true); CX.toast('Corretto. Quando tutto torna, tocca «Confermo».');
    });
  }
  async function confirmRm(pid) {
    const gs = rmGroups(pid); if (gs.some((g) => !g.esito)) { CX.toast('Prima segna una casella per ogni materiale: tocca «Correggi» dove manca.', true); return; }
    await CX.guard(async () => {
      for (const g of gs) {
        for (const n of g.all) { const nr = await noteRow(n.ID); await put('NOTE', 'K' + nr._row + ':K' + nr._row, [['CONFERMATA']]); }
        const r = await matRow(g.m.ID); const st = ESITO[String(g.esito.Testo).trim()];
        if (st && r.Stato === 'Da rivedere' && r.Versione === g.ver) await setMat(r, st, g.ver);
      }
      await load(true); const s = await closeTaskIfDone(pid);
      CX.toast(s ? 'Confermato: ' + s.w + '. Il task si è chiuso da solo.' : 'Confermato. Gli assistenti lavorano solo sui materiali da cambiare.');
      location.hash = '#p-' + pid + '/materiali';
    });
  }

  /* ---------- pictures and videos from Drive, with Giacomo's own access ---------- */
  async function blob(id) {
    if (!id) return ''; if (M.blobs[id]) return M.blobs[id];
    M.blobs[id] = CX.call('Google Drive', 'get_media', { fileId: id }, { cache: false }).then((b) => (M.blobs[id] = URL.createObjectURL(b))).catch(() => { delete M.blobs[id]; return ''; });
    return M.blobs[id];
  }
  let io = null;
  function after() {
    const v = document.getElementById('view'); if (!v) return;
    const fill = async (img) => { const id = img.dataset.mimg; img.removeAttribute('data-mimg'); const u = await blob(id); if (u) img.src = u; else img.closest('.mpv,.mth,.mstrip') && img.closest('.mpv,.mth,.mstrip').classList.add('mno'); };
    const imgs = v.querySelectorAll('img[data-mimg]');
    if ('IntersectionObserver' in window) { if (!io) io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); fill(e.target); } }), { rootMargin: '200px' }); imgs.forEach((i) => io.observe(i)); }
    else imgs.forEach(fill);
    const vid = v.querySelector('video[data-mvid]');
    if (vid) { const id = vid.dataset.mvid; vid.removeAttribute('data-mvid'); blob(id).then((u) => { if (!u) { vid.replaceWith(Object.assign(document.createElement('p'), { className: 'empty', textContent: 'Il video non si carica da qui: aprilo da «Apri l’originale».' })); return; } vid.src = u; if (M.vt != null) { const t = M.vt; vid.addEventListener('loadedmetadata', () => { vid.currentTime = t; }, { once: true }); } }); }
  }

  /* ---------- passo 2 helpers: caption, check, dates, rules ---------- */
  const capHtml = (t) => esc(t).replace(/(^|\s)(#[\p{L}\p{N}_]+)/gu, '$1<span class="mtag">$2</span>').replace(/\n/g, '<br>');
  const social = (m) => ['Instagram', 'Facebook', 'Annunci'].includes(m.Canale);
  const caption = (v, m) => (!social(m) ? '' : String(v.Testo_post || '').trim()
    ? '<div class="mcap"><h4 style="margin:0">Il testo del post</h4><p style="margin:0">' + capHtml(String(v.Testo_post).trim()) + '</p></div>'
    : '<p class="sub" style="margin:0">Il testo del post non è ancora in Cortex.</p>');
  const ctrl = (v) => (String(v.Controllo || '').trim() ? '<p class="mctrl">Controllato prima di te' + (v.Controllato_il ? ' (' + esc(CX.giorno(v.Controllato_il)) + ')' : '') + ': ' + esc(v.Controllo) + '</p>' : '');
  const dkey = (s) => String(s || '').slice(0, 10);
  const ora = (s) => (String(s || '').match(/\d{1,2}:\d{2}/) || [''])[0];
  const pd2 = (n) => String(n).padStart(2, '0');
  const keyOf = (d) => d.getFullYear() + '-' + pd2(d.getMonth() + 1) + '-' + pd2(d.getDate());
  const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const monday = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return addD(x, -((x.getDay() + 6) % 7)); };
  const GG = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
  const MM = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const dW = (d) => GG[(d.getDay() + 6) % 7] + ' ' + d.getDate();
  const rulesOf = (pid) => (M.tab.REGOLE || []).filter((r) => r.ID && (!r.Progetto || CX.pidOf(r.Progetto) === pid));
  const dated = (pid) => mats(pid).filter((m) => /^\d{4}-\d{2}-\d{2}/.test(String(m.Uscita || '')) && (m.Stato === 'In programma' || m.Stato === 'Pubblicato' || m.Stato === 'Approvato'))
    .sort((a, b) => (String(a.Uscita) < String(b.Uscita) ? -1 : 1));
  function subnav(pid, at) {
    const n = rulesOf(pid).filter((r) => r.Stato === 'Proposta').length;
    const it = (k, l, extra) => '<a href="#p-' + esc(pid) + '/materiali' + (k ? '/' + k : '') + '"' + (at === k ? ' aria-current="page"' : '') + '>' + l + (extra || '') + '</a>';
    return '<nav class="msub" aria-label="Materiali">' + it('', 'Scaffale') + it('calendario', 'Calendario') + it('regole', 'Regole', n ? ' <span class="mdot">' + n + '</span>' : '') + '</nav>';
  }
  function vCalendario(p) {
    const pid = p.ID; const all = dated(pid); const by = {}; all.forEach((m) => { const k = dkey(m.Uscita); (by[k] = by[k] || []).push(m); });
    const today = CX.today(); const start = monday(new Date()); let h = '';
    const late = all.filter((m) => m.Stato !== 'Pubblicato' && dkey(m.Uscita) < today);
    if (late.length) h += '<div class="note w"><b>Data passata, non ancora segnato come pubblicato:</b> ' + late.map((m) => '<a href="#p-' + esc(pid) + '/materiali/m/' + esc(m.ID) + '">' + esc(short(m)) + '</a>').join(', ') + '</div>';
    for (let w = 0; w < M.weeks; w++) {
      const ws = addD(start, w * 7); const we = addD(ws, 6); let rows = '';
      for (let d = 0; d < 7; d++) {
        const day = addD(ws, d); const k = keyOf(day); const its = by[k] || [];
        if (!its.length && k !== today) continue;
        rows += '<div class="mday' + (k === today ? ' today' : '') + (its.length > 2 ? ' full' : '') + (k < today ? ' past' : '') + '"><span class="mdl">' + esc(dW(day)) + (k === today ? ' · oggi' : '') + (its.length > 2 ? ' · giorno pieno' : '') + '</span>'
          + (its.length ? its.map((m) => '<a class="mcs" href="#p-' + esc(pid) + '/materiali/m/' + esc(m.ID) + '"><span class="mth s">' + (verOf(m).Anteprima_ID ? '<img alt="" data-mimg="' + esc(verOf(m).Anteprima_ID) + '">' : '') + '</span><span class="mct"><b>' + esc(short(m)) + '</b><span>' + esc([ora(m.Uscita), m.Canale, m.Campagna].filter(Boolean).join(' · ')) + '</span></span>' + pill(m.Stato) + '</a>').join('') : '<span class="sub">Niente in uscita.</span>') + '</div>';
      }
      h += '<section class="card mweek"><h2>Settimana dal ' + ws.getDate() + ' ' + MM[ws.getMonth()] + ' al ' + we.getDate() + ' ' + MM[we.getMonth()] + '</h2>' + (rows || '<p class="empty mempty">Settimana vuota: niente in programma.</p>') + '</section>';
    }
    const after = all.filter((m) => dkey(m.Uscita) > keyOf(addD(start, M.weeks * 7 - 1)));
    h += '<button type="button" class="btn" data-mact="weeks">Mostra altre settimane' + (after.length ? ' (' + after.length + ' più avanti)' : '') + '</button>';
    const nod = mats(pid).filter((m) => (m.Stato === 'Approvato' || m.Stato === 'In programma') && !dkey(m.Uscita) && social(m));
    if (nod.length) h += '<section class="card"><h2>Approvati senza data · ' + nod.length + '</h2><p class="sub" style="margin:0">Pronti, ma nessuno ha ancora deciso quando escono.</p><div class="mgrid">' + nod.map(thumb).join('') + '</div></section>';
    return subnav(pid, 'calendario') + '<header><h1 style="margin:0">Calendario dei post</h1><p class="sub" style="margin:4px 0 0">Cosa esce e quando. Pubblichi sempre tu: poi tocca «L’ho pubblicato» nella scheda.</p></header><div class="mcal">' + h + '</div>';
  }
  function vRegole(p) {
    const pid = p.ID; const rs = rulesOf(pid); const pr = rs.filter((r) => r.Stato === 'Proposta'); const on = rs.filter((r) => r.Stato === 'Approvata');
    const one = (r, act) => '<div class="mrule"><b>' + esc(r.Regola) + '</b>' + (r.Perche ? '<span class="sub">Perché: ' + esc(r.Perche) + '</span>' : '') + '<span class="sub">' + esc([r.Canale || 'Tutti i canali', r.Origine].filter(Boolean).join(' · ')) + '</span>'
      + (act ? '<div class="seg"><button type="button" class="btn p" data-mact="rule" data-ok="1" data-id="' + esc(r.ID) + '"' + dis() + '>Approvo</button><button type="button" class="btn" data-mact="rule" data-ok="" data-id="' + esc(r.ID) + '"' + dis() + '>No</button></div>' : '') + '</div>';
    return subnav(pid, 'regole') + '<header><h1 style="margin:0">Le regole dei materiali</h1><p class="sub" style="margin:4px 0 0">Il Controllore usa solo le regole che hai approvato. Le proposte nascono dalle tue note che si ripetono.</p></header>'
      + '<section class="card"><h2>Da decidere · ' + pr.length + '</h2>' + (pr.length ? pr.map((r) => one(r, true)).join('') : '<p class="empty">Nessuna proposta adesso.</p>') + '</section>'
      + '<section class="card"><h2>In vigore · ' + on.length + '</h2>' + (on.length ? on.map((r) => one(r, false)).join('') : '<p class="empty">Ancora nessuna.</p>') + '</section>';
  }

  /* ---------- views ---------- */
  const back = (pid, to, label) => '<p class="crumbs" style="margin:0"><a href="#p-' + esc(pid) + '/materiali' + (to ? '/' + to : '') + '">‹ ' + esc(label) + '</a></p>';
  const dis = () => (S.busy ? ' disabled' : '');
  const pill = (st) => '<span class="mst ' + ({ 'Da rivedere': 'r', 'In correzione': 'c', Approvato: 'a', 'Decidi tu': 'd', 'In programma': 'p', Pubblicato: 'a' }[st] || '') + '">' + esc(st || '—') + '</span>';
  function thumb(m) {
    const v = verOf(m);
    return '<a class="mcard" href="#p-' + esc(CX.pidOf(m.Progetto)) + '/materiali/m/' + esc(m.ID) + '"><span class="mth">' + (v.Anteprima_ID ? '<img alt="" data-mimg="' + esc(v.Anteprima_ID) + '">' : '') + '</span><span class="mct"><b>' + esc(short(m)) + '</b><span>' + esc(kind(m) + ' · ' + (m.Versione || '')) + '</span>' + (dkey(m.Uscita) && (m.Stato === 'In programma' || m.Stato === 'Pubblicato') ? '<span class="mdate">' + esc((m.Stato === 'Pubblicato' ? 'uscito ' : 'esce ') + CX.giorno(dkey(m.Uscita)) + (ora(m.Uscita) ? ' ' + ora(m.Uscita) : '')) + '</span>' : '') + '</span></a>';
  }
  function vScaffale(p) {
    const pid = p.ID; const c = CFG[pid]; const all = mats(pid);
    if (!all.length) return '<section class="card"><h2>Materiali</h2><p class="empty">Qui arriveranno i materiali di ' + esc(p.Nome) + ' da rivedere: post, landing, annunci. Per ora si prova con ' + esc((CFG.NH || {}).brand || 'BALÆN') + '.</p></section>';
    const list = all.filter((m) => !M.ch || m.Canale === M.ch);
    const by = (s) => list.filter((m) => m.Stato === s);
    const rv = by('Da rivedere'); const t = taskOf(pid); const rp = rmPending(pid);
    const sec = (title, arr, sub, extra, empty) => '<section class="card"><h2>' + esc(title) + ' · ' + arr.length + '</h2>' + (sub ? '<p class="sub" style="margin:0">' + esc(sub) + '</p>' : '') + (extra || '') + (arr.length ? '<div class="mgrid">' + arr.map(thumb).join('') + '</div>' : '<p class="empty">' + esc(empty || 'Nessuno.') + '</p>') + '</section>';
    const rpro = rulesOf(pid).filter((r) => r.Stato === 'Proposta').length;
    const inp = by('In programma').slice().sort((x, y) => (String(x.Uscita || '9') < String(y.Uscita || '9') ? -1 : 1));
    return subnav(pid, '') + (rpro ? '<div class="note i"><b>' + (rpro === 1 ? 'Una regola nuova aspetta' : rpro + ' regole nuove aspettano') + ' il tuo sì.</b> <a href="#p-' + esc(pid) + '/materiali/regole">Guardale ›</a></div>' : '')
      + (rp.length ? '<div class="note w alert"><b>Le tue note dal reMarkable aspettano il tuo sì.</b><span>Ho letto ' + rp.length + ' righe. <a href="#p-' + esc(pid) + '/materiali/note">Controllale e conferma ›</a></span></div>' : '')
      + (t ? '<div class="note i"><b>' + esc(t.Cosa_fare) + '</b><br>' + (t.Stato === 'Risposto' ? 'Hai risposto: «' + esc(t.Risposta) + '». ' : '') + '<button type="button" class="linkbtn" data-open="pt:' + esc(t.ID) + '">Apri il task</button></div>' : '')
      + '<div class="seg" role="group" aria-label="Canale">' + CH.map(([k, l]) => '<button type="button" data-mact="ch" data-v="' + k + '" aria-pressed="' + (M.ch === k) + '">' + l + '</button>').join('') + '</div>'
      + sec('Da rivedere, tocca a te', rv, rv.length ? 'Solo questi aspettano te. Gli approvati non tornano.' : '', rv.length ? '<a class="btn p mbig" href="#p-' + esc(pid) + '/materiali/rivedi" data-mact="start">Rivedo dal telefono</a>' : '', 'Niente da rivedere adesso.')
      + sec('In correzione', by('In correzione'), 'Gli assistenti rifanno solo questi.', '', 'Nessuno.')
      + (by('Decidi tu').length ? sec('Decidono gli assistenti', by('Decidi tu'), 'Hai detto «Decidi tu»: scelgono loro e scrivono il perché nella scheda.') : '')
      + sec('Approvati', by('Approvato'), 'Chiusi: nessuno li tocca, a meno che tu non li riapra.', '', 'Ancora nessuno.')
      + sec('In programma', inp, inp.length ? 'Escono nell’ordine qui sotto. Li pubblichi tu.' : '', inp.length ? '<a class="btn" href="#p-' + esc(pid) + '/materiali/calendario">Apri il calendario</a>' : '', 'Ancora nessuno.')
      + sec('Pubblicati', by('Pubblicato'), '', '', 'Ancora nessuno.')
      + (c ? '<section class="card"><h2>Hai rivisto sul reMarkable?</h2><p class="sub" style="margin:0">Se hai esportato il PDF con le tue note, caricalo qui: va nella cartella delle revisioni su Drive.</p><label class="btn mup">Carica il PDF con le tue note<input type="file" accept="application/pdf" class="sr" data-mup="' + esc(pid) + '"' + dis() + '></label><a class="sub" href="' + esc(c.cartella) + '" target="_blank" rel="noopener">Cartella dei materiali su Drive ↗</a></section>' : '');
  }
  function preview(m, v, notes) {
    const pins = notes.filter((n) => n.Tipo === 'NOTA' && n.X !== '' && n.Y !== '');
    const tapping = v.Tipo_file !== 'VIDEO' || !M.vid;
    const img = (M.pd && M.prev ? M.prev.Anteprima_ID : v.Anteprima_ID);
    let h = '';
    if (v.Tipo_file === 'VIDEO' && M.vid === m.ID) h += '<div class="mvid"><video data-mvid="' + esc(v.File_ID) + '" controls playsinline preload="metadata"></video></div>';
    else h += '<div class="mpv' + (tapping ? ' tap' : '') + '" data-mtap="' + esc(m.ID) + '">' + (img ? '<img alt="Anteprima di ' + esc(short(m)) + '" data-mimg="' + esc(img) + '">' : '<p class="empty">Anteprima non disponibile.</p>')
      + (M.pd ? '' : pins.map((n, i) => '<span class="mpin" style="left:' + Number(n.X) + '%;top:' + Number(n.Y) + '%">' + (i + 1) + '</span>').join(''))
      + (M.form && M.form.x != null ? '<span class="mpin new" style="left:' + M.form.x + '%;top:' + M.form.y + '%">+</span>' : '') + '</div>';
    if (v.Fotogrammi_ID && M.vid !== m.ID) h += '<div class="mstrip"><img alt="Fotogrammi principali" data-mimg="' + esc(v.Fotogrammi_ID) + '"></div>';
    return h;
  }
  function noteForm(m) {
    const f = M.form; if (!f || f.id !== m.ID) return '';
    return '<form class="ans mform" data-mform="nota" data-id="' + esc(m.ID) + '"><label class="field">' + (f.sec != null ? 'La tua nota al secondo ' + secW(f.sec) : f.x != null ? 'La tua nota su questo punto' : 'La tua nota') + '<textarea id="m-nota" name="testo" rows="3" required></textarea></label><div class="seg"><button class="btn p"' + dis() + '>Salva la nota</button><button type="button" class="btn" data-mact="nf-x">Annulla</button></div></form>';
  }
  function vRivedi(p, wantId) {
    const pid = p.ID; const q = toReview(pid);
    if (!M.sess || M.sess.pid !== pid) M.sess = { pid, done: 0 };
    if (!q.length) {
      const s = summary(pid);
      return back(pid, '', 'Materiali') + '<section class="card"><h1 style="margin:0">Finito, Giacomo.</h1><p class="punto" style="margin:0">Niente altro da rivedere. ' + esc(s.w.charAt(0).toUpperCase() + s.w.slice(1)) + '.</p><p class="sub" style="margin:0">Gli assistenti rifanno solo i materiali da cambiare e te li rimandano qui.</p><a class="btn" href="#p-' + esc(pid) + '/materiali">Torna allo scaffale</a></section>';
    }
    const m = (wantId && q.find((x) => x.ID === wantId)) || q[0];
    const v = verOf(m); const all = vers(m.ID); const i = all.indexOf(v); M.prev = i > 0 ? all[i - 1] : null;
    const mine = notesOf(m.ID, m.Versione).filter((n) => n.Tipo === 'NOTA' && n.Fonte !== 'REMARKABLE');
    const old = M.prev ? notesOf(m.ID, M.prev.Versione).filter((n) => n.Tipo === 'NOTA' && n.Stato === 'CONFERMATA') : [];
    const pos = M.sess.done + 1; const tot = M.sess.done + q.length;
    const isV = v.Tipo_file === 'VIDEO' && v.File_ID;
    const hint = isV ? (M.vid === m.ID ? 'Metti in pausa dove vuoi e tocca «Nota a questo secondo».' : 'Tocca un punto della copertina per lasciare una nota, oppure guarda il video.') : 'Tocca un punto dell’immagine per lasciare una nota lì.';
    return '<div class="mtop">' + back(pid, '', 'Materiali') + '<span class="sub">' + pos + ' di ' + tot + '</span></div>'
      + '<section class="card mrev"><h1 class="mh">' + esc(short(m)) + '</h1><p class="sub" style="margin:0">' + esc(kind(m) + ' · ' + vw(m.Versione)) + '</p>'
      + (v.Cosa_cambiato ? '<p style="margin:0"><b>Cosa è cambiato:</b> ' + esc(v.Cosa_cambiato) + '</p>' : '')
      + (M.prev && M.prev.Anteprima_ID ? '<div class="seg" role="group" aria-label="Prima o dopo"><button type="button" data-mact="pd" data-v="1" aria-pressed="' + M.pd + '">Prima</button><button type="button" data-mact="pd" data-v="" aria-pressed="' + !M.pd + '">Dopo</button></div>' : '')
      + ctrl(v) + preview(m, v, mine) + '<p class="sub mhint" style="margin:0">' + esc(hint) + '</p>' + caption(v, m)
      + '<div class="seg">' + (isV ? (M.vid === m.ID ? '<button type="button" class="btn" data-mact="vnote" data-id="' + esc(m.ID) + '">Nota a questo secondo</button><button type="button" class="btn" data-mact="vid" data-id="">Torna alla copertina</button>' : '<button type="button" class="btn" data-mact="vid" data-id="' + esc(m.ID) + '">Guarda il video</button>') : '')
      + (safeUrl(v.Apri_URL) ? '<a class="btn" href="' + esc(v.Apri_URL) + '" target="_blank" rel="noopener">Apri l’originale ↗</a>' : '') + '<button type="button" class="btn" data-mact="nf" data-id="' + esc(m.ID) + '">Scrivi una nota</button></div>'
      + noteForm(m)
      + (mine.length ? '<h4>Le tue note su questa versione</h4><ol class="mnotes">' + mine.map((n) => '<li><span>' + esc(n.Testo) + (n.Secondo !== '' ? ' <span class="sub">(al secondo ' + esc(secW(n.Secondo)) + ')</span>' : '') + '</span><button type="button" class="mini x" data-mact="ndel" data-id="' + esc(n.ID) + '"' + dis() + '>Togli</button></li>').join('') + '</ol>' : '')
      + (old.length ? '<h4>Le tue note della volta scorsa</h4><ol class="mnotes old">' + old.map((n) => '<li><span>«' + esc(n.Testo) + '»<br><span class="sub">' + (n.Risposta ? esc(n.Risposta) : 'Nessuna risposta scritta.') + '</span></span></li>').join('') + '</ol>' : '')
      + (M.asking === m.ID ? '<form class="ans mform" data-mform="cambia" data-id="' + esc(m.ID) + '"><label class="field">Cosa va cambiato?<textarea id="m-cambia" name="testo" rows="3" required></textarea></label><div class="seg"><button class="btn p"' + dis() + '>Da cambiare</button><button type="button" class="btn" data-mact="ask-x">Annulla</button></div></form>'
        : '<div class="mes"><button type="button" class="btn p" data-mact="es" data-e="Approvo" data-id="' + esc(m.ID) + '"' + dis() + '>Approvo</button><button type="button" class="btn" data-mact="es" data-e="Da cambiare" data-id="' + esc(m.ID) + '"' + dis() + '>Da cambiare</button><button type="button" class="btn" data-mact="es" data-e="Decidi tu" data-id="' + esc(m.ID) + '"' + dis() + '>Decidi tu</button></div>')
      + '</section>';
  }
  function rmGroups(pid) {
    const by = {}; rmPending(pid).forEach((n) => { const k = n.Materiale + '|' + n.Versione; (by[k] = by[k] || []).push(n); });
    return Object.keys(by).map((k) => { const all = by[k]; const m = mat(all[0].Materiale); const es = all.filter((n) => n.Tipo === 'ESITO'); return { key: k, m, ver: all[0].Versione, pag: all[0].Pagina, all, esito: es[es.length - 1], notes: all.filter((n) => n.Tipo === 'NOTA'), unsure: all.some((n) => String(n.Sicuro).toUpperCase() === 'NO') }; })
      .sort((a, b) => (Number(a.pag) || 99) - (Number(b.pag) || 99));
  }
  function vNote(p) {
    const pid = p.ID; M.fixPid = pid; const gs = rmGroups(pid); const t = taskOf(pid);
    const pdf = t ? String(t.Link || '').split('\n').find((l) => /note/i.test(l) && /https:\/\//.test(l)) : '';
    const pdfU = pdf ? pdf.slice(pdf.search(/https:\/\//)).split(/\s/)[0] : '';
    if (!gs.length) return back(pid, '', 'Materiali') + '<section class="card"><h1 style="margin:0">Le tue note dal reMarkable</h1><p class="empty">Nessuna nota da confermare adesso.</p></section>';
    const c = { a: 0, d: 0, t: 0 }; gs.forEach((g) => { const e = g.esito ? String(g.esito.Testo).trim() : ''; if (e === 'Approvo') c.a++; else if (e === 'Da cambiare') c.d++; else if (e === 'Decidi tu') c.t++; });
    const lab = { Approvo: 'Approvato', 'Da cambiare': 'Da cambiare', 'Decidi tu': 'Decidi tu' };
    const card = (g) => {
      const e = g.esito ? String(g.esito.Testo).trim() : '';
      if (M.fix === g.key) return '<form class="mrm card" data-mform="fix" data-key="' + esc(g.key) + '"><b>' + esc(short(g.m || { ID: g.key })) + '</b><span class="sub">pagina ' + esc(g.pag || '?') + ' · ' + esc(vw(g.ver)) + '</span>'
        + '<div class="seg" role="radiogroup" aria-label="Casella">' + Object.keys(lab).map((k) => '<label class="mrad"><input type="radio" name="esito" value="' + esc(k) + '"' + (e === k ? ' checked' : '') + '> ' + esc(k) + '</label>').join('') + '</div>'
        + g.notes.map((n) => '<label class="field">' + (String(n.Sicuro).toUpperCase() === 'NO' ? 'Ho letto così (non sono sicuro)' : 'Nota') + '<textarea id="fx-' + esc(n.ID) + '" name="t-' + esc(n.ID) + '" rows="2">' + esc(n.Testo) + '</textarea></label>').join('')
        + '<label class="field">Aggiungi una nota che non ho letto<textarea id="fx-new" name="nuova" rows="2"></textarea></label><p class="sub" style="margin:0">Per togliere una nota, svuotala.</p>'
        + '<div class="seg"><button class="btn p"' + dis() + '>Salva</button><button type="button" class="btn" data-mact="fix-x">Annulla</button></div></form>';
      return '<div class="mrm card' + (g.unsure ? ' unsure' : '') + '"><div class="ch" style="align-items:flex-start"><span><b>' + esc(short(g.m || { ID: g.key })) + '</b><br><span class="sub">pagina ' + esc(g.pag || '?') + ' · ' + esc(vw(g.ver)) + '</span></span>' + (e ? pill(lab[e] === 'Approvato' ? 'Approvato' : lab[e] === 'Da cambiare' ? 'In correzione' : 'Decidi tu').replace(/>[^<]*</, '>' + esc(lab[e] || e) + '<') : '<span class="mst c">Nessuna casella</span>') + '</div>'
        + g.notes.map((n) => '<p style="margin:0">«' + esc(n.Testo) + '»</p>').join('')
        + (g.unsure ? '<p class="mwarn">Non sono sicuro di aver letto bene.</p>' : '')
        + '<div class="seg"><button type="button" class="btn" data-mact="fix" data-key="' + esc(g.key) + '">Correggi</button></div></div>';
    };
    return back(pid, '', 'Materiali') + '<header><h1>Le tue note dal reMarkable</h1><p class="sub" style="margin:4px 0 0">Ho letto così le tue note. Confermi? Niente passa agli assistenti prima del tuo sì.</p></header>'
      + gs.map(card).join('')
      + '<div class="mes col"><button type="button" class="btn p" data-mact="rm-ok" data-p="' + esc(pid) + '"' + dis() + '>Confermo: ' + c.a + (c.a === 1 ? ' approvato, ' : ' approvati, ') + c.d + ' da cambiare, ' + c.t + ' decidi tu</button>'
      + (safeUrl(pdfU) ? '<a class="btn" href="' + esc(pdfU) + '" target="_blank" rel="noopener">Guardo il PDF con le mie note ↗</a>' : '') + '</div>';
  }
  function vScheda(p, id) {
    const m = mat(id); const pid = p.ID; if (!m || CX.pidOf(m.Progetto) !== pid) return back(pid, '', 'Materiali') + '<p class="empty">Materiale non trovato.</p>';
    const v = verOf(m); const vs = vers(m.ID).slice().reverse(); const ns = notesOf(m.ID).slice().reverse();
    return back(pid, '', 'Materiali') + '<section class="card mrev"><div class="ch" style="align-items:flex-start"><h1 class="mh">' + esc(short(m)) + '</h1>' + pill(m.Stato) + '</div><p class="sub" style="margin:0">' + esc(kind(m) + ' · ' + vw(m.Versione)) + (m.Approvato_il ? ' · approvato ' + esc(CX.giorno(m.Approvato_il)) + ' sulla ' + esc(m.Approvato_versione) : '') + '</p>'
      + (dkey(m.Uscita) ? '<p style="margin:0"><b>' + (m.Stato === 'Pubblicato' ? 'Uscito' : 'Esce') + ':</b> ' + esc(CX.giorno(dkey(m.Uscita)) + (ora(m.Uscita) ? ' alle ' + ora(m.Uscita) : '')) + (m.Campagna ? ' · ' + esc(m.Campagna) : '') + '</p>' : (m.Campagna ? '<p style="margin:0"><b>Campagna:</b> ' + esc(m.Campagna) + '</p>' : '')) + ctrl(v)
      + '<div class="mpv">' + (v.Anteprima_ID ? '<img alt="Anteprima" data-mimg="' + esc(v.Anteprima_ID) + '">' : '') + '</div>' + (v.Fotogrammi_ID ? '<div class="mstrip"><img alt="Fotogrammi principali" data-mimg="' + esc(v.Fotogrammi_ID) + '"></div>' : '')
      + '<div class="seg">' + (safeUrl(v.Apri_URL) ? '<a class="btn" href="' + esc(v.Apri_URL) + '" target="_blank" rel="noopener">Apri l’originale ↗</a>' : '')
      + (m.Stato === 'Da rivedere' ? '<a class="btn p" href="#p-' + esc(pid) + '/materiali/rivedi/' + esc(m.ID) + '">Rivedilo adesso</a>' : '')
      + (m.Stato === 'Approvato' ? '<button type="button" class="btn" data-mact="re" data-id="' + esc(m.ID) + '"' + dis() + '>' + (M.confirmRe === m.ID ? 'Sicuro? Torna da rivedere' : 'Riapri') + '</button>' : '')
      + (m.Stato === 'In programma' ? '<button type="button" class="btn p" data-mact="pub" data-id="' + esc(m.ID) + '"' + dis() + '>' + (M.confirmPub === m.ID ? 'Sicuro? L’hai pubblicato davvero' : 'L’ho pubblicato') + '</button>' : '') + '</div>' + caption(v, m)
      + (m.Note ? '<div class="note i">' + esc(m.Note) + '</div>' : '')
      + '<h4>Versioni</h4><ol class="mnotes">' + vs.map((x) => '<li><span><b>' + esc(x.Versione) + '</b> · ' + esc(CX.giorno(x.Data)) + '<br>' + esc(x.Cosa_cambiato || '') + '</span></li>').join('') + '</ol>'
      + (ns.length ? '<h4>Le tue note e le tue scelte</h4><ol class="mnotes">' + ns.map((n) => '<li><span>' + (n.Tipo === 'ESITO' ? '<b>' + esc(n.Testo) + '</b>' : '«' + esc(n.Testo) + '»') + ' <span class="sub">' + esc(n.Versione + ' · ' + CX.giorno(n.Scritto_il) + (n.Fonte === 'REMARKABLE' ? ' · dal reMarkable' : '') + (n.Stato === 'DA_CONFERMARE' ? ' · da confermare' : '')) + '</span>' + (n.Risposta ? '<br><span class="sub">Risposta: ' + esc(n.Risposta) + '</span>' : '') + '</span></li>').join('') + '</ol>' : '')
      + '<p class="code">Riferimento per gli assistenti: ' + esc(m.ID) + '</p></section>';
  }
  function view(p, rest) {
    if (!ensure()) return '<p class="empty"><span class="ld"></span> Leggo i materiali…</p>';
    if (M.err) return '<div class="note e">' + esc(M.err) + '</div>';
    const [a, b] = rest || [];
    if (a === 'rivedi') return vRivedi(p, b);
    if (a === 'note') return vNote(p);
    if (a === 'm' && b) return vScheda(p, b);
    if (a === 'calendario') return vCalendario(p);
    if (a === 'regole') return vRegole(p);
    M.sess = null; return vScaffale(p);
  }
  /* the review task in «Le tue cose» (mockup 1) */
  function taskBlock(r) {
    const pid = CX.pidOf(r.Progetto); if (!ensure()) return '<p class="empty"><span class="ld"></span> Leggo i materiali…</p>';
    const q = toReview(pid); const done = mats(pid).filter((m) => m.Stato === 'Approvato').length; const rp = rmPending(pid);
    const first = q.slice(0, 4); const more = q.length - first.length; const open = r.Stato !== 'Fatto' && r.Stato !== 'Tolta';
    return (rp.length ? '<div class="note w"><b>Le tue note dal reMarkable sono pronte.</b> <a href="#p-' + esc(pid) + '/materiali/note" data-mact="go">Controllale e conferma ›</a></div>' : '')
      + (q.length ? '<p style="margin:0">' + (done ? esc(done === 1 ? 'Un altro materiale è già approvato e non te lo ripropongo.' : 'Altri ' + done + ' sono già approvati e non te li ripropongo.') : '') + '</p><h4>Cosa c’è da guardare</h4><div class="list">'
        + first.map((m) => '<a class="thing" href="#p-' + esc(pid) + '/materiali/rivedi/' + esc(m.ID) + '" data-mact="go"><span class="it"><b>' + esc(short(m)) + '</b><span>' + esc(kind(m) + ' · ' + (m.Versione || '')) + '</span></span><span class="go" aria-hidden="true">›</span></a>').join('')
        + '</div>' + (more > 0 ? '<p class="sub" style="margin:0">e altri ' + more + ': li trovi in «Materiali».</p>' : '') : '<p style="margin:0">Niente più da rivedere.</p>')
      + (open && q.length ? '<div class="mes col"><button type="button" class="btn p" data-mact="rm-done" data-p="' + esc(pid) + '"' + (r.Stato === 'Risposto' ? ' disabled' : '') + dis() + '>Ho finito sul reMarkable</button><a class="btn" href="#p-' + esc(pid) + '/materiali/rivedi" data-mact="go">Rivedo dal telefono</a></div>'
        + (r.Stato === 'Risposto' ? '<p class="sub" style="margin:0">Hai detto che hai finito. Per avere le note subito tocca «Parla con Claude» e scrivi «prendi le note dal reMarkable», con il computer acceso e le app reMarkable e Claude aperte. Se no le prende chi guida il progetto alla prossima sessione.</p>' : '')
        + '<label class="btn mup">Carica il PDF con le tue note<input type="file" accept="application/pdf" class="sr" data-mup="' + esc(pid) + '"' + dis() + '></label>' : '');
  }

  /* ---------- events ---------- */
  document.addEventListener('click', (ev) => {
    const tap = ev.target.closest('[data-mtap]');
    if (tap && tap.classList.contains('tap') && !ev.target.closest('button,a')) {
      const r = tap.getBoundingClientRect(); const x = Math.round(((ev.clientX - r.left) / r.width) * 1000) / 10; const y = Math.round(((ev.clientY - r.top) / r.height) * 1000) / 10;
      if (M.pd) return; M.form = { id: tap.dataset.mtap, x, y }; CX.render(); const t = document.getElementById('m-nota'); if (t) t.focus({ preventScroll: false }); return;
    }
    const b = ev.target.closest('[data-mact]'); if (!b) return; const a = b.dataset.mact;
    if (a === 'go' || a === 'start') { CX.closeDlg(); M.sess = null; M.vid = null; M.form = null; return; }
    ev.preventDefault();
    if (a === 'ch') { M.ch = b.dataset.v; CX.render(); }
    if (a === 'pd') { M.pd = !!b.dataset.v; M.form = null; CX.render(); }
    if (a === 'vid') { M.vid = b.dataset.id || null; M.vt = null; M.form = null; CX.render(); }
    if (a === 'vnote') { const v = document.querySelector('#view video'); let s = 0; if (v) { v.pause(); s = Math.round(v.currentTime * 10) / 10; } M.vt = s; M.form = { id: b.dataset.id, sec: s }; CX.render(); const t = document.getElementById('m-nota'); if (t) t.focus(); }
    if (a === 'nf') { M.form = { id: b.dataset.id }; CX.render(); const t = document.getElementById('m-nota'); if (t) t.focus(); }
    if (a === 'nf-x') { M.form = null; CX.render(); }
    if (a === 'ndel') dropNote(b.dataset.id);
    if (a === 'es') { const e = b.dataset.e; if (e === 'Da cambiare' && !notesOf(b.dataset.id, (mat(b.dataset.id) || {}).Versione).some((n) => n.Tipo === 'NOTA' && n.Stato === 'CONFERMATA')) { M.asking = b.dataset.id; CX.render(); const t = document.getElementById('m-cambia'); if (t) t.focus(); } else giveEsito(b.dataset.id, e); }
    if (a === 'ask-x') { M.asking = null; CX.render(); }
    if (a === 're') { if (M.confirmRe !== b.dataset.id) { M.confirmRe = b.dataset.id; CX.render(); } else reopen(b.dataset.id); }
    if (a === 'rm-done') finishedRm(b.dataset.p);
    if (a === 'fix') { M.fix = b.dataset.key; CX.render(); }
    if (a === 'fix-x') { M.fix = null; CX.render(); }
    if (a === 'rm-ok') confirmRm(b.dataset.p);
    if (a === 'weeks') { M.weeks += 4; CX.render(); }
    if (a === 'rule') ruleSet(b.dataset.id, !!b.dataset.ok);
    if (a === 'pub') { if (M.confirmPub !== b.dataset.id) { M.confirmPub = b.dataset.id; CX.render(); } else published(b.dataset.id); }
  });
  document.addEventListener('click', (ev) => { const u = ev.target.closest('#toast [data-act=undo]'); if (u && M.undoArmed) { ev.stopImmediatePropagation(); undoEsito(); } }, true);
  document.addEventListener('submit', (ev) => {
    const f = ev.target; if (!f.dataset || !f.dataset.mform) return; ev.preventDefault(); const d = Object.fromEntries(new FormData(f).entries());
    if (f.dataset.mform === 'nota') { const p = M.form || {}; saveNote(f.dataset.id, { testo: d.testo, x: p.x, y: p.y, sec: p.sec }); }
    if (f.dataset.mform === 'cambia') giveEsito(f.dataset.id, 'Da cambiare', String(d.testo || '').trim());
    if (f.dataset.mform === 'fix') saveFix(f.dataset.key, d);
  });
  document.addEventListener('change', (ev) => { const t = ev.target; if (t.matches && t.matches('[data-mup]')) { const f = t.files && t.files[0]; t.value = ''; uploadPdf(t.dataset.mup, f); } });
  window.addEventListener('hashchange', () => { M.form = null; M.asking = null; M.fix = null; M.confirmRe = null; M.confirmPub = null; M.pd = false; if (!/\/materiali\/rivedi/.test(location.hash)) M.vid = null; });

  const css = document.createElement('style');
  css.textContent = '.mgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px}'
    + '.mcard{display:flex;flex-direction:column;gap:6px;color:inherit;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--card);min-width:0}.mcard:hover{text-decoration:none;border-color:var(--acc)}'
    + '.mth{display:block;aspect-ratio:4/5;background:var(--soft);overflow:hidden}.mth img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}.mbig{justify-content:center;min-height:48px}'
    + '.mct{display:flex;flex-direction:column;gap:2px;padding:0 10px 10px;min-width:0}.mct b{font-size:14px;line-height:1.25;overflow-wrap:anywhere}.mct span{font-size:12.5px;color:var(--muted)}'
    + '.mrev{gap:12px}.mh{margin:0;font-size:22px;line-height:1.2;overflow-wrap:anywhere}.mtop{display:flex;justify-content:space-between;align-items:center;gap:8px}'
    + '.mpv{position:relative;border-radius:12px;overflow:hidden;background:var(--soft);min-height:120px}.mpv.tap{cursor:crosshair}.mpv img{display:block;width:100%;height:auto;max-height:56vh;object-fit:contain;margin:0 auto}'
    + '.mpin{position:absolute;transform:translate(-50%,-50%);width:28px;height:28px;border-radius:50%;background:var(--acc);color:light-dark(#fff,#0F1115);font:700 14px/28px inherit;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.35);pointer-events:none}.mpin.new{background:var(--warn)}'
    + '.mstrip{overflow-x:auto;border-radius:10px;background:var(--soft)}.mstrip img{display:block;height:120px;width:auto;max-width:none}.mno{display:none}'
    + '.mvid video{display:block;width:100%;max-height:60vh;border-radius:12px;background:#000}'
    + '.mes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.mes .btn{justify-content:center;min-height:48px;padding:0 6px;text-align:center}.mes.col{grid-template-columns:1fr}'
    + '.mnotes{margin:0;padding-left:22px;display:flex;flex-direction:column;gap:8px}.mnotes li span{overflow-wrap:anywhere}.mnotes li{display:list-item}.mnotes li>span{display:inline}.mnotes .mini{margin-left:8px}'
    + '.mst{display:inline-flex;align-items:center;flex:none;font-size:12.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:var(--soft);color:var(--ink2);white-space:nowrap}.mst.r{background:var(--accs);color:var(--acci)}.mst.c{background:var(--warns);color:var(--warn)}.mst.a{background:var(--oks);color:var(--ok)}.mst.d{background:var(--soft)}'
    + '.mrm{display:flex;flex-direction:column;gap:8px}.mrm.unsure{border-color:var(--warn)}.mwarn{margin:0;color:var(--warn);font-weight:600}.mrad{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 10px;border:1px solid var(--line);border-radius:10px}'
    + '.mup{position:relative;justify-content:center;align-self:flex-start}.mup input{position:absolute;inset:0;opacity:0;cursor:pointer}'
    + '.mform{border-top:1px solid var(--line2);padding-top:10px}'
    + '.msub{display:flex;gap:6px;margin-bottom:12px;overflow-x:auto}.msub a{flex:none;padding:8px 14px;border-radius:999px;border:1px solid var(--line);color:inherit;font-weight:600;font-size:14px}.msub a[aria-current]{background:var(--accs);color:var(--acci);border-color:transparent}.msub a:hover{text-decoration:none}'
    + '.mdot{display:inline-block;min-width:18px;padding:0 5px;border-radius:9px;background:var(--warn);color:#fff;font-size:12px;text-align:center}'
    + '.mcap{background:var(--soft);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:6px;overflow-wrap:anywhere}.mtag{color:var(--acc);font-weight:600}'
    + '.mctrl{margin:0;font-size:13.5px;color:var(--ok);background:var(--oks);border-radius:10px;padding:8px 10px}.mdate{font-weight:600;color:var(--acci)}'
    + '.mcal{display:flex;flex-direction:column;gap:12px}.mweek h2{font-size:16px}.mday{display:flex;flex-direction:column;gap:6px;padding:8px 0;border-top:1px solid var(--line2)}.mday.today .mdl{color:var(--acc)}.mday.full .mdl{color:var(--warn)}.mday.past{opacity:.7}.mdl{font-weight:700;font-size:13.5px}.mempty{margin:0}'
    + '.mcs{display:grid;grid-template-columns:48px 1fr auto;gap:10px;align-items:center;color:inherit;min-width:0}.mcs:hover{text-decoration:none}.mcs .mct{padding:0}.mth.s{width:48px;aspect-ratio:4/5;border-radius:8px}'
    + '.mrule{display:flex;flex-direction:column;gap:6px;margin-top:8px;padding:12px;border:1px solid var(--line);border-radius:12px;overflow-wrap:anywhere}'
    + '@media (max-width:420px){.mes .btn{font-size:14px}.mgrid{grid-template-columns:repeat(2,1fr)}}';
  document.head.appendChild(css);

  window.Materiali = { view, taskBlock, after, reload: () => load(true) };
  CX.render();
})();
