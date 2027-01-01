"""Fogli sprite (sfondo bianco, JPEG) -> assets/ch/<nome>.webp con alpha + src/sprites.js (meta).
Ogni frame: ripulito dallo sfondo (de-multiply sul bianco), assegnato alla sua cella, allineato ai piedi (baseline) e
centrato sulla testa (modo 'c') o sul box (modo 'x', per fx/sfere)."""
import os, sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SHEETS = [  # nome, file, colonne, righe, scala, modo
    ('adam', 'adam.jpeg', 4, 3, 0.30, 'c'), ('salomon', 'salomon.jpeg', 4, 3, 0.30, 'c'),
    ('walker', 'walker.jpeg', 4, 2, 0.30, 'c'), ('js', 'jumper_shooter.jpeg', 4, 2, 0.30, 'c'),
    ('princess', 'princess.jpeg', 1, 1, 0.30, 'x'), ('fx', 'fx.jpeg', 5, 2, 0.34, 'x'),
    ('spider', 'monsters1.jpeg', 4, 3, 0.30, 'c', [0, 1, 2, 3]), ('shield', 'monsters1.jpeg', 4, 3, 0.30, 'c', [4, 5, 6, 7]), ('drone', 'monsters1.jpeg', 4, 3, 0.30, 'c', [8, 9, 10, 11]),
    ('capo', 'capo.jpeg', 4, 2, 0.30, 'c'),
    ('ico', 'icone.jpeg', 5, 1, 0.30, 'x')]
WH = 250.0
THR = 140  # quanto deve essere chiaro un pixel per contare come sfondo
CLEAN = []    # modo 'g': colonne senza effetti, da cui si ricava la griglia
HOLES = None  # funzione (ys, xs, H, W) -> bool: dove bucare anche le zone bianche chiuse dal contorno

def strip(img):
    a = np.array(img.convert('RGB')).astype(np.float32); mn = a.min(2)
    lab, n = ndi.label(mn >= THR); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    al = np.where(bg, np.clip((WH - mn) / 110.0, 0, 1), 1.0); al[al < 0.06] = 0
    if HOLES:
        hl, hn = ndi.label((mn >= 246) & ~bg)
        for k in range(1, hn + 1):
            ys, xs = np.nonzero(hl == k)
            if len(ys) > 150 and HOLES(ys, xs, *mn.shape): al[ys, xs] = 0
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

AUTO = [  # nome, file, righe, riga, scala, modo, n.frame attesi nella riga, slice, spezza-in-verticale, ritaglio stretto
    ('adamrun', 'adam_run.jpeg', 3, 0, 0.30, 'c', 8), ('salomonrun', 'salomon_run.jpeg', 3, 0, 0.30, 'c', 8),
    ('weld', 'fabbrica.jpeg', 3, 0, 0.30, 'c', 7), ('press', 'fabbrica.jpeg', 3, 1, 0.30, 'c', 7), ('belt', 'fabbrica.jpeg', 3, 2, 0.30, 'c', 7),
    ('zwalk', 'zombie.jpeg', 3, 0, 0.30, 'c', 7), ('zjump', 'zombie.jpeg', 3, 1, 0.30, 'c', 5), ('zspit', 'zombie.jpeg', 3, 2, 0.30, 'c', 6, (0, 5)), ('slime', 'zombie.jpeg', 3, 2, 0.30, 'x', 6, (5, 6), True),
    ('cam', 'citta.jpeg', 3, 0, 0.30, 'c', 8), ('car', 'citta.jpeg', 3, 1, 0.30, 'c', 8), ('sem', 'citta.jpeg', 3, 2, 0.30, 'c', 8),
    ('sat', 'orbita.jpeg', 3, 0, 0.30, 'c', 8), ('mag', 'orbita.jpeg', 3, 1, 0.30, 'c', 8), ('astro', 'orbita.jpeg', 3, 2, 0.30, 'c', 8),
    ('zvig', 'zvar.jpeg', 3, 0, 0.30, 'c', 7), ('zimp', 'zvar.jpeg', 3, 1, 0.30, 'c', 7), ('zast', 'zvar.jpeg', 3, 2, 0.30, 'c', 7),
    ('m2', 'mini12.jpeg', 2, 0, 0.30, 'c', 8), ('m3', 'mini12.jpeg', 2, 1, 0.30, 'c', 8), ('m4', 'mini34.jpeg', 2, 0, 0.30, 'c', 8), ('m5', 'mini34.jpeg', 2, 1, 0.30, 'c', 8),
    ('ghost', 'nucleo.jpeg', 3, 0, 0.30, 'c', 8), ('glitch', 'nucleo.jpeg', 3, 1, 0.30, 'c', 8), ('repl', 'nucleo.jpeg', 3, 2, 0.30, 'c', 8)] + \
    [('blk%d' % (i + 1), 'tiles.jpeg', 5, i, 0.30, 'x', 2, (0, 1), False, True) for i in range(5)] + [('pl%d' % (i + 1), 'tiles.jpeg', 5, i, 0.30, 'x', 2, (1, 2), False, True) for i in range(5)]

