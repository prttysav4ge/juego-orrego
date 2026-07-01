# -*- coding: utf-8 -*-
"""
TAREA 4 - Procesa los DOS assets nuevos (ya vienen con fondo transparente limpio):
  - antenor.png     -> retrato/personaje para menu y mentor del Nivel 3.
  - pieza_mapa.png  -> coleccionable pequeno del Nivel 1 (3 piezas).

Para cada uno: recorta al contorno real (bbox del alfa) y reescala (LANCZOS) a un
alto razonable de juego. NO quita fondo a mano (ya es transparente) y NO toca los
originales: solo lee la raiz y escribe en assets_juego/.

Genera un preview sobre fondo de cuadros para revisar la transparencia.
"""
from PIL import Image, ImageDraw, ImageFont
import os

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_PERS  = os.path.join(BASE, "assets_juego", "personajes")
OUT_ITEMS = os.path.join(BASE, "assets_juego", "items")
PREVIEW   = os.path.join(BASE, "assets_juego", "items", "preview_nuevos.png")
os.makedirs(OUT_PERS, exist_ok=True)
os.makedirs(OUT_ITEMS, exist_ok=True)

ALPHA_THRESHOLD = 10

# (archivo_origen, carpeta_salida, nombre_salida, alto_objetivo_px, nota_preview)
TAREAS = [
    ("antenor.png",    OUT_PERS,  "antenor",     440, "retrato (menu + mentor Nivel 3)"),
    ("pieza_mapa.png", OUT_ITEMS, "pieza_mapa",  128, "coleccionable Nivel 1 (3 piezas)"),
]


def fuente(size, bold=True):
    cand = ("arialbd.ttf", "arial.ttf") if bold else ("arial.ttf",)
    for n in cand + ("segoeui.ttf",):
        p = os.path.join("C:\\Windows\\Fonts", n)
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def bbox_contenido(img_rgba):
    alpha = img_rgba.getchannel("A")
    mask = alpha.point(lambda a: 255 if a >= ALPHA_THRESHOLD else 0)
    return mask.getbbox()


resultados = []
for archivo, out_dir, nombre, alto_obj, nota in TAREAS:
    img = Image.open(os.path.join(BASE, archivo)).convert("RGBA")
    w0, h0 = img.size
    bbox = bbox_contenido(img)
    recorte = img.crop(bbox)
    cw, ch = recorte.size
    escala = alto_obj / ch
    nw, nh = max(1, round(cw * escala)), alto_obj
    final = recorte.resize((nw, nh), Image.LANCZOS)
    salida = os.path.join(out_dir, nombre + ".png")
    final.save(salida, "PNG", optimize=True)
    rel = os.path.relpath(salida, BASE).replace("\\", "/")
    resultados.append(dict(nombre=nombre, orig=(w0, h0), bbox=bbox,
                           contenido=(cw, ch), final=(nw, nh), nota=nota,
                           img=final, rel=rel))

print("=" * 70)
print("TAREA 4 - Recorte + reescalado (assets nuevos)")
print("=" * 70)
for r in resultados:
    print(f"\n[{r['nombre']}]  {r['nota']}")
    print(f"    Original        : {r['orig'][0]} x {r['orig'][1]} px")
    print(f"    Contenido (bbox): {r['contenido'][0]} x {r['contenido'][1]} px  bbox={r['bbox']}")
    print(f"    Final           : {r['final'][0]} x {r['final'][1]} px  (escala {escala:.3f})")
    print(f"    Guardado        : {r['rel']}")

# --------------------- PREVIEW sobre fondo de cuadros ---------------------
ft, fn, fw = fuente(30), fuente(22), fuente(16)
COLS = 2
CELL_W, CELL_H = 430, 500
PAD, TIT_H, TXT_H = 26, 70, 84
W = COLS * CELL_W + PAD
H = TIT_H + CELL_H + TXT_H + PAD
canvas = Image.new("RGBA", (W, H), (240, 240, 244, 255))
cuadro = 18
for yy in range(0, H, cuadro):
    for xx in range(0, W, cuadro):
        if ((xx // cuadro) + (yy // cuadro)) % 2 == 0:
            canvas.paste((222, 226, 232, 255),
                         (xx, yy, min(xx + cuadro, W), min(yy + cuadro, H)))
d = ImageDraw.Draw(canvas)
d.text((PAD, 22), "Assets nuevos - previsualizacion sobre cuadros (transparencia)",
       fill=(25, 30, 42, 255), font=ft)

IMG_BOX = CELL_H - 40
for idx, r in enumerate(resultados):
    cx = PAD + idx * CELL_W
    cy = TIT_H
    pieza = r["img"]
    pw, ph = pieza.size
    esc = min((CELL_W - 2 * PAD) / pw, IMG_BOX / ph)
    dw, dh = max(1, int(pw * esc)), max(1, int(ph * esc))
    disp = pieza.resize((dw, dh), Image.LANCZOS)
    px = cx + (CELL_W - dw) // 2
    py = cy + (CELL_H - dh) // 2
    canvas.alpha_composite(disp, (px, py))
    d.rectangle([cx + 6, cy + 6, cx + CELL_W - PAD, cy + CELL_H - 6],
                outline=(40, 150, 60, 255), width=2)
    ty = cy + CELL_H + 6
    d.text((cx + 10, ty), f"{r['nombre']}.png   {r['final'][0]} x {r['final'][1]} px",
           fill=(25, 30, 42, 255), font=fn)
    d.text((cx + 10, ty + 30), r["nota"], fill=(70, 90, 120, 255), font=fw)
    d.text((cx + 10, ty + 54), r["rel"], fill=(120, 110, 90, 255), font=fw)

canvas.save(PREVIEW, "PNG", optimize=True)
print(f"\nPreview guardado: {os.path.relpath(PREVIEW, BASE)}  ({W} x {H} px)")
