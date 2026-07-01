# -*- coding: utf-8 -*-
"""
TAREA 1 (solo lectura): inspecciona los PNG y reporta transparencia.
NO modifica ningun archivo original.
"""
from PIL import Image
import os

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))

# (etiqueta, ruta relativa)
ARCHIVOS = [
    ("prota (raiz)",            "prota.png"),
    ("Julio la Torre (raiz)",   "Julio la Torre.png"),
    ("Andres Otsu (raiz)",      "Andres Otsu.png"),
    ("Violeta Espinoza (raiz)", "Violeta Espinoza.png"),
    ("enemigo (raiz)",          "enemigo.png"),
    ("--- base ---",            None),
    ("prota base",              "IMAGES/prota base.png"),
    ("Julio la Torre base",     "IMAGES/Julio la Torre base.png"),
    ("Andres Otsu base",        "IMAGES/Andres Otsu base.png"),
    ("Violeta Espinoza base",   "IMAGES/Violeta Espinoza base.png"),
    ("enemigo base",            "IMAGES/enemigo base.png"),
    ("--- HUD ---",             None),
    ("HUD (raiz)",              "HUD.png"),
    ("HUD base",                "IMAGES/HUD base.png"),
]


def analizar(ruta):
    img = Image.open(ruta)
    info = {
        "size": img.size,
        "mode": img.mode,
    }
    # Hay canal alfa real?
    tiene_canal_alfa = (img.mode in ("RGBA", "LA")) or ("transparency" in img.info)
    info["declara_alfa"] = tiene_canal_alfa

    if img.mode != "RGBA":
        rgba = img.convert("RGBA")
    else:
        rgba = img
    alpha = rgba.getchannel("A")
    amin, amax = alpha.getextrema()
    info["alpha_min"] = amin
    info["alpha_max"] = amax

    # Pixeles totalmente transparentes?
    hist = alpha.histogram()
    total = rgba.size[0] * rgba.size[1]
    px_transparentes = hist[0]
    info["px_transparentes"] = px_transparentes
    info["pct_transparente"] = 100.0 * px_transparentes / total

    # Esquinas: si las 4 esquinas son transparentes, el fondo lo es.
    w, h = rgba.size
    esquinas = [
        alpha.getpixel((0, 0)),
        alpha.getpixel((w - 1, 0)),
        alpha.getpixel((0, h - 1)),
        alpha.getpixel((w - 1, h - 1)),
    ]
    info["esquinas_alpha"] = esquinas
    info["esquinas_transparentes"] = all(e == 0 for e in esquinas)
    return info


print("=" * 78)
print("INSPECCION DE TRANSPARENCIA (solo lectura)")
print("=" * 78)
for etiqueta, rel in ARCHIVOS:
    if rel is None:
        print("\n" + etiqueta)
        continue
    ruta = os.path.join(BASE, rel)
    if not os.path.exists(ruta):
        print(f"\n[{etiqueta}] NO EXISTE: {rel}")
        continue
    i = analizar(ruta)
    w, h = i["size"]
    fondo = "TRANSPARENTE" if i["esquinas_transparentes"] else "NO transparente"
    real = "SI" if (i["alpha_min"] == 0 and i["px_transparentes"] > 0) else "NO"
    print(f"\n[{etiqueta}]  ->  {rel}")
    print(f"    Tamano       : {w} x {h} px")
    print(f"    Modo         : {i['mode']}  (declara alfa: {i['declara_alfa']})")
    print(f"    Alfa min/max : {i['alpha_min']} / {i['alpha_max']}")
    print(f"    % transparente: {i['pct_transparente']:.1f}%  ({i['px_transparentes']} px)")
    print(f"    Esquinas alfa: {i['esquinas_alpha']}  -> fondo {fondo}")
    print(f"    >> Transparencia real: {real}")
