/* =========================================================================
   ESCENARIO 1 — Climber vertical estilo Doodle Jump (Phaser 3)
   Solo lee el arte; no modifica archivos.
   ========================================================================= */

// --- Rutas de arte (relativas a la raíz servida en localhost) -------------
const ASSETS = {
  fondo:    '/assets_juego/fondo_nivel1_v2.png',
  prota:    '/assets_juego/personajes/prota.png',
  julio:    '/assets_juego/personajes/Julio_la_Torre.png',
  // Coleccionable: piezas del mapa (3). Antes era un cuaderno/libro.
  cuaderno: '/assets_juego/items/pieza_mapa.png',
  // HUD
  marco:    '/assets_juego/hud/marco_retrato.png',
  labelVidas: '/assets_juego/hud/label_vidas.png',
  corazon:  '/assets_juego/hud/corazon.png',
  panel:    '/assets_juego/hud/panel_cuadernos.png',
};

// --- Configuración del juego ----------------------------------------------
// El lienzo es responsivo (llena la ventana). La acción ocurre en una COLUMNA
// vertical ANGOSTA centrada en pantalla, con paredes visibles a los lados; el
// fondo cubre todo el ancho pero atenuado, detrás de todo.
const COL_FRAC = 0.36;     // ancho de la columna como fracción del ancho de ventana (PC)
const COL_MIN  = 450;      // ancho mínimo de la columna (px)
const COL_MAX  = 560;      // ancho máximo de la columna (px)
const WALL_W   = 16;       // grosor de las paredes/marco de la columna

const GRAVITY    = 1100;   // gravedad descendente
const JUMP       = 950;    // impulso de rebote (altura ~ 410px)
const MOVE_SPEED = 330;    // velocidad horizontal
const PLAYER_H   = 150;    // alto del prota en pantalla (más grande, legible)

const GAP_MIN = 175;       // separación vertical mínima entre plataformas
const GAP_MAX = 235;       // separación vertical máxima
const PLAT_W  = 112;       // plataformas más anchas y visibles
const PLAT_H  = 26;

// Reparto de cuadernos POR ALTURA de subida (no aleatorio): el 1º aparece tras
// subir BOOK_FIRST px desde la base, y luego uno cada BOOK_SPACING px. Así los
// 3 quedan bien espaciados (inicio / media subida / arriba) y el recorrido es
// más largo. Sube/baja estos números para alargar o acortar la partida.
const BOOK_FIRST   = 1000;
const BOOK_SPACING = 2200;

const META_CUADERNOS = 3;
const VIDAS_INICIALES = 3;

// Diálogo de bienvenida de Julio la Torre (arranca el hilo del mapa incompleto).
const DIALOGO_JULIO =
  'Bienvenido a Santa Cruz, cuna de pensadores, pues aquí nació el gran Antenor ' +
  'Orrego. Pero necesito tu ayuda para descubrir su legado: solo tengo este mapa ' +
  'incompleto hasta su casa. Ayúdame a encontrar las piezas faltantes.';

// Diálogo de despedida de Julio (cierre del Nivel 1): recibe las 3 piezas y
// encamina al jugador hacia Montán, donde arranca el Nivel 2 con Andrés Otsu.
const DIALOGO_JULIO_CIERRE =
  '¡Las encontraste! Con estas tres piezas mi mapa por fin muestra la salida de ' +
  'Santa Cruz. Pero el camino a la casa de Orrego todavía está incompleto… Sigue ' +
  'hasta Montán; allí Andrés Otsu te contará más y te ayudará a reunir las piezas ' +
  'que faltan. ¡Gracias, viajero! Ve con cuidado.';

// =========================================================================
//  ESCENA DE INTRODUCCIÓN — Julio la Torre da la bienvenida a Santa Cruz
//  (mismo estilo que las intros de los Escenarios 2 y 3). Tras su diálogo
//  muestra la tarjeta "Cómo jugar" (guia.js) y recién entonces empieza el juego.
// =========================================================================
class Esc1Intro extends Phaser.Scene {
  constructor() { super('Esc1Intro'); }

  preload() {
    this.load.image('fondo', ASSETS.fondo);
    this.load.image('julio', ASSETS.julio);
  }

  create() {
    const cw = this.scale.width, ch = this.scale.height;

    // Fondo a COVER (llena la ventana) + atenuado, como las otras intros
    const f = this.add.image(cw / 2, ch / 2, 'fondo');
    f.setScale(Math.max(cw / f.width, ch / f.height)).setTint(0x8a8a8a);
    this.add.rectangle(cw / 2, ch / 2, cw, ch, 0x0b1020, 0.45);

    // Rótulo de ubicación: da contexto al paisaje del fondo (qué lugar es y por
    // qué importa), igual que el "Llegaste a la Casa de Orrego" del Nivel 3.
    carteLugar(this, cw, ch, 'Santa Cruz', 'Pueblo natal de Antenor Orrego');

    // Cuadro de diálogo adaptado al texto (botón siempre debajo)
    const boxY = this.dialogo(cw, ch, 'Julio la Torre', DIALOGO_JULIO, '▶  Comenzar',
                              () => this.irATarjeta());

    // Julio entra desde la izquierda, de pie frente al cuadro
    const julio = this.add.image(-120, boxY + 70, 'julio').setOrigin(0.5, 1).setDepth(1);
    julio.setScale(Math.min(360, ch * 0.7) / julio.height);
    this.tweens.add({ targets: julio, x: Math.min(280, cw * 0.25), duration: 700, ease: 'Cubic.out' });
  }

