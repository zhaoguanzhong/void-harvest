// Original sounds, synthesised live with WebAudio: no audio files, no
// network. Each effect is a short oscillator sweep with a gain envelope.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return context;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    return context;
  }

  function tone(freqFrom, freqTo, duration, type, volume, delay = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    shoot() { tone(880, 320, 0.08, 'square', 0.05); },
    explosion() {
      tone(220, 40, 0.28, 'sawtooth', 0.12);
      tone(110, 30, 0.35, 'triangle', 0.10, 0.02);
    },
    hit() { tone(300, 90, 0.18, 'sawtooth', 0.10); },
    shard() { tone(1320, 1980, 0.09, 'sine', 0.07); },
    wave() { tone(440, 880, 0.22, 'triangle', 0.08); tone(660, 1320, 0.22, 'triangle', 0.06, 0.08); },
    gameOver() {
      tone(392, 392, 0.22, 'triangle', 0.09);
      tone(311, 311, 0.22, 'triangle', 0.09, 0.2);
      tone(233, 180, 0.5, 'triangle', 0.09, 0.4);
    },
    dash() { tone(500, 1200, 0.12, 'sine', 0.06); },
  };
}
