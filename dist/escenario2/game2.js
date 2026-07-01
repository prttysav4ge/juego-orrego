/* =========================================================================
   ESCENARIO 2 — MONTÁN, la época de estudiante de Orrego (exploración, Phaser 3)
   Ya NO hay enemigos ni persecución. El jugador EXPLORA: recoge 3 piezas de
   mapa y "reúne" a 2 ex compañeros de infancia de Orrego (2 niños), como si
   retrocediera a su época de estudiante. Cada niño suelta un dato histórico.
   Los obstáculos rojos QUITAN vida.
   Escena independiente: se lanza desde /escenario2/. Solo lee el arte; no
   modifica archivos ni toca los Escenarios 1 y 3 ni la lógica de Supabase.
   ========================================================================= */

// --- Rutas de arte (relativas a la raíz servida en localhost) -------------
const ASSETS = {
  fondo:    '/assets_juego/fondo_nivel2_v2.png',
  prota:    '/assets_juego/personajes/prota.png',
  andres:   '/assets_juego/personajes/Andres_Otsu.png',
  // Los 2 ex compañeros de infancia de Orrego (sprites reales).
  nino1:    '/assets_juego/personajes/nino1.png',
  nino2:    '/assets_juego/personajes/nino2.png',
  // Coleccionable: piezas del mapa (3) — el MISMO asset que el Escenario 1.
  pieza:    '/assets_juego/items/pieza_mapa.png',
  // HUD
  marco:    '/assets_juego/hud/marco_retrato.png',
  labelVidas: '/assets_juego/hud/label_vidas.png',
  corazon:  '/assets_juego/hud/corazon.png',
  panel:    '/assets_juego/hud/panel_cuadernos.png',
};

// --- Mundo ----------------------------------------------------------------
// El lienzo es responsivo (Scale.RESIZE, igual que el Escenario 1): llena toda
// la ventana sin franjas negras. La geometría del nivel se ancla al SUELO, que
// se calcula al iniciar a partir del alto real de la ventana.
const WORLD_W = 6400;          // ancho total del nivel

// --- Física / jugador ------------------------------------------------------
const GRAVITY    = 1600;
const JUMP       = 760;        // altura de salto ~ 180px (libra obstáculos de 70)
const MOVE_SPEED = 250;        // velocidad del prota
const PLAYER_H   = 130;        // alto del prota en pantalla

// --- Suelo y geometría -----------------------------------------------------
const GROUND_H   = 90;         // grosor del suelo (groundTop se calcula en create)

// --- Cámara ----------------------------------------------------------------
// Zoom-out moderado (móvil) o zoom-in moderado (desktop): la cámara se aleja/acerca
const CAM_ZOOM   = window.innerWidth > 768 ? 1.25 : 1.0;

// --- Obstáculos ------------------------------------------------------------
const HIT_INVUL  = 1200;       // ms de invulnerabilidad tras recibir un golpe

// --- Metas del nivel -------------------------------------------------------
const META_PIEZAS     = 3;     // piezas de mapa a recoger
const META_NINOS      = 2;     // compañeros de infancia a reunir
const VIDAS_INICIALES = 3;

// --- Diálogos (textos del nivel) ------------------------------------------
// El nombre del personaje va como TÍTULO del cuadro, así que el cuerpo no
// repite el "Andrés Otsu:" inicial.
const DIALOGO_INTRO =
  'Así que llegaste hasta aquí por Orrego, ¿eh? La joya de Montán y un gran ' +
  'estudiante… ¿ah, no lo sabías? Él estudió aquí, en una hacienda. Estoy ' +
  'seguro de que, si estuviéramos en su tiempo, él ayudaría a sus compañeros.';

const DIALOGO_NINO1 =
  'En medio de esta hacienda, cuando Orrego era un niño como yo, sin grandes ' +
  'equipos modernos, formamos nuestras primeras ideas, amistades y sobre todo ' +
  'nuestro espíritu.';

const DIALOGO_NINO2 =
  'Mucha gente dudaba, pero se demostró que Orrego se bautizó aquí gracias a un ' +
  'acta registrada por el Padre Ángel Vásquez Rojas.';

const DIALOGO_CIERRE =
  'No fue fácil educarse aquí; es por eso que Antenor Orrego es un ejemplo de ' +
  'superación y un claro representante del peruano que busca salir adelante… ' +
  '¿Qué? ¿Quieres llegar a su casa? ¡Claro que sí! Ten, creo que te falta una ' +
  'última pieza.';

// =========================================================================
//  ESCENA DE INTRODUCCIÓN — Andrés Otsu da la bienvenida a Montán
// =========================================================================

// Rótulo de ubicación para la intro: muestra arriba, centrado, el NOMBRE del
// lugar del fondo y una línea breve que explica qué es, para que el jugador
// entienda el paisaje. Placa semitransparente detrás para legibilidad.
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

class Esc2Intro extends Phaser.Scene {
  constructor() { super('Esc2Intro'); }

  preload() {
    this.load.image('fondo',  ASSETS.fondo);
    this.load.image('andres', ASSETS.andres);
  }

  create() {
    const cw = this.scale.width, ch = this.scale.height;

    // Fondo a COVER (llena toda la ventana, igual que el Escenario 1) + atenuado
    const f = this.add.image(cw / 2, ch / 2, 'fondo');
    f.setScale(Math.max(cw / f.width, ch / f.height)).setTint(0x8a8a8a);
    this.add.rectangle(cw / 2, ch / 2, cw, ch, 0x0b1020, 0.45);

    // Rótulo de ubicación: da contexto al paisaje del fondo (qué lugar es y por
    // qué importa), igual que el "Llegaste a la Casa de Orrego" del Nivel 3.
    carteLugar(this, cw, ch, 'Montán', 'Caserío en la ruta hacia la Casa de Orrego');

    // Cuadro de diálogo que SE AJUSTA al texto completo (botón siempre debajo)
    const boxY = this.dialogo(cw, ch, 'Andrés Otsu', DIALOGO_INTRO, '▶  Comenzar',
                              () => this.irATarjeta());

    // NPC Andrés Otsu: su posición se ata al BORDE SUPERIOR del cuadro (boxY), de
    // modo que el diálogo, por largo que sea, NUNCA lo tape: queda de pie justo
    // delante de la caja, siempre completo.
    const andres = this.add.image(-120, boxY + 70, 'andres').setOrigin(0.5, 1).setDepth(1);
    andres.setScale(Math.min(360, ch * 0.7) / andres.height);
    this.tweens.add({ targets: andres, x: Math.min(280, cw * 0.25), duration: 700, ease: 'Cubic.out' });
  }

