"""Local test of the Cortex app with Google faked: sign-in redirect, Sheets and Drive calls.

Serves app/ on localhost, answers every Google request from the CORTEX_DB snapshot and records writes.
"""
import json
import pathlib
import re
import subprocess
import sys
import time
import urllib.parse

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
SNAP = json.loads((ROOT / 'test' / 'snapshot.json').read_text())
VITA = '1L212taHOUpcOMFPz-gw-KT5aigN35-R6'
TASKS_MD = ('# TASKS\n\n## Attività aperte\n\n| ID | Titolo | Stato | Responsabile |\n|---|---|---|---|\n'
            '| X-01 | Lavoro di prova degli assistenti | IN CORSO | PM |\n')
PORT = 8765
SCOPE = 'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive'

writes, calls, auth_hits, bad_auth = [], [], [], []
mode = {'auth': 'ok'}  # ok | needs_interaction


def col(s):
    n = 0
    for c in s:
        n = n * 26 + ord(c) - 64
    return n - 1


def fulfill_json(route, obj, status=200):
    route.fulfill(status=status, content_type='application/json', body=json.dumps(obj),
                  headers={'Access-Control-Allow-Origin': '*'})


def google(route, request):
    url = request.url
    u = urllib.parse.urlparse(url)
    if request.method == 'OPTIONS':
        route.fulfill(status=204, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,content-type',
                                           'Access-Control-Allow-Methods': 'GET,PUT,POST,PATCH'})
        return
    if u.netloc == 'accounts.google.com':
        q = urllib.parse.parse_qs(u.query)
        auth_hits.append({k: v[0] for k, v in q.items()})
        back = q['redirect_uri'][0]
        if mode['auth'] == 'needs_interaction' and q.get('prompt', [''])[0] == 'none':
            frag = urllib.parse.urlencode({'error': 'interaction_required', 'state': q['state'][0]})
        else:
            frag = urllib.parse.urlencode({'access_token': 'FAKE-TOKEN', 'expires_in': '3599', 'scope': SCOPE, 'token_type': 'Bearer', 'state': q['state'][0]})
        route.fulfill(status=302, headers={'Location': back + '#' + frag})
        return
    if request.headers.get('authorization') != 'Bearer FAKE-TOKEN':
        bad_auth.append(url)
        fulfill_json(route, {'error': {'code': 401, 'message': 'no token'}}, 401)
        return
    calls.append(request.method + ' ' + u.netloc + u.path)
    if u.netloc == 'sheets.googleapis.com':
        m = re.match(r'/v4/spreadsheets/([^/]+)/values/(.+)$', u.path)
        rng = urllib.parse.unquote(m.group(2))
        tab, cells = rng.split('!')
        if request.method == 'GET':
            if tab not in SNAP:
                fulfill_json(route, {'error': {'code': 400, 'message': 'Unable to parse range: ' + rng}}, 400)
                return
            fulfill_json(route, {'range': rng, 'majorDimension': 'ROWS', 'values': SNAP[tab]})
            return
        body = json.loads(request.post_data)
        assert body['range'] == rng
        assert 'valueInputOption=USER_ENTERED' in u.query
        mm = re.match(r'^([A-Z]+)(\d+)', cells)
        c0, r0 = col(mm.group(1)), int(mm.group(2)) - 1
        rows = SNAP[tab]
        for i, row in enumerate(body['values']):
            while len(rows) <= r0 + i:
                rows.append([])
            R = rows[r0 + i]
            for j, v in enumerate(row):
                if v is None:
                    continue
                while len(R) <= c0 + j:
                    R.append('')
                R[c0 + j] = str(v).lstrip("'") if isinstance(v, str) else v
        writes.append({'range': rng, 'values': body['values']})
        fulfill_json(route, {'updatedRange': rng})
        return
    if u.netloc == 'www.googleapis.com' and u.path.startswith('/drive/v3/files'):
        q = urllib.parse.parse_qs(u.query)
        if u.path == '/drive/v3/files' and request.method == 'GET':
            qq = q.get('q', [''])[0]
            assert 'ancestors' not in qq and 'title' not in qq, qq
            m = re.search(r"'([^']+)' in parents", qq)
            if 'TASKS.md' in qq:
                fulfill_json(route, {'files': [{'id': 'tasks-' + m.group(1), 'name': 'TASKS.md', 'mimeType': 'text/markdown', 'parents': [m.group(1)]}]})
            elif m and m.group(1) == VITA:
                fulfill_json(route, {'files': [{'id': 'f1', 'name': 'test', 'mimeType': 'application/vnd.google-apps.document', 'parents': [VITA],
                                                'webViewLink': 'https://docs.google.com/document/d/f1/edit', 'modifiedTime': '2026-12-01T20:00:00Z'}]})
            else:
                fulfill_json(route, {'files': []})
            return
        if u.path.startswith('/drive/v3/files/') and request.method == 'GET':
            if q.get('alt') == ['media']:
                route.fulfill(status=200, content_type='text/markdown', body=TASKS_MD, headers={'Access-Control-Allow-Origin': '*'})
            else:
                fulfill_json(route, {'mimeType': 'text/markdown'})
            return
        writes.append({'drive': request.method + ' ' + u.path, 'body': request.post_data[:200] if request.post_data else ''})
        fulfill_json(route, {'id': 'new1', 'name': 'Nuova', 'mimeType': 'application/vnd.google-apps.document', 'webViewLink': 'https://docs.google.com/document/d/new1/edit', 'parents': [VITA]})
        return
    if u.netloc == 'www.googleapis.com' and u.path.startswith('/upload/drive/v3/files'):
        writes.append({'upload': request.headers.get('content-type', '')})
        fulfill_json(route, {'id': 'up1', 'name': 'x', 'mimeType': 'application/pdf'})
        return
    route.abort()


