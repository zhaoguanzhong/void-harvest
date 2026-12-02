// Void Harvest: the game loop, the states, and the scoring. One fixed-step
// update per frame, one paint per frame, and nothing else.
//
// ?seed=N fixes the random pattern. ?shot=start|play|action|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { FIELD, STEP, LIVES, PLAYER, SCORE, WAVE, BEST_KEY } from './config.js';
import { makeRandom } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  createPlayer, updatePlayer, tryDash, spawnDrone, updateDrone,
  makeBullet, makeEnemyBullet, updateBullet, makeShard, updateShard,
  burst, updateParticles, hits,
} from './entities.js';
import { createWaves, startWave, updateWaves, restBetweenWaves } from './waves.js';
import { createRenderer, render } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? Date.now() % 2147483647);
const rng = makeRandom(seed);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
  canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const input = createInput(canvas);
const audio = createAudio();
const renderer = createRenderer(makeRandom(seed ^ 0x9e3779b9));

function freshWorld() {
  return {
    phase: 'title',
    player: createPlayer(),
    drones: [],
    bullets: [],
    shards: [],
    particles: [],
    waves: createWaves(makeRandom((seed ^ 0x51ab) >>> 0)),
    score: 0,
    lives: LIVES,
    wave: 0,
    combo: 0,
    comboTimer: 0,
    waveBanner: 0,
    best: Number(localStorage.getItem(BEST_KEY) ?? 0) || 0,
    isNewBest: false,
    nextExtraLife: SCORE.extraLifeAt,
    overTimer: 0,
    shake: 0,
  };
}

let world = freshWorld();

function announce(text) {
  status.textContent = text;
}

function startGame() {
  world = freshWorld();
  world.phase = 'playing';
  audio.unlock();
  beginWave(1);
  announce('Wave 1. Good hunting, harvester.');
}

function beginWave(n) {
  world.wave = n;
  startWave(world.waves, n);
  world.waveBanner = 2.2;
  audio.wave();
}

function addScore(points, x, y) {
  world.score += points;
  if (world.score >= world.nextExtraLife && world.lives < PLAYER.maxLives) {
    world.lives++;
    world.nextExtraLife += SCORE.extraLifeAt;
    announce(`Extra life! ${world.lives} lives.`);
  }
}

function killDrone(drone) {
  const multiplier = Math.min(1 + world.combo * SCORE.comboStep, SCORE.comboCap);
  const points = Math.round(drone.score * multiplier);
  world.combo++;
  world.comboTimer = 3;
  addScore(points, drone.x, drone.y);
  burst(world.particles, drone.x, drone.y, PALETTE_COLOR[drone.color], 22, 260, 0.6, 3.5);
  audio.explosion();
  const shardCount = drone.kind === 'splitter' ? 3 : drone.kind === 'mini' ? 0 : 2;
  for (let i = 0; i < shardCount; i++) {
    world.shards.push(makeShard(drone.x, drone.y, world.waves.rng));
  }
  if (drone.kind === 'splitter') {
    for (let i = 0; i < 2; i++) {
      const mini = spawnDrone('mini', world.waves.rng, world.wave);
      mini.x = drone.x + (i === 0 ? -24 : 24);
      mini.y = drone.y;
      world.drones.push(mini);
    }
  }
}

const PALETTE_COLOR = {
  drifter: '#ff4fd8',
  spinner: '#ff9a3d',
  hunter: '#ff4d5e',
  splitter: '#ffe14d',
  mini: '#fff06a',
};

function loseLife() {
  const player = world.player;
  if (player.invulnerable > 0 || !player.alive) return;
  world.lives--;
  world.combo = 0;
  world.comboTimer = 0;
  player.invulnerable = PLAYER.invulnerable;
  burst(world.particles, player.x, player.y, '#37e6ff', 30, 320, 0.7, 4);
  audio.hit();
  world.shake = 0.35;
  if (world.lives <= 0) {
    player.alive = false;
    world.phase = 'dying';
    world.overTimer = 1.1;
    burst(world.particles, player.x, player.y, '#37e6ff', 60, 420, 1.1, 5);
    burst(world.particles, player.x, player.y, '#ff9a3d', 40, 300, 0.9, 4);
    audio.gameOver();
  } else {
    announce(`${world.lives} ${world.lives === 1 ? 'life' : 'lives'} left.`);
  }
}

function gameOver() {
  world.phase = 'over';
  world.isNewBest = world.score > world.best;
  if (world.isNewBest) {
    world.best = world.score;
    localStorage.setItem(BEST_KEY, String(world.best));
  }
  announce(`Game over. Final score ${world.score}.`);
}

