// A small seeded generator, so a screenshot seed replays the same sky.
// The game itself seeds from the clock; ?seed=N pins it for screenshots.

export function makeRandom(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Roll a number in [min, max) from a generator. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one item from an array with a generator. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length) % items.length];
}
