# -*- coding: utf-8 -*-
"""TAREA 3 - paso 2 (diagnostico): separa badge/barra y ubica el libro."""
from PIL import Image
import numpy as np
import os

BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
img = Image.open(os.path.join(BASE, "HUD.png")).convert("RGBA")
arr = np.array(img)
alpha = arr[:, :, 3]

# --- Region #9 (NIVEL + barra): 156-427 x 108-167 ---
print("== Region NIVEL+barra (x156-427) ==")
sub = alpha[108:167, 156:427]
filas = (sub > 10).sum(axis=1)
for j, c in enumerate(filas):
    y = 108 + j
    print(f"y={y:3d}  px={c:3d}  {'#'*(c//8)}")
