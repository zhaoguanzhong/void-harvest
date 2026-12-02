// Everything that flies, drifts, explodes or sparkles: the harvester ship,
// the four drone kinds, bullets, shards and particles. All motion is plain
// arithmetic on positions and velocities; nothing here draws anything.

import { FIELD, PLAYER, SCORE } from './config.js';
import { range } from './random.js';

let nextId = 1;

export function createPlayer() {
  return {
    id: nextId++,
    x: FIELD.width / 2,
    y: FIELD.height - 110,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashX: 0,
    dashY: 0,
    invulnerable: 0,
    alive: true,
  };
}

/** Move the ship, aim at the mouse, fire while it is held, dash on demand. */
export function updatePlayer(player, input, dt, fireBullet, onDash) {
  if (!player.alive) return;
  const mx = input.moveX();
  const my = input.moveY();
  const moving = mx !== 0 || my !== 0;
  if (player.dashTimer > 0) {
    player.dashTimer -= dt;
    player.x += player.dashX * PLAYER.dashSpeed * dt;
    player.y += player.dashY * PLAYER.dashSpeed * dt;
  } else if (moving) {
    const len = Math.hypot(mx, my) || 1;
    player.x += (mx / len) * PLAYER.speed * dt;
    player.y += (my / len) * PLAYER.speed * dt;
  }
  player.x = Math.max(24, Math.min(FIELD.width - 24, player.x));
  player.y = Math.max(24, Math.min(FIELD.height - 24, player.y));
  player.angle = Math.atan2(input.mouse.y - player.y, input.mouse.x - player.x);
  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (player.invulnerable > 0) player.invulnerable -= dt;
  player.fireTimer -= dt;
  if (input.mouse.down && player.fireTimer <= 0) {
    player.fireTimer = PLAYER.fireInterval;
    fireBullet(player);
  }
}

/** Start a dash in the ship's current move direction (or facing). */
export function tryDash(player, input) {
  if (player.dashTimer > 0 || player.dashCooldown > 0 || !player.alive) return false;
  let dx = input.moveX();
  let dy = input.moveY();
  if (dx === 0 && dy === 0) {
    dx = Math.cos(player.angle);
    dy = Math.sin(player.angle);
  }
  const len = Math.hypot(dx, dy) || 1;
  player.dashX = dx / len;
  player.dashY = dy / len;
  player.dashTimer = PLAYER.dashTime;
  player.dashCooldown = PLAYER.dashCooldown;
  player.invulnerable = Math.max(player.invulnerable, PLAYER.dashTime + 0.08);
  return true;
}

const DRONE_KINDS = {
  drifter: { radius: 20, hp: 1, speed: 70, score: SCORE.drifter, color: 'drifter' },
  spinner: { radius: 18, hp: 2, speed: 95, score: SCORE.spinner, color: 'spinner' },
  hunter: { radius: 17, hp: 2, speed: 125, score: SCORE.hunter, color: 'hunter' },
  splitter: { radius: 24, hp: 2, speed: 60, score: SCORE.splitter, color: 'splitter' },
  mini: { radius: 11, hp: 1, speed: 170, score: SCORE.mini, color: 'mini' },
};

/** A drone of the given kind, entering from the top at a random x. */
export function spawnDrone(kind, rng, wave) {
  const spec = DRONE_KINDS[kind];
  const speed = spec.speed + wave * 6 + rng() * 30;
  return {
    id: nextId++,
    kind,
    x: range(rng, 50, FIELD.width - 50),
    y: -30,
    vx: 0,
    vy: speed,
    radius: spec.radius,
    hp: spec.hp,
    maxHp: spec.hp,
    speed,
    score: spec.score,
    color: spec.color,
    t: range(rng, 0, Math.PI * 2),
    spin: range(rng, 1.5, 3) * (rng() < 0.5 ? -1 : 1),
    shootTimer: range(rng, 1.2, 2.6),
    seed: rng(),
  };
}

/** Steer a drone for one step. Hunters chase, spinners weave, others drift. */
export function updateDrone(drone, player, dt, fireEnemyBullet) {
  drone.t += dt;
  if (drone.kind === 'hunter' && player.alive) {
    const dx = player.x - drone.x;
    const dy = player.y - drone.y;
    const len = Math.hypot(dx, dy) || 1;
    drone.vx = (dx / len) * drone.speed;
    drone.vy = (dy / len) * drone.speed * 0.9;
  } else if (drone.kind === 'spinner') {
    drone.vx = Math.sin(drone.t * 2.2 + drone.seed * 6) * 130;
    drone.vy = drone.speed * 0.85;
    drone.shootTimer -= dt;
    if (drone.shootTimer <= 0 && drone.y > 40 && drone.y < FIELD.height - 120) {
      drone.shootTimer = 2.4;
      fireEnemyBullet(drone);
    }
  } else {
    drone.vx = Math.sin(drone.t * 0.9 + drone.seed * 6) * 40;
    drone.vy = drone.speed;
  }
  drone.x += drone.vx * dt;
  drone.y += drone.vy * dt;
  if (drone.x < 20) drone.x = 20;
  if (drone.x > FIELD.width - 20) drone.x = FIELD.width - 20;
}

/** A bullet fired by the ship, toward the aim point. */
export function makeBullet(x, y, angle) {
  return {
    id: nextId++,
    x, y,
    vx: Math.cos(angle) * PLAYER.bulletSpeed,
    vy: Math.sin(angle) * PLAYER.bulletSpeed,
    radius: 5,
    friendly: true,
    dead: false,
  };
}

/** A slow orb a spinner spits at the ship. */
export function makeEnemyBullet(x, y, tx, ty) {
  const dx = tx - x;
  const dy = ty - y;
  const len = Math.hypot(dx, dy) || 1;
  return {
    id: nextId++,
    x, y,
    vx: (dx / len) * 190,
    vy: (dy / len) * 190,
    radius: 7,
    friendly: false,
    dead: false,
  };
}

export function updateBullet(bullet, dt) {
  bullet.x += bullet.vx * dt;
  bullet.y += bullet.vy * dt;
  if (bullet.x < -20 || bullet.x > FIELD.width + 20 ||
      bullet.y < -20 || bullet.y > FIELD.height + 20) {
    bullet.dead = true;
  }
}

/** A shard a destroyed drone drops; the ship collects it for points. */
export function makeShard(x, y, rng) {
  return {
    id: nextId++,
    x, y,
    vx: range(rng, -50, 50),
    vy: range(rng, 20, 90),
    radius: 9,
    t: range(rng, 0, Math.PI * 2),
    life: 9,
    dead: false,
  };
}

export function updateShard(shard, dt) {
  shard.t += dt * 3;
  shard.x += shard.vx * dt;
  shard.y += shard.vy * dt;
  shard.vy = Math.min(shard.vy + 30 * dt, 90);
  shard.life -= dt;
  if (shard.life <= 0 || shard.y > FIELD.height + 20) shard.dead = true;
}

/** One glowing speck of an explosion, a trail or a pickup flash. */
export function burst(particles, x, y, color, count, speed, life, size) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: life * (0.6 + Math.random() * 0.4),
      maxLife: life,
      size: size * (0.6 + Math.random() * 0.8),
      color,
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

/** Circle overlap, the only collision test the game needs. */
export function hits(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}
