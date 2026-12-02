// Everything the eye sees: the parallax starfield, the nebula, the ship,
// the drones, the shards, the particles, and the HUD. All art is drawn
// with canvas paths, so the game ships no image files at all.

import { FIELD, PALETTE, FONT } from './config.js';

function makeStars(rng, count, width, height) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * width,
      y: rng() * height,
      size: 0.6 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
      layer: 1 + Math.floor(rng() * 3),
    });
  }
  return stars;
}

export function createRenderer(rng) {
  const stars = makeStars(rng, 170, FIELD.width, FIELD.height);
  return { stars, time: 0 };
}

function drawBackground(ctx, renderer, dt) {
  renderer.time += dt;
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, PALETTE.backdropTop);
  gradient.addColorStop(1, PALETTE.backdropBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  const nebulae = [
    { x: 210, y: 150, r: 260, color: PALETTE.nebulaViolet },
    { x: 1080, y: 540, r: 300, color: PALETTE.nebulaTeal },
    { x: 950, y: 110, r: 200, color: PALETTE.nebulaRose },
  ];
  for (const nebula of nebulae) {
    const glow = ctx.createRadialGradient(
      nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r,
    );
    glow.addColorStop(0, nebula.color + '2e');
    glow.addColorStop(1, nebula.color + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(nebula.x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
  }

  for (const star of renderer.stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(renderer.time * 0.7 + star.twinkle));
    ctx.globalAlpha = alpha * (0.4 + star.layer * 0.2);
    ctx.fillStyle = '#dfe9ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, player) {
  if (!player.alive) return;
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  }
  ctx.rotate(player.angle);
  // Engine flame.
  const flame = 14 + Math.sin(performance.now() / 40) * 5;
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.lineTo(-14 - flame, 0);
  ctx.lineTo(-14, -6);
  ctx.closePath();
  ctx.fill();
  // Hull: a swept dart with a bright core.
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, 13);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -13);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-8, 7);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, -7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDrone(ctx, drone) {
  ctx.save();
  ctx.translate(drone.x, drone.y);
  const color = PALETTE[drone.color];
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  if (drone.kind === 'drifter') {
    ctx.rotate(drone.t * 0.8);
    hexPath(ctx, drone.radius);
    ctx.fill();
    ctx.fillStyle = '#2a0a24';
    hexPath(ctx, drone.radius * 0.45);
    ctx.fill();
  } else if (drone.kind === 'spinner') {
    ctx.rotate(drone.t * drone.spin);
    starPath(ctx, 5, drone.radius, drone.radius * 0.5);
    ctx.fill();
    ctx.fillStyle = '#2a1503';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (drone.kind === 'hunter') {
    const angle = Math.atan2(drone.vy, drone.vx);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-14, 12);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-14, -12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a0508';
    ctx.beginPath();
    ctx.arc(2, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // splitter and mini: pulsing orbs with a bright core.
    const pulse = 1 + Math.sin(drone.t * 5) * 0.12;
    ctx.beginPath();
    ctx.arc(0, 0, drone.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8d0';
    ctx.beginPath();
    ctx.arc(0, 0, drone.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  // A thin health arc over wounded drones.
  if (drone.hp < drone.maxHp) {
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, drone.radius + 7, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * drone.hp) / drone.maxHp);
    ctx.stroke();
  }
  ctx.restore();
}

function hexPath(ctx, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
}

function starPath(ctx, points, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
}

function drawBullets(ctx, bullets) {
  for (const bullet of bullets) {
    if (bullet.friendly) {
      ctx.save();
      ctx.translate(bullet.x, bullet.y);
      ctx.rotate(Math.atan2(bullet.vy, bullet.vx));
      ctx.shadowColor = PALETTE.bullet;
      ctx.shadowBlur = 10;
      ctx.fillStyle = PALETTE.bullet;
      ctx.fillRect(-9, -2, 18, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-4, -1, 10, 2);
      ctx.restore();
    } else {
      ctx.save();
      ctx.shadowColor = PALETTE.enemyBullet;
      ctx.shadowBlur = 12;
      ctx.fillStyle = PALETTE.enemyBullet;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd7ea';
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawShards(ctx, shards) {
  for (const shard of shards) {
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(shard.t);
    ctx.globalAlpha = Math.min(1, shard.life);
    ctx.shadowColor = PALETTE.shard;
    ctx.shadowBlur = 12;
    ctx.fillStyle = PALETTE.shard;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.shardCore;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(3, 0);
    ctx.lineTo(0, 4);
    ctx.lineTo(-3, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, particles) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -4, -4, -11, 0, -5);
  ctx.bezierCurveTo(4, -11, 9, -4, 0, 5);
  ctx.closePath();
  if (filled) {
    ctx.shadowColor = '#ff5d7a';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ff5d7a';
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,93,122,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** The HUD: score big at the top, lives in a corner, wave at the top right. */
function drawHud(ctx, state) {
  const { score, lives, wave, combo, comboTimer } = state;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SCORE', FIELD.width / 2, 14);
  ctx.font = `800 38px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.shadowColor = 'rgba(55, 230, 255, 0.6)';
  ctx.shadowBlur = 12;
  ctx.fillText(String(score).padStart(6, '0'), FIELD.width / 2, 32);
  ctx.shadowBlur = 0;
  if (combo > 1) {
    ctx.font = `800 20px ${FONT}`;
    ctx.fillStyle = comboTimer > 1 ? PALETTE.gold : '#c8a23a';
    ctx.fillText(`COMBO x${combo}`, FIELD.width / 2, 74);
  }
  ctx.textAlign = 'left';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('LIVES', 24, 14);
  for (let i = 0; i < 5; i++) {
    drawHeart(ctx, 36 + i * 30, 52, 22, i < lives);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('WAVE', FIELD.width - 24, 14);
  ctx.font = `800 38px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(String(wave), FIELD.width - 24, 32);
  ctx.restore();
}

function drawTitle(ctx, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 4, 12, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 84px ${FONT}`;
  ctx.fillStyle = '#eaf6ff';
  ctx.shadowColor = '#37e6ff';
  ctx.shadowBlur = 30;
  ctx.fillText('VOID HARVEST', FIELD.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.font = `600 24px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('BLAST THE DRONES · CATCH THE SHARDS · RIDE THE WAVES', FIELD.width / 2, 312);
  ctx.font = `500 20px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Move  WASD / Arrows      Aim + Fire  Mouse      Dash  Space', FIELD.width / 2, 400);
  ctx.fillText('Near misses build your combo. Shards are worth more alive than dead.', FIELD.width / 2, 434);
  ctx.font = `800 26px ${FONT}`;
  ctx.fillStyle = '#37e6ff';
  const blink = 0.65 + 0.35 * Math.sin(performance.now() / 280);
  ctx.globalAlpha = blink;
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', FIELD.width / 2, 512);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.font = `600 20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST  ${best}`, FIELD.width / 2, 566);
  }
  ctx.restore();
}

function drawWaveBanner(ctx, wave, timer) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, timer * 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 56px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.shadowColor = '#37e6ff';
  ctx.shadowBlur = 24;
  ctx.fillText(`WAVE ${wave}`, FIELD.width / 2, 300);
  ctx.shadowBlur = 0;
  ctx.font = `600 22px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('HOSTILES INBOUND', FIELD.width / 2, 352);
  ctx.restore();
}

function drawGameOver(ctx, score, best, isNewBest) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 4, 12, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 72px ${FONT}`;
  ctx.fillStyle = '#ff5d6c';
  ctx.shadowColor = '#ff5d6c';
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', FIELD.width / 2, 240);
  ctx.shadowBlur = 0;
  ctx.font = `700 18px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 320);
  ctx.font = `800 64px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(String(score).padStart(6, '0'), FIELD.width / 2, 378);
  if (isNewBest) {
    ctx.font = `800 24px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText('★ NEW BEST ★', FIELD.width / 2, 446);
  } else {
    ctx.font = `600 20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST  ${best}`, FIELD.width / 2, 446);
  }
  ctx.font = `700 22px ${FONT}`;
  ctx.fillStyle = '#37e6ff';
  const blink = 0.65 + 0.35 * Math.sin(performance.now() / 280);
  ctx.globalAlpha = blink;
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', FIELD.width / 2, 520);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 4, 12, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 52px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('PAUSED', FIELD.width / 2, 340);
  ctx.font = `600 20px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press P to resume', FIELD.width / 2, 400);
  ctx.restore();
}

/** Paint one frame of the whole game. */
export function render(ctx, renderer, world, dt) {
  drawBackground(ctx, renderer, dt);
  drawShards(ctx, world.shards);
  drawBullets(ctx, world.bullets);
  for (const drone of world.drones) drawDrone(ctx, drone);
  drawShip(ctx, world.player);
  drawParticles(ctx, world.particles);
  if (world.phase === 'playing' || world.phase === 'paused' || world.phase === 'dying') {
    drawHud(ctx, world);
  }
  if (world.phase === 'title') drawTitle(ctx, world.best);
  if (world.waveBanner > 0 && world.phase === 'playing') {
    drawWaveBanner(ctx, world.wave, world.waveBanner);
  }
  if (world.phase === 'over') drawGameOver(ctx, world.score, world.best, world.isNewBest);
  if (world.phase === 'paused') drawPaused(ctx);
}
