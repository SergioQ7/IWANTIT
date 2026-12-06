"""Vectoriza el logo original de I WANT IT (tools/logo/logo-original.jpg) con potrace.

Separa la bolsa, "I WANT IT", "Lo quieres? Lo tienes" y la barra, y escribe sus trazos
en tools/logo/parts.json (coordenadas en píxeles del recorte del logo original).
Uso: python3 tools/logo/trace_logo.py   (requiere: apt-get install potrace)
"""
import json, os, re, subprocess, tempfile
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'logo-original.jpg')
X0, Y0, X1, Y1 = 340, 145, 685, 525          # recorte alrededor del logo
S, U = 8, 2                                   # sobremuestreo y cuantización de potrace
PARTS = {'bag': (157, 365), 'word': (388, 449), 'tag': (457, 486), 'bar': (499, 514)}  # filas (imagen original)

A = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
H, W, _ = A.shape
L = 0.299 * A[..., 0] + 0.587 * A[..., 1] + 0.114 * A[..., 2]
gold = Image.fromarray(((A[..., 0] - A[..., 2] > 14) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))
m = np.asarray(gold) == 0
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
xn, yn = xx / W, yy / H
F = np.stack([np.ones_like(xn), xn, yn, xn * yn, xn ** 2, yn ** 2], -1)
coef, *_ = np.linalg.lstsq(F[m][::5], L[m][::5], rcond=None)
d = np.clip(L - F @ coef, 0, 255)[Y0:Y1, X0:X1]          # brillo sobre el fondo degradado
dim = Image.fromarray(d.astype(np.uint8), 'L')
lm = np.asarray(dim.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(2.5))).astype(np.float32)
alpha = np.clip(d / np.maximum(lm, 50), 0, 1)            # cobertura normalizada (0..1)
up = Image.fromarray((alpha * 255).astype(np.uint8), 'L').resize(((X1 - X0) * S, (Y1 - Y0) * S), Image.BICUBIC)
up = np.asarray(up.filter(ImageFilter.GaussianBlur(0.3 * S))) > 127

out = {'viewBox': [0, 0, X1 - X0, Y1 - Y0], 'transform': 'matrix(%g 0 0 %g 0 %g)' % (1 / (S * U), -1 / (S * U), Y1 - Y0), 'parts': {}}
with tempfile.TemporaryDirectory() as tmp:
    for name, (ya, yb) in PARTS.items():
        b = np.zeros_like(up)
        b[(ya - Y0) * S:(yb - Y0) * S] = up[(ya - Y0) * S:(yb - Y0) * S]
        pbm, svg = os.path.join(tmp, name + '.pbm'), os.path.join(tmp, name + '.svg')
        Image.fromarray(((~b) * 255).astype(np.uint8), 'L').convert('1').save(pbm)
        subprocess.run(['potrace', pbm, '-s', '-o', svg, '-u', str(U), '--turdsize', '60',
                        '--alphamax', '1.0', '--opttolerance', '0.5'], check=True)
        paths = re.findall(r'<path d="([^"]+)"', open(svg).read())
        ys, xs = np.where(b)
        out['parts'][name] = {'bbox': [round(xs.min() / S, 2), round(ys.min() / S, 2), round((xs.max() + 1) / S, 2), round((ys.max() + 1) / S, 2)],
                              'paths': [re.sub(r'\s+', ' ', p).strip() for p in paths]}
json.dump(out, open(os.path.join(HERE, 'parts.json'), 'w'))
print({k: (v['bbox'], len(v['paths']), sum(len(p) for p in v['paths'])) for k, v in out['parts'].items()})
