'use strict';

(() => {
  const engine = window.LaTuksSpaceEngine;
  const icons = {
    sound: '<path d="M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8M18 5q7 7 0 14"/>',
    mute: '<path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6"/>',
    close: '<path d="M5 5l14 14M5 19 19 5"/>',
    pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
    resume: '<path fill="currentColor" d="M6 4v16l13-8z"/>',
    reset: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
    beam: '<path d="M12 21V3M5 10l7-7 7 7M5 17l7-7 7 7"/>',
    shield: '<path d="M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6"/>'
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[name] + '</svg>';
  const modal = document.createElement('dialog');
  modal.className = 'mini-game-dialog';
  modal.setAttribute('aria-labelledby', 'mini-game-title');
  modal.innerHTML = `
    <div class="mini-game-shell">
      <div class="mini-game-top">
        <h2 id="mini-game-title"></h2>
        <button type="button" class="mg-audio"></button>
        <button type="button" class="mg-pause"></button>
        <button type="button" class="mg-reset" aria-label="Reiniciar partida" title="Reiniciar">${icon('reset')}</button>
        <button type="button" class="mg-close" aria-label="Cerrar videojuego" title="Cerrar">${icon('close')}</button>
      </div>
      <div class="mg-hud">
        <div><span></span><b></b></div><div><span></span><b></b></div><div><span>Récord</span><b></b></div>
      </div>
      <div class="mg-field">
        <canvas class="mini-game-canvas" tabindex="0" aria-describedby="mg-instructions"></canvas>
        <div class="mg-message" role="status"><strong></strong><span></span></div>
      </div>
      <div class="mg-controls">
        <p id="mg-instructions"></p>
        <button type="button" class="mg-play"></button>
        <button type="button" class="mg-action" aria-keyshortcuts="Space"><span></span><b></b></button>
      </div>
    </div>`;
  document.body.append(modal);
  const get = selector => modal.querySelector(selector);
  const canvas = get('canvas'), play = get('.mg-play'), action = get('.mg-action');
  const pause = get('.mg-pause'), reset = get('.mg-reset'), audio = get('.mg-audio');
  const message = get('.mg-message'), instructions = get('#mg-instructions');
  const stats = [...modal.querySelectorAll('.mg-hud b')];
  const keys = new Set();
  const setText = (el, value) => {
    if (el.textContent !== String(value)) el.textContent = value;
  };
  const keyCodes = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space'];
  let phase = 'closed', state, art, farm, kind, width, best, loadId = 0;
  let pointer = null, actionId = null, tapped = false;
  let frame = 0, previous = 0, accumulator = 0;
  let soundOn = false, audioCtx;

  // Short synthesized effects, opt-in and independent of the simulation.
  function tone(type) {
    if (!soundOn || !audioCtx) return;
    const notes = { lock: [315, 790], dock: [690, 1240], hit: [205, 55], star: [740, 1410],
      shield: [290, 930], block: [580, 210], beam: [144, 330], wave: [320, 550], start: [440, 880] }[type];
    if (!notes) return;
    const osc = audioCtx.createOscillator(), amp = audioCtx.createGain();
    const t = audioCtx.currentTime, end = t + (type === 'lock' ? .85 : .21);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(notes[0], t);
    osc.frequency.exponentialRampToValueAtTime(notes[1], end);
    amp.gain.setValueAtTime(.001, t);
    amp.gain.linearRampToValueAtTime(.1, t + .015);
    amp.gain.exponentialRampToValueAtTime(.001, end);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(end);
  }

  function label(button, name, glyph) {
    button.setAttribute('aria-label', name);
    button.title = name;
    button.innerHTML = icon(glyph);
  }
  function soundLabel() {
    label(audio, soundOn ? 'Silenciar' : 'Activar sonido', soundOn ? 'sound' : 'mute');
  }
  audio.hidden = !window.AudioContext;
  soundLabel();
  audio.onclick = () => {
    soundOn = !soundOn;
    if (soundOn) {
      audioCtx ||= new AudioContext();
      audioCtx.resume();
      tone('start');
    } else audioCtx.suspend();
    soundLabel();
    if (phase === 'running') canvas.focus({preventScroll:true});
  };

  function clearInput() {
    keys.clear();
    pointer = null;
    actionId = null;
    tapped = false;
  }

  function input() {
    const held = (a, b) => Number(keys.has(a) || keys.has(b));
    const cmd = {
      x: held('ArrowRight','KeyD') - held('ArrowLeft','KeyA'),
      y: held('ArrowDown','KeyS') - held('ArrowUp','KeyW'),
      action: tapped || actionId !== null || keys.has('Space') || (farm && held('ArrowDown','KeyS'))
    };
    if (pointer) {
      cmd.x = (pointer.x - state.player.x) / 12;
      cmd.y = (pointer.y - state.player.y) / 12;
    }
    tapped = false;
    return cmd;
  }

  function point(event) {
    const bounds = canvas.getBoundingClientRect();
    pointer = { id: event.pointerId, x: (event.clientX - bounds.left) * width / bounds.width,
      y: (event.clientY - bounds.top) * 540 / bounds.height - (event.pointerType === 'touch' ? 54 : 0) };
  }
  canvas.onpointerdown = event => {
    if (phase !== 'running' || pointer || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    point(event);
  };
  canvas.onpointermove = event => {
    if (pointer?.id === event.pointerId) point(event);
  };
  canvas.onlostpointercapture = event => {
    if (pointer?.id === event.pointerId) pointer = null;
  };
  action.onpointerdown = event => {
    if (phase !== 'running' || event.button !== 0) return;
    action.setPointerCapture(event.pointerId);
    actionId = event.pointerId;
    tapped = true;
  };
  action.onlostpointercapture = event => {
    if (actionId === event.pointerId) actionId = null;
  };
  action.onclick = event => {
    if (event.detail === 0) tapped = true;
    canvas.focus({preventScroll:true});
  };
  modal.oncontextmenu = event => {
    if (phase === 'running') event.preventDefault();
  };
  modal.onkeydown = event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'KeyP' && !event.repeat && !pause.disabled) {
      togglePause();
      return;
    }
    if (phase !== 'running' || !keyCodes.includes(event.code)) return;
    if (event.target.closest('.mini-game-top') && event.code === 'Space') return;
    event.preventDefault();
    keys.add(event.code);
    if (event.code === 'Space' && !event.repeat) tapped = true;
  };
  modal.onkeyup = event => keys.delete(event.code);

  function hud() {
    setText(stats[0], farm ? state.score + ' / ' + engine.herdGoal : String(state.score).padStart(5, '0'));
    setText(stats[1].previousElementSibling, farm ? 'Tiempo' : `Vidas · ★ ${state.collected % engine.starsPerLife}/${engine.starsPerLife}`);
    setText(stats[1], farm ? Math.ceil(state.remaining) + ' s' : '♥'.repeat(state.lives) + '♡'.repeat(engine.maxLives - state.lives));
    stats[1].classList.toggle('mg-urgent', farm && state.remaining < 8);
    setText(stats[2], farm ? (best ? best.toFixed(1) + ' s' : '—') : String(best).padStart(5, '0'));
    const using = farm ? state.beam : state.shield > 0;
    const pct = using ? (farm ? (state.lift?.progress || state.pulse / .85) : state.shield / 2)
      : (1 - state.cooldown / (farm ? .65 : 8));
    action.style.setProperty('--charge', Math.round(pct * 100) + '%');
    const actionText = using ? (farm ? (state.lift ? 'Subiendo' : 'Buscando') : 'Activo')
      : state.cooldown ? (farm ? 'Recarga' : Math.ceil(state.cooldown) + ' s') : farm ? 'Rayo' : 'Escudo';
    setText(action.lastElementChild, actionText);
  }

  function screen(next, heading = '', copy = '') {
    cancelAnimationFrame(frame);
    clearInput();
    phase = next;
    const running = phase === 'running', paused = phase === 'paused';
    modal.dataset.phase = phase;
    pause.disabled = reset.disabled = !(running || paused);
    label(pause, paused ? 'Reanudar' : 'Pausar', paused ? 'resume' : 'pause');
    message.hidden = !heading;
    setText(message.firstElementChild, heading);
    setText(message.lastElementChild, copy);
    action.hidden = !running;
    play.hidden = running || phase === 'loading';
    setText(play, ({error:'Reintentar',ready:'Jugar ▶',paused:'Continuar ▶',end:'Otra partida ↻'})[next] || '');
    const aim = farm ? 'Abduce 8 vacas en 40 segundos. Basta con que el rayo las alcance.'
      : `Esquiva robots y disparos. Cada estrella carga tu escudo. Cada ${engine.starsPerLife} estrellas recuperas una vida.`;
    const controls = farm ? 'Arrastra o usa ← → para moverte. Pulsa Rayo o la barra espaciadora.'
      : 'Arrastra o usa las flechas para volar. Pulsa Escudo o la barra espaciadora.';
    setText(instructions, next === 'ready' ? aim : controls);
    if (!modal.open) return;
    if (running) {
      canvas.focus({preventScroll:true});
      previous = performance.now();
      accumulator = 0;
      frame = requestAnimationFrame(tick);
    } else if (!play.hidden) play.focus({preventScroll:true});
  }

  function finish() {
    const won = farm && state.score >= engine.herdGoal;
    const record = farm ? won && (!best || state.time < best) : state.score > best;
    if (record) {
      best = farm ? state.time : state.score;
      try { localStorage.setItem('latuks-best-' + kind, String(best)); } catch {}
    }
    hud();
    const title = farm ? (won ? '¡Todas a bordo!' : '¡Se acabó el tiempo!') : 'Fin de la misión';
    const result = farm ? state.score + ' de 8 vacas en ' + state.time.toFixed(1) + ' s'
      : Math.floor(state.time) + ' s · ' + state.score + ' puntos · Oleada ' + state.wave + ' · ' + state.collected + ' ★';
    screen('end', title, result + (record ? ' · ¡Nuevo récord!' : ''));
  }

  function tick(now) {
    if (phase !== 'running' || !modal.open) return;
    accumulator += Math.min(.1, Math.max(0, now - previous) / 1000);
    previous = now;
    while (accumulator >= 1/60 && !state.done) {
      engine.step(state, input(), 1/60);
      if (state.events.length) {
        art.effects(state);
        state.events.forEach(event => tone(event.type));
      }
      accumulator -= 1/60;
    }
    art.draw(state);
    hud();
    if (state.done) finish();
    else frame = requestAnimationFrame(tick);
  }

  function start() {
    state = engine.create(kind, width);
    art.reset();
    tone('start');
    screen('running');
  }
  function togglePause() {
    if (phase === 'running') screen('paused', 'Pausa', 'Tu partida sigue aquí.');
    else if (phase === 'paused') screen('running');
  }
  pause.onclick = togglePause;
  reset.onclick = start;
  get('.mg-close').onclick = () => modal.close();
  play.onclick = () => {
    if (phase === 'error') openGame(kind);
    else if (phase === 'paused') togglePause();
    else start();
  };
  addEventListener('blur', () => { if (phase === 'running') togglePause(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && phase === 'running') togglePause();
  });
  addEventListener('hashchange', () => { if (modal.open) modal.close(); });
  modal.onclose = () => {
    if (modal.open) return;
    loadId++;
    cancelAnimationFrame(frame);
    clearInput();
    phase = 'closed';
    state = art = null;
  };

  async function openGame(route) {
    const token = ++loadId;
    kind = route;
    farm = kind === 'cow-abduction';
    width = innerWidth < 640 && innerHeight > innerWidth ? 540 : 960;
    const title = farm ? 'Muuu Invasión' : 'Misión Rosa';
    modal.dataset.game = kind;
    modal.style.setProperty('--ratio', width / 540);
    setText(get('h2'), title);
    setText(stats[0].previousElementSibling, farm ? 'Vacas' : 'Puntos');
    setText(stats[2].previousElementSibling, farm ? 'Mejor tiempo' : 'Récord');
    action.firstElementChild.innerHTML = icon(farm ? 'beam' : 'shield');
    action.setAttribute('aria-label', farm ? 'Activar rayo' : 'Activar escudo');
    canvas.setAttribute('aria-label', 'Jugar a ' + title);
    canvas.width = width;
    canvas.height = 540;
    best = 0;
    try { best = Number(localStorage.getItem('latuks-best-' + kind)) || 0; } catch {}
    state = engine.create(kind, width);
    hud();
    screen('loading', 'Preparando la partida…');
    if (!modal.open) modal.showModal();
    try {
      const painter = await window.LaTuksSpaceArt.create(canvas, farm, width);
      if (!modal.open || token !== loadId) return;
      art = painter;
      art.draw(state, true);
      screen('ready');
    } catch (error) {
      if (token === loadId && modal.open) screen('error', 'No se pudo cargar el juego', 'Revisa tu conexión y vuelve a intentarlo.');
    }
  }

  document.querySelectorAll('[data-mini-game]').forEach(card => {
    card.addEventListener('click', event => {
      event.preventDefault();
      openGame(card.dataset.miniGame);
    });
  });
  window.LaTuksMiniGames = { open: openGame };
})();