function update(dt) {
  const player = world.player;
  if (world.phase === 'title') {
    if (input.pressed.has('start') || input.clicked.has('click')) startGame();
    return;
  }
  if (world.phase === 'over') {
    if (input.pressed.has('restart') || input.clicked.has('click')) startGame();
    updateParticles(world.particles, dt);
    return;
  }
  if (world.phase === 'dying') {
    world.overTimer -= dt;
    updateParticles(world.particles, dt);
    if (world.overTimer <= 0) gameOver();
    return;
  }
  if (input.pressed.has('pause')) {
    world.phase = world.phase === 'paused' ? 'playing' : 'paused';
  }
  if (input.pressed.has('mute')) audio.toggleMute();
  if (world.phase === 'paused') return;

  if (input.pressed.has('dash') && tryDash(player, input)) {
    audio.dash();
    burst(world.particles, player.x, player.y, '#37e6ff', 10, 160, 0.35, 3);
  }
  updatePlayer(player, input, dt, (ship) => {
    world.bullets.push(makeBullet(ship.x + Math.cos(ship.angle) * 22, ship.y + Math.sin(ship.angle) * 22, ship.angle));
    audio.shoot();
  });

  const waveState = updateWaves(world.waves, world.drones, dt, (drone) => world.drones.push(drone));
  if (waveState === 'cleared') {
    const bonus = 100 + world.wave * 25;
    addScore(bonus, player.x, player.y);
    announce(`Wave ${world.wave} cleared! Bonus ${bonus}.`);
    restBetweenWaves(world.waves, 2.6);
    beginWave(world.wave + 1);
  }
  if (world.waveBanner > 0) world.waveBanner -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.shake > 0) world.shake -= dt;

  for (const drone of world.drones) {
    updateDrone(drone, player, dt, (shooter) => {
      world.bullets.push(makeEnemyBullet(shooter.x, shooter.y, player.x, player.y));
    });
  }
  for (const bullet of world.bullets) updateBullet(bullet, dt);
  for (const shard of world.shards) updateShard(shard, dt);
  updateParticles(world.particles, dt);

  // Friendly bullets against drones.
  for (const bullet of world.bullets) {
    if (bullet.dead || !bullet.friendly) continue;
    for (const drone of world.drones) {
      if (drone.hp > 0 && hits(bullet, drone)) {
        bullet.dead = true;
        drone.hp--;
        burst(world.particles, bullet.x, bullet.y, '#8ef4ff', 6, 140, 0.25, 2.5);
        if (drone.hp <= 0) killDrone(drone);
        break;
      }
    }
  }
  world.drones = world.drones.filter((d) => d.hp > 0 && d.y < FIELD.height + 60);
  world.bullets = world.bullets.filter((b) => !b.dead);

  // Shards drift to the ship and pay out on contact.
  for (const shard of world.shards) {
    if (shard.dead) continue;
    const dx = player.x - shard.x;
    const dy = player.y - shard.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 130 && player.alive) {
      shard.x += (dx / dist) * 320 * dt;
      shard.y += (dy / dist) * 320 * dt;
    }
    if (player.alive && hits(shard, player)) {
      shard.dead = true;
      addScore(SCORE.shard, shard.x, shard.y);
      burst(world.particles, shard.x, shard.y, '#ffd94d', 8, 150, 0.35, 3);
      audio.shard();
    }
  }
  world.shards = world.shards.filter((s) => !s.dead);

  // Drones, their orbs and the ship itself.
  if (player.alive) {
    for (const drone of world.drones) {
      if (hits(drone, player)) {
        drone.hp = 0;
        killDrone(drone);
        loseLife();
        break;
      }
    }
    for (const bullet of world.bullets) {
      if (!bullet.friendly && !bullet.dead && hits(bullet, player)) {
        bullet.dead = true;
        loseLife();
        break;
      }
    }
  }
  world.drones = world.drones.filter((d) => d.hp > 0);
  world.bullets = world.bullets.filter((b) => !b.dead);
}

let last = performance.now();
let accumulator = 0;

function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    update(STEP);
    accumulator -= STEP;
    input.pressed.clear();
    input.clicked.clear();
  }
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake * 22, (Math.random() - 0.5) * world.shake * 22);
  }
  render(ctx, renderer, world, STEP);
  ctx.restore();
  requestAnimationFrame(frame);
}

// A tiny read-only handle for automated play-testing.
window.__voidHarvest = {
  get state() {
    return {
      phase: world.phase, score: world.score, wave: world.wave,
      lives: world.lives, drones: world.drones.length,
      bullets: world.bullets.length, combo: world.combo,
    };
  },
};

const shot = params.get('shot');
if (shot) {
  stageShot(shot, world, freshWorld, startGame, beginWave, render, ctx, renderer);
} else {
  requestAnimationFrame(frame);
}
