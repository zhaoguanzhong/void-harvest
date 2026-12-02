// Wave director: fields a wave's drones on a timer, mixes the kinds by
// wave, and calls back when the wave is cleared so the game can celebrate.

import { WAVE } from './config.js';
import { spawnDrone } from './entities.js';

const MIX = [
  ['drifter'],
  ['drifter', 'drifter', 'spinner'],
  ['drifter', 'spinner', 'spinner', 'hunter'],
  ['drifter', 'spinner', 'hunter', 'splitter'],
  ['spinner', 'hunter', 'hunter', 'splitter', 'drifter'],
  ['hunter', 'splitter', 'spinner', 'hunter', 'drifter'],
];

export function createWaves(rng) {
  return {
    rng,
    wave: 0,
    toSpawn: 0,
    spawnTimer: 0,
    interval: WAVE.spawnInterval,
    betweenTimer: 0,
  };
}

/** Begin wave n: count the drones and set the spawn pace. */
export function startWave(waves, n) {
  waves.wave = n;
  waves.toSpawn = WAVE.baseCount + (n - 1) * WAVE.perWave;
  waves.interval = Math.max(
    WAVE.minInterval,
    WAVE.spawnInterval * Math.pow(WAVE.intervalScale, n - 1),
  );
  waves.spawnTimer = 0.6;
  waves.betweenTimer = 0;
}

/** Pick a kind for this wave: new kinds join as the waves climb. */
function pickKind(waves) {
  const row = MIX[Math.min(waves.wave - 1, MIX.length - 1)];
  return row[Math.floor(waves.rng() * row.length) % row.length];
}

/**
 * Spawn due drones into the list. Returns 'cleared' once the wave's
 * drones are all spawned and gone, 'spawning' while it still fields them.
 */
export function updateWaves(waves, drones, dt, onSpawn) {
  if (waves.betweenTimer > 0) {
    waves.betweenTimer -= dt;
    return 'between';
  }
  if (waves.toSpawn > 0) {
    waves.spawnTimer -= dt;
    if (waves.spawnTimer <= 0) {
      waves.spawnTimer = waves.interval;
      waves.toSpawn--;
      onSpawn(spawnDrone(pickKind(waves), waves.rng, waves.wave));
    }
    return 'spawning';
  }
  return drones.length === 0 ? 'cleared' : 'fighting';
}

/** Pause before the next wave, with a banner for the player to read. */
export function restBetweenWaves(waves, seconds) {
  waves.betweenTimer = seconds;
}