  // Tras el diálogo de Andrés: tarjeta "Cómo jugar" (guia.js) y luego el juego.
  // Idempotente (botón + teclado podrían dispararlo más de una vez).
  irATarjeta() {
    if (this._done) return;
    this._done = true;
    const empezar = () => this.scene.start('Esc2');
    if (window.Guia) {
      Guia.instrucciones({
        titulo: 'Cómo jugar — Nivel 2',
        objetivo: 'Avanza por Montán, recoge las 3 piezas del mapa y reúne a los 2 ' +
          'niños (ex compañeros de Orrego): cada uno te dará un dato. Necesitas las ' +
          'piezas Y los niños para completar el mapa y avanzar.',
        controles: 'Muévete IZQUIERDA / DERECHA y SALTA (botones en el celular, o las ' +
          'flechas ← → / A D y ESPACIO en la computadora).',
        aviso: 'Cuidado con los bloques rojos: si los tocas, pierdes una vida.',
        textoBtn: '¡A explorar!  ▶',
        onClose: empezar,
      });
    } else {
      empezar();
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
      .setOrigin(0.5, 0).setDepth(depth + 1);

    const boxH = pad + title.height + gapTitulo + bodyH + gapBoton + btn.height + pad;
    const boxY = Math.max(16, ch - boxH - margenInf);

    const box = this.add.graphics().setDepth(depth);
    box.fillStyle(0x1c1410, 0.95); box.fillRoundedRect(boxX, boxY, boxW, boxH, 18);
    box.lineStyle(4, 0xffd27a, 1);  box.strokeRoundedRect(boxX, boxY, boxW, boxH, 18);

    title.setPosition(boxX + pad, boxY + pad);
    const bodyY = boxY + pad + title.height + gapTitulo;
    body.setPosition(boxX + pad, bodyY);
    btn.setPosition(cw / 2, bodyY + bodyH + gapBoton);   // SIEMPRE debajo del texto

    // Retraso antes de activar: evita que un toque en curso (botón de moverse)
    // accione el botón sin querer.
    this.time.delayedCall(400, () => {
      btn.setInteractive({ useHandCursor: true });
      btn.on('pointerover', () => btn.setBackgroundColor('#ffe9b0'));
      btn.on('pointerout',  () => btn.setBackgroundColor('#ffd27a'));
      btn.on('pointerup', onBtn);
    });

    // Máquina de escribir (la caja ya está dimensionada al texto final)
    body.setText('');
    let i = 0;
    const timer = this.time.addEvent({ delay: 14, repeat: texto.length - 1,
      callback: () => body.setText(texto.slice(0, ++i)) });

    // Tocar fuera del botón: 1º completa el texto
    this.input.on('pointerdown', (p, objs) => {
      if (objs.indexOf(btn) !== -1) return;
      if (i < texto.length) { timer.remove(); body.setText(texto); i = texto.length; }
    });
    this.input.keyboard.on('keydown-SPACE', onBtn);
    this.input.keyboard.on('keydown-ENTER', onBtn);
    return boxY;
  }
}

// =========================================================================
//  ESCENA DE JUEGO
// =========================================================================
class Esc2 extends Phaser.Scene {
  constructor() { super('Esc2'); }

  preload() {
    this.load.image('fondo',      ASSETS.fondo);
    this.load.image('prota',      ASSETS.prota);
    this.load.image('andres',     ASSETS.andres);
    this.load.image('nino1',      ASSETS.nino1);
    this.load.image('nino2',      ASSETS.nino2);
    this.load.image('pieza',      ASSETS.pieza);
    this.load.image('marco',      ASSETS.marco);
    this.load.image('labelVidas', ASSETS.labelVidas);
    this.load.image('corazon',    ASSETS.corazon);
    this.load.image('panel',      ASSETS.panel);
  }

  // Tamaño actual del lienzo (responsivo, igual que el Escenario 1)
  get cw() { return this.scale.width; }
  get ch() { return this.scale.height; }

