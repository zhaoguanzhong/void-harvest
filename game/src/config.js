// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 420,
  fireInterval: 0.12,
  bulletSpeed: 920,
  dashSpeed: 950,
  dashTime: 0.16,
  dashCooldown: 1.1,
  invulnerable: 2.0,
  maxLives: 5,
};

export const LIVES = 3;

/** Wave shape: how many drones a wave fields, and how fast they get. */
export const WAVE = {
  baseCount: 9,
  perWave: 4,
  spawnInterval: 0.85,
  intervalScale: 0.93,
  minInterval: 0.28,
  speedPerWave: 14,
  maxWave: 12,
};

/** Points: a kill pays its base times the combo multiplier. */
export const SCORE = {
  drifter: 50,
  spinner: 80,
  hunter: 120,
  splitter: 60,
  mini: 30,
  shard: 25,
  comboStep: 0.1,
  comboCap: 5,
  extraLifeAt: 2000,
};

export const PALETTE = {
  backdropTop: '#070a1e',
  backdropBottom: '#03040a',
  nebulaViolet: '#5b2d8e',
  nebulaTeal: '#0e5a6d',
  nebulaRose: '#8e2d5b',
  player: '#37e6ff',
  playerCore: '#e8fbff',
  bullet: '#8ef4ff',
  shard: '#ffd94d',
  shardCore: '#fff6c8',
  drifter: '#ff4fd8',
  spinner: '#ff9a3d',
  hunter: '#ff4d5e',
  splitter: '#ffe14d',
  mini: '#fff06a',
  enemyBullet: '#ff7ab8',
  panel: 'rgba(8, 12, 30, 0.72)',
  panelEdge: 'rgba(120, 200, 255, 0.35)',
  text: '#f2f6ff',
  muted: '#9aa7c7',
  danger: '#ff5d6c',
  gold: '#ffd94d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'void-harvest.best';
