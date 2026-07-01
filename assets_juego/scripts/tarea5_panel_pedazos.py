# -*- coding: utf-8 -*-
"""
TAREA 5 - Procesa panel_pedazos.png para reemplazar panel_cuadernos.png en el juego 1.
  1. Quita fondo (hace transparente todo lo que no sea el panel).
  2. Recorta al contorno real (bbox del alfa).
  3. Reescala al mismo tamaño que panel_cuadernos.png existente.
  4. Genera un preview sobre fondo de cuadros para revisión.

Lee: assets_juego/items/panel_pedazos.png
Ref: assets_juego/hud/panel_cuadernos.png (para obtener dimensiones objetivo)
Escribe: assets_juego/hud/panel_pedazos_limpio.png  (resultado limpio)
         assets_juego/hud/preview_panel_pedazos.png  (previsualización)

NO sobreescribe panel_cuadernos.png hasta aprobación del usuario.
"""
from PIL import Image, ImageDraw, ImageFont
import numpy as np
import os

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(BASE, "assets_juego", "items", "panel_pedazos.png")
REF = os.path.join(BASE, "assets_juego", "hud", "panel_cuadernos.png")
OUT = os.path.join(BASE, "assets_juego", "hud")
os.makedirs(OUT, exist_ok=True)

ALPHA_THRESHOLD = 10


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


def bbox_contenido(img_rgba, threshold=ALPHA_THRESHOLD):
    alpha = img_rgba.getchannel("A")
    mask = alpha.point(lambda a: 255 if a >= threshold else 0)
    return mask.getbbox()


def remove_bg(img_rgba, tolerance=30):
    """Quita el fondo tomando el color de la esquina superior-izquierda como
    referencia. Píxeles cercanos a ese color (dentro de 'tolerance') se vuelven
    transparentes."""
    a = np.array(img_rgba, dtype=np.int16)
    # Muestrear color de fondo de las 4 esquinas y promediar
    h, w = a.shape[:2]
    corners = [a[0, 0, :3], a[0, w-1, :3], a[h-1, 0, :3], a[h-1, w-1, :3]]
    bg = np.mean(corners, axis=0).astype(np.int16)

    # Distancia de cada píxel al color de fondo
    diff = np.sqrt(np.sum((a[:, :, :3] - bg) ** 2, axis=2))
    mask = diff < tolerance
    a[mask, 3] = 0  # hacer transparente
    return Image.fromarray(a.astype(np.uint8), "RGBA")


# ---- 1. Cargar y analizar ----
print("=" * 70)
print("TAREA 5 - Procesar panel_pedazos.png")
print("=" * 70)

img = Image.open(SRC).convert("RGBA")
w0, h0 = img.size
print(f"\nOriginal: {w0} x {h0} px, modo={img.mode}")

# Analizar si ya tiene transparencia
alpha = img.getchannel("A")
amin, amax = alpha.getextrema()
hist = alpha.histogram()
px_transp = hist[0]
total = w0 * h0
pct = 100.0 * px_transp / total
esquinas = [
    alpha.getpixel((0, 0)),
    alpha.getpixel((w0 - 1, 0)),
    alpha.getpixel((0, h0 - 1)),
    alpha.getpixel((w0 - 1, h0 - 1)),
]
ya_transparente = all(e == 0 for e in esquinas)
print(f"  Alpha min/max: {amin}/{amax}")
print(f"  % transparente: {pct:.1f}% ({px_transp} px)")
print(f"  Esquinas alpha: {esquinas} -> {'YA transparente' if ya_transparente else 'NO transparente'}")

# ---- 2. Quitar fondo si es necesario ----
if ya_transparente and pct > 5:
    print("\n>> El fondo YA es transparente, solo recorte + escala.")
    limpia = img
else:
    print("\n>> Quitando fondo...")
    limpia = remove_bg(img, tolerance=35)
    # Verificar resultado
    a2 = limpia.getchannel("A")
    px2 = a2.histogram()[0]
    print(f"   Pixeles transparentes despues de limpiar: {px2} ({100*px2/total:.1f}%)")

# ---- 3. Recortar al contorno ----
bbox = bbox_contenido(limpia)
if bbox:
    recorte = limpia.crop(bbox)
