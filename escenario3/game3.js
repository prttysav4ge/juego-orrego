/* =========================================================================
   ESCENARIO 3 — El pensamiento de Orrego
   - Intro de Violeta: escena Phaser (mismo estilo que los Escenarios 1 y 2).
   - Herramienta de dibujo: construida pieza por pieza en HTML/Canvas (ver
     index.html). Lienzo nítido (devicePixelRatio), pincel/borrador/relleno
     (flood fill), deshacer/rehacer, limpiar y envío a Supabase.
   No toca los Escenarios 1 y 2. La subida reutiliza la lógica del spike tal cual.
   ========================================================================= */

// =================== SUPABASE (igual que spike-supabase.html) ===================
const SUPABASE_URL      = "https://wvoxgmnniksodcjdqfsb.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind2b3hnbW5uaWtzb2RjamRxZnNiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE0ODY3NDgsImV4cCI6MjA5NzA2Mjc0OH0.O3wDFmhAPJ7QUx8MDL73wZ5QE8u0tamiqw0MjsqaMGg";
const BUCKET            = "aportes";
const MISSION           = "mision-3";
// ================================================================================

const ASSETS = {
  fondo:   '/Escenario%203.png',
  violeta: '/assets_juego/personajes/Violeta_Espinoza.png',
  mapa:    '/assets_juego/items/mapa.png',
};

// Diálogo EXACTO de Violeta (el "Violeta Espinoza:" inicial va como título del
// cuadro, por eso el cuerpo no lo repite).
const DIALOGO =
  '¡Lo lograste! Antenor fue una persona que promovió la libertad, el pensamiento ' +
  'crítico y la justicia social. Su filosofía integraba el espíritu, la ciencia y las ' +
  'humanidades para transformar la sociedad latinoamericana. ¿Qué es lo que se te viene ' +
  'a la mente cuando escuchas eso? Dibújalo y contribuye a mantener su legado.';

// 15 colores pedidos
const COLORS = [
  '#000000', '#FFFFFF', '#9E9E9E', '#795548', '#E53935',
  '#FB8C00', '#FDD835', '#43A047', '#009688', '#29B6F6',
  '#1E88E5', '#8E24AA', '#D81B60', '#F48FB1', '#FFCC80',
];
const SIZES = [4, 12, 26];   // fino / medio / grueso (px CSS)

// Todos los dibujos se suben con EXACTAMENTE este tamaño (cuadrado), sin importar
// el dispositivo, para que el mural quede uniforme (misma proporción y resolución).
const EXPORT_SIZE = 1024;

// =========================================================================
//  TRANSICIÓN — Llegada a la Casa de Orrego (mapa completo → casona)
//  Se muestra al venir del Nivel 2: primero el mapa entero ya armado y luego
//  el fondo de la casona ("Llegaste a la Casa de Orrego"); de ahí entra a la
//  intro de Violeta. Con #draw (atajo de pruebas) salta directo a la intro.
// =========================================================================
class Esc3Trans extends Phaser.Scene {
  constructor() { super('Esc3Trans'); }

  preload() {
    this.load.image('fondo', ASSETS.fondo);
    this.load.image('mapa',  ASSETS.mapa);
  }

  create() {
    const cw = this.scale.width, ch = this.scale.height;
    this._next = false;
    if (location.hash === '#draw') { this.scene.start('Esc3Intro'); return; }

    this.cameras.main.setBackgroundColor('#14110c');
    const isMobile = cw < 500;

    // ---- Beat A: el mapa completo, ya armado ----
    const mapa = this.add.image(cw / 2, ch / 2, 'mapa').setAlpha(0);
    mapa.setScale(Math.min((cw * 0.9) / mapa.width, (ch * 0.64) / mapa.height));
    const capA = this.add.text(cw / 2, ch * 0.13, 'La ruta está completa',
      { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '23px' : '32px',
        color: '#ffe9c2', fontStyle: 'bold', align: 'center',
        stroke: '#1c1410', strokeThickness: 5, wordWrap: { width: cw - 50 } })
      .setOrigin(0.5).setAlpha(0);
    const capA2 = this.add.text(cw / 2, ch * 0.86, 'Reuniste las 7 piezas del mapa de Julio',
      { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '15px' : '19px',
        color: '#ffd27a', align: 'center', stroke: '#1c1410', strokeThickness: 4,
        wordWrap: { width: cw - 50 } }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: [mapa, capA, capA2], alpha: 1, duration: 550 });