  // Tras el diálogo: tarjeta "Cómo jugar" (DOM) y luego arranca el juego.
  // Idempotente: el botón/teclado podrían dispararlo más de una vez.
  irATarjeta() {
    if (this._done) return;
    this._done = true;
    const empezar = () => this.scene.start('Esc1');
    if (window.Guia) {
      Guia.instrucciones({
        titulo: 'Cómo jugar — Nivel 1',
        objetivo: 'Sube saltando y recoge las 3 piezas del mapa; entrégaselas a Julio.',
        controles: 'El personaje salta solo al caer en las plataformas. Tú solo lo ' +
          'diriges IZQUIERDA / DERECHA (botones en el celular, o las flechas ← → / A D ' +
          'en la computadora).',
        aviso: 'Si caes al vacío, pierdes una vida.',
        textoBtn: '¡A jugar!  ▶',
        onClose: empezar,
      });
    } else {
      empezar();
    }
  }

  // Cuadro de diálogo de alto ADAPTATIVO con máquina de escribir (idéntico al de
  // los Escenarios 2 y 3): delega en el helper de módulo cuadroDialogo().
  dialogo(cw, ch, titulo, texto, txtBtn, onBtn) {
    return cuadroDialogo(this, cw, ch, titulo, texto, txtBtn, onBtn);
  }
}

// Rótulo de ubicación para las intros: muestra arriba, centrado, el NOMBRE del
// lugar que aparece en el fondo y una línea breve que explica qué es, para que
// el jugador entienda el paisaje. Con una placa semitransparente para legibilidad.
function carteLugar(scene, cw, ch, nombre, descripcion) {
  const isMobile = cw < 500;
  const depth = 20;
  const nom = scene.add.text(cw / 2, ch * 0.07, nombre,
    { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '26px' : '38px',
      color: '#ffe9c2', fontStyle: 'bold', align: 'center',
      stroke: '#1c1410', strokeThickness: 6 }).setOrigin(0.5).setDepth(depth + 1);
  const des = scene.add.text(cw / 2, nom.y + nom.height * 0.62 + 6, descripcion,
    { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '13px' : '17px',
      color: '#ffd27a', align: 'center', stroke: '#1c1410', strokeThickness: 4,
      wordWrap: { width: cw - 60 } }).setOrigin(0.5).setDepth(depth + 1);

  // Placa de fondo detrás de ambos textos
  const padX = 22, padY = 12;
  const w = Math.max(nom.width, des.width) + padX * 2;
  const h = nom.height + 6 + des.height + padY * 2;
  const cy = (nom.y + des.y) / 2;
  const plate = scene.add.graphics().setDepth(depth);
  plate.fillStyle(0x1c1410, 0.55);
  plate.fillRoundedRect(cw / 2 - w / 2, cy - h / 2, w, h, 14);

  // El cartel se muestra SÓLIDO (alpha 1) desde el primer frame: no depende de
  // ningún tween ni retardo, para que NUNCA quede invisible por una condición de
  // carrera al arrancar la escena. (Antes un fundido con delay hacía que a veces
  // no llegara a mostrarse.)
  plate.setAlpha(1); nom.setAlpha(1); des.setAlpha(1);
}

