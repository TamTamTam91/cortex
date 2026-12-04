"""PDF della revisione per il reMarkable (Materiali, passo 1).

Una pagina A4 per ogni materiale «Da rivedere» di un progetto: anteprima (e fotogrammi per video e caroselli), cosa è
cambiato, la nota della volta scorsa con la risposta, righe per le note, tre caselle e in fondo la riga
«MAT-… · versione · giro · p.N» che rimette le note sul materiale giusto.

Uso:
  python3 materiali_pdf.py dati.json cartella_immagini uscita.pdf --progetto "Negative Heels" --marchio BALÆN --giro GIRO-NH-20261204

dati.json: {"MATERIALI": [[intestazione], [riga], ...], "VERSIONI": [...], "NOTE": [...]} cioè i valori delle tre schede
di CORTEX_DB così come li dà get_values. cartella_immagini: i file <Anteprima_ID>.jpg e <Fotogrammi_ID>.jpg scaricati da Drive.
"""
import argparse
import datetime
import json
import pathlib

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

pdfmetrics.registerFont(TTFont('R', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('B', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))
MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
INK, MUTED, LINE = HexColor('#111111'), HexColor('#555555'), HexColor('#BBBBBB')


def table(values):
    h = values[0] if values else []
    return [{k: (r[i] if i < len(r) else '') for i, k in enumerate(h)} for r in values[1:]]


def wrap(text, font, size, width):
    out = []
    for para in str(text or '').split('\n'):
        line = ''
        for w in para.split():
            t = (line + ' ' + w).strip()
            if pdfmetrics.stringWidth(t, font, size) <= width:
                line = t
            else:
                if line:
                    out.append(line)
                line = w
        out.append(line)
    return out


def para(c, x, y, text, font, size, width, lead=None, color=INK, max_lines=None):
    lines = wrap(text, font, size, width)
    if max_lines and len(lines) > max_lines:
        lines = lines[:max_lines]
        lines[-1] = lines[-1].rstrip('.,;: ') + '…'
    c.setFont(font, size)
    c.setFillColor(color)
    for ln in lines:
        c.drawString(x, y, ln)
        y -= lead or size * 1.35
    return y


def fit(c, path, x, y_top, w, h):
    """Draws the picture inside the box, keeping its shape; returns the bottom y used."""
    img = ImageReader(str(path))
    iw, ih = img.getSize()
    s = min(w / iw, h / ih)
    dw, dh = iw * s, ih * s
    c.drawImage(img, x + (w - dw) / 2, y_top - dh, dw, dh)
    c.setStrokeColor(LINE)
    c.rect(x + (w - dw) / 2, y_top - dh, dw, dh)
    return y_top - dh


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('dati')
    ap.add_argument('immagini')
    ap.add_argument('uscita')
    ap.add_argument('--progetto', required=True)
    ap.add_argument('--marchio', required=True)
    ap.add_argument('--giro', required=True)
    ap.add_argument('--data', default=datetime.date.today().isoformat())
    a = ap.parse_args()
    d = json.loads(pathlib.Path(a.dati).read_text())
    imgs = pathlib.Path(a.immagini)
    mats = [m for m in table(d['MATERIALI']) if m.get('Progetto') == a.progetto and m.get('Stato') == 'Da rivedere' and str(m.get('Archiviato', '')).upper() != 'SI']
    mats.sort(key=lambda m: float(m.get('Ordine') or 9999))
    vers = table(d['VERSIONI'])
    notes = [n for n in table(d.get('NOTE', [[]])) if n.get('Stato') == 'CONFERMATA' and n.get('Tipo') == 'NOTA']
    y0, m0, d0 = (int(x) for x in a.data.split('-'))
    quando = f'{d0} {MESI[m0 - 1]}'
    W, H = A4
    M = 36
    c = canvas.Canvas(a.uscita, pagesize=A4)
    c.setTitle(f'{a.marchio} · revisione del {quando}')
    n_tot = len(mats)
    for i, m in enumerate(mats, 1):
        vs = [v for v in vers if v.get('Materiale') == m['ID']]
        v = next((x for x in vs if x.get('Versione') == m.get('Versione')), vs[-1] if vs else {})
        prev = [x for x in vs if x is not v]
        old = [n for n in notes if n.get('Materiale') == m['ID'] and prev and n.get('Versione') == prev[-1].get('Versione')]
        # head
        c.setFont('R', 10)
        c.setFillColor(MUTED)
        c.drawString(M, H - M, f'{a.marchio} · revisione del {quando}')
        c.drawRightString(W - M, H - M, f'pagina {i} di {n_tot}')
        y = para(c, M, H - M - 30, m.get('Nome', m['ID']), 'B', 18, W - 2 * M, max_lines=2)
        c.setFont('R', 11)
        c.setFillColor(MUTED)
        c.drawString(M, y + 4, f"{m.get('Canale', '')} · {m.get('Tipo', '')} · versione {str(m.get('Versione', '')).lstrip('R')}")
        top = y - 14
        # picture on the left, words on the right
        col = 220
        pic = imgs / f"{v.get('Anteprima_ID', '')}.jpg"
        bottom = top - 330
        if v.get('Anteprima_ID') and pic.exists():
            bottom = fit(c, pic, M, top, col, 330)
        else:
            para(c, M, top - 14, 'Anteprima non disponibile: guardalo dal telefono.', 'R', 10, col, color=MUTED)
        x2 = M + col + 18
        w2 = W - M - x2
        yy = para(c, x2, top - 12, 'Cosa è cambiato', 'B', 12, w2)
        yy = para(c, x2, yy, v.get('Cosa_cambiato') or '—', 'R', 11, w2, max_lines=9) - 8
        if old:
            yy = para(c, x2, yy, 'Le tue note della volta scorsa', 'B', 12, w2)
            for n in old[:3]:
                yy = para(c, x2, yy, f"«{n.get('Testo', '')}» → {n.get('Risposta') or 'nessuna risposta scritta'}", 'R', 10.5, w2, max_lines=4) - 4
        if v.get('Tipo_file') == 'VIDEO':
            yy = para(c, x2, yy - 4, 'È un video: qui vedi i fotogrammi principali. Il video intero lo guardi dal telefono, in Cortex.', 'R', 10, w2, color=MUTED)
        y = min(bottom, yy) - 12
        strip = imgs / f"{v.get('Fotogrammi_ID', '')}.jpg"
        if v.get('Fotogrammi_ID') and strip.exists():
            c.setFont('R', 9)
            c.setFillColor(MUTED)
            c.drawString(M, y, 'Fotogrammi principali' if v.get('Tipo_file') == 'VIDEO' else 'Le altre tavole e scene')
            y = fit(c, strip, M, y - 6, W - 2 * M, 88) - 14
        # lines for notes, down to the boxes
        box_y = M + 58
        c.setFont('B', 12)
        c.setFillColor(INK)
        c.drawString(M, y - 4, 'Le tue note')
        c.setStrokeColor(LINE)
        c.setLineWidth(0.6)
        ly = y - 30
        while ly > box_y + 34:
            c.line(M, ly, W - M, ly)
            ly -= 28
        # three boxes
        c.setFont('B', 11)
        c.drawString(M, box_y + 14, 'Segna una casella')
        c.setLineWidth(1.2)
        c.setStrokeColor(INK)
        bw = (W - 2 * M) / 3
        for k, lab in enumerate(['Approvo', 'Da cambiare', 'Decidi tu']):
            bx = M + k * bw
            c.rect(bx, box_y - 16, 18, 18)
            c.setFont('R', 12)
            c.drawString(bx + 26, box_y - 11, lab)
        # the line that puts the notes back on the right material
        ref = f"{m['ID']} · {m.get('Versione', '')} · {a.giro} · p.{i}"
        c.setFont('R', 8)
        c.setFillColor(MUTED)
        c.drawString(M, M - 6, 'Riga per gli assistenti: serve a rimettere le note sul materiale giusto.')
        c.setFont('B', 9)
        c.drawRightString(W - M, M - 6, ref)
        c.showPage()
    c.save()
    print(f'{n_tot} pagine in {a.uscita}')


if __name__ == '__main__':
    main()