    // Tras una pausa, funde el mapa y pasa a la casona
    this.time.delayedCall(2200, () => {
      this.tweens.add({ targets: [mapa, capA, capA2], alpha: 0, duration: 450,
        onComplete: () => this.beatCasa(cw, ch, isMobile) });
    });
  }

  // ---- Beat B: el fondo de la casona ("Llegaste a la Casa de Orrego") ----
  beatCasa(cw, ch, isMobile) {
    const f = this.add.image(cw / 2, ch / 2, 'fondo').setAlpha(0);
    f.setScale(Math.max(cw / f.width, ch / f.height));
    const dim = this.add.rectangle(cw / 2, ch / 2, cw, ch, 0x0b1020, 0.42).setAlpha(0);
    const cap = this.add.text(cw / 2, ch * 0.46, 'Llegaste a la\nCasa de Orrego',
      { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '30px' : '44px',
        color: '#ffe9c2', fontStyle: 'bold', align: 'center', lineSpacing: 6,
        stroke: '#1c1410', strokeThickness: 6, wordWrap: { width: cw - 40 } })
      .setOrigin(0.5).setAlpha(0);
    const hint = this.add.text(cw / 2, ch * 0.8, 'Toca para continuar',
      { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '16px' : '20px',
        color: '#ffffff', align: 'center', stroke: '#000', strokeThickness: 3 })
      .setOrigin(0.5).setAlpha(0);

    this.tweens.add({ targets: f, alpha: 1, duration: 650 });
    this.tweens.add({ targets: dim, alpha: 1, duration: 650 });
    this.tweens.add({ targets: cap, alpha: 1, duration: 750, delay: 250 });
    this.tweens.add({ targets: hint, alpha: 1, duration: 600, delay: 1100,
      yoyo: true, repeat: -1 });

    const ir = () => {
      if (this._next) return;
      this._next = true;
      this.scene.start('Esc3Intro');
    };
    this.time.delayedCall(2600, ir);          // auto-avance
    this.input.once('pointerdown', ir);       // o al tocar
    this.input.keyboard.once('keydown', ir);
  }
}

// =========================================================================
//  INTRO — Violeta presenta la misión (Phaser, mismo estilo del Escenario 2)
// =========================================================================
class Esc3Intro extends Phaser.Scene {
  constructor() { super('Esc3Intro'); }

  preload() {
    this.load.image('fondo',   ASSETS.fondo);
    this.load.image('violeta', ASSETS.violeta);
  }

  create() {
    const cw = this.scale.width, ch = this.scale.height;

    const f = this.add.image(cw / 2, ch / 2, 'fondo');
    f.setScale(Math.max(cw / f.width, ch / f.height)).setTint(0x8a8a8a);
    this.add.rectangle(cw / 2, ch / 2, cw, ch, 0x0b1020, 0.45);

    // Cuadro de diálogo que SE AJUSTA al texto completo (botón siempre debajo)
    const boxY = this.dialogo(cw, ch, 'Violeta Espinoza', DIALOGO, '✏  Dibujar',
                              () => this.irATarjeta());

    // Violeta entra desde la izquierda, detrás del cuadro
    const vio = this.add.image(-140, boxY + 70, 'violeta').setOrigin(0.5, 1).setDepth(1);
    vio.setScale(Math.min(360, ch * 0.7) / vio.height);
    this.tweens.add({ targets: vio, x: Math.min(230, cw * 0.22), duration: 700, ease: 'Cubic.out' });
  }

