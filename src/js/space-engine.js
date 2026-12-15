'use strict';

// The simulation uses a 540-unit field and seconds, independent of canvas scale.
(() => {
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
  const random = (a, b) => a + Math.random() * (b - a);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const herdGoal = 8, duration = 40, liftSeconds = 1.25;
  const maxLives = 4, starsPerLife = 4;

  function cow(x, lane, dir) {
    return { x, y: 445 + lane * 45, dir, speed: random(64, 108),
      gait: random(0, 2), turn: random(.9, 2.6), panic: 0, rest: 0 };
  }

  function robot(x, y, timeToFire) {
    return { x, y, drift: random(-46, 46), speed: random(51, 73),
      fire: timeToFire, aim: null, phase: random(0, 6) };
  }

  function create(kind, width = 960) {
    const farm = kind === 'cow-abduction';
    const s = { kind, width, player: { x: width / 2, y: farm ? 126 : 400 },
      time: 0, score: 0, done: false, events: [], cooldown: 0 };
    if (farm) {
      return Object.assign(s, { remaining: duration, lift: null, beam: false, pulse: 0,
        cows: [.1, .29, .5, .71, .9].map((x, i) => cow(x * width, i % 2, i % 2 ? -1 : 1)) });
    }
    return Object.assign(s, { lives: maxLives, wave: 1, shield: 0, immunity: 0, spawn: 2.6,
      robots: [robot(width * .24, 97, 1.8), robot(width * .74, 155, 2.85)],
      shots: [], stars: [{ x: width * .43, y: 139 }], starTimer: 3.6, collected: 0 });
  }

  function farmStep(s, action, dt) {
    const { player, width } = s;
    s.remaining = Math.max(0, duration - s.time);
    // A pulse can catch one animal. The tractor beam stays locked until docking.
    if (action && !s.lift && !s.cooldown && !s.pulse && s.remaining > 0) {
      s.pulse = .85;
      s.events.push({ type: 'beam', x: player.x, y: player.y });
    }
    if (s.pulse) {
      const target = s.cows.reduce((best, c) =>
        Math.abs(c.x - player.x) < (best ? Math.abs(best.x - player.x) : 59) ? c : best, null);
      if (target) {
        s.lift = { cow: target, dx: target.x - player.x, ground: target.y, progress: 0 };
        s.pulse = 0;
        s.events.push({ type: 'lock', x: target.x, y: target.y });
      } else {
        s.pulse = Math.max(0, s.pulse - dt);
        if (!s.pulse) s.cooldown = .65;
      }
    }
    for (const c of s.cows) {
      if (s.lift?.cow === c) continue;
      c.turn -= dt;
      c.rest -= dt;
      c.panic = Math.max(0, c.panic - dt);
      const dx = c.x - player.x;
      if (c.rest <= 0 && Math.abs(dx) < (s.pulse || s.lift ? 175 : 78) && s.time > .55) {
        c.dir = dx < 0 ? -1 : 1;
        c.panic = random(.42, .74);
        c.rest = random(1, 1.65);
      } else if (c.turn <= 0 && !c.panic) {
        c.dir *= -1;
        c.turn = random(.85, 2.45);
        c.speed = random(60, 116);
      }
      const speed = c.panic ? 208 + 8 * s.score : c.speed;
      c.x += c.dir * speed * dt;
      c.gait += speed * dt / 37;
      if (c.x < 43 || c.x > width - 43) {
        c.x = clamp(c.x, 43, width - 43);
        c.dir = c.x < width / 2 ? 1 : -1;
      }
    }
    if (s.lift) {
      const lift = s.lift;
      const t = lift.progress = Math.min(1, lift.progress + dt / liftSeconds);
      const ease = t * t * (3 - 2 * t);
      lift.cow.x = player.x + lift.dx * (1 - t) ** 4 + Math.sin(t * 12) * 9 * (1 - t);
      lift.cow.y = lift.ground + (player.y + 28 - lift.ground) * ease;
      if (t >= 1) {
        s.score++;
        s.events.push({ type: 'dock', x: player.x, y: player.y + 50 });
        s.cows.splice(s.cows.indexOf(lift.cow), 1);
        if (s.score < herdGoal && s.remaining > 0) {
          const left = player.x > width / 2;
          s.cows.push(cow(left ? 44 : width - 44, lift.ground === 445 ? 0 : 1, left ? 1 : -1));
        }
        s.lift = null;
        s.cooldown = .35;
      }
    }
    s.beam = Boolean(s.lift || s.pulse);
    // Honor captures made in the final fraction of a second.
    s.done = s.score >= herdGoal || (!s.remaining && !s.lift);
  }

  function spaceStep(s, action, dt) {
    const { player, width } = s;
    s.immunity = Math.max(0, s.immunity - dt);
    s.shield = Math.max(0, s.shield - dt);
    if (action && !s.cooldown) {
      s.shield = 2;
      s.cooldown = 8;
      s.events.push({ type: 'shield', ...player });
    }
    const wave = 1 + Math.floor(s.time / 15);
    if (s.wave !== wave) {
      s.wave = wave;
      s.events.push({ type: 'wave', x: width / 2, y: 150 });
    }
    // Give new pilots more time to react, reaching full speed at wave eight.
    const level = Math.min(7, wave - 1);
    s.spawn -= dt;
    if (s.spawn <= 0) {
      s.robots.push(robot(random(48, width - 48), -40, random(1.2, 2)));
      s.spawn = (2.32 - .22 * level) * (width < 700 ? 1.28 : 1);
    }
    s.starTimer -= dt;
    if (s.starTimer <= 0) {
      s.stars.push({ x: random(48, width - 48), y: -24 });
      s.starTimer = random(2.4, 3.8);
    }
    for (const r of s.robots) {
      r.y += (r.speed + level * 6) * dt;
      r.x += (r.drift + 33 * Math.sin(s.time * 2 + r.phase)) * dt;
      if (r.x < 36 || r.x > width - 36) {
        r.x = clamp(r.x, 36, width - 36);
        r.drift = r.x <= 36 ? 46 : -46;
      }
      r.fire -= dt;
      if (r.fire <= .75 - .04 * level && r.aim === null && r.y > 15) {
        // Lock on before firing. The pilot can see the trajectory and dodge.
        r.aim = Math.atan2(player.y - r.y, player.x - r.x);
      }
      if (r.fire <= 0 && r.aim !== null) {
        const speed = 175 + level * 24;
        s.shots.push({ x: r.x, y: r.y, vx: Math.cos(r.aim) * speed, vy: Math.sin(r.aim) * speed });
        r.fire = random(2.2, 3.3) + .14 * (7 - level);
        r.aim = null;
      }
    }
    const collide = (hazard, radius) => {
      if (distance(player, hazard) > radius + (s.shield ? 42 : 17)) return false;
      if (s.shield) {
        s.events.push({ type: 'block', x: hazard.x, y: hazard.y });
      } else if (!s.immunity) {
        s.lives--;
        s.immunity = 1.65;
        s.events.push({ type: 'hit', ...player });
      }
      return true;
    };
    s.robots = s.robots.filter(r => r.y < 579 && !collide(r, 20));
    s.shots = s.shots.filter(b => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      return b.x > -25 && b.x < width + 25 && b.y > -25 && b.y < 565 && !collide(b, 6);
    });
    s.stars = s.stars.filter(star => {
      star.y += 87 * dt;
      if (distance(player, star) > 39) return star.y < 564;
      s.collected++;
      const healed = s.lives < maxLives && s.collected % starsPerLife === 0;
      if (healed) s.lives++;
      s.cooldown = Math.max(s.shield, s.cooldown - 1.5);
      s.events.push({ type: 'star', ...star, healed });
      return false;
    });
    s.score = Math.floor(s.time * 10) + 50 * s.collected;
    s.done = s.lives <= 0;
  }

  function step(s, input, dt) {
    s.events.length = 0;
    if (s.done) return;
    s.time += dt;
    s.cooldown = Math.max(0, s.cooldown - dt);
    const farm = s.kind === 'cow-abduction';
    const speed = farm ? 410 : 330;
    const p = s.player;
    const margin = farm ? 61 : 33;
    const dx = input.x || 0, dy = farm ? 0 : input.y || 0;
    const amount = speed * dt / Math.max(1, Math.hypot(dx, dy));
    p.x = clamp(p.x + dx * amount, margin, s.width - margin);
    if (!farm) p.y = clamp(p.y + dy * amount, 59, 495);
    if (farm) farmStep(s, input.action, dt);
    else spaceStep(s, input.action, dt);
  }

  const engine = { create, step, herdGoal, duration, maxLives, starsPerLife };
  if (typeof module !== 'undefined' && module.exports) module.exports = engine;
  else window.LaTuksSpaceEngine = engine;
})();
