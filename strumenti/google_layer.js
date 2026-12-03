/* Cortex app: Google sign-in and the Drive/Sheets calls that replace the claude.ai connectors.
   The token lives only in sessionStorage for this window; nothing is sent anywhere except Google. */
(function () {
  const CLIENT_ID = '__CLIENT_ID__';
  const SCOPES = 'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive';
  const HINT = 'giac.mande91@gmail.com';
  const K_TOK = 'cortex.tok', K_STATE = 'cortex.state', K_ROUTE = 'cortex.route', K_TRY = 'cortex.try';
  const ss = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* private mode */ } },
  };
  const redirectUri = () => location.origin + location.pathname;
  const isReturn = (h) => /(^|&)(access_token|error)=/.test(h);

  function startAuth(interactive) {
    const st = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    ss.set(K_STATE, st);
    if (!isReturn(location.hash.slice(1))) ss.set(K_ROUTE, location.hash || '');
    const p = new URLSearchParams({ client_id: CLIENT_ID, redirect_uri: redirectUri(), response_type: 'token', scope: SCOPES, include_granted_scopes: 'true', state: st, login_hint: HINT });
    if (!interactive) p.set('prompt', 'none');
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + p.toString());
    return new Promise(() => {}); /* the page is leaving */
  }

  function readReturn() {
    const h = location.hash.slice(1);
    if (!isReturn(h)) return null;
    const q = new URLSearchParams(h);
    const st = ss.get(K_STATE); ss.del(K_STATE);
    const route = ss.get(K_ROUTE) || ''; ss.del(K_ROUTE);
    history.replaceState(null, '', location.pathname + location.search + route);
    if (!st || q.get('state') !== st) return { error: 'state_mismatch' };
    if (q.get('error')) return { error: q.get('error') };
    const scope = q.get('scope') || '';
    if (!/spreadsheets/.test(scope) || !/auth\/drive(\s|$)/.test(scope)) return { error: 'scope_missing' };
    const exp = Date.now() + (Number(q.get('expires_in') || 3600) - 120) * 1000;
    ss.set(K_TOK, JSON.stringify({ tok: q.get('access_token'), exp }));
    ss.del(K_TRY);
    return { ok: true };
  }

  function token() {
    try { const t = JSON.parse(ss.get(K_TOK) || 'null'); return t && t.tok && t.exp > Date.now() ? t.tok : null; } catch (e) { return null; }
  }
  const expiresIn = () => { try { const t = JSON.parse(ss.get(K_TOK) || 'null'); return t ? t.exp - Date.now() : 0; } catch (e) { return 0; } };

  function signInScreen(reason) {
    const v = document.getElementById('view'); if (!v) return;
    const why = reason === 'access_denied' ? 'Non hai dato il permesso. Senza, Cortex non può leggere le tue cose.'
      : reason === 'scope_missing' ? 'Per funzionare Cortex ha bisogno di tutti e due i permessi: Fogli e Drive. Entra di nuovo e lascia spuntati entrambi.'
      : reason && reason !== 'interaction_required' && reason !== 'login_required' && reason !== 'consent_required' ? 'L’accesso non è riuscito (' + String(reason).slice(0, 40) + '). Riprova.'
      : 'Entra con il tuo account Google per vedere le tue cose. I dati restano nel tuo Google.';
    v.innerHTML = '<section class="card" style="max-width:480px;margin:12vh auto 0;text-align:center"><h1 style="margin:0 0 8px">Cortex</h1><p class="sub" id="signin-why"></p><button type="button" class="btn p" id="signin-go" style="margin-top:8px;justify-content:center">Entra con Google</button></section>';
    document.getElementById('signin-why').textContent = why;
    document.getElementById('signin-go').addEventListener('click', () => startAuth(true));
    const hl = document.getElementById('health'); if (hl) { hl.textContent = ''; hl.style.visibility = 'hidden'; }
  }

  /* ---------- the calls Cortex makes, answered by the Google APIs ---------- */
  const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets/';
  const DRIVE = 'https://www.googleapis.com/drive/v3/files';
  const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
  const FFIELDS = 'id,name,mimeType,modifiedTime,parents,webViewLink';
  const mapFile = (f) => (f ? { id: f.id, title: f.name, mimeType: f.mimeType, modifiedTime: f.modifiedTime, parentId: (f.parents || [])[0] || '', viewUrl: f.webViewLink || '' } : f);
  const v3query = (q) => String(q || '').replace(/\btitle\b(?=\s*(=|contains))/g, 'name').replace(/'([^']+)'\s+in\s+ancestors/g, "'$1' in parents");

  async function api(server, url, init) {
    const tok = token();
    if (!tok) { await startAuth(false); }
    const res = await fetch(url, { ...(init || {}), headers: { Authorization: 'Bearer ' + tok, ...((init && init.headers) || {}) } });
    if (res.status === 401) { ss.del(K_TOK); await startAuth(false); }
    if (!res.ok) {
      let msg = ''; try { const j = await res.json(); msg = (j.error && (j.error.message || j.error.status)) || ''; } catch (e) { msg = res.statusText; }
      const err = new Error(msg || ('HTTP ' + res.status)); err.server = server;
      if (res.status === 429 || res.status >= 500) { err.code = 'server_unavailable'; err.retryable = true; err.retryAfterMs = 1500; }
      else if (res.status === 403 && /insufficient|scope/i.test(msg)) { err.code = 'not_granted'; }
      else err.code = 'tool_error';
      throw err;
    }
    return res;
  }

  const GOOGLE_TYPE = (mime) => (/wordprocessingml|msword|text\/plain|text\/markdown|opendocument\.text/.test(mime) ? 'application/vnd.google-apps.document'
    : /spreadsheetml|text\/csv/.test(mime) ? 'application/vnd.google-apps.spreadsheet' : '');

  const tools = {
    'Google Sheets:get_values': async (i) => (await api('Google Sheets', SHEETS + encodeURIComponent(i.spreadsheetId) + '/values/' + encodeURIComponent(i.range))).json(),
    'Google Sheets:update_values': async (i) => (await api('Google Sheets', SHEETS + encodeURIComponent(i.spreadsheetId) + '/values/' + encodeURIComponent(i.range) + '?valueInputOption=USER_ENTERED', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ range: i.range, majorDimension: 'ROWS', values: i.values }),
    })).json(),
    'Google Drive:search_files': async (i) => {
      const p = new URLSearchParams({ q: v3query(i.query), fields: 'files(' + FFIELDS + ')', pageSize: String(Math.min(i.pageSize || 100, 1000)), spaces: 'drive' });
      if (i.orderBy) p.set('orderBy', i.orderBy);
      const j = await (await api('Google Drive', DRIVE + '?' + p.toString())).json();
      return { files: (j.files || []).map(mapFile) };
    },
    'Google Drive:read_file_content': async (i) => {
      const meta = await (await api('Google Drive', DRIVE + '/' + encodeURIComponent(i.fileId) + '?fields=mimeType')).json();
      const url = /^application\/vnd\.google-apps\./.test(meta.mimeType || '')
        ? DRIVE + '/' + encodeURIComponent(i.fileId) + '/export?mimeType=text%2Fplain'
        : DRIVE + '/' + encodeURIComponent(i.fileId) + '?alt=media';
      return { fileContent: await (await api('Google Drive', url)).text() };
    },
    'Google Drive:update_file': async (i) => {
      const body = {}; if (i.title) body.name = i.title;
      const p = new URLSearchParams({ fields: FFIELDS }); if (i.parentId) p.set('addParents', i.parentId);
      return mapFile(await (await api('Google Drive', DRIVE + '/' + encodeURIComponent(i.fileId) + '?' + p.toString(), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json());
    },
    'Google Drive:trash_file': async (i) => mapFile(await (await api('Google Drive', DRIVE + '/' + encodeURIComponent(i.fileId) + '?fields=' + FFIELDS, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }),
    })).json()),
    'Google Drive:create_file': async (i) => {
      if (!i.base64Content) {
        return mapFile(await (await api('Google Drive', DRIVE + '?fields=' + FFIELDS, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: i.title, mimeType: i.contentMimeType, parents: i.parentId ? [i.parentId] : undefined }),
        })).json());
      }
      const meta = { name: i.title, parents: i.parentId ? [i.parentId] : undefined };
      const gt = i.disableConversionToGoogleType ? '' : GOOGLE_TYPE(i.contentMimeType || '');
      if (gt) meta.mimeType = gt;
      const b = 'cortex' + Math.random().toString(36).slice(2);
      const body = '--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta)
        + '\r\n--' + b + '\r\nContent-Type: ' + (i.contentMimeType || 'application/octet-stream') + '\r\nContent-Transfer-Encoding: base64\r\n\r\n' + i.base64Content + '\r\n--' + b + '--';
      return mapFile(await (await api('Google Drive', UPLOAD + '?uploadType=multipart&fields=' + FFIELDS, {
        method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body,
      })).json());
    },
  };

  const shim = {
    async callTool(server, tool, input) {
      const fn = tools[server + ':' + tool];
      if (!fn) { const e = new Error('Strumento non disponibile: ' + tool); e.code = 'tool_error'; e.server = server; throw e; }
      return { payload: await fn(input || {}) };
    },
    async invalidate() { /* no cache in the app: every read goes to Google */ },
  };

  window.cortexGoogle = {
    async ready() {
      const back = readReturn();
      if (back && back.error) {
        const tries = Number(ss.get(K_TRY) || 0);
        if (back.error === 'state_mismatch' && tries < 1) { ss.set(K_TRY, String(tries + 1)); return startAuth(false); }
        signInScreen(back.error); return null;
      }
      if (token()) return shim;
      const tries = Number(ss.get(K_TRY) || 0);
      if (tries < 1) { ss.set(K_TRY, String(tries + 1)); return startAuth(false); }
      signInScreen(''); return null;
    },
  };

  /* coming back to the app after a while: renew the access quietly before it runs out */
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !token()) return;
    const dlg = document.getElementById('dlg');
    if (expiresIn() < 5 * 60 * 1000 && !(dlg && dlg.open)) { ss.del(K_TRY); startAuth(false); }
  });
})();