  // Tras el diálogo de Violeta: tarjeta breve (fin del viaje + cómo dibujar/enviar)
  // y luego abre la herramienta de dibujo. Idempotente.
  irATarjeta() {
    if (this._done) return;
    this._done = true;
    const abrir = () => { this.scene.sleep(); openTool(); };
    if (window.Guia) {
      Guia.instrucciones({
        titulo: 'Antes de dibujar',
        objetivo: 'Este es el final del viaje: llegaste a la Casa de Orrego. Dibuja lo ' +
          'que te inspira el pensamiento de Orrego y envíalo para ayudar a mantener vivo ' +
          'su legado.',
        controles: 'Elige un color y un pincel, y dibuja en el lienzo. Puedes borrar, ' +
          'deshacer o rellenar con el bote. Cuando termines, pulsa el botón verde Enviar.',
        textoBtn: '✏  Empezar a dibujar',
        onClose: abrir,
      });
    } else {
      abrir();
    }
  }

  // Cuadro de diálogo de alto ADAPTATIVO: mide el texto completo, dimensiona la
  // caja para que quepa entero y coloca el botón SIEMPRE debajo del texto (nunca
  // encima). Conserva el efecto máquina de escribir y "tocar para completar".
  dialogo(cw, ch, titulo, texto, txtBtn, onBtn) {
    const isMobile = cw < 500;
    const margin = Math.min(60, cw * 0.06), pad = isMobile ? 18 : 26;
    const boxX = margin, boxW = cw - margin * 2;
    const gapTitulo = isMobile ? 8 : 12, gapBoton = isMobile ? 12 : 18, margenInf = 28, depth = 10;

    const title = this.add.text(0, 0, titulo,
      { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '20px' : '26px',
        color: '#ffd27a', fontStyle: 'bold', wordWrap: { width: boxW - pad * 2 } }).setDepth(depth + 1);

    // El cuerpo se mide con el TEXTO COMPLETO para fijar el alto de la caja.
    const body = this.add.text(0, 0, texto,
      { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '16px' : '22px', color: '#ffffff',
        wordWrap: { width: boxW - pad * 2 }, lineSpacing: isMobile ? 4 : 6 }).setDepth(depth + 1);
    const bodyH = body.height;

    const btn = this.add.text(0, 0, txtBtn,
      { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '18px' : '24px', color: '#1c1410',
        backgroundColor: '#ffd27a', padding: { x: isMobile ? 14 : 22, y: isMobile ? 8 : 10 }, fontStyle: 'bold' })
      .setOrigin(0.5, 0).setInteractive({ useHandCursor: true }).setDepth(depth + 1);

    const boxH = pad + title.height + gapTitulo + bodyH + gapBoton + btn.height + pad;
    const boxY = Math.max(16, ch - boxH - margenInf);

    const box = this.add.graphics().setDepth(depth);
    box.fillStyle(0x1c1410, 0.95); box.fillRoundedRect(boxX, boxY, boxW, boxH, 18);
    box.lineStyle(4, 0xffd27a, 1);  box.strokeRoundedRect(boxX, boxY, boxW, boxH, 18);

    title.setPosition(boxX + pad, boxY + pad);
    const bodyY = boxY + pad + title.height + gapTitulo;
    body.setPosition(boxX + pad, bodyY);
    btn.setPosition(cw / 2, bodyY + bodyH + gapBoton);   // SIEMPRE debajo del texto

    btn.on('pointerover', () => btn.setBackgroundColor('#ffe9b0'));
    btn.on('pointerout',  () => btn.setBackgroundColor('#ffd27a'));
    btn.on('pointerup', onBtn);

    // Máquina de escribir (la caja ya está dimensionada al texto final)
    body.setText('');
    let i = 0;
    const timer = this.time.addEvent({ delay: 16, repeat: texto.length - 1,
      callback: () => body.setText(texto.slice(0, ++i)) });

    // Tocar fuera del botón: 1º completa el texto
    this.input.on('pointerdown', (p, objs) => {
      if (objs.indexOf(btn) !== -1) return;
      if (i < texto.length) { timer.remove(); body.setText(texto); i = texto.length; }
    });
    this.input.keyboard.on('keydown-ENTER', onBtn);
    this.input.keyboard.on('keydown-SPACE', onBtn);
    return boxY;
  }
}

window.game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', backgroundColor: '#0d0a12',
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.NO_CENTER,
           width: window.innerWidth, height: window.innerHeight },
  scene: [Esc3Trans, Esc3Intro],
});