// Cuadro de diálogo compartido (intro y cierre del Nivel 1): mide el texto,
// dimensiona la caja adaptativa y pone el botón debajo, con máquina de escribir.
function cuadroDialogo(scene, cw, ch, titulo, texto, txtBtn, onBtn) {
  const isMobile = cw < 500;
  const margin = Math.min(60, cw * 0.06), pad = isMobile ? 18 : 26;
  const boxX = margin, boxW = cw - margin * 2;
  const gapTitulo = isMobile ? 8 : 12, gapBoton = isMobile ? 12 : 18, margenInf = 28, depth = 10;

  const title = scene.add.text(0, 0, titulo,
    { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '20px' : '26px',
      color: '#ffd27a', fontStyle: 'bold', wordWrap: { width: boxW - pad * 2 } }).setDepth(depth + 1);

  const body = scene.add.text(0, 0, texto,
    { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '16px' : '22px', color: '#ffffff',
      wordWrap: { width: boxW - pad * 2 }, lineSpacing: isMobile ? 4 : 6 }).setDepth(depth + 1);
  const bodyH = body.height;

  const btn = scene.add.text(0, 0, txtBtn,
    { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '18px' : '24px', color: '#1c1410',
      backgroundColor: '#ffd27a', padding: { x: isMobile ? 14 : 22, y: isMobile ? 8 : 10 }, fontStyle: 'bold' })
    .setOrigin(0.5, 0).setDepth(depth + 1);

  const boxH = pad + title.height + gapTitulo + bodyH + gapBoton + btn.height + pad;
  const boxY = Math.max(16, ch - boxH - margenInf);

  const box = scene.add.graphics().setDepth(depth);
  box.fillStyle(0x1c1410, 0.95); box.fillRoundedRect(boxX, boxY, boxW, boxH, 18);
  box.lineStyle(4, 0xffd27a, 1);  box.strokeRoundedRect(boxX, boxY, boxW, boxH, 18);

  title.setPosition(boxX + pad, boxY + pad);
  const bodyY = boxY + pad + title.height + gapTitulo;
  body.setPosition(boxX + pad, bodyY);
  btn.setPosition(cw / 2, bodyY + bodyH + gapBoton);

  scene.time.delayedCall(400, () => {
    btn.setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setBackgroundColor('#ffe9b0'));
    btn.on('pointerout',  () => btn.setBackgroundColor('#ffd27a'));
    btn.on('pointerup', onBtn);
  });

  body.setText('');
  let i = 0;
  const timer = scene.time.addEvent({ delay: 14, repeat: texto.length - 1,
    callback: () => body.setText(texto.slice(0, ++i)) });

  scene.input.on('pointerdown', (p, objs) => {
    if (objs.indexOf(btn) !== -1) return;
    if (i < texto.length) { timer.remove(); body.setText(texto); i = texto.length; }
  });
  scene.input.keyboard.on('keydown-SPACE', onBtn);
  scene.input.keyboard.on('keydown-ENTER', onBtn);
  return boxY;
}

// =========================================================================
class Esc1 extends Phaser.Scene {
  constructor() { super('Esc1'); }

  // Tamaño actual del lienzo (cambia con la ventana en modo RESIZE)
  get cw() { return this.scale.width; }
  get ch() { return this.scale.height; }

  // Columna jugable centrada. Angosta en PC (~36% del ancho, tope 450-560px),
  // casi todo el ancho en móvil.
  columna() {
    const w = Math.min(this.cw - 6, Phaser.Math.Clamp(this.cw * COL_FRAC, COL_MIN, COL_MAX));
    const left = (this.cw - w) / 2;
    return { left, right: left + w, width: w, center: left + w / 2 };
  }

  preload() {
    this.load.image('fondo',      ASSETS.fondo);
    this.load.image('prota',      ASSETS.prota);
    this.load.image('cuaderno',   ASSETS.cuaderno);
    this.load.image('marco',      ASSETS.marco);
    this.load.image('labelVidas', ASSETS.labelVidas);
    this.load.image('corazon',    ASSETS.corazon);
    this.load.image('panel',      ASSETS.panel);
  }

  soloUI(go) {
    if (this.uiCam) this.cameras.main.ignore(go);
    return go;
  }