  create() {
    // ---- Estado ----
    this.vidas = VIDAS_INICIALES;
    this.piezas = 0;             // piezas de mapa recogidas
    this.ninosCount = 0;         // compañeros reunidos
    this.acabado = false;        // true cuando hay modal/cierre (bloquea el juego)
    this.dialogoActivo = false;  // true mientras hay un cuadro de diálogo abierto
    this.pausadoMapa = false;    // true mientras se muestra el panel del mapa
    this.invulnerable = false;   // true durante el parpadeo tras un golpe
    this.touchJump = false;      // salto táctil (se consume por flanco)
    this.metaCooldown = 0;       // enfriamiento del aviso "te falta..." en la meta
    this.avisoTxt = null;        // toast transitorio
    // Elementos de INTERFAZ (HUD, controles, ayuda): se dibujan en una cámara
    // 1:1 aparte para que el zoom-out de la cámara del mundo no los encoja.
    this.uiEls = [];

    // Mapa: el Nivel 1 ya reveló 3 piezas (Santa Cruz). El Nivel 2 revela las
    // piezas 4, 5 y 6. Fijar la base mantiene el progreso coherente entre niveles
    // y, si se reinicia el nivel, vuelve a animar correctamente 4-6.
    if (window.Guia) Guia.setPiezas(3);

    // El suelo se ancla al alto REAL de la ventana (al iniciar el nivel)
    this.groundTop = this.ch - GROUND_H;

    // ---- Mundo / cámara ----
    this.physics.world.setBounds(0, 0, WORLD_W, this.ch);
    this.cameras.main.setBounds(0, 0, WORLD_W, this.ch);
    this.cameras.main.setBackgroundColor('#243240');

    // Fondo a COVER, fijo a cámara y atenuado (llena la ventana como el Esc 1)
    this.fondo = this.add.image(this.cw / 2, this.ch / 2, 'fondo')
      .setScrollFactor(0).setDepth(-20);
    this.layoutFondo();
    this.fondo.setTint(0x8f8f8f);
    // El velo oscuro se sobredimensiona (÷ CAM_ZOOM) para seguir cubriendo toda
    // la ventana una vez aplicado el zoom-out de la cámara principal.
    this.dim = this.add.rectangle(this.cw / 2, this.ch / 2,
        this.cw / CAM_ZOOM * 1.1, this.ch / CAM_ZOOM * 1.1, 0x0b1020, 0.42)
      .setScrollFactor(0).setDepth(-19);

    // ---- Texturas placeholder (suelo, obstáculo, niños) ----
    this.crearTexturas();

    // ---- Suelo (un cuerpo estático largo) ----
    const sueloIni = -1200, sueloW = WORLD_W - sueloIni;
    this.platforms = this.physics.add.staticGroup();
    this.suelo = this.add.tileSprite(sueloIni, this.groundTop, sueloW, GROUND_H, 'suelo')
      .setOrigin(0, 0).setDepth(1);
    const sueloBody = this.add.zone(sueloIni + sueloW / 2, this.groundTop + GROUND_H / 2, sueloW, GROUND_H);
    this.physics.add.existing(sueloBody, true);
    this.platforms.add(sueloBody);

    // Subsuelo: al alejar la cámara se ve un poco por debajo del piso; este
    // bloque de tierra evita que asome el fondo ahí (rellena bajo el suelo).
    this.add.rectangle(sueloIni, this.groundTop + GROUND_H, sueloW, 600, 0x3a2b1a)
      .setOrigin(0, 0).setDepth(0);

    // ---- Plataformas elevadas (repisas) ----
    // {x, above(px sobre el suelo), w}  — algunas son escalón hacia las piezas
    const repisas = [
      { x: 1150, above: 160, w: 150 },
      { x: 1350, above: 300, w: 150 },   // pieza 1 (alta)
      { x: 2550, above: 160, w: 160 },
      { x: 3050, above: 160, w: 160 },
      { x: 2800, above: 330, w: 170 },   // pieza 2 (hay que subir por los lados)
      { x: 4350, above: 150, w: 150 },
      { x: 4600, above: 270, w: 150 },
      { x: 4850, above: 380, w: 160 },   // pieza 3 (escalera de repisas)
    ];
    repisas.forEach(r => this.crearRepisa(r.x, this.groundTop - r.above, r.w));

    // ---- Obstáculos rojos en el suelo (QUITAN vida si los tocas) ----
    this.obstacles = this.physics.add.staticGroup();
    this.obstacleXs = [700, 1700, 2150, 3450, 3750, 4100, 5300, 5650];
    this.obstacleXs.forEach(x => this.crearObstaculo(x));

    // ---- Piezas de mapa (3, en repisas altas) ----
    this.piezasGrp = this.physics.add.group({ allowGravity: false, immovable: true });
    [{ x: 1350, above: 340 },
     { x: 2800, above: 370 },
     { x: 4850, above: 420 }].forEach(p => this.crearPieza(p.x, this.groundTop - p.above));

    // ---- Niños (2 ex compañeros de Orrego, fijos en el suelo) ----
    // PLACEHOLDER: figuras dibujadas por código (no hay sprite de niño todavía).
    this.ninos = this.physics.add.staticGroup();
    this.crearNino(2300, 'nino1', DIALOGO_NINO1, 'Primer compañero de infancia de Orrego');
    this.crearNino(5000, 'nino2', DIALOGO_NINO2, 'Segundo compañero de infancia de Orrego');

    // ---- Meta (a la derecha) + Andrés esperando ----
    this.metaX = WORLD_W - 260;
    this.crearMeta();

    // ---- Jugador ----
    this.spawnX = 120;
    this.player = this.physics.add.sprite(this.spawnX, this.groundTop - 80, 'prota');
    this.player.setScale(PLAYER_H / this.player.height);
    this.player.body.setSize(this.player.width * 0.5, this.player.height * 0.9);
    this.player.setCollideWorldBounds(true);
    this.player.setDepth(6);

    // ---- Colisiones ----
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.player, this.obstacles, this.golpearObstaculo, null, this);
    this.physics.add.overlap(this.player, this.piezasGrp, this.recogerPieza, null, this);
    this.physics.add.overlap(this.player, this.ninos, this.recogerNino, null, this);

    // ---- Cámara sigue al jugador en horizontal ----
    this.cameras.main.startFollow(this.player, true, 0.12, 1);

    // ---- Controles ----
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('A,D,W,SPACE,UP');
    // MULTITOUCH: por defecto Phaser sigue UN solo toque. Con esto admite 3
    // punteros táctiles a la vez, para poder MOVER y SALTAR simultáneamente.
    this.input.addPointer(2);
    this.crearBotonesTactiles();

    // ---- HUD ----
    this.crearHUD();

    // ---- Ayuda inicial ----
    const helpSize = this.cw < 500 ? '16px' : '21px';
    this.ayuda = this.add.text(this.cw / 2, this.ch * 0.3,
      '←  →  /  A  D   para moverte\nESPACIO  o  ↑   para saltar\n\n' +
      'Explora Montán: junta 3 piezas del mapa y reúne a los 2 compañeros.\n' +
      '¡Cuidado con los obstáculos rojos: quitan vida!',
      { fontFamily: 'system-ui, sans-serif', fontSize: helpSize, color: '#ffffff',
        align: 'center', stroke: '#000', strokeThickness: 4, lineSpacing: 4,
        wordWrap: { width: Math.min(this.cw - 40, 600) } })
      .setOrigin(0.5).setScrollFactor(0).setDepth(60);
    this.uiEls.push(this.ayuda);
    this.time.delayedCall(4200, () => this.ayuda && this.ayuda.destroy());

