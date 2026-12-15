'use strict';

(() => {
  // The atlas frames are tightly cropped, so they can be drawn at any canvas density.
  const frames = {
    trot: [43, 57, 385, 313], leap: [494, 61, 379, 304],
    flying: [63, 471, 364, 395], saucer: [453, 529, 436, 303],
    rosa: [19, 42, 398, 482], dash: [453, 12, 385, 530],
    bot: [107, 643, 258, 192], firing: [485, 626, 354, 218]
  };
  const tau = Math.PI * 2;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const cache = new Map();

  function fetchArt(name) {
    if (!cache.has(name)) {
      const img = new Image();
      img.src = 'assets/' + name + '.webp';
      cache.set(name, img.decode().then(() => img).catch(error => {
        cache.delete(name);
        throw error;
      }));
    }
    return cache.get(name);
  }

  async function create(canvas, farm, width) {
    const [scene, atlas] = await Promise.all((farm ? ['muuu-pasture', 'muuu-sprites']
      : ['rosa-orbit', 'rosa-sprites']).map(fetchArt));
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = width * ratio;
    canvas.height = 540 * ratio;
    const ctx = canvas.getContext('2d', {alpha: false});
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / 540, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    const sparks = [];
    const stars = Array.from({length: 78}, () => ({
      x: Math.random() * width, y: Math.random() * (farm ? 290 : 540),
      size: 1 + Math.random() * 2, phase: Math.random() * tau
    }));

    function sprite(name, x, y, w, flip = false, angle = 0) {
      const rect = frames[name], h = w * rect[3] / rect[2];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(atlas, ...rect, -w / 2, -h / 2, w, h);
      ctx.restore();
    }

    function oval(x, y, rx, ry, color, stroke = false) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, tau);
      if (stroke) {
        ctx.strokeStyle = color;
        ctx.stroke();
      } else {
        ctx.fillStyle = color;
        ctx.fill();
      }
    }

    function glow(x, y, r, color) {
      const halo = ctx.createRadialGradient(x, y, 0, x, y, r);
      halo.addColorStop(0, color);
      halo.addColorStop(1, color.slice(0, 7) + '00');
      ctx.fillStyle = halo;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    function background(t) {
      // Keep the barn or planet in view when playing on a narrow phone.
      const offset = (960 - width) * (farm ? .88 : .96);
      ctx.drawImage(scene, -offset, 0, 960, 540);
      for (const star of stars) {
        const y = farm ? star.y : (star.y + star.size * 18 * t) % 540;
        ctx.globalAlpha = .5 + .38 * Math.cos(star.phase + t * 2);
        ctx.fillStyle = star.size > 2.6 ? '#ffebac' : '#c5f7ff';
        ctx.fillRect(star.x, y, star.size, star.size);
        if (star.size > 2.8) {
          ctx.fillRect(star.x - 3, y + 1, 9, 1);
          ctx.fillRect(star.x + 1, y - 3, 1, 9);
        }
      }
      ctx.globalAlpha = 1;
    }

    function beam(x, y, t) {
      const bottom = 501;
      const light = ctx.createLinearGradient(0, y, 0, bottom);
      light.addColorStop(0, '#acfff8');
      light.addColorStop(.22, '#00ffd6a8');
      light.addColorStop(.9, '#15effa5c');
      light.addColorStop(1, '#4affe8ac');
      ctx.save();
      ctx.lineWidth = 2;
      ctx.shadowColor = '#38ffdf';
      ctx.shadowBlur = 12;
      ctx.fillStyle = light;
      ctx.strokeStyle = '#74ffedbc';
      ctx.beginPath();
      ctx.moveTo(x - 22, y);
      ctx.lineTo(x + 22, y);
      ctx.lineTo(x + 72, bottom);
      ctx.lineTo(x - 72, bottom);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      oval(x, bottom, 72, 10, '#5bfff6a6');
      oval(x, bottom, 72, 10, '#bcfff9', true);
      ctx.shadowBlur = 0;
      for (let i = 0; i < 5; i++) {
        const pos = (i / 5 + t * .86) % 1;
        oval(x, bottom - (bottom - y) * pos, 71 - 49 * pos, 7, '#bffff878', true);
      }
      for (let i = 0; i < 29; i++) {
        const pos = (i * .311 + t * (.65 + i % 3 * .1)) % 1;
        ctx.fillStyle = i % 2 ? '#eaffff' : '#73ffedaa';
        ctx.fillRect(x + Math.cos(i * 71) * (66 - pos * 48), bottom - pos * (bottom - y), 2, 3 + i % 7);
      }
      ctx.restore();
    }

    function pasture(s, t, preview) {
      const x = s.player.x, y = s.player.y + Math.sin(t * 3) * 4;
      const lift = s.lift;
      const airborne = preview ? s.cows[2] : lift?.cow;
      const lit = preview || s.beam;
      if (lit) beam(x, y + 25, t);
      else {
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#8dffe592';
        ctx.setLineDash([3, 10]);
        ctx.beginPath();
        ctx.moveTo(x, y + 39);
        ctx.lineTo(x, 497);
        ctx.stroke();
        ctx.setLineDash([]);
        oval(x, 497, 59, 9, '#a5ffecb0', true);
      }
      for (const c of s.cows) {
        if (c === airborne) continue;
        const stride = preview ? t + c.gait : c.gait;
        const jump = Math.abs(Math.sin(stride * Math.PI)) * (c.panic ? 11 : 4);
        oval(c.x, c.y + 29, 32, 6, '#10153888');
        sprite(stride % 1 < .5 ? 'trot' : 'leap', c.x, c.y - jump, 78, c.dir < 0);
        if (c.panic && !preview) {
          ctx.fillStyle = '#fff5b3';
          ctx.font = 'bold 21px monospace';
          ctx.fillText('!', c.x + c.dir * 17, c.y - 38 - jump);
        }
      }
      if (airborne) {
        const progress = preview ? .48 : lift.progress;
        const cy = preview ? 306 + 12 * Math.sin(t * 3.2) : airborne.y;
        const size = 80 * (1 + .14 * Math.sin(progress * Math.PI)) * (1 - .89 * progress ** 6);
        glow(airborne.x, cy, size * .9, '#caffffb0');
        sprite('flying', airborne.x, cy, size, false, .2 * Math.sin(progress * 11 + (preview ? t : 0)));
      }
      glow(x, y + 25, 75, lit ? '#84fffbd9' : '#72ffdf80');
      sprite('saucer', x, y, 142, false, .025 * Math.sin(t * 3));
    }

    function orbit(s, t, preview) {
      const p = s.player;
      for (const star of s.stars) {
        const { x, y } = star;
        glow(x, y, 31, '#ffe57999');
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = i * Math.PI / 5 - Math.PI / 2;
          const r = (i % 2 ? 8 : 17) + Math.sin(5 * t);
          ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fillStyle = '#ffd74a';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fff6b2';
        ctx.stroke();
      }
      for (const r of s.robots) {
        const y = r.y + Math.sin(t * 4 + r.phase) * 3;
        if (r.aim !== null) {
          ctx.save();
          ctx.translate(r.x, y);
          ctx.rotate(r.aim);
          ctx.strokeStyle = '#ff955c96';
          ctx.lineWidth = 2;
          ctx.setLineDash([7, 10]);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(1200, 0);
          ctx.stroke();
          ctx.restore();
          glow(r.x, y, 56, '#ff4821b0');
        }
        sprite(r.aim !== null ? 'firing' : 'bot', r.x, y, r.aim !== null ? 87 : 70);
      }
      for (const bolt of s.shots) {
        ctx.save();
        ctx.translate(bolt.x, bolt.y);
        ctx.rotate(Math.atan2(bolt.vy, bolt.vx));
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#ff3412';
        oval(-5, 0, 18, 5, '#ff6518');
        oval(-4, 0, 15, 2.5, '#ffffbd');
        ctx.restore();
      }
      const x = p.x, y = (preview ? 316 : p.y) + Math.sin(t * 5) * 3;
      if (s.shield) {
        ctx.lineWidth = 2.5;
        glow(x, y, 78, '#75edff78');
        oval(x, y, 59, 59, '#68fffc', true);
        oval(x, y, 53, 53, '#68fffc55', true);
      }
      if (s.immunity && !reduceMotion.matches) ctx.globalAlpha = .7 + .25 * Math.cos(t * 19);
      const dash = t % .74 < .37;
      for (const dx of [-5, 10]) {
        const by = y + (dash && dx < 0 ? 28 : 39);
        glow(x + dx, by + 6, 19, '#31cbff');
        oval(x + dx, by + 8, 4, 12 + 5 * Math.sin(t * 45), '#9affff');
      }
      sprite(dash ? 'dash' : 'rosa', x - 8, y, dash ? 71 : 79);
      ctx.globalAlpha = 1;
      if (s.immunity > 1.4) {
        ctx.strokeStyle = '#ff527a95';
        ctx.lineWidth = 12;
        ctx.strokeRect(0, 0, width, 540);
      }
    }

    function effects(s) {
      for (const event of s.events) {
        const { type, x, y } = event;
        if (type === 'beam') continue;
        const color = { hit: '#ff7798', star: '#ffde62', dock: '#baff62' }[type] || '#80fff4';
        const label = { dock: '+1', star: event.healed ? '+1 VIDA' : '+50', wave: 'OLEADA ' + s.wave }[type];
        if (label) sparks.push({ x: event.healed ? Math.max(64, Math.min(width - 64, x)) : x,
          y: Math.max(58, y), label, color: event.healed ? '#ff9ad5' : color, since: s.time });
        if (!reduceMotion.matches) {
          for (let i = 0; i < 14; i++) {
            const a = Math.random() * tau;
            const speed = 40 + Math.random() * 140;
            sparks.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, since: s.time, color });
          }
        }
      }
    }

    function draw(s, preview = false) {
      const t = preview ? 0 : s.time;
      background(reduceMotion.matches ? 0 : t);
      if (farm) pasture(s, t, preview);
      else orbit(s, t, preview);
      while (sparks.length && t - sparks[0].since > .72) sparks.shift();
      for (const fx of sparks) {
        const age = t - fx.since;
        ctx.globalAlpha = 1 - age / .72;
        ctx.fillStyle = fx.color;
        if (fx.label) {
          ctx.textAlign = 'center';
          ctx.font = 'bold 26px monospace';
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#130e35';
          ctx.strokeText(fx.label, fx.x, fx.y - age * 46, width);
          ctx.fillText(fx.label, fx.x, fx.y - age * 46, width);
        } else {
          ctx.fillRect(fx.x + fx.vx * age, fx.y + fx.vy * age, 4, 4);
        }
      }
      ctx.globalAlpha = 1;
    }

    return { draw, effects, reset() { sparks.length = 0; } };
  }
  window.LaTuksSpaceArt = { create };
})();