  create() {
    // ---- Estado ----
    this.vidas = VIDAS_INICIALES;
    this.cuadernos = 0;
    this.gameOver = false;
    this.win = false;
    this.pausadoMapa = false;   // true mientras se muestra el panel del mapa
    // Inicio del viaje: el mapa arranca SIN piezas reveladas (Nivel 1 = base 0).
    // Así el progreso es coherente aunque se reinicie el nivel o se vuelva al menú.
    if (window.Guia) Guia.setPiezas(0);
    this.touchDir = 0;          // -1 izq, +1 der, 0 nada (táctil)
    this.lastPlatform = null;   // última plataforma pisada (para reaparecer)
    this.modal = null;          // contenedor de cartel (victoria / game over)
    this.modalDim = null;       // fondo oscuro del cartel

    // ---- Cámara / fondo (cubre TODO el ancho, ATENUADO detrás de todo) ----
    this.cameras.main.setBackgroundColor('#3a4a55');
    this.fondo = this.add.image(0, 0, 'fondo').setScrollFactor(0).setDepth(-10);
    this.fondo.setTint(0x9a9a9a);  // baja la intensidad a ~60% (pasa a 2º plano)
    this.layoutFondo();

    // Capa oscura semitransparente sobre el fondo (lo empuja al fondo)
    this.dim = this.add.rectangle(0, 0, 10, 10, 0x0b1626, 0.30)
      .setScrollFactor(0).setDepth(-9);

    // Sombreado EXTRA fuera de la columna jugable (resalta la columna)
    this.shadeL = this.add.rectangle(0, 0, 10, 10, 0x000000, 0.42)
      .setScrollFactor(0).setDepth(-8);
    this.shadeR = this.add.rectangle(0, 0, 10, 10, 0x000000, 0.42)
      .setScrollFactor(0).setDepth(-8);

    // Paredes / marco visibles en los bordes de la columna
    this.wallL = this.add.rectangle(0, 0, WALL_W, 10, 0x2a1a0e)
      .setScrollFactor(0).setDepth(-7).setStrokeStyle(3, 0x7a5230);
    this.wallR = this.add.rectangle(0, 0, WALL_W, 10, 0x2a1a0e)
      .setScrollFactor(0).setDepth(-7).setStrokeStyle(3, 0x7a5230);

    this.layoutMarco();

    // ---- Textura de plataforma (rectángulo redondeado verde) ----
    this.crearTexturaPlataforma();

    // ---- Grupos ----
    this.platforms = this.physics.add.staticGroup();
    this.books = this.physics.add.group({ allowGravity: false, immovable: true });

    // ---- Jugador ----
    const col = this.columna();
    this.lastColCenter = col.center;   // referencia para realinear al redimensionar
    this.player = this.physics.add.sprite(col.center, this.ch - 140, 'prota');
    this.player.setScale(PLAYER_H / this.player.height);
    this.player.setOrigin(0.5, 0.5);
    this.player.body.setSize(this.player.width * 0.55, this.player.height * 0.92);
    this.player.setCollideWorldBounds(false);
    this.player.setDepth(5);

    // ---- Plataforma base + generación inicial ----
    this.baseY = this.ch - 60;            // referencia para repartir cuadernos por altura
    this.nextBookHeight = BOOK_FIRST;     // altura de subida del próximo cuaderno
    this.highestY = this.baseY;
    const base = this.crearPlataforma(col.center, this.baseY, true); // ancha de inicio
    this.lastPlatform = base;
    this.generarHaciaArriba(-this.ch); // llena hacia arriba

    // ---- Colisiones ----
    this.physics.add.collider(
      this.player, this.platforms,
      this.rebotar, this.puedeRebotar, this
    );
    this.physics.add.overlap(this.player, this.books, this.recogerCuaderno, null, this);

    // ---- Controles ----
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('A,D');
    this.configurarTactil();

    // ---- HUD (fijo a cámara) ----
    this.uiEls = [];
    this.crearHUD();

    // ---- Texto de ayuda inicial ----
    this.ayuda = this.add.text(this.cw / 2, this.ch * 0.42,
      '←  →   /   A  D\n(o toca izquierda / derecha)\n\n¡Salta y junta 3 piezas del mapa!',
      { fontFamily: 'system-ui, sans-serif', fontSize: '20px', color: '#ffffff',
        align: 'center', stroke: '#000000', strokeThickness: 4, lineSpacing: 6 })
      .setOrigin(0.5).setScrollFactor(0).setDepth(50);
    this.uiEls.push(this.ayuda);
    this.time.delayedCall(2600, () => this.ayuda && this.ayuda.destroy());

    // ---- Responsivo: recolocar todo lo fijo cuando cambia la ventana ----
    this.scale.on('resize', this.onResize, this);

    // ---- Zoom-in para desktop + cámara de interfaz ----
    const isDesktop = window.innerWidth > 768;
    this.camZoom = isDesktop ? 1.15 : 1;
    this.cameras.main.setZoom(this.camZoom);
    this.uiCam = this.cameras.add(0, 0, this.cw, this.ch);
    this.uiCam.setScroll(0, 0);
    
    this.cameras.main.ignore(this.uiEls);
    this.uiCam.ignore(this.children.list.filter(o => this.uiEls.indexOf(o) === -1));

    // Salto inicial para arrancar
    this.player.setVelocityY(-JUMP);
  }

  // ---------------------------------------------------------------------
  //  Layout responsivo
  // ---------------------------------------------------------------------
  layoutFondo() {
    const f = this.fondo;
    f.setPosition(this.cw / 2, this.ch / 2);
    const cover = Math.max(this.cw / f.width, this.ch / f.height);
    f.setScale(cover / (this.camZoom || 1));
  }

  // Recoloca capa oscura, sombreado lateral y paredes de la columna
  layoutMarco() {
    if (!this.dim) return;
    const col = this.columna();
    this.dim.setPosition(this.cw / 2, this.ch / 2).setSize(this.cw, this.ch);
    this.shadeL.setPosition(col.left / 2, this.ch / 2)
      .setSize(Math.max(col.left, 0), this.ch);
    this.shadeR.setPosition((col.right + this.cw) / 2, this.ch / 2)
      .setSize(Math.max(this.cw - col.right, 0), this.ch);
    this.wallL.setPosition(col.left, this.ch / 2).setSize(WALL_W, this.ch);
    this.wallR.setPosition(col.right, this.ch / 2).setSize(WALL_W, this.ch);
  }

