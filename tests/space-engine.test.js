'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { create, step, duration, herdGoal, maxLives } = require('../src/js/space-engine.js');

const fps = 60;
function advance(game, frames, input = {}) {
  for (let i = 0; i < frames && !game.done; i++) step(game, input, 1 / fps);
}

test('a caught cow rides the moving beam even after release and scores only at arrival', () => {
  const game = create('cow-abduction');
  const startX = game.player.x;
  const target = game.cows.find(cow => cow.x === startX);
  assert.ok(target);
  const groundY = target.y;

  for (let i = 0; i < fps / 2 && !game.lift; i++) advance(game, 1, { action: true });
  assert.equal(game.lift?.cow, target);
  assert.equal(game.score, 0);

  advance(game, 36, { x: 1, action: false });
  assert.equal(game.lift?.cow, target);
  assert.ok(game.player.x > startX && target.x > startX);
  assert.ok(target.y < groundY && target.y > game.player.y);
  assert.equal(game.score, 0);

  const midwayY = target.y;
  let lastVisibleY = midwayY;
  for (let i = 36; game.lift && i < 2 * fps; i++) {
    assert.equal(game.score, 0);
    assert.equal(game.beam, true);
    lastVisibleY = target.y;
    advance(game, 1);
  }
  assert.equal(game.lift, null);
  assert.ok(lastVisibleY < midwayY && lastVisibleY < game.player.y + 45);
  assert.equal(game.cows.includes(target), false);
  assert.equal(game.beam, false);
  assert.equal(game.score, 1);
  advance(game, fps);
  assert.equal(game.score, 1);
  assert.equal(game.kind, 'cow-abduction');
});

test('flying across the pasture without the beam stops at the edge and times out with zero cows', () => {
  const game = create('cow-abduction');
  const startX = game.player.x;
  advance(game, 5 * fps, { x: -1 });
  const edge = game.player.x;
  assert.ok(edge >= 0 && edge < startX);
  advance(game, fps, { x: -1 });
  assert.equal(game.player.x, edge);
  assert.equal(game.done, false);
  assert.equal(game.lift, null);
  advance(game, duration * fps);
  assert.equal(game.done, true);
  assert.equal(game.score, 0);
});

test('the last cow caught before timeout can finish its ascent and win the round', () => {
  const game = create('cow-abduction');
  game.score = herdGoal - 1;
  game.time = duration - 0.1;
  advance(game, 1, { action: true });
  advance(game, 15);
  assert.equal(game.remaining, 0);
  assert.equal(game.done, false);
  assert.equal(game.score, herdGoal - 1);
  advance(game, 2 * fps);
  assert.equal(game.done, true);
  assert.equal(game.score, herdGoal);
});

test('the pilot moves on both axes and a new game starts with fresh state', () => {
  const game = create('space-run');
  const { x, y } = game.player;
  advance(game, 12, { x: 1, y: -1 });
  assert.ok(game.player.x > x && game.player.y < y);
  assert.ok(game.time > 0);

  const restart = create('space-run');
  assert.equal(restart.kind, 'space-run');
  assert.equal(restart.time, 0);
  assert.equal(restart.lives, 4);
  assert.equal(restart.collected, 0);
  assert.equal(restart.score, 0);
  assert.equal(restart.done, false);
  assert.notEqual(restart.player, game.player);
  assert.notEqual(restart.robots, game.robots);
  assert.notEqual(restart.shots, game.shots);
});

test('the shield intercepts shots until it expires and cannot be reused during cooldown', () => {
  const game = create('space-run');
  game.robots = [];
  const hit = () => game.shots.push({ ...game.player, vx: 0, vy: 100 });
  hit();
  advance(game, 1, { action: true });
  assert.equal(game.lives, maxLives);
  assert.equal(game.shots.length, 0);
  advance(game, Math.ceil(game.shield * fps) + 1);
  assert.ok(game.cooldown > 0);
  hit();
  advance(game, 1, { action: true });
  assert.equal(game.lives, maxLives - 1);
});

test('every fourth star restores one missing life, up to the starting total', () => {
  const game = create('space-run');
  game.robots = [];
  game.lives = maxLives - 1;
  game.cooldown = 8;
  for (let n = 1; n <= 8; n++) {
    game.stars = [{ ...game.player }];
    advance(game, 1);
    assert.equal(game.lives, n < 4 ? maxLives - 1 : maxLives);
    assert.equal(game.events[0].healed, n === 4);
    assert.equal(game.score, n * 50 + Math.floor(game.time * 10));
  }
  assert.equal(game.cooldown, 0);
});

test('opening wave gives a longer warning and slower shots than a late wave', () => {
  function sample(time) {
    const game = create('space-run');
    game.time = time;
    game.robots = [game.robots[0]];
    const bot = game.robots[0];
    bot.fire = .7;
    advance(game, 1);
    const warning = bot.aim !== null;
    advance(game, 44);
    const bolt = game.shots[0];
    assert.ok(bolt);
    return { warning, speed: Math.hypot(bolt.vx, bolt.vy), wave: game.wave };
  }
  const first = sample(0);
  const late = sample(120);
  assert.equal(first.warning, true);
  assert.equal(late.warning, false);
  assert.ok(first.speed < late.speed);
  assert.equal(late.wave, 9);
});