    // ---- Responsivo: recolocar lo fijo a cámara cuando cambia la ventana ----
    // (se quita al reiniciar/cerrar la escena para no acumular listeners)
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.onResize, this));

    // ---- Zoom-out de la cámara + cámara de interfaz (al final: ya existe todo)
    this.configurarZoom();
  }

  // Escala el fondo para CUBRIR toda la ventana (cover), como el Escenario 1
  layoutFondo() {
    const f = this.fondo;
    f.setPosition(this.cw / 2, this.ch / 2);
    // ÷ CAM_ZOOM (+5% de margen): el fondo va en la cámara principal (alejada),
    // así que se agranda para seguir CUBRIENDO toda la ventana tras el zoom-out.
    f.setScale(Math.max(this.cw / f.width, this.ch / f.height) / CAM_ZOOM * 1.05);
  }

  onResize() {
    if (!this.fondo) return;
    this.cameras.main.setSize(this.cw, this.ch);
    if (this.uiCam) this.uiCam.setSize(this.cw, this.ch);
    this.layoutFondo();
    if (this.dim) this.dim.setSize(this.cw / CAM_ZOOM * 1.1, this.ch / CAM_ZOOM * 1.1)
      .setPosition(this.cw / 2, this.ch / 2);
    if (this.ayuda) this.ayuda.setPosition(this.cw / 2, this.ch * 0.3);
    this.layoutHud();
    this.layoutBotones();
    if (this.modalDim) {
      this.modalDim.setSize(this.cw, this.ch).setPosition(this.cw / 2, this.ch / 2);
      (this.modalEls || []).forEach(go =>
        go.setPosition(this.cw / 2 + go.modalDX, this.ch / 2 + go.modalDY));
    }
  }

  // ---------------------------------------------------------------------
  //  Zoom-out de la cámara + cámara aparte para la interfaz
  // ---------------------------------------------------------------------
  // Aleja la cámara principal (CAM_ZOOM < 1) para ver más área del nivel, y crea
  // una SEGUNDA cámara 1:1 que dibuja SOLO la interfaz (HUD, controles táctiles,
  // ayuda y diálogos/modales). Así el mundo se ve más amplio pero la interfaz
  // conserva tamaño y posición. Los elementos de interfaz creados DESPUÉS de
  // esto (avisos, diálogos) deben llamar a cameras.main.ignore(...) para quedar
  // solo en la cámara de interfaz.
  configurarZoom() {
    this.cameras.main.setZoom(CAM_ZOOM);
    this.uiCam = this.cameras.add(0, 0, this.cw, this.ch);
    this.uiCam.setScroll(0, 0);
    // La principal NO dibuja la interfaz; la de interfaz NO dibuja mundo/fondo.
    this.cameras.main.ignore(this.uiEls);
    this.uiCam.ignore(this.children.list.filter(o => this.uiEls.indexOf(o) === -1));
  }

  // Marca un objeto como "solo interfaz" (lo ignora la cámara del mundo). Para
  // elementos creados tras configurarZoom (avisos y diálogos).
  soloUI(go) {
    if (this.uiCam) this.cameras.main.ignore(go);
    return go;
  }

  // ---------------------------------------------------------------------
  //  Texturas placeholder
  // ---------------------------------------------------------------------
  crearTexturas() {
    // Suelo: piedra oscura con borde superior claro (contrasta con el paisaje)
    if (!this.textures.exists('suelo')) {
      const g = this.make.graphics({ add: false });
      g.fillStyle(0x4a3826, 1); g.fillRect(0, 0, 64, GROUND_H);
      g.fillStyle(0x6b5436, 1); g.fillRect(0, 0, 64, 14);          // banda superior
      g.fillStyle(0x86683f, 1); g.fillRect(0, 0, 64, 5);           // brillo borde
      g.lineStyle(2, 0x2c2014, 1); g.strokeRect(0, 0, 64, GROUND_H);
      g.generateTexture('suelo', 64, GROUND_H); g.destroy();
    }
    // Obstáculo: barrera/roca ROJA (hay que saltarla; quita vida si la tocas)
    if (!this.textures.exists('obstaculo')) {
      const w = 56, h = 70;
      const g = this.make.graphics({ add: false });
      g.fillStyle(0x3a1414, 1); g.fillRoundedRect(0, 0, w, h, 8);
      g.fillStyle(0x9c2b2b, 1); g.fillRoundedRect(3, 3, w - 6, h - 6, 6);
      g.fillStyle(0xc94d4d, 1); g.fillRoundedRect(6, 6, w - 12, 14, 5);
      g.lineStyle(3, 0x140707, 1); g.strokeRoundedRect(0, 0, w, h, 8);
      g.generateTexture('obstaculo', w, h); g.destroy();
    }
    // Los 2 niños (ex compañeros de Orrego) usan sprites reales 'nino1'/'nino2'
    // cargados en preload, así que ya no se dibujan texturas placeholder aquí.
  }

  // Plataforma dibujada por código como UN rectángulo redondeado verde a su
  // tamaño real. El cuerpo físico es la zona invisible.
  crearRepisa(cx, top, w) {
    const h = 34, x = cx - w / 2;
    const g = this.add.graphics().setDepth(2);
    g.fillStyle(0x123307, 1); g.fillRoundedRect(x, top, w, h, 9);                  // borde oscuro
    g.fillStyle(0x5fbf52, 1); g.fillRoundedRect(x + 3, top + 3, w - 6, h - 6, 7);  // cuerpo verde
    g.fillStyle(0x39a635, 1); g.fillRoundedRect(x + 3, top + h - 12, w - 6, 9, 5); // banda inferior
    g.fillStyle(0xc2f5a3, 1); g.fillRoundedRect(x + 6, top + 5, w - 12, 5, 3);     // brillo superior
    const z = this.add.zone(cx, top + h / 2, w, h);
    this.physics.add.existing(z, true);
    this.platforms.add(z);
    return g;
  }

  crearObstaculo(x) {
    const w = 56, h = 70;
    this.add.image(x, this.groundTop, 'obstaculo').setOrigin(0.5, 1).setDepth(3);
    const z = this.add.zone(x, this.groundTop - h / 2, w, h);
    this.physics.add.existing(z, true);
    this.obstacles.add(z);
  }

  crearPieza(x, y) {
    const pza = this.piezasGrp.create(x, y, 'pieza');
    pza.setScale(56 / pza.height).setDepth(5);
    pza.body.setSize(pza.width * 0.9, pza.height * 0.9);
    this.tweens.add({ targets: pza, y: y - 14, duration: 900,
      yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  // Coloca un niño (placeholder) fijo en el suelo, con una etiqueta flotante que
  // indica que es un compañero con quien se puede hablar. La zona de contacto es
  // amplia para que baste con pasar cerca.
  crearNino(x, key, texto, titulo) {
    const gt = this.groundTop;
    const fig = this.add.image(x, gt, key).setOrigin(0.5, 1).setDepth(5);
    fig.setScale(96 / fig.height);
    const label = this.add.text(x, gt - 108, 'Compañero',
      { fontFamily: 'system-ui, sans-serif', fontSize: '18px', color: '#ffe27a',
        fontStyle: 'bold', backgroundColor: 'rgba(28,20,16,0.85)',
        padding: { x: 10, y: 5 }, stroke: '#1c1410', strokeThickness: 3 })
      .setOrigin(0.5, 1).setDepth(6);
    this.tweens.add({ targets: label, y: label.y - 8, duration: 750,
      yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const zone = this.add.zone(x, gt - 75, 90, 160);
    this.physics.add.existing(zone, true);
    zone.datos = { fig, label, texto, titulo, reunido: false };
    this.ninos.add(zone);
  }

  crearMeta() {
    // Bandera de meta a cuadros
    if (!this.textures.exists('meta')) {
      const g = this.make.graphics({ add: false });
      const s = 16;
      for (let r = 0; r < 6; r++)
        for (let c = 0; c < 2; c++) {
          g.fillStyle((r + c) % 2 ? 0xffffff : 0x111111, 1);
          g.fillRect(c * s, r * s, s, s);
        }
      g.generateTexture('meta', 2 * s, 6 * s); g.destroy();
    }
    // Poste
    this.add.rectangle(this.metaX, this.groundTop, 8, 300, 0xdddddd).setOrigin(0.5, 1).setDepth(2);
    this.add.image(this.metaX + 20, this.groundTop - 300, 'meta').setOrigin(0, 0).setDepth(2);
    // Andrés esperando en la meta
    const a = this.add.image(this.metaX + 120, this.groundTop + 4, 'andres').setOrigin(0.5, 1).setDepth(4);
    a.setScale(160 / a.height);
    // (La llegada a la meta se detecta por posición en update().)
  }

  // ---------------------------------------------------------------------
  //  Callbacks de colisión / recogida
  // ---------------------------------------------------------------------
  // Obstáculo rojo: quita 1 vida, parpadeo de invulnerabilidad. A 0 vidas, derrota.
  golpearObstaculo(player, obs) {
    if (this.invulnerable || this.acabado || this.dialogoActivo) return;
    this.invulnerable = true;
    this.vidas--;
    this.actualizarVidas();
    player.setVelocityX(0);
    player.setTint(0xff5555);
    this.tweens.add({ targets: player, alpha: 0.3, duration: 120, yoyo: true, repeat: 4 });

    if (this.vidas <= 0) {
      this.time.delayedCall(160, () => { if (!this.acabado) this.derrota(); });
      return;                     // la derrota suena con game_over (no herido)
    }
    if (window.GameAudio) GameAudio.sfx('herido');   // golpe que sobrevive: una vez
    this.time.delayedCall(HIT_INVUL, () => {
      this.invulnerable = false;
      if (!this.acabado) { player.clearTint(); player.setAlpha(1); }
    });
  }

  recogerPieza(player, pza) {
    if (pza.recogido) return;
    pza.recogido = true;
    if (window.GameAudio) GameAudio.sfx('recoger_libro');
    this.piezas++;
    this.actualizarContador();
    this.tweens.add({ targets: pza, y: pza.y - 40, scale: pza.scale * 1.5,
      alpha: 0, duration: 260, onComplete: () => pza.destroy() });

    // Revela la porción del mapa: Nivel 2 = piezas 4, 5 y 6 de 7 (base 3).
    // Pausa el juego mientras se ve el panel (no choca con bloques rojos al leer).
    if (window.Guia) {
      this.physics.pause();
      this.pausadoMapa = true;
      [this.btnIzq, this.btnDer, this.btnSalto].forEach(b => { if (b) b.pressed = false; });
      Guia.revelarPieza(3 + this.piezas, {
        onDone: () => {
          this.pausadoMapa = false;
          if (!this.acabado && !this.dialogoActivo) this.physics.resume();
        },
      });
    }
  }

  recogerNino(player, zone) {
    const d = zone.datos;
    if (!d || d.reunido || this.acabado || this.dialogoActivo) return;
    d.reunido = true;
    if (window.GameAudio) GameAudio.sfx('encontrar_nino');
    this.ninosCount++;
    this.actualizarNinos();
    // Marca visual de "reunido"
    d.label.setText('✓ Reunido').setColor('#9cff9c');
    this.tweens.add({ targets: d.fig, y: d.fig.y - 18, duration: 170,
      yoyo: true, ease: 'Quad.out' });
    // Suelta su dato histórico en un cuadro de diálogo (pausa el juego)
    this.mostrarDialogo({ titulo: d.titulo || 'Compañero de infancia', texto: d.texto });
  }

  // Llegada a la meta: solo se completa con 3 piezas + 2 niños. Si falta algo,
  // avisa (con enfriamiento) y deja seguir explorando.
  intentarMeta() {
    if (this.acabado || this.dialogoActivo) return;
    if (this.piezas >= META_PIEZAS && this.ninosCount >= META_NINOS) {
      this.cierreNivel();
      return;
    }
    const ahora = this.time.now;
    if (ahora < this.metaCooldown) return;
    this.metaCooldown = ahora + 3200;
    const faltaP = META_PIEZAS - this.piezas;
    const faltaN = META_NINOS - this.ninosCount;
    const partes = [];
    if (faltaP > 0) partes.push(faltaP + (faltaP === 1 ? ' pieza del mapa' : ' piezas del mapa'));
    if (faltaN > 0) partes.push(faltaN + (faltaN === 1 ? ' compañero' : ' compañeros'));
    this.mostrarAviso('Aún te falta: ' + partes.join(' y ') + '.\n¡Sigue explorando Montán!');
  }

  // ---------------------------------------------------------------------
  update() {
    if (this.acabado || this.dialogoActivo || this.pausadoMapa) return;
    const p = this.player;

    // ---- Llegada a la meta (no bloquea: se puede volver a buscar) ----
    if (p.x >= this.metaX - 20) this.intentarMeta();

    // ---- Input horizontal ----
    // Cada botón táctil mantiene su PROPIO estado, así un dedo puede sostener
    // una dirección mientras otro pulsa saltar (multitouch real).
    const touchDir = (this.btnDer && this.btnDer.pressed) ? 1
                   : (this.btnIzq && this.btnIzq.pressed) ? -1 : 0;
    let dir = 0;
    if (this.cursors.left.isDown || this.keys.A.isDown) dir = -1;
    else if (this.cursors.right.isDown || this.keys.D.isDown) dir = 1;
    else dir = touchDir;
    p.setVelocityX(dir * MOVE_SPEED);
    if (dir < 0) p.setFlipX(true);
    else if (dir > 0) p.setFlipX(false);

    // ---- Salto ----
    const quiereSaltar = this.cursors.up.isDown || this.keys.W.isDown ||
                         this.keys.UP.isDown || this.keys.SPACE.isDown || this.touchJump;
    if (quiereSaltar && p.body.onFloor()) {
      p.setVelocityY(-JUMP);
      if (window.GameAudio) GameAudio.sfx('saltar');   // sutil: solo al despegar del suelo
    }
    this.touchJump = false;   // el salto se consume por pulsación
  }

  // ---------------------------------------------------------------------
  //  Aviso transitorio (toast) — no pausa el juego
  // ---------------------------------------------------------------------
  mostrarAviso(txt) {
    if (this.avisoTxt) this.avisoTxt.destroy();
    const avSize = this.cw < 500 ? '17px' : '22px';
    const t = this.add.text(this.cw / 2, this.ch * 0.26, txt,
      { fontFamily: 'system-ui, sans-serif', fontSize: avSize, color: '#ffffff',
        align: 'center', backgroundColor: 'rgba(28,20,16,0.88)',
        padding: { x: 14, y: 10 }, stroke: '#000', strokeThickness: 3, lineSpacing: 4,
        wordWrap: { width: Math.min(this.cw - 40, 500) } })
      .setOrigin(0.5).setScrollFactor(0).setDepth(120);
    this.soloUI(t);
    this.avisoTxt = t;
    this.tweens.add({ targets: t, alpha: 0, delay: 2400, duration: 600,
      onComplete: () => { t.destroy(); if (this.avisoTxt === t) this.avisoTxt = null; } });
  }

  // ---------------------------------------------------------------------
  //  Cuadro de diálogo en el juego (pausa) — niños y cierre de Andrés
  // ---------------------------------------------------------------------
  // Mismo estilo que la intro: caja adaptada al texto, máquina de escribir,
  // botón debajo y, opcionalmente, un retrato de pie sin tapar la caja. Vive en
  // la cámara de interfaz (1:1). Mientras está abierto, el juego queda en pausa.
  mostrarDialogo({ titulo, texto, retrato = null, textoBtn = 'Continuar  ▶', onClose = null }) {
    this.dialogoActivo = true;
    this.physics.pause();
    if (this.player) this.player.setVelocity(0, 0);
    // Evita que un botón táctil quede "pegado" mientras el diálogo intercepta
    [this.btnIzq, this.btnDer, this.btnSalto].forEach(b => { if (b) b.pressed = false; });
    this.touchJump = false;

    const cw = this.cw, ch = this.ch;
    const isMobile = cw < 500;
    const els = [];
    const reg = (go) => { go.setScrollFactor(0); this.soloUI(go); els.push(go); return go; };

    // Capa oscura que bloquea el juego (interactiva, por encima del HUD)
    reg(this.add.rectangle(cw / 2, ch / 2, cw, ch, 0x000000, 0.55)
      .setDepth(300).setInteractive());

    // --- Caja adaptativa al texto ---
    const margin = Math.min(60, cw * 0.06), pad = isMobile ? 18 : 26;
    const boxX = margin, boxW = cw - margin * 2;
    const gapTitulo = isMobile ? 8 : 12, gapBoton = isMobile ? 12 : 18, margenInf = 28, depth = 310;

    const title = reg(this.add.text(0, 0, titulo,
      { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '20px' : '26px',
        color: '#ffd27a', fontStyle: 'bold', wordWrap: { width: boxW - pad * 2 } }).setDepth(depth + 1));

    const body = reg(this.add.text(0, 0, texto,
      { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '16px' : '22px', color: '#ffffff',
        wordWrap: { width: boxW - pad * 2 }, lineSpacing: isMobile ? 4 : 6 }).setDepth(depth + 1));
    const bodyH = body.height;

    const btn = reg(this.add.text(0, 0, textoBtn,
      { fontFamily: 'system-ui, sans-serif', fontSize: isMobile ? '18px' : '24px', color: '#1c1410',
        backgroundColor: '#ffd27a', padding: { x: isMobile ? 14 : 22, y: isMobile ? 8 : 10 }, fontStyle: 'bold' })
      .setOrigin(0.5, 0).setDepth(depth + 1));

    const boxH = pad + title.height + gapTitulo + bodyH + gapBoton + btn.height + pad;
    const boxY = Math.max(16, ch - boxH - margenInf);

    const box = reg(this.add.graphics().setDepth(depth));
    box.fillStyle(0x1c1410, 0.96); box.fillRoundedRect(boxX, boxY, boxW, boxH, 18);
    box.lineStyle(4, 0xffd27a, 1);  box.strokeRoundedRect(boxX, boxY, boxW, boxH, 18);

    title.setPosition(boxX + pad, boxY + pad);
    const bodyY = boxY + pad + title.height + gapTitulo;
    body.setPosition(boxX + pad, bodyY);
    btn.setPosition(cw / 2, bodyY + bodyH + gapBoton);

    // Retrato opcional (p. ej. Andrés en el cierre): de pie frente a la caja
    if (retrato && this.textures.exists(retrato)) {
      const r = reg(this.add.image(-120, boxY + 70, retrato).setOrigin(0.5, 1).setDepth(depth - 1));
      r.setScale(Math.min(360, ch * 0.7) / r.height);
      this.tweens.add({ targets: r, x: Math.min(280, cw * 0.25), duration: 600, ease: 'Cubic.out' });
    }

    // Máquina de escribir
    body.setText('');
    let i = 0;
    const timer = this.time.addEvent({ delay: 14, repeat: texto.length - 1,
      callback: () => body.setText(texto.slice(0, ++i)) });

    const cerrar = () => {
      timer.remove();
      this.input.off('pointerdown', onTap);
      this.input.keyboard.off('keydown-SPACE', avanzar);
      this.input.keyboard.off('keydown-ENTER', avanzar);
      els.forEach(go => go.destroy());
      this.dialogoActivo = false;
      if (!this.acabado) this.physics.resume();
      if (onClose) onClose();
    };
    const avanzar = () => {
      if (i < texto.length) { timer.remove(); body.setText(texto); i = texto.length; }
      else cerrar();
    };
    const onTap = (p, objs) => { if (objs.indexOf(btn) === -1) avanzar(); };

    // Retraso antes de activar: evita toque accidental de un dedo que ya estaba
    // presionando (p.ej. botón de movimiento táctil).
    this.time.delayedCall(400, () => {
      btn.setInteractive({ useHandCursor: true });
      btn.on('pointerover', () => btn.setBackgroundColor('#ffe9b0'));
      btn.on('pointerout',  () => btn.setBackgroundColor('#ffd27a'));
      btn.on('pointerup', cerrar);
    });
    this.input.on('pointerdown', onTap);
    this.input.keyboard.on('keydown-SPACE', avanzar);
    this.input.keyboard.on('keydown-ENTER', avanzar);
  }

  // Cierre del nivel: diálogo final de Andrés y pase al Escenario 3.
  cierreNivel() {
    this.acabado = true;
    if (window.GameAudio) GameAudio.sfx('nivel_completado');
    if (this.player) this.player.setVelocity(0, 0);
    this.mostrarDialogo({
      titulo: 'Andrés Otsu',
      texto: DIALOGO_CIERRE,
      retrato: 'andres',
      textoBtn: 'Tomar la última pieza  ▶',
      onClose: () => {
        // Escenario 2 superado: marca el progreso de la sesión.
        try { sessionStorage.setItem('esc2done', '1'); } catch (_) {}
        const irN3 = () => window.location.assign('/escenario3/');
        // Andrés entrega la 7.ª y última pieza: el mapa SE COMPLETA. Luego, al
        // continuar, viaja a la Casa de Orrego (Escenario 3).
        if (window.Guia) {
          Guia.revelarPieza(7, { final: true, textoBtn: 'Ir a la Casa de Orrego  ▶', onDone: irN3 });
        } else {
          irN3();
        }
      },
    });
  }

  // ---------------------------------------------------------------------
  //  Modal de derrota (sin vidas) — reinicia el nivel
  // ---------------------------------------------------------------------
  derrota() {
    this.acabado = true;
    if (window.GameAudio) GameAudio.sfx('game_over');   // derrota: una sola vez
    this.physics.pause();
    this.modalBase();
    this.modalTexto(-40, 'Te quedaste sin vidas', { fontSize: '26px', color: '#ffffff' });
    this.modalBoton(60, '▶  Reintentar', '#ffe27a', '#1c1410', () => this.scene.restart());
  }

  // ---- Construcción de modales (elementos a nivel superior, clickeables) ----
  modalBase(panelColor = 0x2b1d14, borde = 0xffd27a) {
    this.modalEls = [];
    // Capa que bloquea clics al juego (interactiva pero debajo de los botones)
    this.modalDim = this.add.rectangle(this.cw / 2, this.ch / 2, this.cw, this.ch,
      0x000000, 0.62).setScrollFactor(0).setDepth(200).setInteractive();
    // El modal vive en la cámara de interfaz (1:1): la del mundo lo ignora.
    if (this.uiCam) this.cameras.main.ignore(this.modalDim);
    const pw = Math.min(520, this.cw - 40);
    const ph = Math.min(320, this.ch - 40);
    const panel = this.add.rectangle(0, 0, pw, ph, panelColor, 0.97)
      .setStrokeStyle(4, borde);
    this.modalAdd(panel, 0, 0, 201);
  }

  modalAdd(go, dx, dy, depth = 202) {
    go.setScrollFactor(0).setDepth(depth);
    go.modalDX = dx; go.modalDY = dy;
    go.setPosition(this.cw / 2 + dx, this.ch / 2 + dy);
    this.modalEls.push(go);
    if (this.uiCam) this.cameras.main.ignore(go);   // solo en la cámara de interfaz
    return go;
  }

  modalTexto(dy, txt, extra = {}) {
    const t = this.add.text(0, 0, txt, Object.assign(
      { fontFamily: 'system-ui, sans-serif', fontSize: '22px', color: '#ffffff',
        align: 'center', wordWrap: { width: Math.min(460, this.cw - 80) }, stroke: '#000', strokeThickness: 4,
        lineSpacing: 4 }, extra)).setOrigin(0.5);
    return this.modalAdd(t, 0, dy, 203);
  }

  modalBoton(dy, txt, bg, color, onClick) {
    const b = this.add.text(0, 0, txt,
      { fontFamily: 'system-ui, sans-serif', fontSize: '23px', color,
        backgroundColor: bg, padding: { x: 22, y: 11 }, fontStyle: 'bold' })
      .setOrigin(0.5);
    // Retraso antes de activar: evita toque accidental de un dedo que ya estaba
    // presionando (p.ej. botón de movimiento táctil).
    this.time.delayedCall(400, () => {
      b.setInteractive({ useHandCursor: true });
      b.on('pointerup', onClick);
      b.on('pointerover', () => b.setAlpha(0.85));
      b.on('pointerout',  () => b.setAlpha(1));
    });
    return this.modalAdd(b, 0, dy, 204);
  }

  // ---------------------------------------------------------------------
  //  HUD
  // ---------------------------------------------------------------------
  crearHUD() {
    const D = 100;
    // En móvil el borde superior queda tapado por la barra del navegador/notch;
    // añadimos margen extra para que el HUD no se corte (igual que el juego 1).
    const topY = (this.cw < 500) ? 28 : 10;

    // Marco retrato (adorno, arriba-izquierda) — igual que el juego 1
    this.marcoImg = this.add.image(10, topY, 'marco').setOrigin(0, 0)
      .setScrollFactor(0).setDepth(D);
    const marcoH = 76;
    this.marcoImg.setScale(marcoH / this.marcoImg.height);
    const marcoW = this.marcoImg.displayWidth;

    // Label VIDAS a la derecha del marco
    this.labelVidas = this.add.image(marcoW + 18, topY + 4, 'labelVidas').setOrigin(0, 0)
      .setScrollFactor(0).setDepth(D);
    this.labelVidas.setScale(26 / this.labelVidas.height);

    // Corazones bajo el label
    this.corazones = [];
    const cs = 26;
    for (let i = 0; i < VIDAS_INICIALES; i++) {
      const c = this.add.image(marcoW + 20 + i * (cs + 4), topY + 40, 'corazon')
        .setOrigin(0, 0).setScrollFactor(0).setDepth(D);
      c.setScale(cs / c.height);
      this.corazones.push(c);
    }

    // Piezas de mapa (arriba-derecha): panel + "X/3"
    this.panelW = 138;
    this.panelImg = this.add.image(this.cw - 10, topY - 2, 'panel').setOrigin(1, 0)
      .setScrollFactor(0).setDepth(D);
    this.panelImg.setScale(this.panelW / this.panelImg.width);
    this.contadorTxt = this.add.text(0, 0, '0/' + META_PIEZAS,
      { fontFamily: 'system-ui, sans-serif', fontSize: '24px', color: '#ffffff',
        fontStyle: 'bold', stroke: '#3a2412', strokeThickness: 5 })
      .setOrigin(0.5).setScrollFactor(0).setDepth(D + 1);

    // Compañeros reunidos: debajo de la fila del HUD para no tapar nada
    const compSize = this.cw < 500 ? '14px' : '18px';
    const compY = topY + marcoH + 6;
    this.ninosTxt = this.add.text(10, compY, 'Compañeros  0/' + META_NINOS,
      { fontFamily: 'system-ui, sans-serif', fontSize: compSize, color: '#ffe27a',
        fontStyle: 'bold', backgroundColor: 'rgba(28,20,16,0.82)',
        padding: { x: 8, y: 4 }, stroke: '#1c1410', strokeThickness: 3 })
      .setOrigin(0, 0).setScrollFactor(0).setDepth(D);

    this.uiEls.push(this.marcoImg, this.labelVidas, this.panelImg, this.contadorTxt, this.ninosTxt, ...this.corazones);
    this.layoutHud();
  }

  // Ancla el panel de piezas al borde derecho real y recentra el contador de
  // compañeros (responsivo)
  layoutHud() {
    if (!this.panelImg) return;
    const topY = (this.cw < 500) ? 28 : 10;
    this.panelImg.setPosition(this.cw - 10, topY - 2);
    this.contadorTxt.setPosition(
      this.panelImg.x - this.panelW * 0.40,
      this.panelImg.y + this.panelImg.displayHeight * 0.66);
    const marcoH = 76;
    if (this.ninosTxt) this.ninosTxt.setPosition(10, topY + marcoH + 6);
  }

  actualizarVidas() {
    this.corazones.forEach((c, i) => c.setVisible(i < this.vidas));
  }
  actualizarContador() {
    this.contadorTxt.setText(this.piezas + '/' + META_PIEZAS);
  }
  actualizarNinos() {
    this.ninosTxt.setText('Compañeros  ' + this.ninosCount + '/' + META_NINOS);
  }

  // ---------------------------------------------------------------------
  //  Botones táctiles (izq / der / salto)
  // ---------------------------------------------------------------------
  crearBotonesTactiles() {
    const D = 80, r = 46, y = this.ch - 70;
    const mk = (x, txt) => {
      const circ = this.add.circle(x, y, r, 0x000000, 0.35)
        .setScrollFactor(0).setDepth(D).setStrokeStyle(3, 0xffffff, 0.5)
        .setInteractive({ useHandCursor: true });
      const lbl = this.add.text(x, y, txt,
        { fontFamily: 'system-ui', fontSize: '34px', color: '#ffffff' })
        .setOrigin(0.5).setScrollFactor(0).setDepth(D + 1);
      this.uiEls.push(circ, lbl);
      return { circ, lbl, pressed: false };
    };
    this.btnIzq = mk(80, '◀');
    this.btnDer = mk(190, '▶');
    this.btnSalto = mk(this.cw - 90, '⤒');

    const press   = (b) => () => { b.pressed = true; };
    const release = (b) => () => { b.pressed = false; };
    [this.btnIzq, this.btnDer].forEach((b) => {
      b.circ.on('pointerdown',      press(b));
      b.circ.on('pointerup',        release(b));
      b.circ.on('pointerout',       release(b));
      b.circ.on('pointerupoutside', release(b));
    });
    // Salto por flanco (cada pulsación = un salto); update() consume touchJump.
    this.btnSalto.circ.on('pointerdown',      () => { this.touchJump = true; this.btnSalto.pressed = true; });
    this.btnSalto.circ.on('pointerup',        () => { this.btnSalto.pressed = false; });
    this.btnSalto.circ.on('pointerout',       () => { this.btnSalto.pressed = false; });
    this.btnSalto.circ.on('pointerupoutside', () => { this.btnSalto.pressed = false; });
  }

  // Recoloca los botones táctiles al cambiar el tamaño de la ventana
  layoutBotones() {
    if (!this.btnIzq) return;
    const y = this.ch - 70;
    this.btnIzq.circ.setPosition(80, y);   this.btnIzq.lbl.setPosition(80, y);
    this.btnDer.circ.setPosition(190, y);  this.btnDer.lbl.setPosition(190, y);
    this.btnSalto.circ.setPosition(this.cw - 90, y);
    this.btnSalto.lbl.setPosition(this.cw - 90, y);
  }
}

// =========================================================================
const config = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0d0a12',
  pixelArt: true,
  scale: {
    // RESIZE: el lienzo sigue el tamaño de la ventana (igual que el Escenario 1):
    // llena toda la pantalla, sin franjas negras.
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.NO_CENTER,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: GRAVITY }, debug: false },
  },
  scene: [Esc2Intro, Esc2],
};

window.game = new Phaser.Game(config);
