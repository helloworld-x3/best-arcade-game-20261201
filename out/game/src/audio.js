// Procedural Web Audio: every blip and thud is synthesised, no audio
// files, no network. The pickup pitch climbs with the chain, so a long
// chain sounds like a ladder being climbed.
export function createSound() {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || !ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (!ensure() || !ctx) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  // A slow two-note bass pulse under play, quiet enough to sit behind the
  // effects; it starts on the first unlock so browsers never autoplay.
  const BASS = [55, 55, 65.41, 49];
  function startMusic() {
    if (musicTimer || !ensure()) return;
    musicTimer = window.setInterval(() => {
      if (!ctx || ctx.state !== 'running') return;
      tone(BASS[musicStep % BASS.length], 0.5, 'triangle', 0.055);
      musicStep += 1;
    }, 420);
  }

  return {
    unlock() {
      if (ensure() && ctx && ctx.state === 'suspended') void ctx.resume();
      startMusic();
    },
    pickup(chain) {
      const base = 440 * Math.pow(2, Math.min(chain, 24) / 12);
      tone(base, 0.12, 'sine', 0.22);
      tone(base * 1.5, 0.1, 'sine', 0.12);
    },
    wrong() {
      tone(220, 0.14, 'square', 0.1, 140);
    },
    hot() {
      tone(660, 0.1, 'sine', 0.2);
      tone(990, 0.16, 'sine', 0.18);
    },
    dash() {
      noise(0.16, 0.16, 2400);
    },
    hurt() {
      tone(160, 0.3, 'sawtooth', 0.22, 55);
      noise(0.22, 0.18, 700);
    },
    ram() {
      tone(330, 0.12, 'square', 0.16, 880);
      noise(0.1, 0.12, 1800);
    },
    surge() {
      [523, 659, 784, 1047].forEach((f, i) => {
        window.setTimeout(() => tone(f, 0.18, 'sine', 0.18), i * 70);
      });
    },
    waveClear() {
      [392, 523, 659, 784].forEach((f, i) => {
        window.setTimeout(() => tone(f, 0.22, 'triangle', 0.16), i * 90);
      });
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => {
        window.setTimeout(() => tone(f, 0.4, 'triangle', 0.16), i * 160);
      });
    },
    start() {
      tone(262, 0.12, 'triangle', 0.16);
      window.setTimeout(() => tone(392, 0.12, 'triangle', 0.16), 90);
      window.setTimeout(() => tone(523, 0.2, 'triangle', 0.16), 180);
    },
  };
}
