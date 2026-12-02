// Screenshot staging: ?shot=start|play|action|end paints one fixed scene
// from the game's own code, twice, then sets window.__shotReady. The
// scenes are real renders of the running game, frozen mid-frame.

import { FIELD, STEP } from './config.js';
import { makeRandom } from './random.js';
import { spawnDrone, makeShard, makeBullet, makeEnemyBullet, burst } from './entities.js';

function paintTwice(render, ctx, renderer, world) {
  render(ctx, renderer, world, STEP);
  render(ctx, renderer, world, STEP);
  window.__shotReady = true;
}

function seedBattle(world, wave, score, lives, dronePlan) {
  world.phase = 'playing';
  world.wave = wave;
  world.score = score;
  world.lives = lives;
  world.combo = 7;
  world.comboTimer = 2.4;
  world.waveBanner = 0;
  const rng = makeRandom(20261202);
  for (const [kind, x, y] of dronePlan) {
    const drone = spawnDrone(kind, rng, wave);
    drone.x = x;
    drone.y = y;
    world.drones.push(drone);
  }
  world.player.x = FIELD.width / 2;
  world.player.y = FIELD.height - 130;
  world.player.angle = -Math.PI / 2 - 0.2;
  for (let i = 0; i < 6; i++) {
    world.shards.push(makeShard(420 + i * 70, 430 - i * 12, rng));
  }
  world.bullets.push(makeBullet(world.player.x, world.player.y - 30, -Math.PI / 2));
  world.bullets.push(makeBullet(world.player.x + 40, world.player.y - 60, -Math.PI / 2 - 0.15));
  world.bullets.push(makeBullet(world.player.x - 60, world.player.y - 90, -Math.PI / 2 + 0.12));
  world.bullets.push(makeBullet(world.player.x + 90, world.player.y - 120, -Math.PI / 2 - 0.3));
  world.bullets.push(makeEnemyBullet(520, 200, world.player.x, world.player.y));
  world.bullets.push(makeEnemyBullet(840, 320, world.player.x, world.player.y));
  burst(world.particles, 640, 300, '#ff4fd8', 26, 240, 0.7, 3.5);
  burst(world.particles, 420, 220, '#ff9a3d', 18, 180, 0.6, 3);
  burst(world.particles, 900, 160, '#ff4d5e', 16, 200, 0.6, 3);
}

export function stageShot(shot, world, freshWorld, startGame, beginWave, render, ctx, renderer) {
  if (shot === 'start') {
    paintTwice(render, ctx, renderer, world);
    return;
  }
  if (shot === 'play') {
    startGame();
    seedBattle(world, 3, 1840, 3, [
      ['drifter', 300, 180], ['drifter', 700, 120], ['spinner', 520, 200],
      ['hunter', 900, 160], ['drifter', 1020, 260], ['spinner', 180, 300],
      ['drifter', 480, 110], ['hunter', 760, 250], ['splitter', 620, 150],
      ['spinner', 1080, 180],
    ]);
    paintTwice(render, ctx, renderer, world);
    return;
  }
  if (shot === 'action') {
    startGame();
    seedBattle(world, 5, 4730, 2, [
      ['hunter', 300, 150], ['hunter', 980, 140], ['spinner', 520, 170],
      ['splitter', 700, 220], ['drifter', 180, 260], ['drifter', 1100, 300],
      ['spinner', 840, 320], ['splitter', 420, 140], ['hunter', 620, 110],
      ['drifter', 880, 260], ['spinner', 240, 190], ['mini', 560, 260],
    ]);
    world.combo = 14;
    paintTwice(render, ctx, renderer, world);
    return;
  }
  if (shot === 'end') {
    startGame();
    world.phase = 'over';
    world.score = 5210;
    world.best = 5210;
    world.isNewBest = true;
    world.lives = 0;
    world.player.alive = false;
    burst(world.particles, FIELD.width / 2, FIELD.height - 130, '#37e6ff', 40, 300, 1, 4);
    paintTwice(render, ctx, renderer, world);
    return;
  }
  paintTwice(render, ctx, renderer, world);
}
