# -*- coding: utf-8 -*-
"""
TAREA 3 - exportar piezas del HUD a assets_juego/hud/.
Lee HUD.png (transparente). No modifica originales.

Piezas LIMPIAS (fondo ya transparente en el HUD):
    marco_retrato, label_vidas, corazon
Piezas con VALOR QUEMADO / fondo opaco (se recortan igual y se marcan):
    barra_marco     -> incluye relleno azul quemado (no separable limpio)
    panel_cuadernos -> incluye "03/08" quemado + palabra CUADERNOS + libro
    icono_libro     -> sobre fondo marron opaco del panel (no transparente)
"""
from PIL import Image, ImageDraw, ImageFont
import os

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HUD = os.path.join(BASE, "HUD.png")
OUT = os.path.join(BASE, "assets_juego", "hud")
os.makedirs(OUT, exist_ok=True)

img = Image.open(HUD).convert("RGBA")


def cargar_fuente(size, bold=True):
    for n in (("arialbd.ttf",) if bold else ("arial.ttf",)) + ("arial.ttf", "segoeui.ttf"):
        p = os.path.join("C:\\Windows\\Fonts", n)
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def recortar_a_alfa(im):
    bb = im.getchannel("A").point(lambda a: 255 if a >= 10 else 0).getbbox()
    return im.crop(bb) if bb else im


# (nombre, bbox, recortar_alfa, limpio)
PIEZAS = [
    ("marco_retrato",   (28, 25, 155, 172),  True,  True),
    ("label_vidas",     (164, 35, 286, 64),  True,  True),
    ("corazon",         (235, 69, 269, 101), True,  True),   # corazon central #6
    ("barra_marco",     (156, 131, 427, 167), True, False),  # relleno azul quemado
    ("panel_cuadernos", (442, 49, 647, 167), True, False),   # "03/08" quemado
    ("icono_libro",     (457, 77, 519, 150), False, False),  # fondo marron opaco
]

piezas_info = []
print("=" * 70)
print("TAREA 3 - Exportacion de piezas del HUD")
print("=" * 70)
for nombre, bbox, trim, limpio in PIEZAS:
    pieza = img.crop(bbox)
    if trim:
        pieza = recortar_a_alfa(pieza)
    ruta = os.path.join(OUT, nombre + ".png")
    pieza.save(ruta, "PNG", optimize=True)
    estado = "LIMPIA" if limpio else "CON PROBLEMA (marcada)"
    piezas_info.append((nombre, pieza, limpio))
    print(f"  {nombre:<16} {str(pieza.size):>12}  -> {estado}")

# ----------------- PREVIEW -----------------
font_t = cargar_fuente(30)
font_n = cargar_fuente(22)
font_w = cargar_fuente(16)

COLS = 3
CELL_W = 300
PAD = 24
TITULO_H = 70
NAME_H = 34
WARN_H = 40

filas = (len(piezas_info) + COLS - 1) // COLS
# alto de fila = max alto de pieza en esa fila (con tope) + textos
ROW_IMG_H = 200
ROW_H = ROW_IMG_H + NAME_H + WARN_H + PAD

W = COLS * CELL_W + PAD
H = TITULO_H + filas * ROW_H + PAD

# fondo cuadriculado
canvas = Image.new("RGBA", (W, H), (240, 240, 244, 255))
cuadro = 16
for yy in range(0, H, cuadro):
    for xx in range(0, W, cuadro):
        if ((xx // cuadro) + (yy // cuadro)) % 2 == 0:
            canvas.paste((225, 227, 233, 255), (xx, yy, min(xx + cuadro, W), min(yy + cuadro, H)))

draw = ImageDraw.Draw(canvas)
draw.text((PAD, 22), "TAREA 3 - Piezas del HUD recortadas", fill=(25, 30, 42, 255), font=font_t)

for idx, (nombre, pieza, limpio) in enumerate(piezas_info):
    col = idx % COLS
    fila = idx // COLS
    cx = PAD + col * CELL_W
    cy = TITULO_H + fila * ROW_H
    # escalar pieza para caber en la celda (sin agrandar mas de 1x salvo piezas chicas)
    max_w = CELL_W - PAD
    max_h = ROW_IMG_H
    pw, ph = pieza.size
    escala = min(max_w / pw, max_h / ph)
    if escala > 3:
        escala = 3  # corazon pequeño: no agrandar demasiado
    dw, dh = max(1, int(pw * escala)), max(1, int(ph * escala))
    disp = pieza.resize((dw, dh), Image.NEAREST if escala >= 1 else Image.LANCZOS)
    ox = cx + (CELL_W - dw) // 2
    oy = cy + (ROW_IMG_H - dh) // 2
    canvas.alpha_composite(disp, (ox, oy))
    # borde de celda
    col_borde = (40, 160, 60, 255) if limpio else (210, 110, 0, 255)
    draw.rectangle([cx + 4, cy + 4, cx + CELL_W - PAD + 4, cy + ROW_IMG_H + 4],
                   outline=col_borde, width=2)
    # nombre
    ty = cy + ROW_IMG_H + 8
    draw.text((cx + 8, ty), f"{nombre}.png", fill=(25, 30, 42, 255), font=font_n)
    draw.text((cx + 8, ty + 26), f"{pw}x{ph}px", fill=(90, 95, 110, 255), font=font_w)
    # advertencia
    if not limpio:
        msg = {
            "barra_marco": "OJO: relleno azul quemado",
            "panel_cuadernos": "OJO: '03/08' quemado",
            "icono_libro": "OJO: fondo marron opaco",
        }.get(nombre, "OJO: revisar")
        draw.text((cx + 110, ty + 26), msg, fill=(200, 80, 0, 255), font=font_w)

prev = os.path.join(OUT, "preview_piezas.png")
canvas.save(prev, "PNG", optimize=True)
print(f"\nPreview: assets_juego/hud/preview_piezas.png ({W}x{H})")

# limpiar temporales de diagnostico
for tmp in ("_zoom_panel.png", "_zoom_barra.png", "_zoom_libro.png", "_analisis_componentes.png"):
    p = os.path.join(OUT, tmp)
    if os.path.exists(p):
        os.remove(p)
print("Temporales de diagnostico eliminados.")