// =========================================================================
//  HERRAMIENTA DE DIBUJO (HTML / Canvas)
// =========================================================================
const Tool = {
  inited: false,
  color: '#000000',
  tool: 'brush',          // 'brush' | 'eraser' | 'bucket'
  sizeIdx: 1,
  drawing: false,
  uploading: false,
  undoStack: [],
  redoStack: [],
  MAX_UNDO: 10,

  el: {},                 // referencias a nodos
  client: null,
  configured: false,

  init() {
    if (this.inited) return;
    this.inited = true;

    this.el.tool   = document.getElementById('tool');
    this.el.board  = document.getElementById('board');
    this.el.stage  = this.el.board.parentElement;
    this.el.fx     = document.getElementById('fx');
    this.el.undo   = document.getElementById('undoBtn');
    this.el.redo   = document.getElementById('redoBtn');
    this.ctx = this.el.board.getContext('2d', { willReadFrequently: true });
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Cliente Supabase (igual que el spike)
    this.configured = SUPABASE_URL.startsWith('http') && SUPABASE_ANON_KEY.length > 20
                      && typeof supabase !== 'undefined';
    this.client = this.configured ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

    this.buildPalette();
    this.bindTools();
    this.bindCanvas();
    this.bindMentor();

    // Ajuste de tamaño nítido (al abrir y al cambiar el layout)
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.el.stage);
    window.addEventListener('resize', () => this.resize());
  },

  open() {
    this.init();
    document.getElementById('game').style.display = 'none';
    this.el.tool.classList.add('open');
    this.el.tool.setAttribute('aria-hidden', 'false');
    this.mentorIntro();
    // Espera a que el layout aplique para medir el lienzo
    requestAnimationFrame(() => { this.resize(true); });
  },

  // ---- Mentor: Antenor con su consejo (HTML overlay, ver index.html) ----
  // La burbuja aparece al abrir y se reduce sola tras unos segundos para dejar
  // el lienzo cómodo (sobre todo en vertical). Tocar a Antenor la muestra/oculta.
  bindMentor() {
    this.el.mentor = document.getElementById('mentor');
    this.el.mentorFig = document.getElementById('mentorFig');
    this.el.mentorBubble = document.getElementById('mentorBubble');
    if (this.el.mentorFig)
      this.el.mentorFig.addEventListener('pointerdown', (e) => { e.preventDefault(); this.mentorToggle(); });
    if (this.el.mentorBubble)
      this.el.mentorBubble.addEventListener('pointerdown', (e) => { e.preventDefault(); this.mentorMinimize(); });
  },
  mentorIntro() {
    const m = this.el.mentor; if (!m) return;
    m.classList.add('show'); m.classList.remove('min');
    clearTimeout(this._mentorT);
    this._mentorT = setTimeout(() => this.mentorMinimize(), 7000);
  },
  mentorMinimize() { if (this.el.mentor) this.el.mentor.classList.add('min'); },
  mentorToggle() {
    const m = this.el.mentor; if (!m) return;
    clearTimeout(this._mentorT);
    if (m.classList.contains('min')) {
      m.classList.remove('min');
      this._mentorT = setTimeout(() => this.mentorMinimize(), 7000);
    } else {
      m.classList.add('min');
    }
  },

  // ---- Paleta de colores ----
  buildPalette() {
    const pal = document.getElementById('palette');
    pal.innerHTML = '';
    COLORS.forEach((c, idx) => {
      const b = document.createElement('button');
      b.className = 'swatch' + (idx === 0 ? ' active' : '');
      b.style.background = c;
      b.title = c;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.color = c;
        if (this.tool === 'eraser') this.setTool('brush');
        pal.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
        b.classList.add('active');
      });
      pal.appendChild(b);
    });
  },

  bindTools() {
    // Pincel / borrador / bote
    document.querySelectorAll('.tools .toolbtn').forEach(btn => {
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); this.setTool(btn.dataset.tool); });
    });
    document.querySelector('.tools .brush').classList.add('active');

    // Grosor
    const thick = document.getElementById('thick');
    thick.querySelectorAll('button').forEach(btn => {
      if (+btn.dataset.size === this.sizeIdx) btn.classList.add('active');
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.sizeIdx = +btn.dataset.size;
        thick.querySelectorAll('button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    // Deshacer / rehacer / limpiar / enviar
    this.el.undo.addEventListener('pointerdown', (e) => { e.preventDefault(); this.undo(); });
    this.el.redo.addEventListener('pointerdown', (e) => { e.preventDefault(); this.redo(); });
    document.getElementById('clearBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); this.clearAll(); });
    document.getElementById('sendBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); this.send(); });
    this.updateUndoRedo();
  },

  setTool(t) {
    this.tool = t;
    document.querySelectorAll('.tools .toolbtn').forEach(b =>
      b.classList.toggle('active', b.dataset.tool === t));
    this.el.board.style.cursor = (t === 'bucket') ? 'cell' : 'crosshair';
  },

  // ---- Lienzo nítido (devicePixelRatio) y SIEMPRE CUADRADO (1:1) ----
  // El lienzo es un cuadrado del mayor lado que quepa en la zona disponible
  // (en móvil ocupa el ancho). Mismo formato en móvil y PC → todos los aportes
  // salen con la misma proporción.
  resize(force) {
    const r = this.el.stage.getBoundingClientRect();
    const availW = Math.floor(r.width  - this._pad('paddingLeft') - this._pad('paddingRight'));
    const availH = Math.floor(r.height - this._pad('paddingTop')  - this._pad('paddingBottom'));
    const side = Math.max(1, Math.min(availW, availH));     // lado del cuadrado (px CSS)
    // Tamaño CSS cuadrado (la .stage lo centra)
    this.el.board.style.width  = side + 'px';
    this.el.board.style.height = side + 'px';
    const bw = Math.round(side * this.dpr), bh = bw;        // backing store cuadrado
    if (!force && this.el.board.width === bw && this.el.board.height === bh) return;

    // Conserva el dibujo actual al cambiar de tamaño
    let snap = null;
    if (this.el.board.width > 0 && this.el.board.height > 0 && this._painted) {
      snap = document.createElement('canvas');
      snap.width = this.el.board.width; snap.height = this.el.board.height;
      snap.getContext('2d').drawImage(this.el.board, 0, 0);
    }
    this.el.board.width = bw; this.el.board.height = bh;
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, bw, bh);
    if (snap) ctx.drawImage(snap, 0, 0, snap.width, snap.height, 0, 0, bw, bh);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // Un cambio de tamaño invalida el historial (las dimensiones cambian)
    this.undoStack = []; this.redoStack = []; this.updateUndoRedo();
  },
  _pad(p) { return parseFloat(getComputedStyle(this.el.stage)[p]) || 0; },

  // ---- Entrada de puntero (mouse + táctil) ----
  bindCanvas() {
    const c = this.el.board;
    const pos = (e) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top,        // px CSS (para trazos)
               dx: Math.floor((e.clientX - r.left) * this.dpr),    // px del backing store (para fill)
               dy: Math.floor((e.clientY - r.top)  * this.dpr) };
    };

    c.addEventListener('pointerdown', (e) => {
      if (this.uploading) return;
      e.preventDefault();
      const p = pos(e);
      if (this.tool === 'bucket') { this.pushUndo(); this.floodFill(p.dx, p.dy, this.color); return; }
      // Pincel / borrador
      this.pushUndo();
      this.drawing = true;
      this.last = p;
      this.dab(p);                          // un toque deja un punto
      try { c.setPointerCapture(e.pointerId); } catch (_) {}
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.drawing) return;
      e.preventDefault();
      const p = pos(e);
      this.strokeSeg(this.last, p);
      this.last = p;
    });
    const end = () => { this.drawing = false; };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    window.addEventListener('pointerup', end);
  },

  brushStyle() {
    const ctx = this.ctx;
    ctx.lineWidth   = SIZES[this.sizeIdx];
    ctx.strokeStyle = (this.tool === 'eraser') ? '#ffffff' : this.color;
    ctx.fillStyle   = (this.tool === 'eraser') ? '#ffffff' : this.color;
  },
  dab(p) {
    this._painted = true;
    this.brushStyle();
    this.ctx.beginPath();
    this.ctx.arc(p.x, p.y, SIZES[this.sizeIdx] / 2, 0, Math.PI * 2);
    this.ctx.fill();
  },
  strokeSeg(a, b) {
    this._painted = true;
    this.brushStyle();
    this.ctx.beginPath();
    this.ctx.moveTo(a.x, a.y);
    this.ctx.lineTo(b.x, b.y);
    this.ctx.stroke();
  },

  // ---- Relleno tipo Paint (flood fill con tolerancia para bordes suavizados) ----
  floodFill(sx, sy, hex) {
    const w = this.el.board.width, h = this.el.board.height;
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;
    const img = this.ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const start = (sy * w + sx) * 4;
    const sr = d[start], sg = d[start + 1], sb = d[start + 2], sa = d[start + 3];

    const fr = parseInt(hex.slice(1, 3), 16),
          fg = parseInt(hex.slice(3, 5), 16),
          fb = parseInt(hex.slice(5, 7), 16);
    const TOL = 40;
    // Si el color de destino ya es prácticamente el de relleno, no hay nada que hacer
    if (Math.abs(sr - fr) + Math.abs(sg - fg) + Math.abs(sb - fb) < 8 && sa === 255) return;

    const match = (i) => {
      const dr = d[i] - sr, dg = d[i + 1] - sg, db = d[i + 2] - sb, da = d[i + 3] - sa;
      return (dr * dr + dg * dg + db * db + da * da) <= TOL * TOL;
    };
    const stack = [sx, sy];
    const seen = new Uint8Array(w * h);
    seen[sy * w + sx] = 1;
    while (stack.length) {
      const y = stack.pop(), x = stack.pop();
      const i = (y * w + x) * 4;
      if (!match(i)) continue;
      d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255;
      if (x > 0     && !seen[y * w + x - 1]) { seen[y * w + x - 1] = 1; stack.push(x - 1, y); }
      if (x < w - 1 && !seen[y * w + x + 1]) { seen[y * w + x + 1] = 1; stack.push(x + 1, y); }
      if (y > 0     && !seen[(y - 1) * w + x]) { seen[(y - 1) * w + x] = 1; stack.push(x, y - 1); }
      if (y < h - 1 && !seen[(y + 1) * w + x]) { seen[(y + 1) * w + x] = 1; stack.push(x, y + 1); }
    }
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.putImageData(img, 0, 0);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this._painted = true;
  },

  // ---- Historial ----
  snapshot() {
    const w = this.el.board.width, h = this.el.board.height;
    return this.ctx.getImageData(0, 0, w, h);
  },
  putSnapshot(img) {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.putImageData(img, 0, 0);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  },
  pushUndo() {
    this.undoStack.push(this.snapshot());
    if (this.undoStack.length > this.MAX_UNDO) this.undoStack.shift();
    this.redoStack = [];
    this.updateUndoRedo();
  },
  undo() {
    if (this.uploading || !this.undoStack.length) return;
    this.redoStack.push(this.snapshot());
    this.putSnapshot(this.undoStack.pop());
    this.updateUndoRedo();
  },
  redo() {
    if (this.uploading || !this.redoStack.length) return;
    this.undoStack.push(this.snapshot());
    this.putSnapshot(this.redoStack.pop());
    this.updateUndoRedo();
  },
  clearAll() {
    if (this.uploading) return;
    this.pushUndo();
    const w = this.el.board.width, h = this.el.board.height;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.fillStyle = '#ffffff'; this.ctx.fillRect(0, 0, w, h);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  },
  updateUndoRedo() {
    this.el.undo.disabled = !this.undoStack.length;
    this.el.redo.disabled = !this.redoStack.length;
  },

  // ---- Enviar a Supabase: primero confirmar, luego subir ----
  send() {
    if (this.uploading) return;
    this.showConfirm();
  },
  // La subida real (misma lógica que el spike). Solo se llama al confirmar.
  doUpload() {
    if (this.uploading) return;
    if (!this.configured || !this.client) { this.showError('Falta configurar Supabase (URL / ANON KEY).'); return; }
    this.uploading = true;
    document.getElementById('sendBtn').disabled = true;
    this.showToast('Subiendo…');

    // Exporta SIEMPRE a un PNG cuadrado de tamaño fijo (EXPORT_SIZE), idéntico en
    // móvil y PC. El lienzo ya es cuadrado, así que el dibujo no se deforma.
    const out = document.createElement('canvas');
    out.width = EXPORT_SIZE; out.height = EXPORT_SIZE;
    const octx = out.getContext('2d');
    octx.fillStyle = '#ffffff'; octx.fillRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);
    octx.drawImage(this.el.board, 0, 0, this.el.board.width, this.el.board.height,
                                  0, 0, EXPORT_SIZE, EXPORT_SIZE);

    out.toBlob(async (blob) => {
      try {
        if (!navigator.onLine) throw new Error('Sin conexión a internet. Revisa tu red e inténtalo de nuevo.');
        if (!blob) throw new Error('No se pudo generar la imagen del dibujo.');
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` +
                      `_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
        const shortId = Math.random().toString(36).slice(2, 8);
        const id = `${stamp}_${shortId}`;
        const path = `${MISSION}/${id}.png`;
        const { error } = await this.client.storage.from(BUCKET).upload(path, blob, { contentType: 'image/png' });
        if (error) throw error;
        this.hideToast();
        this.showSuccess();          // fin del juego
      } catch (err) {
        this.uploading = false;
        document.getElementById('sendBtn').disabled = false;
        this.hideToast();
        this.showError((err && (err.message || err.error_description)) || String(err));
      }
    }, 'image/png');
  },

  // ---- Avisos ----
  clearFx() { this.el.fx.innerHTML = ''; },
  showConfirm() {
    this.clearFx();
    const s = document.createElement('div'); s.className = 'scrim';
    const card = document.createElement('div'); card.className = 'card';
    card.innerHTML = '<h2>Confirmar envío</h2>' +
      '<p>¿Estás seguro de enviar este dibujo?<br>Solo tienes un intento.</p>';
    const yes = document.createElement('button'); yes.className = 'primary';
    yes.textContent = 'Sí, enviar';
    yes.onclick = () => { this.clearFx(); this.doUpload(); };
    const no = document.createElement('button'); no.className = 'ghost';
    no.textContent = 'Cancelar';
    no.onclick = () => this.clearFx();
    card.appendChild(yes); card.appendChild(no);
    s.appendChild(card); this.el.fx.appendChild(s);
  },
  showToast(msg) {
    this.clearFx();
    const t = document.createElement('div'); t.className = 'toast';
    t.innerHTML = '<span class="spin"></span><span></span>';
    t.lastChild.textContent = msg; this.el.fx.appendChild(t);
  },
  hideToast() { this.clearFx(); },
  showSuccess() {
    if (window.GameAudio) GameAudio.sfx('enviar');
    this.clearFx();
    const s = document.createElement('div'); s.className = 'scrim';
    s.innerHTML = '<div class="card"><span class="emoji">🎉</span>' +
      '<h2>¡Gracias por tu aporte!</h2><p>Has completado el juego.</p>' +
      '<div class="sub">Tu dibujo se guardó correctamente.</div></div>';
    this.el.fx.appendChild(s);
  },
  showError(msg) {
    this.clearFx();
    const s = document.createElement('div'); s.className = 'scrim';
    const card = document.createElement('div'); card.className = 'card err';
    card.innerHTML = '<h2>No se pudo enviar</h2><p></p>' +
      '<div class="sub">Tranquilo: tu dibujo sigue intacto. Puedes reintentar el envío.</div>';
    card.querySelector('p').textContent = msg;
    const retry = document.createElement('button'); retry.className = 'primary';
    retry.textContent = '↻  Reintentar envío';
    retry.onclick = () => { this.clearFx(); this.send(); };
    const close = document.createElement('button'); close.className = 'ghost';
    close.textContent = 'Seguir dibujando';
    close.onclick = () => this.clearFx();
    card.appendChild(retry); card.appendChild(close);
    s.appendChild(card); this.el.fx.appendChild(s);
  },
};

function openTool() { Tool.open(); }

// Atajo de pruebas: /escenario3/#draw abre la herramienta directamente
if (location.hash === '#draw') window.addEventListener('load', openTool);
