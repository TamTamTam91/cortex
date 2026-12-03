"""Build the installable Cortex app (app/index.html) from the claude.ai Cortex page.

Only the data layer changes: the claude.ai connectors are replaced by Google sign-in and the
Google Sheets and Drive APIs (app_src/google_layer.js). Usage: build_app.py CLIENT_ID
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / 'cortex_v2.html').read_text(encoding='utf-8')
layer = (ROOT / 'app_src' / 'google_layer.js').read_text(encoding='utf-8')
client_id = sys.argv[1] if len(sys.argv) > 1 else '__CLIENT_ID__'
if client_id != '__CLIENT_ID__' and not re.fullmatch(r'[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com', client_id):
    sys.exit('client id has an unexpected shape')
layer = layer.replace('__CLIENT_ID__', client_id)


def rep(s, old, new, count=1):
    assert s.count(old) == count, (old[:80], s.count(old))
    return s.replace(old, new)


head_extra = (
    '<meta name="theme-color" content="#3B30C4" media="(prefers-color-scheme: light)">\n'
    '<meta name="theme-color" content="#14161B" media="(prefers-color-scheme: dark)">\n'
    '<meta name="mobile-web-app-capable" content="yes">\n'
    '<meta name="apple-mobile-web-app-capable" content="yes">\n'
    '<meta name="apple-mobile-web-app-title" content="Cortex">\n'
    '<meta name="referrer" content="no-referrer">\n'
    '<link rel="manifest" href="manifest.webmanifest">\n'
    '<link rel="icon" href="icon-192.png" sizes="192x192">\n'
    '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n'
)
out = rep(src, '<title>Cortex</title>\n', '<title>Cortex</title>\n' + head_extra)

# the Google layer runs before the page's own script
out = rep(out, '\n<script>\n', '\n<script>\n' + layer + '\n</script>\n<script>\n')

# boot: Google sign-in instead of the claude.ai connectors
old_boot = re.search(r"async function boot\(\) \{\n  let mcp = null;.*?\n  if \(!mcp\) \{.*?return; \}\n", out, re.S)
assert old_boot, 'boot not found'
out = out.replace(old_boot.group(0),
                  "async function boot() {\n"
                  "  let mcp = null; try { mcp = window.cortexGoogle ? await window.cortexGoogle.ready() : null; } catch (e) { mcp = null; }\n"
                  "  if (!mcp) return; /* the sign-in screen is already on the page */\n", 1)

# messages that pointed to claude.ai
out = rep(out, "return 'Questa vista non può leggere i tuoi file. Apri Cortex da claude.ai.';",
          "return 'Cortex non ha il permesso di leggere questi file. Chiudi l\\u2019app, riaprila ed entra di nuovo con Google.';")
out = rep(out, "case 'needs_reauth': return 'Ricollega ' + s + ' in claude.ai, Impostazioni, Connettori.';",
          "case 'needs_reauth': return 'Entra di nuovo con Google: chiudi l\\u2019app e riaprila.';")
out = rep(out, '<span class="ld"></span> Collegamento a Drive…', '<span class="ld"></span> Collegamento a Google…')

# offline helper for a quick start
out = rep(out, '</body>', "<script>if ('serviceWorker' in navigator) { window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); }); }</script>\n</body>")

assert 'window.claude' not in out, 'claude.ai runtime still referenced'
(ROOT / 'app' / 'index.html').write_text(out, encoding='utf-8')
print('app/index.html', len(out), 'bytes; client id', 'set' if client_id != '__CLIENT_ID__' else 'PLACEHOLDER')
