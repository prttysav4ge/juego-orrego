/* =============================================================================
   AUDIO DEL JUEGO — módulo único compartido por el shell (index.html) y por
   cada nivel (juego/, escenario2/, escenario3/).

   Idea clave: el juego son páginas HTML separadas con navegación de página
   completa entre niveles. Un <audio> normal moriría en cada transición (la
   música se cortaría/reiniciaría y el autoplay móvil volvería a bloquearla).
   Por eso el DUEÑO del audio es la página TOP que NO se recarga:
     · index.html (shell) carga los niveles dentro de un <iframe>. El shell es
       el dueño: música, efectos y botón de silencio viven aquí y NO se
       recargan al pasar de nivel  →  música continua, sin cortes ni solapes.
     · Cada nivel, cargado dentro de ese iframe, detecta al shell y actúa como
       PROXY: reenvía los efectos al dueño (que ya tiene el audio desbloqueado
       por el gesto de "JUGAR").
     · Si un nivel se abre SUELTO (sin shell), se vuelve dueño él mismo: crea su
       propio audio + botón de silencio y arranca la música al primer toque.

   API pública (window.GameAudio):
     startMusic()        arranca/desbloquea la música (llamar dentro de un gesto)
     sfx(nombre)         reproduce un efecto: 'recoger_libro' | 'encontrar_nino'
                         | 'nivel_completado' | 'enviar' | 'saltar' | 'caida'
                         | 'herido' | 'game_over'
     toggleMute()        silencia / reactiva TODO; devuelve el nuevo estado
     isMuted()           ¿está silenciado?
   ========================================================================== */
