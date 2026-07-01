# -*- coding: utf-8 -*-
"""
TAREA 3 - exportacion final con las decisiones del usuario:
  - barra_marco      : vaciar interior (relleno azul + pista) a transparente,
                       dejando solo el marco/contorno dorado.
  - panel_cuadernos  : tapar "03/08" con parche del color de interior del panel.
  - icono_libro      : dejar sobre el fondo marron opaco (tal cual).
  - marco_retrato / label_vidas / corazon : piezas limpias.
Lee HUD.png. No modifica originales.
"""
from PIL import Image, ImageDraw, ImageFont
import numpy as np
import os

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HUD = os.path.join(BASE, "HUD.png")
OUT = os.path.join(BASE, "assets_juego", "hud")
os.makedirs(OUT, exist_ok=True)
img = Image.open(HUD).convert("RGBA")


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


def trim(im):
    bb = im.getchannel("A").point(lambda a: 255 if a >= 10 else 0).getbbox()
    return im.crop(bb) if bb else im


# ---------- piezas limpias ----------
trim(img.crop((28, 25, 155, 172))).save(os.path.join(OUT, "marco_retrato.png"), optimize=True)
trim(img.crop((164, 35, 286, 64))).save(os.path.join(OUT, "label_vidas.png"), optimize=True)
trim(img.crop((235, 69, 269, 101))).save(os.path.join(OUT, "corazon.png"), optimize=True)

# ---------- barra_marco: barra VACIA (pista marron, sin relleno azul) ----------
# La parte derecha de la barra ya esta vacia (marron). Tomamos una columna
# limpia de esa pista y la replicamos sobre la zona azul, SIN tocar el marco
# ni las puntas de flecha. Resultado: barra marron lista para rellenar.
barra = img.crop((156, 131, 427, 167)).copy()
a = np.array(barra)  # uint8
Bi = a[:, :, 2].astype(int)
Ri = a[:, :, 0].astype(int)
azul = (Bi > 100) & (Bi - Ri > 40)
cols_azul = np.where(azul.any(axis=0))[0]
ref_col = 370 - 156  # columna limpia de pista marron (x=370)
columna = a[:, ref_col, :].copy()
c0 = max(0, cols_azul.min() - 1)
c1 = cols_azul.max() + 5  # un poco hacia el marron para borrar el frente de relleno
a[:, c0:c1 + 1, :] = columna[:, None, :]
barra = trim(Image.fromarray(a, "RGBA"))
barra.save(os.path.join(OUT, "barra_marco.png"), optimize=True)
print(f"barra_marco: {barra.size} (pista marron reconstruida en cols {c0+156}-{c1+156})")

# ---------- panel_cuadernos: parchar 03/08 ----------
panel_full = img.copy()
pa = np.array(panel_full)
# region del numero (medida en visualizacion); evita libro y marcos
nx0, ny0, nx1, ny1 = 522, 110, 633, 153
INTERIOR = np.array([55, 30, 11, 255], dtype=np.uint8)
rng = np.random.default_rng(7)
h, w = ny1 - ny0, nx1 - nx0
ruido = rng.integers(-6, 7, size=(h, w, 3))
parche = np.clip(INTERIOR[:3].astype(int) + ruido, 0, 255).astype(np.uint8)
pa[ny0:ny1, nx0:nx1, :3] = parche
pa[ny0:ny1, nx0:nx1, 3] = 255
panel_patched = Image.fromarray(pa, "RGBA")
panel = trim(panel_patched.crop((442, 49, 647, 167)))
panel.save(os.path.join(OUT, "panel_cuadernos.png"), optimize=True)
print(f"panel_cuadernos: {panel.size} ('03/08' parchado)")

# ---------- icono_libro: usar libro.png (transparente) redimensionado ----------
# El hueco del libro en el panel es ~62x73 px. Ajustamos libro.png (recortado
# a su contenido) para caber en esa caja manteniendo proporcion.
SLOT_W, SLOT_H = 62, 73
lb = trim(Image.open(os.path.join(BASE, "libro.png")).convert("RGBA"))
lw, lh = lb.size
esc = min(SLOT_W / lw, SLOT_H / lh)
nlw, nlh = max(1, round(lw * esc)), max(1, round(lh * esc))
libro = lb.resize((nlw, nlh), Image.LANCZOS)
libro.save(os.path.join(OUT, "icono_libro.png"), optimize=True)
print(f"icono_libro: {libro.size} (desde libro.png, transparente, ajustado al hueco {SLOT_W}x{SLOT_H})")

# ---------- PREVIEW ----------
piezas = [
    ("marco_retrato", "limpia"),
    ("label_vidas", "limpia"),
    ("corazon", "limpia"),
    ("barra_marco", "resuelto"),
    ("panel_cuadernos", "resuelto"),
    ("icono_libro", "limpia"),
]
ft, fn, fw = fuente(30), fuente(22), fuente(15)
COLS, CELL_W, PAD, TIT_H, IMG_H, TXT_H = 3, 300, 24, 70, 200, 70
filas = (len(piezas) + COLS - 1) // COLS
ROW_H = IMG_H + TXT_H + PAD
W = COLS * CELL_W + PAD
H = TIT_H + filas * ROW_H + PAD
canvas = Image.new("RGBA", (W, H), (240, 240, 244, 255))
cuadro = 16
for yy in range(0, H, cuadro):
    for xx in range(0, W, cuadro):
        if ((xx // cuadro) + (yy // cuadro)) % 2 == 0:
            canvas.paste((225, 227, 233, 255), (xx, yy, min(xx + cuadro, W), min(yy + cuadro, H)))
d = ImageDraw.Draw(canvas)
d.text((PAD, 22), "TAREA 3 - Piezas del HUD (final)", fill=(25, 30, 42, 255), font=ft)
notas = {
    "limpia": ("LIMPIA", (40, 150, 60)),
    "resuelto": ("RESUELTO segun tu indicacion", (40, 120, 170)),
    "marron": ("sobre marron (tu eleccion)", (180, 110, 0)),
}
for idx, (nombre, tipo) in enumerate(piezas):
    col, fila = idx % COLS, idx // COLS
    cx = PAD + col * CELL_W
    cy = TIT_H + fila * ROW_H
    pieza = Image.open(os.path.join(OUT, nombre + ".png")).convert("RGBA")
    pw, ph = pieza.size
    esc = min((CELL_W - PAD) / pw, IMG_H / ph)
    esc = min(esc, 3)
    dw, dh = max(1, int(pw * esc)), max(1, int(ph * esc))
    disp = pieza.resize((dw, dh), Image.NEAREST if esc >= 1 else Image.LANCZOS)
    canvas.alpha_composite(disp, (cx + (CELL_W - dw) // 2, cy + (IMG_H - dh) // 2))
    txt, c = notas[tipo]
    d.rectangle([cx + 4, cy + 4, cx + CELL_W - PAD + 4, cy + IMG_H + 4], outline=c + (255,), width=2)
    ty = cy + IMG_H + 8
    d.text((cx + 8, ty), f"{nombre}.png  {pw}x{ph}", fill=(25, 30, 42, 255), font=fn)
    d.text((cx + 8, ty + 28), txt, fill=c + (255,), font=fw)
canvas.save(os.path.join(OUT, "preview_piezas.png"), optimize=True)
print(f"preview_piezas.png: {W}x{H}")

# limpiar temporales
for t in ("_vis_panel.png",):
    p = os.path.join(OUT, t)
    if os.path.exists(p):
        os.remove(p)
