/* =========================================================================
   guia.js — Guía del jugador (tarjetas "Cómo jugar") + MAPA QUE SE ARMA.

   Módulo DOM independiente que comparten los tres niveles (cada index.html lo
   carga DESPUÉS de /audio.js). NO usa Phaser: dibuja overlays HTML/Canvas por
   encima del lienzo del juego, así funciona igual en los 3 escenarios y no toca
   sus cámaras ni su lógica.

   Da dos cosas:
   1) Tarjetas de ayuda (intro/instrucciones) legibles en celular vertical.
   2) El MAPA de la ruta Santa Cruz → Montán → Casa de Orrego, que se REVELA
      pieza por pieza (7 en total: 3 en el Nivel 1, 3 en el Nivel 2 y la última
      que entrega Andrés). El progreso se guarda en sessionStorage para que las
      piezas del Nivel 1 sigan reveladas en el Nivel 2.

   API pública (window.Guia):
     Guia.instrucciones({titulo, objetivo, controles, aviso, textoBtn, onClose})
     Guia.setPiezas(n)                       — fija el progreso (silencioso)
     Guia.piezasReveladas()                  — progreso actual (0..7)
     Guia.revelarPieza(idx, {final, onDone}) — anima el revelado de la porción idx
   ========================================================================= */