(function () {
  'use strict';
  if (window.GameAudio) return; // evita doble carga

  var FILES = {
    musica:           '/audio/musica_fondo.m4a', // OJO: es .m4a (no .mp3); AAC reproduce igual
    recoger_libro:    '/audio/recoger_libro.mp3',
    encontrar_nino:   '/audio/encontrar_nino.mp3',
    nivel_completado: '/audio/nivel_completado.mp3',
    enviar:           '/audio/enviar.mp3',
    // --- Efectos nuevos ---
    saltar:           '/audio/saltar.mp3',     // al saltar (sutil, suena mucho)
    caida:            '/audio/caida.mp3',       // caer al vacío / perder vida (N1)
    herido:           '/audio/herido.mp3',      // tocar bloque rojo (N2)
    game_over:        '/audio/game_over.mp3',   // quedarse sin vidas
  };
  var MUSIC_VOL = 0.45;   // moderado: no tapa los efectos
  var SFX_VOL   = 0.9;    // volumen por defecto de los efectos

  // Volumen por efecto. Los sonidos de fallo (caida/herido/game_over) NO deben
  // ser estridentes (juego para todo público) y el salto debe ser MUY sutil.
  var VOL = {
    saltar:    0.18,   // muy bajo: suena en cada salto, no debe cansar
    caida:     0.50,   // fallo claro pero suave
    herido:    0.55,
    game_over: 0.70,
  };

  // Tiempo mínimo (ms) entre dos disparos del MISMO efecto: evita que un sonido
  // se solape consigo mismo si el evento se repite muy seguido.
  var THROTTLE = {
    saltar:    70,     // se salta muy seguido: no ametrallar
    caida:     250,
    herido:    250,
    game_over: 1500,   // derrota: una sola vez
  };

  var MUTE_KEY  = 'gameAudioMuted';

  // ---- ¿Estamos embebidos bajo el shell? -----------------------------------
  // Si el padre es nuestro shell (misma-origin y su GameAudio es dueño),
  // delegamos todo en él para que la música no se duplique ni se reinicie.
  var owner = null;
  try {
    if (window.self !== window.top && window.parent && window.parent.GameAudio &&
        window.parent.GameAudio.__owner) {
      owner = window.parent.GameAudio;
    }
  } catch (e) { owner = null; } // cross-origin u otro fallo → seremos dueños

  if (owner) {
    // -------------------- MODO PROXY (nivel dentro del shell) ----------------
    window.GameAudio = {
      __proxy: true,
      sfx:        function (n) { try { owner.sfx(n); } catch (e) {} },
      startMusic: function ()  { try { owner.startMusic(); } catch (e) {} },
      toggleMute: function ()  { try { return owner.toggleMute(); } catch (e) {} },
      isMuted:    function ()  { try { return owner.isMuted(); } catch (e) { return false; } },
    };
    return;
  }

  // ======================= MODO DUEÑO (shell o nivel suelto) =================
  var muted = false;
  try { muted = sessionStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}

  // --- Música (loop). Precarga DIFERIDA para no pesar en la carga inicial. ---
  var music = new Audio();
  music.src = FILES.musica;
  music.loop = true;
  music.volume = MUSIC_VOL;
  music.preload = 'none';
  music.muted = muted;
  var musicWarmed = false, musicStarted = false;
  function warmMusic() {
    if (musicWarmed) return;
    musicWarmed = true;
    try { music.preload = 'auto'; music.load(); } catch (e) {}
  }

  // --- Efectos: un elemento por sonido (pequeños), se reutiliza reiniciando ---
  // Para sonidos de ALTA frecuencia (saltar) se usa un POOL de Audio elements
  // porque los navegadores móviles rechazan play() si el elemento está ocupado.
  var sfxEls = {};
  var POOL_SIZE = 3;  // cantidad de Audio clones para sonidos frecuentes
  var POOL_KEYS = { saltar: true };  // qué efectos usan pool
  var sfxPools = {};  // pools de Audio elements
  var sfxPoolIdx = {};  // índice round-robin por efecto
  ['recoger_libro', 'encontrar_nino', 'nivel_completado', 'enviar',
   'saltar', 'caida', 'herido', 'game_over'].forEach(function (k) {
    var vol = (VOL[k] != null) ? VOL[k] : SFX_VOL;
    if (POOL_KEYS[k]) {
      // Pool de N elementos: round-robin para que siempre haya uno disponible
      sfxPools[k] = [];
      sfxPoolIdx[k] = 0;
      for (var i = 0; i < POOL_SIZE; i++) {
        var a = new Audio();
        a.src = FILES[k];
        a.preload = 'auto';
        a.volume = vol;
        sfxPools[k].push(a);
      }
      sfxEls[k] = sfxPools[k][0];  // referencia para prime/mute
    } else {
      var a = new Audio();
      a.src = FILES[k];
      a.preload = 'auto';
      a.volume = vol;
      sfxEls[k] = a;
    }
  });
  var lastSfx = {};       // marca de tiempo del último disparo por efecto (throttle)

  // Desbloqueo móvil: dentro del gesto del usuario, "bendice" cada efecto
  // reproduciéndolo en silencio y pausándolo. Se hace una sola vez.
  var primed = false;
  function primeSfx() {
    if (primed) return;
    primed = true;
    // Prime todos los elementos incluyendo los del pool
    var allEls = [];
    Object.keys(sfxEls).forEach(function (k) { allEls.push(sfxEls[k]); });
    Object.keys(sfxPools).forEach(function (k) {
      sfxPools[k].forEach(function (a) { if (allEls.indexOf(a) === -1) allEls.push(a); });
    });
    allEls.forEach(function (a) {
      try {
        a.muted = true;
        var p = a.play();
        if (p && p.then) {
          p.then(function () { a.pause(); a.currentTime = 0; a.muted = false; })
           .catch(function () { a.muted = false; });
        } else { a.pause(); a.currentTime = 0; a.muted = false; }
      } catch (e) { a.muted = false; }
    });
  }

  function startMusic() {
    warmMusic();
    primeSfx();                 // desbloquea los efectos con el mismo gesto
    music.muted = muted;
    if (musicStarted) return;
    musicStarted = true;
    var p = music.play();
    if (p && p.catch) p.catch(function () { musicStarted = false; }); // reintenta al próximo gesto
  }

  function sfx(name) {
    if (muted) return;
    if (!sfxEls[name] && !sfxPools[name]) return;
    // Throttle: no relanzar el mismo efecto antes de su tiempo mínimo.
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    var gap = THROTTLE[name] || 0;
    if (gap && lastSfx[name] != null && (now - lastSfx[name]) < gap) return;
    lastSfx[name] = now;
    var vol = (VOL[name] != null) ? VOL[name] : SFX_VOL;
    // Pool: usa el siguiente elemento del pool (round-robin)
    var a;
    if (sfxPools[name]) {
      a = sfxPools[name][sfxPoolIdx[name]];
      sfxPoolIdx[name] = (sfxPoolIdx[name] + 1) % sfxPools[name].length;
    } else {
      a = sfxEls[name];
    }
    a.volume = vol;
    try { a.currentTime = 0; var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }

  // ----------------------------- Silencio -----------------------------------
  function applyMuted() {
    music.muted = muted;
    // El silencio cubre TAMBIÉN los efectos: si uno está sonando (p. ej. game
    // over o el diálogo), el botón lo calla al instante; los próximos ya no suenan
    // porque sfx() corta cuando muted=true.
    Object.keys(sfxEls).forEach(function (k) { sfxEls[k].muted = muted; });
    Object.keys(sfxPools).forEach(function (k) {
      sfxPools[k].forEach(function (a) { a.muted = muted; });
    });
    if (btn) {
      btn.textContent = muted ? '🔇' : '🔊';
      btn.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar');
      btn.setAttribute('aria-pressed', String(muted));
    }
    try { sessionStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) {}
  }
  function toggleMute() { muted = !muted; applyMuted(); return muted; }
  function isMuted() { return muted; }

  // ------------------- Botón flotante de silencio (🔇/🔊) --------------------
  var btn = null;
  function buildButton() {
    if (btn) return;
    btn = document.createElement('button');
    btn.id = 'audioToggle';
    btn.type = 'button';
    var s = btn.style; // estilos inline: no depende del CSS de cada página
    s.position = 'fixed'; s.top = '8px'; s.left = '8px';
    s.zIndex = '99998';  // sobre el juego; bajo el aviso "gira el teléfono" (99999)
    s.width = '42px'; s.height = '42px'; s.borderRadius = '50%';
    s.border = '2px solid rgba(255,255,255,.55)';
    s.background = 'rgba(20,16,12,.62)'; s.color = '#fff';
    s.fontSize = '20px'; s.lineHeight = '1'; s.padding = '0'; s.cursor = 'pointer';
    s.display = 'flex'; s.alignItems = 'center'; s.justifyContent = 'center';
    s.boxShadow = '0 2px 6px rgba(0,0,0,.5)';
    s.touchAction = 'manipulation'; s.webkitTapHighlightColor = 'transparent';
    s.userSelect = 'none'; s.webkitUserSelect = 'none';
    var onTap = function (e) { e.preventDefault(); e.stopPropagation(); toggleMute(); };
    btn.addEventListener('click', onTap);       // ratón + toque (móviles modernos)
    btn.addEventListener('touchend', onTap, { passive: false }); // respaldo táctil
    document.body.appendChild(btn);
    applyMuted();
  }

  // Nivel abierto SUELTO (no shell): arranca la música al primer gesto del
  // usuario. El shell marca window.GAME_AUDIO_SHELL y llama startMusic() en
  // "JUGAR", así que allí NO auto-arrancamos.
  var isShell = !!window.GAME_AUDIO_SHELL;

  function armFirstGesture() {
    var once = function () {
      startMusic();
      window.removeEventListener('pointerdown', once);
      window.removeEventListener('touchstart', once);
      window.removeEventListener('keydown', once);
    };
    window.addEventListener('pointerdown', once, { passive: true });
    window.addEventListener('touchstart', once, { passive: true });
    window.addEventListener('keydown', once);
  }

  function init() {
    buildButton();
    // Calienta la música cuando el navegador esté ocioso (no bloquea la carga).
    if ('requestIdleCallback' in window) requestIdleCallback(warmMusic, { timeout: 2500 });
    else setTimeout(warmMusic, 1500);
    if (!isShell) armFirstGesture();
  }

  window.GameAudio = {
    __owner: true,
    sfx: sfx,
    startMusic: startMusic,
    toggleMute: toggleMute,
    isMuted: isMuted,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
