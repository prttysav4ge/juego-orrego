# -*- coding: utf-8 -*-
"""
TAREA 3 - paso 1 (solo lectura/diagnostico):
Detecta las regiones del HUD por componentes conectados del canal alfa y
dibuja sus bounding boxes etiquetados para ubicar coordenadas exactas.
No exporta piezas todavia.
"""
from PIL import Image, ImageDraw, ImageFont
import numpy as np
from scipy import ndimage
import os

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HUD = os.path.join(BASE, "HUD.png")
OUT = os.path.join(BASE, "assets_juego", "hud", "_analisis_componentes.png")

img = Image.open(HUD).convert("RGBA")
W, H = img.size
alpha = np.array(img.getchannel("A"))
mask = alpha > 10

# Componentes conectados (8-conectividad)
estructura = np.ones((3, 3), dtype=int)
labels, n = ndimage.label(mask, structure=estructura)
print(f"HUD: {W} x {H}  | componentes detectados (alfa>10): {n}")

slices = ndimage.find_objects(labels)
comps = []
for i, sl in enumerate(slices, start=1):
    if sl is None:
        continue
    ys, xs = sl
    x0, y0, x1, y1 = xs.start, ys.start, xs.stop, ys.stop
    area = int((labels[sl] == i).sum())
    comps.append((i, x0, y0, x1, y1, x1 - x0, y1 - y0, area))

# ordenar por area desc; ignorar ruido (<30 px)
comps = [c for c in comps if c[7] >= 30]
comps.sort(key=lambda c: -c[7])

print("\nidx  x0   y0   x1   y1    w    h     area")
print("-" * 50)
for (i, x0, y0, x1, y1, w, h, area) in comps:
    print(f"{i:>3}  {x0:>3}  {y0:>3}  {x1:>3}  {y1:>3}  {w:>4} {h:>4}  {area:>7}")

# Overlay anotado
canvas = img.copy()
draw = ImageDraw.Draw(canvas)
try:
    font = ImageFont.truetype("C:\\Windows\\Fonts\\arialbd.ttf", 14)
except Exception:
    font = ImageFont.load_default()

colores = [(255, 0, 0), (0, 120, 255), (0, 170, 0), (255, 140, 0),
           (200, 0, 200), (0, 180, 180), (120, 60, 200), (200, 120, 0)]
for k, (i, x0, y0, x1, y1, w, h, area) in enumerate(comps):
    col = colores[k % len(colores)] + (255,)
    draw.rectangle([x0, y0, x1 - 1, y1 - 1], outline=col, width=2)
    draw.text((x0 + 2, max(0, y0 - 15)), f"#{i}", fill=col, font=font)

canvas.save(OUT, "PNG")
print(f"\nOverlay guardado: assets_juego/hud/_analisis_componentes.png")