else:
    recorte = limpia
cw, ch = recorte.size
print(f"\nRecorte (bbox): {cw} x {ch} px  bbox={bbox}")

# ---- 4. Reescalar al tamaño de panel_cuadernos.png ----
ref = Image.open(REF)
tw, th = ref.size
print(f"Referencia (panel_cuadernos): {tw} x {th} px")

# Escalar manteniendo proporción para que quepa en tw x th
esc = min(tw / cw, th / ch)
nw, nh = max(1, round(cw * esc)), max(1, round(ch * esc))
final = recorte.resize((nw, nh), Image.LANCZOS)
print(f"Final: {nw} x {nh} px (escala {esc:.3f})")

# Colocar centrado sobre un lienzo del tamaño exacto de panel_cuadernos
canvas_final = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
ox = (tw - nw) // 2
oy = (th - nh) // 2
canvas_final.alpha_composite(final, (ox, oy))

salida = os.path.join(OUT, "panel_pedazos_limpio.png")
canvas_final.save(salida, "PNG", optimize=True)
print(f"\nGuardado: {os.path.relpath(salida, BASE)}")

# ---- 5. Preview sobre fondo de cuadros ----
ft, fn, fw = fuente(28), fuente(20), fuente(15)
PV_W, PV_H = 800, 450
preview = Image.new("RGBA", (PV_W, PV_H), (240, 240, 244, 255))
cuadro_sz = 16
for yy in range(0, PV_H, cuadro_sz):
    for xx in range(0, PV_W, cuadro_sz):
        if ((xx // cuadro_sz) + (yy // cuadro_sz)) % 2 == 0:
            preview.paste((222, 226, 232, 255),
                          (xx, yy, min(xx + cuadro_sz, PV_W), min(yy + cuadro_sz, PV_H)))

d = ImageDraw.Draw(preview)
d.text((20, 16), "Preview: panel_pedazos vs panel_cuadernos (sobre cuadros)",
       fill=(25, 30, 42, 255), font=ft)

# Columna izquierda: panel_pedazos_limpio
col1x, col2x = 40, 420
img_top = 80
esc_prev = min(320 / tw, 300 / th)
dw1, dh1 = max(1, int(tw * esc_prev)), max(1, int(th * esc_prev))
prev1 = canvas_final.resize((dw1, dh1), Image.LANCZOS)
preview.alpha_composite(prev1, (col1x + (340 - dw1) // 2, img_top + (300 - dh1) // 2))
d.rectangle([col1x, img_top, col1x + 340, img_top + 300], outline=(40, 150, 60, 255), width=2)
d.text((col1x + 10, img_top + 310), f"panel_pedazos_limpio.png  {tw}x{th}",
       fill=(25, 30, 42, 255), font=fn)
d.text((col1x + 10, img_top + 336), "NUEVO (listo para reemplazar)",
       fill=(40, 150, 60, 255), font=fw)

# Columna derecha: panel_cuadernos original
ref_rgba = ref.convert("RGBA")
dw2, dh2 = max(1, int(tw * esc_prev)), max(1, int(th * esc_prev))
prev2 = ref_rgba.resize((dw2, dh2), Image.LANCZOS)
preview.alpha_composite(prev2, (col2x + (340 - dw2) // 2, img_top + (300 - dh2) // 2))
d.rectangle([col2x, img_top, col2x + 340, img_top + 300], outline=(180, 110, 0, 255), width=2)
d.text((col2x + 10, img_top + 310), f"panel_cuadernos.png  {tw}x{th}",
       fill=(25, 30, 42, 255), font=fn)
d.text((col2x + 10, img_top + 336), "ACTUAL (sera reemplazado)",
       fill=(180, 110, 0, 255), font=fw)

preview_path = os.path.join(OUT, "preview_panel_pedazos.png")
preview.save(preview_path, "PNG", optimize=True)
print(f"Preview guardado: {os.path.relpath(preview_path, BASE)}  ({PV_W}x{PV_H} px)")
print("\n>> Revisa el preview. Si todo esta bien, aprueba para reemplazar panel_cuadernos.png.")
