// Sons et musique générés par Web Audio : aucun fichier.
let ctx = null, master = null, musicNodes = null;
let soundOn = true, sfxVolume = 0.7, musicVolume = 0.5;

function ensure() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = sfxVolume;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Une note : type d'onde, fréquence de départ et d'arrivée, durée, volume
function tone(type, f0, f1, dur, vol = 0.2, delay = 0) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol, freq) {
  const t = ctx.currentTime;
  const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

const SOUNDS = {
  tap: () => tone('triangle', 420 + Math.random() * 80, 180, 0.06, 0.12),
  buy: () => { tone('sine', 880, 880, 0.12, 0.12); tone('sine', 1320, 1320, 0.18, 0.1, 0.06); },
  layer: () => noise(1.2, 0.25, 600),
  meteor: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone('sine', f, f, 0.5, 0.1, i * 0.09)),
  jump: () => { tone('sawtooth', 60, 400, 1.8, 0.15); noise(2, 0.2, 300); },
  comet: () => tone('sine', 1200, 1800, 0.15, 0.08),
  achievement: () => [784, 988, 1175].forEach((f, i) => tone('triangle', f, f, 0.3, 0.1, i * 0.1)),
  error: () => tone('square', 160, 120, 0.12, 0.06),
};

export function setSound(on) { soundOn = on; }
// Volumes de 0 à 1 : effets et musique réglés séparément
export function setVolumes(sfx, music) {
  sfxVolume = sfx; musicVolume = music;
  if (master) master.gain.value = sfxVolume;
  if (musicNodes) musicNodes.gain.gain.setTargetAtTime(MUSIC_MAX * musicVolume, ctx.currentTime, 0.3);
}
export function unlockAudio() { ensure(); }

export function sfx(name) {
  if (!soundOn || !ensure() || !SOUNDS[name]) return;
  try { SOUNDS[name](); } catch { /* le son n'est jamais bloquant */ }
}

// Nappe musicale douce : accords lents, filtrés
const MUSIC_MAX = 0.12;
const CHORDS = [[220, 277.2, 329.6], [196, 246.9, 293.7], [174.6, 220, 261.6], [196, 246.9, 329.6]];
export function setMusic(on) {
  if (!on) {
    if (musicNodes) { clearInterval(musicNodes.timer); musicNodes.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.5); musicNodes.oscs.forEach(o => o.stop(ctx.currentTime + 2)); musicNodes = null; }
    return;
  }
  if (musicNodes || !ensure()) return;
  const gain = ctx.createGain(), filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 700;
  gain.gain.value = 0; gain.gain.setTargetAtTime(MUSIC_MAX * musicVolume, ctx.currentTime, 2);
  filter.connect(gain).connect(ctx.destination);
  const oscs = CHORDS[0].flatMap(f => [0, 4].map(det => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = det; o.connect(filter); o.start(); return o;
  }));
  let k = 0;
  const timer = setInterval(() => {
    k = (k + 1) % CHORDS.length;
    oscs.forEach((o, i) => o.frequency.setTargetAtTime(CHORDS[k][Math.floor(i / 2)], ctx.currentTime, 1.5));
  }, 8000);
  musicNodes = { gain, oscs, timer };
}