(function () {
  'use strict';

  const TOTAL = 7;                                  // piezas totales del mapa
  const KEY   = 'mapaPiezas';                       // progreso en sessionStorage
  const MAP_SRC = '/assets_juego/items/mapa.png';   // mapa completo (577×433)
  const MAP_W = 577, MAP_H = 433;

  // Focos de revelado a lo largo de la RUTA (fracción 0..1 del mapa). El orden
  // sigue el camino: Santa Cruz (izq) → Montán (centro) → Casa de Orrego (der).
  // El último (índice 6) ilumina la casona de Orrego.
  const FOCOS = [
    { x: 0.18, y: 0.33 },   // 1 · Santa Cruz (pueblo con iglesia)
    { x: 0.27, y: 0.41 },   // 2 · camino que baja
    { x: 0.37, y: 0.49 },   // 3 · cruce del río
    { x: 0.48, y: 0.49 },   // 4 · Montán (pueblo central)
    { x: 0.59, y: 0.57 },   // 5 · camino hacia la hacienda
    { x: 0.67, y: 0.64 },   // 6 · aproximación final
    { x: 0.75, y: 0.62 },   // 7 · Casa de Orrego (hacienda)
  ];

  // ---- Estilos (se inyectan una sola vez) --------------------------------
  let stylesReady = false;
  function ensureStyles() {
    if (stylesReady) return;
    stylesReady = true;
    const css = `
    .guia-scrim{position:fixed;inset:0;z-index:100000;display:flex;box-sizing:border-box;
      align-items:center;justify-content:center;padding:clamp(14px,4vw,24px);
      background:rgba(8,6,4,.66);-webkit-tap-highlight-color:transparent;
      font-family:system-ui,-apple-system,"Segoe UI",sans-serif;
      opacity:0;transition:opacity .22s ease;overflow:auto;}
    .guia-scrim.show{opacity:1;}
    .guia-card{width:100%;max-width:440px;max-height:92vh;overflow:auto;
      box-sizing:border-box;color:#fff7e8;text-align:left;
      padding:clamp(16px,4.5vw,26px);border-radius:18px;
      border:4px solid #ffd27a;background:linear-gradient(180deg,#2b1d14,#1c1410);
      box-shadow:0 18px 50px rgba(0,0,0,.6),inset 0 0 0 2px rgba(154,106,60,.5);
      transform:translateY(10px) scale(.98);transition:transform .22s ease;}
    .guia-scrim.show .guia-card{transform:translateY(0) scale(1);}
    .guia-title{color:#ffd27a;font-weight:900;line-height:1.15;
      font-size:clamp(20px,5.6vw,28px);margin-bottom:12px;}
    .guia-sec{display:flex;gap:10px;align-items:flex-start;margin:12px 0;}
    .guia-sec .ico{font-size:clamp(20px,5.4vw,26px);line-height:1.25;flex:0 0 auto;}
    .guia-sec .bd{min-width:0;}
    .guia-sec .lb{font-weight:800;color:#ffe9b0;font-size:clamp(13px,3.4vw,15px);
      letter-spacing:.5px;text-transform:uppercase;opacity:.95;margin-bottom:2px;}
    .guia-sec .tx{font-size:clamp(15px,4.2vw,18px);line-height:1.4;color:#fff7e8;}
    .guia-aviso{background:rgba(156,43,43,.22);border:1px solid rgba(201,77,77,.55);
      border-radius:12px;padding:10px 12px;margin-top:14px;}
    .guia-aviso .lb{color:#ffbcae;}
    .guia-btn{margin-top:20px;width:100%;cursor:pointer;border:0;
      font-family:inherit;font-weight:900;color:#1c1410;
      font-size:clamp(17px,4.6vw,21px);padding:14px 18px;border-radius:14px;
      background:linear-gradient(180deg,#ffd27a,#f0b34e);
      box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 6px 14px rgba(0,0,0,.4);}
    .guia-btn:active{transform:translateY(2px);}

    /* ---- Tarjeta del MAPA ---- */
    .guia-mapcard{width:100%;max-width:540px;box-sizing:border-box;text-align:center;
      padding:clamp(12px,3.4vw,20px);border-radius:18px;
      border:4px solid #ffd27a;background:linear-gradient(180deg,#3a2a18,#1c1410);
      box-shadow:0 18px 50px rgba(0,0,0,.6),inset 0 0 0 2px rgba(154,106,60,.5);
      transform:translateY(10px) scale(.98);transition:transform .26s ease;
      font-family:system-ui,-apple-system,"Segoe UI",sans-serif;}
    .guia-scrim.show .guia-mapcard{transform:translateY(0) scale(1);}
    .guia-maptitle{color:#fff2cf;font-weight:900;text-align:center;line-height:1.15;
      font-size:clamp(15px,4.8vw,24px);letter-spacing:.5px;margin-bottom:10px;
      text-shadow:0 2px 6px rgba(0,0,0,.7);text-transform:uppercase;}
    .guia-maphead{color:#ffd27a;font-weight:900;font-size:clamp(16px,4.6vw,22px);
      margin-bottom:8px;display:flex;gap:8px;align-items:center;justify-content:center;}
    .guia-mapwrap{position:relative;width:100%;border-radius:12px;overflow:hidden;
      box-shadow:0 6px 18px rgba(0,0,0,.5);background:#0b0a08;}
    .guia-mapwrap canvas{display:block;width:100%;height:auto;}
    .guia-mapcap{color:#fff7e8;font-size:clamp(13px,3.8vw,16px);margin-top:10px;
      min-height:1.2em;}
    .guia-mapdots{display:flex;gap:6px;justify-content:center;margin-top:10px;}
    .guia-mapdots i{width:11px;height:11px;border-radius:50%;
      background:rgba(255,255,255,.22);border:1px solid rgba(255,210,122,.5);
      transition:background .3s,transform .3s;display:inline-block;}
    .guia-mapdots i.on{background:#ffd27a;box-shadow:0 0 8px rgba(255,210,122,.8);}
    .guia-mapdots i.new{transform:scale(1.45);}
    `;
    const s = document.createElement('style');
    s.id = 'guia-styles';
    s.textContent = css;
    document.head.appendChild(s);
  }

  // ---- Utilidades de progreso -------------------------------------------
  function getN() {
    let n = 0;
    try { n = parseInt(sessionStorage.getItem(KEY) || '0', 10) || 0; } catch (_) {}
    return Math.max(0, Math.min(TOTAL, n));
  }
  function setN(n) {
    n = Math.max(0, Math.min(TOTAL, n | 0));
    try { sessionStorage.setItem(KEY, String(n)); } catch (_) {}
    return n;
  }

  // ---- Carga del mapa (una vez, cacheado) -------------------------------
  let mapImg = null, mapLoading = null;
  function loadMap() {
    if (mapImg) return Promise.resolve(mapImg);
    if (mapLoading) return mapLoading;
    mapLoading = new Promise((resolve) => {
      const im = new Image();
      im.onload = () => { mapImg = im; resolve(im); };
      im.onerror = () => resolve(null);   // si falla, dibujamos placeholder
      im.src = MAP_SRC;
    });
    return mapLoading;
  }

  // ---- Dibujo del mapa con "niebla" y porciones reveladas ---------------
  // Dibuja en ctx (tamaño w×h) el mapa con k porciones reveladas. Las zonas no
  // reveladas quedan oscurecidas; las reveladas se ven a plena luz. Con k>=TOTAL
  // se ve el mapa entero, sin niebla.
  function pintarMapa(ctx, w, h, k) {
    ctx.clearRect(0, 0, w, h);
    if (mapImg) ctx.drawImage(mapImg, 0, 0, w, h);
    else {
      // Placeholder claro por si faltara el asset del mapa
      ctx.fillStyle = '#caa86a'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#6e4a25'; ctx.font = `bold ${Math.round(h*0.08)}px system-ui`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('MAPA', w / 2, h / 2);
    }
    if (k >= TOTAL) return;   // mapa completo: sin velo

    // Velo oscuro con "agujeros" suaves en cada porción revelada.
    const veil = document.createElement('canvas');
    veil.width = w; veil.height = h;
    const vc = veil.getContext('2d');
    vc.fillStyle = 'rgba(10,9,14,1)';
    vc.fillRect(0, 0, w, h);
    vc.globalCompositeOperation = 'destination-out';
    const R = w * 0.26;                      // radio de cada porción revelada
    for (let i = 0; i < k && i < FOCOS.length; i++) {
      const fx = FOCOS[i].x * w, fy = FOCOS[i].y * h;
      const g = vc.createRadialGradient(fx, fy, R * 0.30, fx, fy, R);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.9)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      vc.fillStyle = g;
      vc.beginPath(); vc.arc(fx, fy, R, 0, Math.PI * 2); vc.fill();
    }
    ctx.save();
    ctx.globalAlpha = 0.82;                  // intensidad del velo
    ctx.drawImage(veil, 0, 0);
    ctx.restore();
  }

  // Animación de "iluminación" de la porción recién revelada (idx 1-based).
  function animarBrillo(ctx, w, h, k, idx, done) {
    const foco = FOCOS[Math.min(idx, FOCOS.length) - 1];
    const fx = foco.x * w, fy = foco.y * h;
    const R = w * 0.24;
    const t0 = performance.now();
    const DUR = 720;
    function frame(now) {
      const p = Math.min(1, (now - t0) / DUR);
      pintarMapa(ctx, w, h, k);
      // halo dorado aditivo que se apaga (la porción "se ilumina / se coloca")
      const a = (1 - p) * 0.85;
      if (a > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rad = R * (0.6 + p * 0.7);
        const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, rad);
        g.addColorStop(0, `rgba(255,224,150,${a})`);
        g.addColorStop(0.6, `rgba(255,200,110,${a * 0.5})`);
        g.addColorStop(1, 'rgba(255,200,110,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(fx, fy, rad, 0, Math.PI * 2); ctx.fill();
        // anillo que se expande
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = `rgba(255,235,180,${a})`;
        ctx.lineWidth = Math.max(2, w * 0.006);
        ctx.beginPath(); ctx.arc(fx, fy, R * (0.5 + p * 0.8), 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (p < 1) requestAnimationFrame(frame);
      else { pintarMapa(ctx, w, h, k); if (done) done(); }
    }
    requestAnimationFrame(frame);
  }

  // ---- Overlay genérico (scrim) -----------------------------------------
  function abrirScrim() {
    ensureStyles();
    const scrim = document.createElement('div');
    scrim.className = 'guia-scrim';
    document.body.appendChild(scrim);
    // Forzar reflow para que la transición de opacidad corra
    void scrim.offsetWidth;
    scrim.classList.add('show');
    return scrim;
  }
  function cerrarScrim(scrim, cb) {
    if (!scrim) { if (cb) cb(); return; }
    scrim.classList.remove('show');
    setTimeout(() => { scrim.remove(); if (cb) cb(); }, 240);
  }

  // =======================================================================
  //  API pública
  // =======================================================================
  const Guia = {
    TOTAL_PIEZAS: TOTAL,

    piezasReveladas() { return getN(); },

    // Fija el progreso sin animación (p. ej. al (re)iniciar un nivel).
    setPiezas(n) { return setN(n); },

    // Tarjeta "Cómo jugar": objetivo + controles + aviso. Cerrable con botón.
    // Devuelve una promesa que resuelve al cerrarse (además del callback).
    instrucciones(opts) {
      opts = opts || {};
      return new Promise((resolve) => {
        const scrim = abrirScrim();
        const card = document.createElement('div');
        card.className = 'guia-card';

        let html = `<div class="guia-title">${opts.titulo || 'Cómo jugar'}</div>`;
        if (opts.objetivo)
          html += `<div class="guia-sec"><span class="ico">🎯</span><div class="bd">
                   <div class="lb">Objetivo</div><div class="tx">${opts.objetivo}</div></div></div>`;
        if (opts.controles)
          html += `<div class="guia-sec"><span class="ico">🎮</span><div class="bd">
                   <div class="lb">Controles</div><div class="tx">${opts.controles}</div></div></div>`;
        if (opts.aviso)
          html += `<div class="guia-aviso guia-sec"><span class="ico">⚠️</span><div class="bd">
                   <div class="lb">Aviso</div><div class="tx">${opts.aviso}</div></div></div>`;
        card.innerHTML = html;

        const btn = document.createElement('button');
        btn.className = 'guia-btn';
        btn.textContent = opts.textoBtn || '¡Entendido!  ▶';
        card.appendChild(btn);
        scrim.appendChild(card);

        const cerrar = () => cerrarScrim(scrim, () => {
          if (opts.onClose) opts.onClose();
          resolve();
        });
        // Pequeño retraso anti-toque accidental (igual que los diálogos del juego)
        let armed = false;
        setTimeout(() => { armed = true; }, 350);
        btn.addEventListener('click', () => { if (armed) cerrar(); });
      });
    },

    // Revela la porción `idx` (1..7) del mapa con una tarjeta breve que se cierra
    // sola (~1.6 s) o al tocar. Con {final:true} muestra el mapa completo y deja
    // un botón para continuar. Reutiliza el sonido de recoger pieza ya existente.
    revelarPieza(idx, opts) {
      opts = opts || {};
      idx = Math.max(1, Math.min(TOTAL, idx | 0));
      setN(Math.max(getN(), idx));            // persiste el progreso
      const final = !!opts.final || idx >= TOTAL;

      return new Promise((resolve) => {
        loadMap().then(() => {
          ensureStyles();
          const scrim = abrirScrim();
          const card = document.createElement('div');
          card.className = 'guia-mapcard';

          const title = document.createElement('div');
          title.className = 'guia-maptitle';
          title.textContent = 'EN BÚSQUEDA DE LA CASA DE ORREGO';

          const head = document.createElement('div');
          head.className = 'guia-maphead';
          head.innerHTML = `🗺️ <span>${final ? '¡Mapa completo!' : 'Pieza ' + idx + ' de ' + TOTAL}</span>`;

          const wrap = document.createElement('div');
          wrap.className = 'guia-mapwrap';
          const canvas = document.createElement('canvas');
          // Resolución del canvas según el ancho mostrado (nítido en móvil)
          const cssW = Math.min(window.innerWidth * 0.9, 520);
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = Math.round(cssW * dpr);
          canvas.height = Math.round(cssW * dpr * (MAP_H / MAP_W));
          wrap.appendChild(canvas);

          const cap = document.createElement('div');
          cap.className = 'guia-mapcap';
          cap.textContent = final
            ? '¡La ruta está completa! Ya puedes llegar a la Casa de Orrego.'
            : (opts.caption || '¡El mapa se va armando!');

          // Puntitos de progreso (cuántas piezas van)
          const dots = document.createElement('div');
          dots.className = 'guia-mapdots';
          for (let i = 0; i < TOTAL; i++) {
            const d = document.createElement('i');
            if (i < idx) d.classList.add('on');
            if (i === idx - 1) d.classList.add('new');
            dots.appendChild(d);
          }

          card.appendChild(title);
          card.appendChild(head);
          card.appendChild(wrap);
          card.appendChild(cap);
          card.appendChild(dots);

          let btn = null;
          if (final) {
            btn = document.createElement('button');
            btn.className = 'guia-btn';
            btn.textContent = opts.textoBtn || 'Continuar  ▶';
            card.appendChild(btn);
          }
          scrim.appendChild(card);

          const ctx = canvas.getContext('2d');
          const w = canvas.width, h = canvas.height;
          // Estado previo (idx-1 reveladas) y luego anima la nueva porción.
          pintarMapa(ctx, w, h, idx - 1);
          animarBrillo(ctx, w, h, idx, idx, null);

          let cerrado = false;
          const cerrar = () => {
            if (cerrado) return;
            cerrado = true;
            clearTimeout(autoT);
            cerrarScrim(scrim, () => { if (opts.onDone) opts.onDone(); resolve(); });
          };

          let autoT = null;
          if (final) {
            // El mapa completo espera al botón (transición deliberada)
            let armed = false;
            setTimeout(() => { armed = true; }, 400);
            btn.addEventListener('click', () => { if (armed) cerrar(); });
          } else {
            // Se cierra solo; o antes si el jugador toca.
            autoT = setTimeout(cerrar, 1700);
            setTimeout(() => {
              scrim.addEventListener('pointerdown', cerrar, { once: true });
            }, 500);
          }
        });
      });
    },
  };

  window.Guia = Guia;
})();