  // Al redimensionar, la columna se recentra con la ventana. Las plataformas y
  // cuadernos YA generados conservan su x original, por lo que quedarían
  // descuadrados respecto a las paredes nuevas. Aquí trasladamos todo lo
  // existente (plataformas, cuadernos y jugador) por el desplazamiento del
  // centro de la columna, de modo que siga alineado con el marco.
  realinearColumna() {
    if (this.lastColCenter == null) return;
    const nuevoCentro = this.columna().center;
    const dx = nuevoCentro - this.lastColCenter;
    this.lastColCenter = nuevoCentro;
    if (dx === 0 || !this.platforms) return;

    this.platforms.children.iterate((p) => {
      if (p) { p.x += dx; p.refreshBody(); }
      return true;
    });
    if (this.books) this.books.children.iterate((b) => {
      if (b) { b.x += dx; if (b.body) b.body.reset(b.x, b.y); }
      return true;
    });
    if (this.player) this.player.x += dx;
  }

  onResize() {
    if (!this.fondo) return;
    this.cameras.main.setSize(this.cw, this.ch);
    if (this.uiCam) this.uiCam.setSize(this.cw, this.ch);
    this.layoutFondo();
    this.layoutMarco();
    this.realinearColumna();
    this.layoutHudDerecha();
    if (this.ayuda) this.ayuda.setPosition(this.cw / 2, this.ch * 0.42);
    if (this.modalDim) {
      this.modalDim.setSize(this.cw, this.ch).setPosition(this.cw / 2, this.ch / 2);
      this.modal.setPosition(this.cw / 2, this.ch / 2);
      if (this.continuarBtn) this.continuarBtn.setPosition(this.cw / 2, this.ch / 2 + 55);
    }
  }

