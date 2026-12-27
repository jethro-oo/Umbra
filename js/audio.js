'use strict';
// Water and portal effects are decoded in memory, including when the game is opened offline.
let context, master, ambience;
const clips = {};
function enableSound() {
  if (!settings.sound) return;
  try {
    if (!context) {
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = settings.volume / 100;
      const compressor = context.createDynamicsCompressor();
      master.connect(compressor);
      compressor.connect(context.destination);
      for (const [key, base64] of Object.entries(islandSounds)) {
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        context
          .decodeAudioData(bytes.buffer)
          .then((buffer) => {
            clips[key] = buffer;
            if (key === 'tide') ambience = playSample('tide', 0.32, true);
          })
          .catch(() => {});
      }
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  } catch {
    /* Browsers can disable audio output. The game remains playable. */
  }
}
function audioLevel() {
  if (!master) return;
  master.gain.setTargetAtTime(
    settings.sound && !document.hidden ? settings.volume / 100 : 0,
    context.currentTime,
    0.026
  );
}
function playSample(name, level, loop = false) {
  if (!clips[name] || !master) return;
  const source = context.createBufferSource(),
    gain = context.createGain();
  source.buffer = clips[name];
  source.loop = loop;
  gain.gain.value = level;
  source.connect(gain);
  gain.connect(master);
  source.start();
  return source;
}
function chirp(f1, f2, length, amplitude, delay = 0, wave = 'sine') {
  const start = context.currentTime + delay,
    osc = context.createOscillator(),
    gain = context.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(f1, start);
  osc.frequency.exponentialRampToValueAtTime(f2, start + length * 0.8);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(amplitude, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(start + length + 0.01);
}
function brush(seconds, f1, f2, level) {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate),
    s = buffer.getChannelData(0);
  for (let i = 0; i < length; i++)
    s[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / length) ** 2;
  const source = context.createBufferSource(),
    filter = context.createBiquadFilter(),
    gain = context.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.Q.value = 1.3;
  filter.frequency.setValueAtTime(f1, context.currentTime);
  filter.frequency.exponentialRampToValueAtTime(f2, context.currentTime + seconds);
  gain.gain.value = level;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start();
}
function soundFX(name) {
  if (!settings.sound || !context) return;
  switch (name) {
    case 'finish':
      playSample('portal', 0.55);
      chirp(640, 635, 1, 0.046);
      break;
    case 'fall':
      playSample('splash', 0.65);
      brush(0.25, 1250, 300, 0.14);
      break;
    case 'jump':
      brush(0.17, 500, 2350, 0.1);
      chirp(286, 730, 0.21, 0.092);
      chirp(499, 924, 0.16, 0.018, 0.013);
      break;
    case 'land':
      brush(0.082, 940, 225, 0.15);
      chirp(186, 57, 0.14, 0.106, 0, 'triangle');
      break;
    case 'lightStep':
      // A short glassy tap distinguishes light from a stone landing.
      chirp(675, 385, 0.095, 0.023);
      chirp(1530, 1430, 0.12, 0.009);
      brush(0.048, 2350, 1460, 0.026);
      break;
    case 'openRing':
      brush(0.45, 450, 3200, 0.095);
      chirp(246, 960, 0.44, 0.038);
      break;
    case 'foot':
      chirp(153 + Math.random() * 46, 70, 0.062, 0.042, 0, 'triangle');
      brush(0.048, 800, 530, 0.06);
      break;
    case 'click':
      chirp(455, 758, 0.096, 0.076);
      chirp(912, 1221, 0.08, 0.024, 0.028);
      break;
    case 'star': {
      const base = 770 + earned() * 131;
      for (const [factor, level, time] of [
        [1, 0.071, 0.63],
        [2.03, 0.039, 0.35],
        [2.61, 0.022, 0.23],
        [4.09, 0.011, 0.17],
      ]) {
        chirp(base * factor, base * factor * 0.995, time, level);
      }
      break;
    }
    case 'turn':
      brush(0.26, 290, 1380, 0.13);
      chirp(370, 696, 0.45, 0.02, 0.028);
      break;
    case 'spawn':
      brush(0.21, 660, 1120, 0.092);
      chirp(259, 520, 0.26, 0.045);
      break;
  }
}
document.addEventListener('visibilitychange', audioLevel);