def run_auto(name, fn, rows, row, sc, mode, exp=None, sl=None, vs=False, tight=False):
    arr = strip(Image.open(os.path.join(ROOT, 'sprite-progetti', fn))); H, W = arr.shape[:2]; rh = H / rows
    if mode == 'g':  # separa le pose che si toccano: taglio nel punto piu' sottile tra una e l'altra
        band = arr[int(row * rh):int((row + 1) * rh), :, 3]; dens = (band > 25).sum(axis=0); nz = np.nonzero(dens)[0]; pitch = (nz[-1] - nz[0]) / exp
        for i in range(1, exp):
            lo, hi = int(nz[0] + pitch * (i - 0.25)), int(nz[0] + pitch * (i + 0.25)); zero = [x for x in range(lo, hi) if dens[x] == 0]
            if not zero: cut = lo + int(np.argmin(dens[lo:hi])); band[:, cut - 5:cut + 6] = 0
    lab, n = ndi.label(ndi.binary_dilation(arr[..., 3] > 25, iterations=4)); cy = np.array(ndi.center_of_mass(arr[..., 3] > 25, lab, range(1, n + 1)))[:, 0]
    mine = [k + 1 for k in range(n) if min(rows - 1, int(cy[k] // rh)) == row]
    m = np.isin(lab, mine) & (arr[..., 3] > 40); prof = m.any(axis=0); xs = np.nonzero(prof)[0]
    def mkruns(GAP):
        rr = []; st = pv = xs[0]
        for x in xs[1:]:
            if x - pv > GAP: rr.append((st, pv)); st = x
            pv = x
        rr.append((st, pv)); return rr
    runs = mkruns(36)
    if exp:
        runs = mkruns(2); dens = ndi.uniform_filter1d(m.sum(axis=0).astype(float), 15)
        while len(runs) > exp:  # unisce i due pezzi piu' vicini
            g = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]; k = int(np.argmin(g)); runs[k:k + 2] = [(runs[k][0], runs[k + 1][1])]
        while len(runs) < exp:  # taglia il piu' largo nella valle di densita'
            k = int(np.argmax([r[1] - r[0] for r in runs])); x0, x1 = runs[k]; lo, hi = x0 + (x1 - x0) // 4, x1 - (x1 - x0) // 4
            cut = lo + int(np.argmin(dens[lo:hi + 1])); runs[k:k + 1] = [(x0, cut), (cut + 1, x1)]
    if mode == 'g':  # le pose sono i pezzi grandi; viti, scintille e stelline vanno al pezzo grande piu' vicino
        ob = ndi.find_objects(lab); size = {k: int(m[ob[k - 1]][lab[ob[k - 1]] == k].sum()) for k in mine}
        big = sorted(sorted(mine, key=lambda k: -size[k])[:exp], key=lambda k: ob[k - 1][1].start)
        ext = [[ob[k - 1][1].start, ob[k - 1][1].stop - 1] for k in big]
        core = [tuple(e) for e in ext]
        for k in mine:
            if k in big or size[k] == 0: continue
            a0, a1 = ob[k - 1][1].start, ob[k - 1][1].stop - 1
            j = int(np.argmin([max(c0 - a1, a0 - c1, 0) for c0, c1 in core])); ext[j] = [min(ext[j][0], a0), max(ext[j][1], a1)]
        assert min(size[k] for k in big) > 0.25 * max(size[k] for k in big), '%s: pose che si toccano' % name
        runs = [tuple(e) for e in ext]
    allruns = len(runs)
    if sl: runs = runs[sl[0]:sl[1]]
    boxes = []
    for (x0, x1) in runs:
        sub = m[:, x0:x1 + 1]; yy = np.nonzero(sub.any(axis=1))[0]
        parts = [(yy.min(), yy.max())]
        if vs:  # spezza dove c'e' il vuoto verticale piu' grande
            gaps = np.diff(yy); g = int(np.argmax(gaps)); parts = [(yy[0], yy[g]), (yy[g + 1], yy[-1])]
        for (y0, y1) in parts:
            ss = m[y0:y1 + 1, x0:x1 + 1]; yy2, xx2 = np.nonzero(ss); bx0, bx1 = xx2.min() + x0, xx2.max() + x0
            top = yy2 < yy2.min() + 0.35 * (yy2.max() - yy2.min() + 1)
            hx = float(np.median(xx2[top]) + x0) if mode == 'c' else (bx0 + bx1) / 2
            boxes.append((bx0, y0, bx1 + 1, y1 + 1, hx))
    if mode == 'l':  # ancora al bordo sinistro (la coda): le fiamme davanti non spostano il corpo
        half = (boxes[0][2] - boxes[0][0]) / 2; boxes = [(a, b, c, d, a + half) for (a, b, c, d, _) in boxes]
    if mode == 'g':  # foglio a griglia regolare: stessa posizione nella cella, in orizzontale (pose pulite) e in verticale
        k, q = np.polyfit(CLEAN, [(boxes[i][0] + boxes[i][2]) / 2 for i in CLEAN], 1)
        boxes = [(a, b, c, d, k * i + q) for i, (a, b, c, d, _) in enumerate(boxes)]
    keepmask = np.zeros(m.shape, bool)
    for (x0, y0, x1, y1, _) in boxes: keepmask[y0:y1, x0:x1] = True
    arr2 = arr.copy(); arr2[..., 3] = np.where(np.isin(lab, mine) & keepmask, arr[..., 3], 0)
    if tight:
        x0, y0, x1, y1, hx = boxes[0]; fr = Image.fromarray(arr2[y0:y1, x0:x1], 'RGBA').convert('RGBa'); nw, nh = max(1, round((x1 - x0) * sc)), max(1, round((y1 - y0) * sc))
        fr = fr.resize((nw, nh), Image.LANCZOS).convert('RGBA'); fr.save(os.path.join(ROOT, 'assets', 'ch', name + '.webp'), quality=90, method=6); print(name, nw, 'x', nh)
        return "  %s: { f: 'ch/%s.webp', tw: %d, th: %d }," % (name, name, nw, nh)
    L = max(b[4] - b[0] for b in boxes) * sc; R = max(b[2] - b[4] for b in boxes) * sc; Hh = max(b[3] - b[1] for b in boxes) * sc
    floor = boxes[0][3]  # solo modo 'g': i piedi del primo fotogramma sono il pavimento della riga
    below = int(np.ceil(max(0, max(b[3] for b in boxes) - floor) * sc)) if mode == 'g' else 0
    if mode == 'g': Hh = (floor - min(b[1] for b in boxes)) * sc
    hw = int(np.ceil(max(L, R))) + 4; CW, CH = hw * 2, int(np.ceil(Hh)) + 10 + below; base = CH - 6 - below
    out = Image.new('RGBA', (CW * len(boxes), CH), (0, 0, 0, 0)); refH = 0
    for i, (x0, y0, x1, y1, hx) in enumerate(boxes):
        fr = Image.fromarray(arr2[y0:y1, x0:x1], 'RGBA').convert('RGBa'); nw, nh = max(1, round((x1 - x0) * sc)), max(1, round((y1 - y0) * sc))
        fr = fr.resize((nw, nh), Image.LANCZOS).convert('RGBA'); dy = int(round((y1 - floor) * sc)) if mode == 'g' else 0
        out.alpha_composite(fr, (int(round(CW / 2 - (hx - x0) * sc)) + i * CW, base - nh + dy))
        if i == 0: refH = nh
    out.save(os.path.join(ROOT, 'assets', 'ch', name + '.webp'), quality=90, method=6)
    print(name, 'frame', len(boxes), '(run riga', allruns, ') cella', CW, 'x', CH, 'refH', refH)
    return "  %s: { f: 'ch/%s.webp', cols: %d, cw: %d, ch: %d, base: %d, refH: %d }," % (name, name, len(boxes), CW, CH, base, refH)

def run_cerbero():
    """Boss Firewall: riga 1 camminata (0-5), accovacciato, balzo; riga 2 fermo, ruggito, soffio, fuoco a terra, coda, colpito, stordito, sconfitto."""
    global HOLES
    # buchi bianchi tra le zampe, tranne che nel fotogramma "colpito" (e' bianco di suo)
    HOLES = lambda ys, xs, H, W: not (ys.mean() > H / 2 and 0.61 < xs.mean() / W < 0.74)
    out = [run_auto('cerb%d' % (r + 1), 'cerbero.jpeg', 2, r, 0.48, 'l', 8) for r in range(2)]
    HOLES = None
    return out

# Boss con pose complete: nome, file, righe del foglio, pose per riga, scala
BOSSES = [('forg', 'forgia.jpeg', 2, 8, 0.45), ('pan', 'panopticon.jpeg', 2, 8, 0.45), ('stl', 'satellite.jpeg', 2, 8, 0.45)]

def run_bosses():
    """Riga = un foglio (<nome>1, <nome>2...). La posa 'colpito' e' bianca di suo e l'ologramma di A.I.D.A. pure: li' niente buchi."""
    global THR, HOLES, CLEAN
    out, old = [], THR
    for name, fn, rows, cols, sc in BOSSES:
        for r in range(rows):
            THR = 225
            CLEAN = [0, 1, 5] if name == 'aid' else list(range(6))
            hit = None if r == 0 else 5
            if name == 'aid': hit, HOLES = 4, None
            HOLES = None if (name == 'aid' and r == 2) else (lambda ys, xs, H, W, hit=hit, cols=cols: len(ys) > 500 and (hit is None or not (hit / cols < xs.mean() / W < (hit + 1) / cols)))
            out.append(run_auto('%s%d' % (name, r + 1), fn, rows, r, sc, 'g', cols))
    THR, HOLES = old, None
    return out

def run_continua():
    """Principessa in gabbia: conto alla rovescia 9, 7, 5, 3, 1 e game over."""
    global THR
    THR, old = 232, THR
    out = [run_auto('cont', 'continua.jpeg', 1, 0, 0.55, 'x', 6)]
    THR = old
    return out

def run_oscuri():
    """Principi oscuri: riga 1 corsa, riga 2 salto, riga 3 fermo/spari. Tutte le righe hanno la stessa scala."""
    return [run_auto('%s%d' % (name, r + 1), fn, 3, r, 0.30, 'c', 8) for name, fn in (('dadam', 'adam_oscuro.jpeg'), ('dsal', 'salomon_oscuro.jpeg')) for r in range(3)]

# contorni (sul foglio visto a 2576 px, prima scala) della parte vicina a chi guarda e del suo vetro
def _z(punti): return [(710 + x / 3, 40 + y / 3) for x, y in punti]
FRONTE = _z([(95, 180), (105, 115), (170, 92), (335, 122), (430, 170), (565, 285), (705, 395), (850, 530), (945, 578), (1060, 598), (1110, 645), (1125, 720), (1105, 785), (1080, 800), (1080, 838), (1010, 852), (690, 782), (290, 430), (125, 395), (125, 260), (95, 225)])
VETRO = _z([(130, 140), (180, 118), (330, 145), (440, 215), (560, 315), (850, 555), (950, 605), (1050, 620), (1085, 665), (1090, 720), (1040, 760), (850, 690), (340, 265), (240, 225), (150, 235)])

def run_humanity():
    """La principessa del bonus stage. Soglia alta: capelli e vestito sono chiarissimi."""
    global THR
    old, THR = THR, 232
    try: return [run('hum', 'humanity.jpeg', 4, 3, 0.30, 'c')]
    finally: THR = old

def run_celle(name, fn, righe, xs, sc=0.30):
    """Una riga di pose con confini dati a mano (sul foglio visto a 2576 px). Ogni pezzo va alla cella che contiene il suo centro;
    le pose si allineano sulla linea dei piedi della riga e sul centro della testa."""
    arr = strip(Image.open(os.path.join(ROOT, 'sprite-progetti', fn))); k = arr.shape[1] / 2576
    lab, n = ndi.label(ndi.binary_dilation(arr[..., 3] > 25, iterations=3))
    centri = ndi.center_of_mass(arr[..., 3] > 25, lab, range(1, n + 1))
    pose = []
    for (y0, y1) in righe:
        for i in range(len(xs) - 1):
            ids = [j + 1 for j, (cy, cx) in enumerate(centri) if y0 * k <= cy < y1 * k and xs[i] * k <= cx < xs[i + 1] * k]
            m = np.isin(lab, ids) & (arr[..., 3] > 25); yy, xx = np.nonzero(m)
            top = yy < yy.min() + 0.3 * (yy.max() - yy.min())
            pose.append((m, xx.min(), yy.min(), xx.max() + 1, yy.max() + 1, float(np.median(xx[top]))))
    basi = [max(p[4] for p in pose[r * (len(xs) - 1):(r + 1) * (len(xs) - 1)]) for r in range(len(righe))]
    n1 = len(xs) - 1
    hw = int(np.ceil(max(max(p[5] - p[1], p[3] - p[5]) for p in pose) * sc)) + 4
    alto = int(np.ceil(max(basi[i // n1] - p[2] for i, p in enumerate(pose)) * sc)) + 10
    cw, base = hw * 2, alto - 6
    out = Image.new('RGBA', (cw * n1, alto * len(righe)))
    for i, (m, x0, y0, x1, y1, hx) in enumerate(pose):
        fr = arr[y0:y1, x0:x1].copy(); fr[..., 3] = np.where(m[y0:y1, x0:x1], fr[..., 3], 0)
        nw, nh = max(1, round((x1 - x0) * sc)), max(1, round((y1 - y0) * sc))
        im = Image.fromarray(fr, 'RGBA').convert('RGBa').resize((nw, nh), Image.LANCZOS).convert('RGBA')
        out.alpha_composite(im, ((i % n1) * cw + int(round(hw - (hx - x0) * sc)), (i // n1) * alto + base - round((basi[i // n1] - y0) * sc)))
    out.save(os.path.join(ROOT, 'assets', 'ch', name + '.webp'), quality=90, method=6)
    refH = round((pose[0][4] - pose[0][2]) * sc)
    return "  %s: { f: 'ch/%s.webp', cols: %d, cw: %d, ch: %d, base: %d, refH: %d }," % (name, name, n1, cw, alto, base, refH)

def run_segreto():
    """Mister Perbene (3 righe da 8), i gemelli Din e Don (una riga da 8 ciascuno) e lo sfondo del giardino."""
    Image.open(os.path.join(ROOT, 'sprite-progetti', 'giardino.jpeg')).convert('RGB').resize((1081, 608), Image.LANCZOS).save(os.path.join(ROOT, 'assets', 'bg', 'segreto.webp'), quality=84, method=6)
    global HOLES
    HOLES = lambda ys, xs, H, W: len(ys) > 450 and ys.mean() % (H / 3) > 0.16 * H     # bianco chiuso tra braccia, gambe e cavo (non il viso)
    try: vic = run_celle('vic', 'perbene.jpeg', [(60, 515), (515, 950), (950, 1420)], [0, 400, 695, 995, 1285, 1580, 1840, 2200, 2576])
    finally: HOLES = None
    return [vic,
            run_celle('din', 'gemelli.jpeg', [(250, 750)], [0, 420, 725, 1030, 1270, 1580, 1925, 2180, 2576]),
            run_celle('don', 'gemelli.jpeg', [(950, 1420)], [0, 420, 725, 1030, 1270, 1580, 1915, 2180, 2576])]

def run_rosse():
    """Le sfere di Salomon: lo stesso foglio degli effetti, virato in rosso."""
    im = Image.open(os.path.join(ROOT, 'assets', 'ch', 'fx.webp')).convert('RGBA')
    h, s, v = im.convert('RGB').convert('HSV').split()
    rosso = Image.merge('HSV', (h.point(lambda x: 253), s.point(lambda x: min(255, int(x * 1.35))), v)).convert('RGBA')
    rosso.putalpha(im.getchannel('A'))
    rosso.save(os.path.join(ROOT, 'assets', 'ch', 'fxr.webp'), quality=90, method=6)
    return "  fxr: { f: 'ch/fxr.webp', cols: 5, cw: 188, ch: 183, base: 177, refH: 143 },"

def run_pezzi():
    """Il nastro di ogni mondo. Coordinate sul foglio visto a 2576 px."""
    def foglio(fn):
        a = strip(Image.open(os.path.join(ROOT, 'sprite-progetti', fn))); return a, a.shape[1] / 2576
    def pezzo(a, k, box, stringi=True):
        im = Image.fromarray(a[int(box[1] * k):int(box[3] * k), int(box[0] * k):int(box[2] * k)], 'RGBA')
        return im.crop(im.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()) if stringi else im
    def salva(im, name):
        im.save(os.path.join(ROOT, 'assets', 'ch', name + '.webp'), quality=90, method=6)
    def scala_a(im, sc):
        return im.convert('RGBa').resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS).convert('RGBA')
    righe = []
    a, k = foglio('nastri_zone.jpeg')
    for z, (y0, y1) in enumerate([(140, 325), (400, 590), (675, 850), (945, 1140), (1210, 1390)]):
        parti = [pezzo(a, k, (x0, y0, x1, y1), False) for x0, x1 in [(645, 765), (793, 904), (930, 1110)]]
        alfa = np.maximum.reduce([np.array(q.getchannel('A')).max(axis=1) for q in parti]); ys = np.nonzero(alfa > 40)[0]
        parti = [q.crop((0, ys.min(), q.width, ys.max() + 1)) for q in parti]
        for i in (0, 2):
            parti[i] = parti[i].crop((parti[i].getchannel('A').getbbox()[0], 0, parti[i].getchannel('A').getbbox()[2], parti[i].height))
        sc = 56 / parti[1].height   # doppia risoluzione: in gioco e' alto 28
        parti = [scala_a(q, sc) for q in parti]
        out = Image.new('RGBA', (sum(q.width for q in parti), 56)); x = 0
        for q in parti: out.alpha_composite(q, (x, 0)); x += q.width
        salva(out, 'nastro%d' % (z + 1))
        righe.append("  nastro%d: { f: 'ch/nastro%d.webp', sx: %d, mz: %d, dx: %d }," % (z + 1, z + 1, parti[0].width, parti[1].width, parti[2].width))
    return righe

def run_rampe():
    """Scale mobili e scivoli, uno per mondo. tx,ty,bx,by = capi del percorso su cui si cammina (coordinate nella cella).
    Le misure qui sotto sono prese sul foglio visto a 2576 px di larghezza."""
    out = []
    def prepara(fn, ruggine):
        a = np.array(Image.open(os.path.join('sprite-progetti', fn)).convert('RGB')); k = a.shape[1] / 2576
        chiaro = a.min(axis=2) >= 244
        lab, n = ndi.label(chiaro)
        bordo = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1])
        sfondo = np.isin(lab, list(bordo - {0}))
        # nella scala della fonderia il bianco chiuso tra catene e gradini e' un buco
        lab2, n2 = ndi.label(a.min(axis=2) >= 236)
        aree = np.bincount(lab2.ravel()); y0, y1 = int(320 * k), int(600 * k)
        buchi = np.isin(lab2, np.nonzero(aree > 120)[0]) & (lab2 > 0) & ruggine
        buchi[:y0] = False; buchi[y1:] = False
        buchi = ndi.binary_dilation(buchi, iterations=3) & (a.min(axis=2) >= 190)   # via anche l'alone chiaro attorno ai buchi
        # il contorno dei disegni e' scuro: si rosicchiano i pixel chiari di bordo rimasti dallo sfondo bianco
        via = sfondo | buchi
        for _ in range(3): via |= ndi.binary_dilation(via) & (a.min(axis=2) >= 175)
        fg, m = ndi.label(~via, structure=np.ones((3, 3)))
        boxes = ndi.find_objects(fg)
        return a, k, fg, [(i + 1, b) for i, b in enumerate(boxes) if (fg[b] == i + 1).sum() > 12]
    def taglia(a, k, fg, comps, col_x, col_w, riga_y, riga_h):
        cell = []
        for x0 in col_x:
            W, H = int(col_w * k), int(riga_h * k); ox, oy = int(x0 * k), int(riga_y * k)
            ids = [i for i, b in comps if ox <= (b[1].start + b[1].stop) / 2 < ox + W and oy <= (b[0].start + b[0].stop) / 2 < oy + H]
            m = np.isin(fg, ids); ys, xs = np.nonzero(m); cell.append((m, ox, oy, xs.min() - ox, ys.min() - oy, xs.max() + 1 - ox, ys.max() + 1 - oy))
        return cell
    def poligono(shape, punti, k, ox, oy):
        im = Image.new('1', (shape[1], shape[0]), 0); ImageDraw.Draw(im).polygon([(x * k - ox, y * k - oy) for x, y in punti], fill=1); return np.array(im)
    def salva(a, k, cell, name, pts, z, scala):
        """Due disegni con la stessa geometria: quello dietro e (nome + 'f') cio' che sta davanti a chi ci cammina."""
        x0 = min(c[3] for c in cell); y0 = min(c[4] for c in cell); x1 = max(c[5] for c in cell); y1 = max(c[6] for c in cell)
        rid = 0.75; w, ch = x1 - x0, y1 - y0
        (tx, ty), (bx, by) = [(px * k - cell[0][1] - x0, py * k - cell[0][2] - y0) for px, py in pts]
        stringi = 0.5 if scala else 1.0   # i pianerottoli del disegno sono troppo lunghi per il percorso
        tagli = [0, int(tx), int(bx), w]; fatt = [stringi, 1.0, stringi]
        larghi = [max(1, int((tagli[i + 1] - tagli[i]) * fatt[i] * rid)) for i in range(3)]
        cw, ch2 = sum(larghi), int(ch * rid)
        def monta(rgba):
            out_ = Image.new('RGBA', (cw, ch2)); x = 0
            for i in range(3):
                out_.paste(rgba.crop((tagli[i], 0, tagli[i + 1], ch)).resize((larghi[i], ch2), Image.LANCZOS), (x, 0)); x += larghi[i]
            return out_
        dietro, davanti = Image.new('RGBA', (cw * len(cell), ch2)), Image.new('RGBA', (cw * len(cell), ch2))
        for f, (m, ox, oy, *_) in enumerate(cell):
            box = (ox + x0, oy + y0, ox + x1, oy + y1)
            rgba = np.array(Image.fromarray(np.dstack([a, np.where(m, 255, 0).astype(np.uint8)]), 'RGBA').crop(box))
            if scala:   # corrimano vicino, vetro (semitrasparente) e fiancata
                dy = z * 272.7
                fuori = poligono(rgba.shape, [(x, y + dy) for x, y in FRONTE], k, box[0], box[1])
                vetro = poligono(rgba.shape, [(x, y + dy) for x, y in VETRO], k, box[0], box[1]) & (rgba[..., :3].min(axis=2) > 165)
                alfa = np.where(fuori, rgba[..., 3], 0); alfa[vetro & (alfa > 0)] = 90
            else:       # la parte di canale sotto il percorso
                yy, xx = np.mgrid[0:ch, 0:w]; sotto = yy > ty + (by - ty) * (xx - tx) / (bx - tx) + 3 * k
                alfa = np.where(sotto, (rgba[..., 3] * 0.75).astype(np.uint8), 0)
            fr = rgba.copy(); fr[..., 3] = alfa
            dietro.paste(monta(Image.fromarray(rgba, 'RGBA')), (f * cw, 0)); davanti.paste(monta(Image.fromarray(fr, 'RGBA')), (f * cw, 0))
        ntx = int(tx * stringi * rid); nbx = ntx + int((bx - tx) * rid)
        for nome, im in ((name, dietro), (name + 'f', davanti)):
            im.save('assets/ch/%s.webp' % nome, quality=90)
            out.append('  %s: { f: \'ch/%s.webp\', cols: %d, cw: %d, ch: %d, base: %d, refH: %d, tx: %d, ty: %d, bx: %d, by: %d },' % (nome, nome, len(cell), cw, ch2, ch2, ch2, ntx, ty * rid, nbx, by * rid))
    rug = np.ones((1, 1), bool)
    a, k, fg, comps = prepara('rampe.jpeg', rug)
    for z, y in enumerate((35, 308, 580, 852, 1122)):
        salva(a, k, taglia(a, k, fg, comps, [690], 560, y, 300), 'scala%d' % (z + 1), [(840, 115 + z * 272.7), (1040, 263 + z * 272.7)], z, True)
    a, k, fg, comps = prepara('scivoli_anim.jpeg', np.ones((1, 1), bool))
    for z, y in enumerate((35, 310, 582, 852, 1124)):
        salva(a, k, taglia(a, k, fg, comps, [70, 685, 1347, 1949], 590, y, 300), 'scivolo%d' % (z + 1), [(232, 120 + z * 272.5), (500, 276 + z * 272.5)], z, False)
    return out

def run_trampolini():
    """Trampolino per ogni mondo: fermo, schiacciato, lancio, ritorno. Coordinate sul foglio visto a 2576 px."""
    a = strip(Image.open(os.path.join(ROOT, 'sprite-progetti', 'trampolini.jpeg'))); k = a.shape[1] / 2576
    righe = []; sc = 128 / (335 * k)
    bianco, n = ndi.label((a[..., 3] > 40) & (a[..., :3].min(axis=2) > 238))   # le chiazze chiuse tra molle e sostegni
    grandi = np.nonzero(ndi.sum(np.ones(bianco.shape), bianco, range(1, n + 1)) > 200 * k * k)[0] + 1
    a[..., 3] = np.where(np.isin(bianco, grandi), 0, a[..., 3])
    for z, (y0, y1) in enumerate([(85, 335), (370, 605), (625, 875), (900, 1150), (1170, 1425)]):
        pose = []
        for cx in (510, 920, 1330, 1740):
            im = Image.fromarray(a[int(y0 * k):int(y1 * k), int((cx - 200) * k):int((cx + 200) * k)], 'RGBA')
            box = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox(); im = im.crop(box)
            pose.append(im.convert('RGBa').resize((round(im.width * sc), round(im.height * sc)), Image.LANCZOS).convert('RGBA'))
        cw = max(p.width for p in pose) + 4; ch = max(p.height for p in pose) + 4
        out = Image.new('RGBA', (cw * 4, ch))
        for i, p in enumerate(pose): out.alpha_composite(p, (i * cw + (cw - p.width) // 2, ch - 2 - p.height))
        name = 'molla%d' % (z + 1); out.save(os.path.join(ROOT, 'assets', 'ch', name + '.webp'), quality=90, method=6)
        righe.append("  %s: { f: 'ch/%s.webp', cols: 4, cw: %d, ch: %d, base: %d, refH: %d }," % (name, name, cw, ch, ch - 2, pose[0].height))
    return righe

def run_trappole():
    """Pedane delle torri: da integre sembrano tutte uguali. Integra, incrinata, spaccata, crollo, monconi."""
    a = strip(Image.open(os.path.join(ROOT, 'sprite-progetti', 'trappole.jpeg'))); k = a.shape[1] / 2576
    righe = []
    for z, (y0, y1) in enumerate([(188, 425), (438, 672), (690, 925), (938, 1180), (1190, 1430)]):
        celle = [Image.fromarray(a[int(y0 * k):int(y1 * k), int((cx - 195) * k):int((cx + 195) * k)], 'RGBA') for cx in (503, 895, 1287, 1679, 2070)]
        box = celle[0].getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        sc = 192 / (box[2] - box[0])
        def buchi(c):   # il bianco rimasto chiuso nei triangoli del traliccio (sotto il piano)
            p = np.array(c); sotto = np.arange(p.shape[0])[:, None] > box[1] + 0.56 * (box[3] - box[1])
            p[..., 3] = np.where(sotto & (p[..., :3].min(axis=2) > 236), 0, p[..., 3]); return Image.fromarray(p, 'RGBA')
        celle = [buchi(c) for c in celle]
        celle = [c.convert('RGBa').resize((round(c.width * sc), round(c.height * sc)), Image.LANCZOS).convert('RGBA') for c in celle]
        cw, ch = celle[0].size; out = Image.new('RGBA', (cw * 5, ch))
        for i, c in enumerate(celle): out.alpha_composite(c, (i * cw, 0))
        name = 'trap%d' % (z + 1); out.save(os.path.join(ROOT, 'assets', 'ch', name + '.webp'), quality=90, method=6)
        righe.append("  %s: { f: 'ch/%s.webp', cw: %d, ch: %d, iw: 192, ih: %d, top: %d }," % (name, name, cw, ch, round((box[3] - box[1]) * sc), round(box[1] * sc) + 8))
    return righe

def run_food():
    """Piatti: hanno parti molto chiare (pasta, panna), quindi serve una soglia dello sfondo piu' severa."""
    global THR
    THR, old = 232, THR
    out = [run_auto('food%d' % (r + 1), 'piatti.jpeg', 2, r, 0.30, 'x', 5) for r in range(2)]
    THR = old
    return out

def run_bonus():
    """Bonus stage: 10 robot (2 righe da 5), portale aperto (ultimo fotogramma) e sfondo."""
    out = [run_auto('gad%d' % (r + 1), 'bonus_oggetti.jpeg', 2, r, 0.30, 'x', 5) for r in range(2)]
    # via il frammento di penna del tablet finito nella cella accanto (lo smartwatch)
    p = os.path.join(ROOT, 'assets', 'ch', 'gad1.webp'); a = np.array(Image.open(p).convert('RGBA')); cw = a.shape[1] // 5
    cell = a[:, 4 * cw:]; lab, n = ndi.label(cell[..., 3] > 10)
    for k in range(1, n + 1):
        ys, xs = np.nonzero(lab == k)
        if len(xs) < 250 and xs.min() < cw // 6: cell[..., 3][lab == k] = 0
    Image.fromarray(a).save(p, quality=90, method=6)
    arr = strip(Image.open(os.path.join(ROOT, 'sprite-progetti', 'portale.jpeg'))); x = int(arr.shape[1] * 0.70)
    fr = Image.fromarray(arr[:, x:], 'RGBA'); fr = fr.crop(fr.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    fr = fr.resize((round(fr.width * 0.30), round(fr.height * 0.30)), Image.LANCZOS)
    fr.save(os.path.join(ROOT, 'assets', 'ch', 'portal.webp'), quality=90, method=6)
    out.append("  portal: { f: 'ch/portal.webp', cols: 1, cw: %d, ch: %d, base: %d, refH: %d }," % (fr.width, fr.height, fr.height, fr.height))
    Image.open(os.path.join(ROOT, 'sprite-progetti', 'bonus_bg.jpeg')).convert('RGB').resize((1280, 720), Image.LANCZOS).save(os.path.join(ROOT, 'assets', 'bg', 'bonus.webp'), quality=82, method=6)
    return out

def run_soldati():
    """Soldati: 'sold' 12 pose (foglio bianco), gli altri tre una riga da 4 (foglio gia' trasparente). Celle allineate ai piedi e centrate sulla testa."""
    def pulisci(a):   # via i puntini sparsi intorno ai lampi
        lab, n = ndi.label(ndi.binary_dilation(a[..., 3] > 40, iterations=3))
        area = ndi.sum(a[..., 3] > 40, lab, range(1, n + 1)); via = np.concatenate([[False], area < 250])
        a[..., 3] = np.where(via[lab] | (a[..., 3] <= 40), 0, a[..., 3]); return a
    def scrivi(name, celle):
        fr = []
        for a in celle:
            yy, xx = np.nonzero(a[..., 3] > 40); y0, y1, x0, x1 = yy.min(), yy.max() + 1, xx.min(), xx.max() + 1
            hx = float(np.median(xx[yy < y0 + 0.3 * (y1 - y0)])); fr.append((a[y0:y1, x0:x1], hx - x0))
        sc = 123.0 / fr[0][0].shape[0]
        hw = int(np.ceil(max(max(h, f.shape[1] - h) for f, h in fr) * sc)) + 4; CW, CH = hw * 2, int(np.ceil(max(f.shape[0] for f, h in fr) * sc)) + 10; base = CH - 6
        out = Image.new('RGBA', (CW * 4, CH * ((len(fr) + 3) // 4)), (0, 0, 0, 0))
        for i, (f, h) in enumerate(fr):
            im = Image.fromarray(f, 'RGBA').convert('RGBa'); nw, nh = max(1, round(f.shape[1] * sc)), max(1, round(f.shape[0] * sc))
            out.alpha_composite(im.resize((nw, nh), Image.LANCZOS).convert('RGBA'), (int(round(CW / 2 - h * sc)) + (i % 4) * CW, base - nh + (i // 4) * CH))
        out.save(os.path.join(ROOT, 'assets', 'ch', name + '.webp'), quality=90, method=6)
        return "  %s: { f: 'ch/%s.webp', cols: 4, cw: %d, ch: %d, base: %d, refH: 123 }," % (name, name, CW, CH, base)
    global HOLES
    HOLES = lambda ys, xs, H, W: len(ys) > 400 and ys.mean() % 510 > 250   # il bianco chiuso nelle cinghie, non occhi e denti
    a = strip(Image.open(os.path.join(ROOT, 'sprite-progetti', 'soldato.jpeg'))); HOLES = None
    righe = [pulisci(a[r * 510:(r + 1) * 510, c * 680:(c + 1) * 680].copy()) for r in range(3) for c in range(4)]
    res = [scrivi('sold', righe)]
    b = np.array(Image.open(os.path.join(ROOT, 'sprite-progetti', 'soldati.png')).convert('RGBA')); xs = [0, 650, 1230, 2065, 2720]
    for r, name in enumerate(['assalto', 'bazooka', 'cecchino']):
        res.append(scrivi(name, [pulisci(b[r * 510:(r + 1) * 510, xs[c]:xs[c + 1]].copy()) for c in range(4)]))
    return res

def run_armi(nomi=('bomba', 'disco', 'mano')):
    """Bomba e disco: griglia 4x3, ogni fotogramma centrato nella cella (la scia del disco e' centrata sul disco). boomH = lato dell'esplosione."""
    res = []
    for name in nomi:
        a = strip(Image.open(os.path.join(ROOT, 'sprite-progetti', name + '.jpeg'))); ch, cw = a.shape[0] // 3, a.shape[1] // 4; fr = []
        for r in range(3):
            for c in range(4):
                q = a[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw]; yy, xx = np.nonzero(q[..., 3] > 40); q = q[yy.min():yy.max() + 1, xx.min():xx.max() + 1]
                ax = q.shape[1] - fr[0][0].shape[0] / 2 if name == 'disco' and r == 1 else q.shape[1] / 2
                if r == 2 and c < 3 and name != 'mano':   # il lampo bianco al centro, che lo scontorno toglie insieme allo sfondo
                    h, w = q.shape[:2]; gy, gx = np.mgrid[0:h, 0:w]; d = np.hypot(gx - w / 2, gy - h / 2) / (min(h, w) * (0.3 if c < 2 else 0.22))
                    luce = Image.fromarray(np.dstack([np.full((h, w, 3), 255), np.clip(1.4 - d, 0, 1) * 235]).astype(np.uint8), 'RGBA'); luce.alpha_composite(Image.fromarray(q, 'RGBA')); q = np.array(luce)
                fr.append((q, ax))
        sc = 0.3
        hw = int(max(max(x, f.shape[1] - x) for f, x in fr) * sc) + 3; hh = int(max(f.shape[0] for f, x in fr) * sc / 2) + 3; CW, CH = hw * 2, hh * 2
        out = Image.new('RGBA', (CW * 4, CH * 3), (0, 0, 0, 0))
        for i, (f, ax) in enumerate(fr):
            im = Image.fromarray(f, 'RGBA').convert('RGBa'); nw, nh = max(1, round(f.shape[1] * sc)), max(1, round(f.shape[0] * sc))
            out.alpha_composite(im.resize((nw, nh), Image.LANCZOS).convert('RGBA'), ((i % 4) * CW + max(0, int(CW / 2 - ax * sc)), (i // 4) * CH + (CH - nh) // 2))
        out.save(os.path.join(ROOT, 'assets', 'ch', name + '.webp'), quality=90, method=6)
        res.append("  %s: { f: 'ch/%s.webp', cols: 4, cw: %d, ch: %d, base: %d, refH: %d, boomH: %d }," % (name, name, CW, CH, CH // 2, round(fr[0][0].shape[0] * sc), round(fr[9][0].shape[0] * sc)))
    return res

def run_nuovi():
    """I sei nemici nuovi: camminata (0-3), attacco (4-7), colpito e distrutto (8-11)."""
    return [run(n, n + '.jpeg', 4, 3, 0.30, m) for n, m in [('pinza', 'c'), ('martello', 'c'), ('robomba', 'x'), ('floppy', 'c'), ('cidi', 'x'), ('chiavetta', 'x')]]

def run_aida():
    """A.I.D.A. angelo: un foglio 4x3 da cui si compongono le tre forme del boss (fermo, moto, carica, attacco, colpito, sconfitto)."""
    global THR
    old, THR = THR, 238
    try: run('aida', 'aida_angelo.jpeg', 4, 3, 0.40, 'x')
    finally: THR = old
    foglio = os.path.join(ROOT, 'assets', 'ch', 'aida.webp'); im = Image.open(foglio).convert('RGBA'); cw, ch = im.width // 4, im.height // 3; righe = []
    for k, pose in enumerate([[0, 2, 5, 6, 8, 9], [1, 3, 4, 6, 9, 10], [11, 10, 10, 11, 10, 9]]):
        out = Image.new('RGBA', (cw * 6, ch), (0, 0, 0, 0))
        for i, f in enumerate(pose): out.paste(im.crop((f % 4 * cw, f // 4 * ch, f % 4 * cw + cw, f // 4 * ch + ch)), (i * cw, 0))
        out.save(os.path.join(ROOT, 'assets', 'ch', 'aid%d.webp' % (k + 1)), quality=90, method=6)
        righe.append("  aid%d: { f: 'ch/aid%d.webp', cols: 6, cw: %d, ch: %d, base: %d, refH: %d }," % (k + 1, k + 1, cw, ch, ch - 6, ch - 20))
    os.remove(foglio)
    return righe

def run_biblioteca():
    """Mondo 6: i sei personaggi dei classici (4x3: camminata, attacco, colpito e sconfitto), il piano di libri e il blocco del muro."""
    righe = [run(n, n + '.jpeg', 4, 3, 0.30, 'c') for n in ('dracula', 'sherlock', 'pinocchio', 'lupo', 'franky', 'chisciotte')]
    for nome, file, misura in [('pl6', 'piano_libri.jpeg', (190, 32)), ('blk6', 'blocco_libri.jpeg', (76, 76))]:
        arr = strip(Image.open(os.path.join(ROOT, 'sprite-progetti', file))); ys, xs = np.nonzero(arr[..., 3] > 40)
        Image.fromarray(arr[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA').resize(misura, Image.LANCZOS).save(os.path.join(ROOT, 'assets', 'ch', nome + '.webp'), quality=90, method=6)
        righe.append("  %s: { f: 'ch/%s.webp', tw: %d, th: %d }," % ((nome, nome) + misura))
    return righe

def run_papero():
    """Il mini-boss del 6-5 e i suoi pulcini (4x3). Il foglio del papero ha le righe della griglia: si cancellano prima."""
    im = np.array(Image.open(os.path.join(ROOT, 'sprite-progetti', 'papero.jpeg')).convert('RGB')); H, W = im.shape[:2]
    for i in range(5):
        x = i * W // 4; im[:, max(0, x - 6):x + 6] = 255
    for i in range(4):
        y = i * H // 3; im[max(0, y - 6):y + 6, :] = 255
    Image.fromarray(im).save(os.path.join(ROOT, 'sprite-progetti', 'papero_pulito.png'))
    return [run('papero', 'papero_pulito.png', 4, 3, 0.30, 'c'), run('pulcino', 'pulcini.jpeg', 4, 3, 0.20, 'c')]

def blu_acciaio(nome, verde=False):
    """L'armatura dei corazzati: il grigio del disegno diventa blu acciaio (occhi e spie, che sono colorati, restano)."""
    p = os.path.join(ROOT, 'assets', 'ch', nome + '.webp'); a = np.array(Image.open(p).convert('RGBA')).astype(float); rgb = a[..., :3]
    grigio = (rgb.max(axis=2) - rgb.min(axis=2) < 45) & (rgb.mean(axis=2) > 55)
    base = rgb
    if verde:   # i soldati: il verde militare (la pelle e il legno del fucile restano)
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        grigio = (g >= r * 0.9) & (g > b + 6) & (rgb.mean(axis=2) > 25); base = np.repeat(rgb.mean(axis=2)[..., None], 3, axis=2) * 1.08
    a[..., :3] = np.where(grigio[..., None], np.clip(base * [0.62, 0.86, 1.28], 0, 255), rgb)
    Image.fromarray(a.astype(np.uint8), 'RGBA').save(p, quality=90, method=6)

def bianchi_chiusi(nome, minimo=60):
    """Lo sfondo rimasto chiuso in un giro di cinghia: macchie bianche grandi (gli occhi sono molto piu' piccoli)."""
    p = os.path.join(ROOT, 'assets', 'ch', nome + '.webp'); a = np.array(Image.open(p).convert('RGBA'))
    lab, n = ndi.label((a[..., :3].min(axis=2) > 228) & (a[..., 3] > 40))
    area = ndi.sum(np.ones(lab.shape), lab, range(1, n + 1)); via = np.concatenate([[False], area >= minimo])
    a[..., 3] = np.where(ndi.binary_dilation(via[lab]) & (a[..., :3].min(axis=2) > 190), 0, a[..., 3])
    Image.fromarray(a, 'RGBA').save(p, quality=90, method=6)

def run_corazzati():
    """Versioni con l'armatura (4x3: intatta, crepata, pezzi che esplodono)."""
    riga = run('walkerc', 'walker_corazzato.jpeg', 4, 3, 0.30, 'c'); blu_acciaio('walkerc')
    sold = run('soldc', 'soldato_corazzato.jpeg', 4, 3, 0.30, 'c'); blu_acciaio('soldc', True)
    bianchi_chiusi('soldc')
    baz = run('bazc', 'bazooka_corazzato.jpeg', 4, 3, 0.30, 'c'); blu_acciaio('bazc', True); bianchi_chiusi('bazc')
    scudo = run('scudoc', 'scudo_corazzato.jpeg', 4, 3, 0.30, 'c')   # gia' blu di suo
    senza = run('scudono', 'scudo_senza.jpeg', 4, 1, 0.30, 'c')
    bianchi_chiusi('scudoc'); bianchi_chiusi('scudono')
    return [riga, sold, baz, scudo, senza]

if __name__ == '__main__':
    meta = [run(*s) for s in SHEETS] + [run_auto(*s) for s in AUTO] + run_bonus() + run_food() + run_cerbero() + run_bosses() + run_continua() + run_oscuri() + run_humanity() + run_segreto() + [run_rosse()] + run_pezzi() + run_rampe() + run_trampolini() + run_trappole() + run_soldati() + run_armi() + run_nuovi() + run_aida() + run_biblioteca() + run_papero() + run_corazzati()
    for i in range(1, 6):  # sfondi: 1280x720 webp
        Image.open(os.path.join(ROOT, 'sprite-progetti', 'bg%d.jpeg' % i)).convert('RGB').resize((1280, 720), Image.LANCZOS).save(os.path.join(ROOT, 'assets', 'bg', 'z%d.webp' % i), quality=82, method=6)
    open(os.path.join(ROOT, 'src', 'sprites.js'), 'w').write("// generato da tools/sheet.py\nwindow.SP = {\n" + "\n".join(meta) + "\n};\n")
