"""Fogli sprite (sfondo bianco, JPEG) -> assets/ch/<nome>.webp con alpha + src/sprites.js (meta).
Ogni frame: ripulito dallo sfondo (de-multiply sul bianco), assegnato alla sua cella, allineato ai piedi (baseline) e
centrato sulla testa (modo 'c') o sul box (modo 'x', per fx/sfere)."""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SHEETS = [  # nome, file, colonne, righe, scala, modo
    ('adam', 'adam.jpeg', 4, 3, 0.30, 'c'), ('salomon', 'salomon.jpeg', 4, 3, 0.30, 'c'),
    ('walker', 'walker.jpeg', 4, 2, 0.30, 'c'), ('js', 'jumper_shooter.jpeg', 4, 2, 0.30, 'c'),
    ('boss', 'boss.jpeg', 2, 2, 0.30, 'x'), ('princess', 'princess.jpeg', 1, 1, 0.30, 'x'), ('fx', 'fx.jpeg', 5, 2, 0.34, 'x'),
    ('spider', 'monsters1.jpeg', 4, 3, 0.30, 'c', [0, 1, 2, 3]), ('shield', 'monsters1.jpeg', 4, 3, 0.30, 'c', [4, 5, 6, 7]), ('drone', 'monsters1.jpeg', 4, 3, 0.30, 'c', [8, 9, 10, 11]),
    ('capo', 'capo.jpeg', 4, 2, 0.30, 'c')]
WH = 250.0

def strip(img):
    a = np.array(img.convert('RGB')).astype(np.float32); mn = a.min(2)
    lab, n = ndi.label(mn >= 140); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    al = np.where(bg, np.clip((WH - mn) / 110.0, 0, 1), 1.0); al[al < 0.06] = 0
    col = np.where(bg[..., None], (a - WH * (1 - al[..., None])) / np.maximum(al[..., None], 0.05), a)
    return np.dstack([np.clip(col, 0, 255), al * 255]).astype(np.uint8)

def run(name, fn, cols, rows, sc, mode, pick=None):
    arr = strip(Image.open(os.path.join(ROOT, 'sprite-progetti', fn))); H, W = arr.shape[:2]; cw0, ch0 = W / cols, H / rows
    lab, n = ndi.label(ndi.binary_dilation(arr[..., 3] > 25, iterations=4))
    cy, cx = np.array(ndi.center_of_mass(arr[..., 3] > 25, lab, range(1, n + 1))).T
    own = np.concatenate([[-1], np.minimum(rows - 1, (cy // ch0).astype(int)) * cols + np.minimum(cols - 1, (cx // cw0).astype(int))])
    ys, xs = np.mgrid[0:H, 0:W]; here = np.minimum(rows - 1, (ys // ch0).astype(int)) * cols + np.minimum(cols - 1, (xs // cw0).astype(int))
    arr[..., 3] = np.where((lab > 0) & (own[lab] != here), 0, arr[..., 3])
    # bbox di ogni frame
    boxes = []
    for i in range(cols * rows):
        m = (here == i) & (arr[..., 3] > 40); yy, xx = np.nonzero(m)
        if len(yy) == 0: boxes.append(None); continue
        y0, y1, x0, x1 = yy.min(), yy.max(), xx.min(), xx.max(); top = yy < y0 + 0.35 * (y1 - y0 + 1)
        hx = float(np.median(xx[top])) if mode == 'c' else (x0 + x1) / 2
        boxes.append((x0, y0, x1 + 1, y1 + 1, hx))
    if pick: boxes = [boxes[i] for i in pick]; ncols, nrows = len(pick), 1
    else: ncols, nrows = cols, rows
    # dimensione cella di uscita: spazio a sinistra/destra della testa + altezza massima
    L = max(b[4] - b[0] for b in boxes if b) * sc; R = max(b[2] - b[4] for b in boxes if b) * sc; Hh = max(b[3] - b[1] for b in boxes if b) * sc
    hw = int(np.ceil(max(L, R))) + 4; CW, CH = hw * 2, int(np.ceil(Hh)) + 10; base = CH - 6
    out = Image.new('RGBA', (CW * ncols, CH * nrows), (0, 0, 0, 0)); refH = 0
    for i, b in enumerate(boxes):
        if not b: continue
        x0, y0, x1, y1, hx = b; fr = Image.fromarray(arr[y0:y1, x0:x1], 'RGBA').convert('RGBa'); nw, nh = max(1, round((x1 - x0) * sc)), max(1, round((y1 - y0) * sc))
        fr = fr.resize((nw, nh), Image.LANCZOS).convert('RGBA'); px = int(round(CW / 2 - (hx - x0) * sc)); py = base - nh
        out.alpha_composite(fr, (px + (i % ncols) * CW, py + (i // ncols) * CH))
        if i == 0: refH = nh
    out.save(os.path.join(ROOT, 'assets', 'ch', name + '.webp'), quality=90, method=6)
    print(name, 'cella', CW, 'x', CH, 'refH', refH, 'frames', len(boxes))
    return "  %s: { f: 'ch/%s.webp', cols: %d, cw: %d, ch: %d, base: %d, refH: %d }," % (name, name, ncols, CW, CH, base, refH)

if __name__ == '__main__':
    meta = [run(*s) for s in SHEETS]
    open(os.path.join(ROOT, 'src', 'sprites.js'), 'w').write("// generato da tools/sheet.py\nwindow.SP = {\n" + "\n".join(meta) + "\n};\n")