  // ---------------------------------------------------------------------
  crearTexturaPlataforma() {
    if (this.textures.exists('plataforma')) return;
    // Dibuja una plataforma (rectángulo redondeado verde con borde) en una
    // textura del ancho indicado. Se usa para la normal y para la base ancha,
    // cada una a su tamaño REAL: así las esquinas quedan limpias, sin estirar.
    const dibujar = (key, w) => {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0x123307, 1);                          // borde oscuro
      g.fillRoundedRect(0, 0, w, PLAT_H, 11);
      g.fillStyle(0x5fd14e, 1);                          // cuerpo verde brillante
      g.fillRoundedRect(3, 3, w - 6, PLAT_H - 6, 8);
      g.fillStyle(0x39a635, 1);                          // banda inferior (volumen)
      g.fillRoundedRect(3, PLAT_H - 11, w - 6, 8, 6);
      g.fillStyle(0xc2f5a3, 1);                          // brillo superior
      g.fillRoundedRect(7, 5, w - 14, 6, 4);
      g.generateTexture(key, w, PLAT_H);
      g.destroy();
    };
    dibujar('plataforma', PLAT_W);
    dibujar('plataforma_base', Math.round(PLAT_W * 1.6));   // base ancha, sin estirar
  }

  crearPlataforma(x, y, ancha = false) {
    // La base usa su PROPIA textura ancha (antes se estiraba con setScale 1.6,
    // lo que deformaba las esquinas redondeadas).
    const plat = this.platforms.create(x, y, ancha ? 'plataforma_base' : 'plataforma');
    if (this.uiCam) this.uiCam.ignore(plat);
    // Plataforma de un solo sentido: solo colisiona por arriba
    plat.body.checkCollision.down = false;
    plat.body.checkCollision.left = false;
    plat.body.checkCollision.right = false;

    // ¿lleva cuaderno? Se coloca por ALTURA de subida, no al azar: cuando esta
    // plataforma supera el umbral del próximo cuaderno, se le engancha uno y el
    // umbral avanza BOOK_SPACING. Así quedan repartidos a lo largo de la subida.
    if (!ancha && (this.baseY - y) >= this.nextBookHeight) {
      const book = this.books.create(x, y - 42, 'cuaderno');
      if (this.uiCam) this.uiCam.ignore(book);
      book.setScale(48 / book.height);
      book.setDepth(4);
      book.body.setSize(book.width * 0.8, book.height * 0.8);
      this.tweens.add({ targets: book, y: y - 54, duration: 900,
        yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      plat.libro = book;
      this.nextBookHeight += BOOK_SPACING;
    }
    return plat;
  }

  generarHaciaArriba(limiteY) {
    const col = this.columna();
    const xMin = col.left + WALL_W + PLAT_W / 2 + 4;
    const xMax = col.right - WALL_W - PLAT_W / 2 - 4;
    while (this.highestY > limiteY) {
      const gap = Phaser.Math.Between(GAP_MIN, GAP_MAX);
      this.highestY -= gap;
      this.crearPlataforma(Phaser.Math.Between(xMin, xMax), this.highestY);
    }
  }

  // ---- Callbacks de colisión ----
  puedeRebotar(player, plat) {
    // Solo cuando va cayendo y sus pies están por encima de la plataforma
    return player.body.velocity.y > 0 &&
           (player.body.bottom <= plat.body.top + 18);
  }

  rebotar(player, plat) {
    player.setVelocityY(-JUMP);
    this.lastPlatform = plat;
    if (window.GameAudio) GameAudio.sfx('saltar');   // sutil: suena en cada rebote
  }

  recogerCuaderno(player, book) {
    if (book.recogido) return;
    book.recogido = true;
    if (window.GameAudio) GameAudio.sfx('recoger_libro');
    this.cuadernos++;
    this.actualizarContador();
    // pequeño efecto
    this.tweens.add({ targets: book, scale: book.scale * 1.6, alpha: 0,
      duration: 220, onComplete: () => book.destroy() });

    // Revela la porción del mapa correspondiente (Nivel 1 = piezas 1, 2 y 3 de 7).
    // Pausa el juego mientras se ve el panel para no caer al vacío leyéndolo.
    const ultima = this.cuadernos >= META_CUADERNOS;
    if (window.Guia) {
      this.physics.pause();
      this.pausadoMapa = true;
      Guia.revelarPieza(this.cuadernos, {
        onDone: () => {
          this.pausadoMapa = false;
          if (ultima) this.mostrarVictoria();
          else if (!this.gameOver && !this.win) this.physics.resume();
        },
      });
    } else if (ultima) {
      this.mostrarVictoria();
    }
  }

  // ---------------------------------------------------------------------
  update() {
    if (this.gameOver || this.win || this.pausadoMapa) return;

    // ---- Input horizontal ----
    let dir = 0;
    if (this.cursors.left.isDown || this.keys.A.isDown) dir = -1;
    else if (this.cursors.right.isDown || this.keys.D.isDown) dir = 1;
    else dir = this.touchDir;
    this.player.setVelocityX(dir * MOVE_SPEED);

    // Voltea el sprite según dirección
    if (dir < 0) this.player.setFlipX(true);
    else if (dir > 0) this.player.setFlipX(false);

    // ---- El prota NO sale de la columna: se detiene en las paredes ----
    const col = this.columna();
    const half = this.player.displayWidth / 2;
    const minX = col.left + WALL_W / 2 + half;
    const maxX = col.right - WALL_W / 2 - half;
    if (this.player.x < minX) { this.player.x = minX; this.player.setVelocityX(0); }
    else if (this.player.x > maxX) { this.player.x = maxX; this.player.setVelocityX(0); }

    // ---- Cámara: solo sube ----
    const cam = this.cameras.main;
    const objetivo = this.player.y - this.ch * 0.55;
    if (objetivo < cam.scrollY) cam.scrollY = objetivo;

    // ---- Generar / reciclar plataformas ----
    this.generarHaciaArriba(cam.scrollY - 120);
    this.reciclar(cam.scrollY + this.ch + 220);

    // ---- Caída fuera de pantalla ----
    if (this.player.y > cam.scrollY + this.ch + 80) {
      this.perderVida();
    }
  }

  reciclar(limiteY) {
    this.platforms.children.iterate((plat) => {
      if (plat && plat.y > limiteY) {
        if (plat.libro && plat.libro.active) plat.libro.destroy();
        this.platforms.killAndHide(plat);
        plat.destroy();
      }
      return true;
    });
  }

  // ---------------------------------------------------------------------
  perderVida() {
    this.vidas--;
    this.actualizarVidas();
    if (this.vidas <= 0) {
      this.reiniciarNivel();        // la derrota suena con game_over (no caida)
      return;
    }
    if (window.GameAudio) GameAudio.sfx('caida');   // cayó al vacío, pero sigue vivo
    // Reaparecer sobre una plataforma visible reciente
    const cam = this.cameras.main;
    let destino = null, mejorY = -Infinity;
    this.platforms.children.iterate((plat) => {
      if (!plat) return true;
      if (plat.y < cam.scrollY + this.ch - 60 && plat.y > cam.scrollY + 80) {
        if (plat.y > mejorY) { mejorY = plat.y; destino = plat; }
      }
      return true;
    });
    if (!destino) destino = this.lastPlatform;
    this.player.setVelocity(0, 0);
    this.player.setPosition(destino.x, destino.y - 70);
    this.player.setVelocityY(-JUMP);
    this.lastPlatform = destino;
  }

  reiniciarNivel() {
    this.gameOver = true;
    if (window.GameAudio) GameAudio.sfx('game_over');   // derrota: una sola vez
    this.modalDim = this.soloUI(this.add.rectangle(this.cw / 2, this.ch / 2, this.cw, this.ch,
      0x000000, 0.55).setScrollFactor(0).setDepth(80));

    const c = this.soloUI(this.add.container(this.cw / 2, this.ch / 2)
      .setScrollFactor(0).setDepth(81));
    const txt = this.soloUI(this.add.text(0, -30, 'Te quedaste sin vidas',
      { fontFamily: 'system-ui', fontSize: '30px', color: '#ffffff',
        stroke: '#000', strokeThickness: 5 }).setOrigin(0.5));
    c.add([txt]);
    this.modal = c;

    // Botón directo sobre la escena (input fiable, igual que en la victoria).
    const reintentar = () => this.scene.restart();
    const btn = this.soloUI(this.add.text(this.cw / 2, this.ch / 2 + 40, '▶  Reintentar',
      { fontFamily: 'system-ui', fontSize: '26px', color: '#ffe27a',
        backgroundColor: '#00000088', padding: { x: 16, y: 10 },
        stroke: '#000', strokeThickness: 3 })
      .setOrigin(0.5).setScrollFactor(0).setDepth(82));
    // Retraso antes de activar el botón: evita que un toque en curso (p.ej. el
    // botón de moverse) accione el botón sin querer al aparecer el modal.
    this.time.delayedCall(400, () => {
      btn.setInteractive({ useHandCursor: true });
      btn.on('pointerup', reintentar);
      this.modalDim.setInteractive().once('pointerup', reintentar);
    });
    this.continuarBtn = btn;
    this.input.keyboard.once('keydown-ENTER', reintentar);
    this.input.keyboard.once('keydown-SPACE', reintentar);
  }

  // ---------------------------------------------------------------------
  mostrarVictoria() {
    this.win = true;
    if (window.GameAudio) GameAudio.sfx('nivel_completado');
    this.physics.pause();

    this.modalDim = this.soloUI(this.add.rectangle(this.cw / 2, this.ch / 2, this.cw, this.ch,
      0x000000, 0.55).setScrollFactor(0).setDepth(80));

    const c = this.soloUI(this.add.container(this.cw / 2, this.ch / 2)
      .setScrollFactor(0).setDepth(81));

    const panelW = Math.min(this.cw - 60, 420);
    const panel = this.soloUI(this.add.rectangle(0, 0, panelW, 280,
      0x2b1d14, 0.96).setStrokeStyle(4, 0xffd27a));

    const t1 = this.soloUI(this.add.text(0, -80, '¡Tienes las piezas del mapa!',
      { fontFamily: 'system-ui', fontSize: '28px', color: '#ffe27a',
        fontStyle: 'bold', align: 'center', wordWrap: { width: panelW - 30 } }).setOrigin(0.5));

    const t2 = this.soloUI(this.add.text(0, -30, 'Entrégaselas a Julio',
      { fontFamily: 'system-ui', fontSize: '22px', color: '#ffffff',
        align: 'center' }).setOrigin(0.5));

    c.add([panel, t1, t2]);
    this.modal = c;

    // El botón va DIRECTO sobre la escena (no dentro del container): la detección
    // de input en hijos de un container de Phaser es poco fiable y por eso el clic
    // no se registraba. Misma técnica que el Escenario 2. En vez de saltar directo
    // al Escenario 2, pasa a la escena de cierre donde Julio recibe las piezas.
    const entregarAJulio = () => this.scene.start('Esc1Cierre');
    const btn = this.soloUI(this.add.text(this.cw / 2, this.ch / 2 + 55, 'Entregar a Julio  ▶',
      { fontFamily: 'system-ui', fontSize: '26px', color: '#2b1d14',
        backgroundColor: '#ffd27a', padding: { x: 26, y: 12 },
        fontStyle: 'bold' })
      .setOrigin(0.5).setScrollFactor(0).setDepth(82));
    // Retraso antes de activar: evita toque accidental de un dedo que ya estaba
    // presionando (p.ej. botón de movimiento táctil).
    this.time.delayedCall(400, () => {
      btn.setInteractive({ useHandCursor: true });
      btn.on('pointerover', () => btn.setBackgroundColor('#ffe9b0'));
      btn.on('pointerout',  () => btn.setBackgroundColor('#ffd27a'));
      btn.on('pointerup',   entregarAJulio);
      this.modalDim.setInteractive().once('pointerup', entregarAJulio);
    });
    this.continuarBtn = btn;

    // Respaldos por si el toque sobre el botón fallara: Enter/Espacio
    this.input.keyboard.once('keydown-ENTER', entregarAJulio);
    this.input.keyboard.once('keydown-SPACE', entregarAJulio);
  }

  // ---------------------------------------------------------------------
  //  HUD
  // ---------------------------------------------------------------------
  crearHUD() {
    const D = 100; // depth del HUD
    // En móvil el borde superior queda tapado por la barra del navegador/notch;
    // añadimos margen extra para que el HUD no se corte.
    const topY = (this.cw < 500) ? 28 : 10;

    // Marco retrato (adorno, arriba-izquierda)
    this.marco = this.add.image(10, topY, 'marco').setOrigin(0, 0)
      .setScrollFactor(0).setDepth(D);
    const marcoH = 76;
    this.marco.setScale(marcoH / this.marco.height);
    const marcoW = this.marco.displayWidth;

    // Label VIDAS a la derecha del marco
    this.labelVidas = this.add.image(marcoW + 18, topY + 4, 'labelVidas').setOrigin(0, 0)
      .setScrollFactor(0).setDepth(D);
    this.labelVidas.setScale(26 / this.labelVidas.height);

    // Corazones bajo el label
    this.corazones = [];
    const cs = 26; // tamaño corazón
    for (let i = 0; i < VIDAS_INICIALES; i++) {
      const c = this.add.image(marcoW + 20 + i * (cs + 4), topY + 40, 'corazon')
        .setOrigin(0, 0).setScrollFactor(0).setDepth(D);
      c.setScale(cs / c.height);
      this.corazones.push(c);
    }

    // Panel cuadernos (arriba-derecha) — anclado al borde derecho real
    this.panelW = 138;
    this.panelImg = this.add.image(this.cw - 10, topY - 2, 'panel').setOrigin(1, 0)
      .setScrollFactor(0).setDepth(D);
    this.panelImg.setScale(this.panelW / this.panelImg.width);

    // Texto "X/3" sobre el panel (centrado sobre la zona derecha)
    this.contadorTxt = this.add.text(0, 0, '0/' + META_CUADERNOS,
      { fontFamily: 'system-ui, sans-serif', fontSize: '24px',
        color: '#ffffff', fontStyle: 'bold',
        stroke: '#3a2412', strokeThickness: 5 })
      .setOrigin(0.5).setScrollFactor(0).setDepth(D + 1);
      
    if (this.uiEls) {
      this.uiEls.push(this.marco, this.labelVidas, this.panelImg, this.contadorTxt, ...this.corazones);
    }

    this.layoutHudDerecha();
  }

  layoutHudDerecha() {
    if (!this.panelImg) return;
    this.panelImg.setPosition(this.cw - 10, 8);
    this.contadorTxt.setPosition(
      this.panelImg.x - this.panelW * 0.40,
      this.panelImg.y + this.panelImg.displayHeight * 0.66
    );
  }

  actualizarVidas() {
    this.corazones.forEach((c, i) => c.setVisible(i < this.vidas));
  }

  actualizarContador() {
    this.contadorTxt.setText(this.cuadernos + '/' + META_CUADERNOS);
  }

  // ---------------------------------------------------------------------
  //  Controles táctiles
  // ---------------------------------------------------------------------
  configurarTactil() {
    const setFromPointer = (p) => {
      this.touchDir = (p.x < this.scale.width / 2) ? -1 : 1;
    };
    this.input.on('pointerdown', setFromPointer);
    this.input.on('pointermove', (p) => { if (p.isDown) setFromPointer(p); });
    this.input.on('pointerup',   () => { this.touchDir = 0; });
    this.input.on('pointerout',  () => { this.touchDir = 0; });
  }
}

// =========================================================================
//  ESCENA DE CIERRE — Julio la Torre recibe las piezas y despide al jugador
//  (mismo estilo que la intro). Da el paso narrativo hacia Montán (Nivel 2)
//  antes de navegar al Escenario 2.
// =========================================================================
class Esc1Cierre extends Phaser.Scene {
  constructor() { super('Esc1Cierre'); }

  preload() {
    this.load.image('fondo', ASSETS.fondo);
    this.load.image('julio', ASSETS.julio);
  }

  create() {
    const cw = this.scale.width, ch = this.scale.height;

    // Fondo a COVER atenuado + velo oscuro, igual que la intro.
    const f = this.add.image(cw / 2, ch / 2, 'fondo');
    f.setScale(Math.max(cw / f.width, ch / f.height)).setTint(0x8a8a8a);
    this.add.rectangle(cw / 2, ch / 2, cw, ch, 0x0b1020, 0.45);

    // Cuadro de despedida; el botón cierra el Nivel 1 y pasa al Escenario 2.
    const boxY = cuadroDialogo(this, cw, ch, 'Julio la Torre', DIALOGO_JULIO_CIERRE,
                               'Continuar el viaje  ▶', () => this.irAlEsc2());

    // Julio entra desde la izquierda, de pie frente al cuadro.
    const julio = this.add.image(-120, boxY + 70, 'julio').setOrigin(0.5, 1).setDepth(1);
    julio.setScale(Math.min(360, ch * 0.7) / julio.height);
    this.tweens.add({ targets: julio, x: Math.min(280, cw * 0.25), duration: 700, ease: 'Cubic.out' });
  }

  // Marca el Nivel 1 como completado y navega al Escenario 2.
  // Idempotente: botón y teclado podrían dispararlo más de una vez.
  irAlEsc2() {
    if (this._done) return;
    this._done = true;
    try { sessionStorage.setItem('esc1done', '1'); } catch (_) {}
    window.location.assign('/escenario2/');
  }
}

// =========================================================================
const config = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#7ec0e8',
  pixelArt: true,
  scale: {
    // RESIZE: el lienzo sigue el tamaño de la ventana (responsivo, sin franjas).
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.NO_CENTER,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: GRAVITY }, debug: false },
  },
  scene: [Esc1Intro, Esc1, Esc1Cierre],
};

window.game = new Phaser.Game(config);
