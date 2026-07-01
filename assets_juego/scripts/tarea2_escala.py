# -*- coding: utf-8 -*-
"""
TAREA 2: recorta cada personaje al contenido real (bbox del alfa) y lo
redimensiona (proporcional, LANCZOS) para que el ALTO del contenido quede en
el valor de referencia. Guarda PNG optimizados en assets_juego/personajes/ y
genera un montaje de previsualizacion sobre una linea de suelo comun.

NO modifica los originales: solo lee la raiz y escribe en assets_juego/.
"""
from PIL import Image, ImageDraw, ImageFont
import os

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(BASE, "assets_juego", "personajes")
PREVIEW = os.path.join(BASE, "assets_juego", "preview_escala.png")
os.makedirs(OUT_DIR, exist_ok=True)

# (nombre_salida, archivo_origen, alto_objetivo_px, voltear_horizontal)
PERSONAJES = [
    ("prota",            "prota.png",            280, False),
    ("enemigo",          "enemigo.png",          286, True),   # mira a la derecha (espejo)
    ("Julio_la_Torre",   "Julio la Torre.png",   272, False),  # bajado de 292 -> 272
    ("Andres_Otsu",      "Andres Otsu.png",      272, False),
    ("Violeta_Espinoza", "Violeta Espinoza.png", 272, False),
]

# Umbral de alfa para calcular el recorte (ignora "polvo" semitransparente).
ALPHA_THRESHOLD = 10


def cargar_fuente(size):
    for nombre in ("arialbd.ttf", "arial.ttf", "segoeui.ttf"):
        ruta = os.path.join("C:\\Windows\\Fonts", nombre)
        if os.path.exists(ruta):
            try:
                return ImageFont.truetype(ruta, size)
            except Exception:
                pass
    return ImageFont.load_default()


def bbox_contenido(img_rgba):
    """Bounding box del contenido usando el alfa con umbral."""
    alpha = img_rgba.getchannel("A")
    mask = alpha.point(lambda a: 255 if a >= ALPHA_THRESHOLD else 0)
    return mask.getbbox()


resultados = []
for nombre, archivo, alto_obj, voltear in PERSONAJES:
    ruta = os.path.join(BASE, archivo)
    img = Image.open(ruta).convert("RGBA")
    w0, h0 = img.size

    bbox = bbox_contenido(img)
    recorte = img.crop(bbox)
    cw, ch = recorte.size

    escala = alto_obj / ch
    nuevo_w = max(1, round(cw * escala))
    nuevo_h = alto_obj
    final = recorte.resize((nuevo_w, nuevo_h), Image.LANCZOS)
    if voltear:
        final = final.transpose(Image.FLIP_LEFT_RIGHT)

    salida = os.path.join(OUT_DIR, nombre + ".png")
    final.save(salida, "PNG", optimize=True)

    resultados.append({
        "nombre": nombre,
        "orig": (w0, h0),
        "bbox": bbox,
        "contenido": (cw, ch),
        "final": (nuevo_w, nuevo_h),
        "escala": escala,
        "img": final,
    })

# ---- Reporte por consola ----
print("=" * 78)
print("TAREA 2 - Recorte + reescalado (LANCZOS)")
print("=" * 78)
for r in resultados:
    print(f"\n[{r['nombre']}]")
    print(f"    Original        : {r['orig'][0]} x {r['orig'][1]} px")
    print(f"    Contenido (bbox): {r['contenido'][0]} x {r['contenido'][1]} px  bbox={r['bbox']}")
    print(f"    Final           : {r['final'][0]} x {r['final'][1]} px  (alto objetivo, escala {r['escala']:.3f})")
    print(f"    Guardado        : assets_juego/personajes/{r['nombre']}.png")

# ---- Montaje de previsualizacion ----
MARGEN_X = 60
GAP = 95
MARGEN_TOP = 95      # espacio para titulo
MARGEN_LABEL = 70    # espacio bajo el suelo para etiquetas
SUELO_GROSOR = 4

font_titulo = cargar_fuente(30)
font_label = cargar_fuente(22)
font_sub = cargar_fuente(18)

TITULO = "Previsualizacion de escala - personajes sobre suelo comun"

# medir titulo para garantizar que no se corte
_tmp = Image.new("RGBA", (10, 10))
_td = ImageDraw.Draw(_tmp)
_tb = _td.textbbox((0, 0), TITULO, font=font_titulo)
titulo_w = _tb[2] - _tb[0]

max_h = max(r["final"][1] for r in resultados)
ancho_contenido = MARGEN_X * 2 + sum(r["final"][0] for r in resultados) + GAP * (len(resultados) - 1)
total_w = max(ancho_contenido, MARGEN_X * 2 + titulo_w)
suelo_y = MARGEN_TOP + max_h
total_h = suelo_y + MARGEN_LABEL

# Fondo: cuadricula suave para detectar cualquier pixel/halo raro.
canvas = Image.new("RGBA", (total_w, total_h), (235, 238, 242, 255))
cuadro = 20
celda_clara = (235, 238, 242, 255)
celda_osc = (222, 226, 232, 255)
for yy in range(0, total_h, cuadro):
    for xx in range(0, total_w, cuadro):
        if ((xx // cuadro) + (yy // cuadro)) % 2 == 0:
            for dy in range(cuadro):
                for dx in range(cuadro):
                    px, py = xx + dx, yy + dy
                    if px < total_w and py < total_h:
                        canvas.putpixel((px, py), celda_osc)

draw = ImageDraw.Draw(canvas)

# Linea de suelo comun
draw.line([(MARGEN_X // 2, suelo_y), (total_w - MARGEN_X // 2, suelo_y)],
          fill=(60, 70, 90, 255), width=SUELO_GROSOR)

draw.text((MARGEN_X, 30), TITULO, fill=(30, 36, 48, 255), font=font_titulo)

# centrar el grupo de personajes dentro del canvas
x = (total_w - ancho_contenido) // 2 + MARGEN_X
for r in resultados:
    w, h = r["final"]
    y = suelo_y - h  # base apoyada en el suelo
    canvas.alpha_composite(r["img"], (x, y))
    # etiqueta nombre
    nombre = r["nombre"]
    bb = draw.textbbox((0, 0), nombre, font=font_label)
    tw = bb[2] - bb[0]
    draw.text((x + (w - tw) // 2, suelo_y + 10), nombre,
              fill=(30, 36, 48, 255), font=font_label)
    # subetiqueta alto
    sub = f"{h} px alto"
    bb2 = draw.textbbox((0, 0), sub, font=font_sub)
    tw2 = bb2[2] - bb2[0]
    draw.text((x + (w - tw2) // 2, suelo_y + 38), sub,
              fill=(90, 98, 112, 255), font=font_sub)
    x += w + GAP

canvas.save(PREVIEW, "PNG", optimize=True)
print(f"\nMontaje guardado: assets_juego/preview_escala.png  ({total_w} x {total_h} px)")