def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1', '--directory', str(ROOT / 'app')],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    out = {}
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            for label, vp in (('telefono', {'width': 390, 'height': 844}), ('computer', {'width': 1280, 'height': 800})):
                mode['auth'] = 'ok'
                ctx = b.new_context(viewport=vp, is_mobile=label == 'telefono', has_touch=label == 'telefono')
                page = ctx.new_page()
                errs = []
                page.on('pageerror', lambda e: errs.append('uncaught: ' + str(e)[:300]))
                page.on('console', lambda m: m.type == 'error' and 'fonts.g' not in (m.location.get('url') or '') and errs.append(m.text[:300]))
                ctx.route(re.compile(r'https://(accounts\.google\.com|sheets\.googleapis\.com|www\.googleapis\.com)/.*'), google)
                ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r, q: r.abort())
                page.goto(f'http://127.0.0.1:{PORT}/#oggi')
                page.wait_for_function("() => document.querySelectorAll('.list .thing').length >= 1", timeout=15000)
                page.wait_for_timeout(500)
                res = {'url_after_login': page.url, 'auth_prompt': auth_hits[-1].get('prompt'), 'login_hint': auth_hits[-1].get('login_hint')}
                res['oggi_cose'] = page.locator('.list .thing').count()
                res['punto'] = page.locator('.punto').first.inner_text()[:120]
                page.screenshot(path=f'/tmp/app_{label}_oggi.png')
                # Fatto + Annulla on the first thing
                n_before = len(writes)
                for k in range(page.locator('.list .thing').count()):
                    page.locator('.list .thing').nth(k).click()
                    page.wait_for_timeout(300)
                    if page.locator('#dlg [data-act=done-pt]').count():
                        break
                    page.locator('#dlg [data-act=close]').first.dispatch_event('click')
                    page.wait_for_timeout(200)
                done = page.locator('#dlg [data-act=done-pt]')
                res['dlg_fatto'] = done.count()
                if done.count():
                    done.first.dispatch_event('click')
                    page.wait_for_timeout(800)
                    undo = page.locator('#toast [data-act=undo]')
                    res['annulla'] = undo.count()
                    if undo.count():
                        undo.first.dispatch_event('click')
                        page.wait_for_timeout(800)
                res['scritture_fatto_annulla'] = [w.get('range') for w in writes[n_before:]]
                # a project page reads its TASKS.md from Drive
                page.goto(f'http://127.0.0.1:{PORT}/#p-HAB')
                page.wait_for_timeout(1500)
                more = page.locator('summary, [data-act=ai-more]')
                res['progetto_lavoro_assistenti'] = page.locator('#view').inner_text().count('Lavoro di prova degli assistenti')
                res['progetto_testo'] = page.locator('#view').inner_text()[:160].replace('\n', ' | ')
                # Spazi › Vita privata lists Drive files
                page.goto(f'http://127.0.0.1:{PORT}/#vita')
                page.wait_for_timeout(1500)
                res['vita_file'] = page.locator('.file').count()
                page.screenshot(path=f'/tmp/app_{label}_vita.png')
                # manifest, offline helper and installability
                res['manifest'] = page.evaluate("() => fetch('manifest.webmanifest').then(r => r.json()).then(j => j.display + ' ' + j.icons.length)")
                page.wait_for_timeout(800)
                res['service_worker'] = page.evaluate("() => navigator.serviceWorker.getRegistration().then(r => !!r)")
                cdp = ctx.new_cdp_session(page)
                res['installabilita'] = [e.get('errorId') for e in cdp.send('Page.getInstallabilityErrors').get('installabilityErrors', [])]
                res['errori'] = errs
                out[label] = res
                ctx.close()
            # sign-in screen when Google needs a tap, then the tap signs in
            mode['auth'] = 'needs_interaction'
            ctx = b.new_context(viewport={'width': 390, 'height': 844})
            ctx.route(re.compile(r'https://(accounts\.google\.com|sheets\.googleapis\.com|www\.googleapis\.com)/.*'), google)
            ctx.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'), lambda r, q: r.abort())
            page = ctx.new_page()
            page.goto(f'http://127.0.0.1:{PORT}/#cose')
            page.wait_for_selector('#signin-go', timeout=15000)
            s = {'schermata_accesso': page.locator('#view').inner_text()[:140].replace('\n', ' | ')}
            page.screenshot(path='/tmp/app_signin.png')
            mode['auth'] = 'ok'
            page.locator('#signin-go').click()
            page.wait_for_function("() => document.querySelectorAll('.thing').length >= 1", timeout=15000)
            s['dopo_accesso_url'] = page.url
            s['prompt_interattivo'] = auth_hits[-1].get('prompt', '(nessuno)')
            out['accesso'] = s
            ctx.close()
            b.close()
    finally:
        srv.terminate()
    out['chiamate_senza_token'] = bad_auth
    out['chiamate'] = sorted(set(calls))
    print(json.dumps(out, ensure_ascii=False, indent=1))


main()
