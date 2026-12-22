// ─────────────────────────────────────────────────────────────
//  Web Audio synth: engines, SFX and an original synthwave score.
//  iOS needs the context created/resumed inside a user gesture,
//  so call Audio.unlock() from a tap handler.
// ─────────────────────────────────────────────────────────────

import { onAudioGesture, playThroughSilentSwitch, setSoundWanted } from './silentSwitch.js';

let ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
let settings = { sound: true, music: true };

function init() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
  musicBus = ctx.createGain(); musicBus.gain.value = settings.music ? 0.32 : 0; musicBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = settings.sound ? 0.9 : 0; sfxBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

function noise(dest) {
  const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.connect(dest); return n;
}

// ── one-shot blips ──
function tone({ f = 440, f2 = null, type = 'square', dur = 0.1, vol = 0.2, delay = 0, bus }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.02);
}
function burst({ dur = 0.2, vol = 0.3, freq = 2000, q = 1, type = 'bandpass', delay = 0, bus }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const n = ctx.createBufferSource(); n.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  n.connect(f); f.connect(g); g.connect(bus || sfxBus); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.02);
}

export const Sfx = {
  click: () => tone({ f: 880, f2: 1320, dur: 0.06, vol: 0.12 }),
  back: () => tone({ f: 660, f2: 330, dur: 0.08, vol: 0.12 }),
  buy: () => { tone({ f: 523, dur: 0.08, vol: 0.15 }); tone({ f: 784, dur: 0.08, vol: 0.15, delay: 0.08 }); tone({ f: 1046, dur: 0.16, vol: 0.15, delay: 0.16 }); },
  error: () => { tone({ f: 180, type: 'sawtooth', dur: 0.15, vol: 0.15 }); tone({ f: 140, type: 'sawtooth', dur: 0.2, vol: 0.15, delay: 0.12 }); },
  amber: () => tone({ f: 620, dur: 0.18, vol: 0.18 }),
  green: () => tone({ f: 1240, dur: 0.45, vol: 0.2 }),
  shift: () => { burst({ dur: 0.06, vol: 0.25, freq: 3500, q: 3 }); tone({ f: 90, f2: 60, type: 'triangle', dur: 0.08, vol: 0.3 }); },
  nos: () => burst({ dur: 0.9, vol: 0.35, freq: 5000, type: 'highpass' }),
  blow: (big) => { burst({ dur: big ? 0.9 : 0.4, vol: big ? 0.7 : 0.4, freq: big ? 400 : 1200, q: 0.6, type: 'lowpass' }); tone({ f: big ? 70 : 140, f2: 30, type: 'square', dur: 0.35, vol: 0.3 }); if (big) burst({ dur: 1.5, vol: 0.18, freq: 6000, type: 'highpass', delay: 0.3 }); },
  crash: () => { burst({ dur: 1.2, vol: 0.6, freq: 600, q: 0.5, type: 'lowpass' }); burst({ dur: 0.5, vol: 0.4, freq: 3000, q: 1 }); tone({ f: 80, f2: 30, type: 'sawtooth', dur: 0.6, vol: 0.35 }); [0.15, 0.3, 0.5].forEach((d) => burst({ dur: 0.12, vol: 0.25, freq: 5000, q: 2, delay: d })); },
  warp: () => { tone({ f: 110, f2: 1760, type: 'sawtooth', dur: 0.7, vol: 0.14 }); tone({ f: 220, f2: 3520, type: 'square', dur: 0.6, vol: 0.06, delay: 0.05 }); burst({ dur: 0.8, vol: 0.2, freq: 3000, q: 2 }); },
  win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone({ f, dur: 0.14, vol: 0.16, delay: i * 0.11 })),
  lose: () => [392, 370, 349, 330].forEach((f, i) => tone({ f, type: 'triangle', dur: 0.3, vol: 0.2, delay: i * 0.22 })),
  siren: () => { for (let i = 0; i < 4; i++) { tone({ f: 700, f2: 1100, type: 'sawtooth', dur: 0.35, vol: 0.09, delay: i * 0.7 }); tone({ f: 1100, f2: 700, type: 'sawtooth', dur: 0.35, vol: 0.09, delay: i * 0.7 + 0.35 }); } },
  cash: () => { tone({ f: 1568, dur: 0.05, vol: 0.12 }); tone({ f: 2093, dur: 0.18, vol: 0.12, delay: 0.05 }); },
};

// ── Engine voice: two detuned saws + square sub through a lowpass ──
export class EngineVoice {
  constructor({ cyl = 8, rotary = false, loud = false, pan = 0, vol = 0.5 } = {}) {
    this.ok = !!ctx;
    if (!this.ok) return;
    this.cyl = cyl; this.rotary = rotary;
    this.out = ctx.createGain(); this.out.gain.value = 0;
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) { p.pan.value = pan; this.out.connect(p); p.connect(sfxBus); } else this.out.connect(sfxBus);
    this.vol = vol * (loud ? 1.25 : 1);
    this.filt = ctx.createBiquadFilter(); this.filt.type = 'lowpass'; this.filt.Q.value = 4;
    this.filt.connect(this.out);
    this.o1 = ctx.createOscillator(); this.o1.type = 'sawtooth';
    this.o2 = ctx.createOscillator(); this.o2.type = 'sawtooth'; this.o2.detune.value = 14;
    this.o3 = ctx.createOscillator(); this.o3.type = 'square';
    const g3 = ctx.createGain(); g3.gain.value = 0.5;
    this.o1.connect(this.filt); this.o2.connect(this.filt); this.o3.connect(g3); g3.connect(this.filt);
    // lumpy idle: amplitude wobble
    this.lfo = ctx.createOscillator(); this.lfo.type = 'square'; this.lfoG = ctx.createGain(); this.lfoG.gain.value = 0;
    this.lfo.connect(this.lfoG); this.lfoG.connect(this.out.gain);
    // tyre screech
    this.sq = ctx.createGain(); this.sq.gain.value = 0;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 6;
    this.sqN = noise(bp); bp.connect(this.sq); this.sq.connect(sfxBus);
    // nitrous hiss
    this.ns = ctx.createGain(); this.ns.gain.value = 0;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4000;
    this.nsN = noise(hp); hp.connect(this.ns); this.ns.connect(sfxBus);
    // turbo whistle
    this.tw = ctx.createOscillator(); this.tw.type = 'sine'; this.twG = ctx.createGain(); this.twG.gain.value = 0;
    this.tw.connect(this.twG); this.twG.connect(sfxBus);
    [this.o1, this.o2, this.o3, this.lfo, this.sqN, this.nsN, this.tw].forEach((o) => o.start());
  }
  update({ rpm, load = 1, spin = false, nos = false, limiter = false, boost = 0 }) {
    if (!this.ok) return;
    const t = ctx.currentTime, k = 0.03;
    const fire = (rpm / 60) * (this.rotary ? 3 : this.cyl / 2) * 0.5;
    const f = Math.max(20, fire);
    this.o1.frequency.setTargetAtTime(f, t, k);
    this.o2.frequency.setTargetAtTime(f * 1.005, t, k);
    this.o3.frequency.setTargetAtTime(f / 2, t, k);
    this.filt.frequency.setTargetAtTime(300 + rpm * 0.35 + load * 900, t, k);
    const v = this.vol * (0.35 + 0.65 * load) * (limiter && Math.random() < 0.5 ? 0.25 : 1);
    this.out.gain.setTargetAtTime(v, t, k);
    this.lfo.frequency.setTargetAtTime(rpm < 1400 ? 7 : 0.01, t, 0.1);
    this.lfoG.gain.setTargetAtTime(rpm < 1400 ? v * 0.35 : 0, t, 0.1);
    this.sq.gain.setTargetAtTime(spin ? 0.22 : 0, t, 0.04);
    this.ns.gain.setTargetAtTime(nos ? 0.18 : 0, t, 0.05);
    this.tw.frequency.setTargetAtTime(2000 + rpm * 0.6, t, 0.05);
    this.twG.gain.setTargetAtTime(boost * 0.03, t, 0.08);
  }
  stop() {
    if (!this.ok) return;
    const t = ctx.currentTime;
    this.out.gain.setTargetAtTime(0, t, 0.05);
    this.sq.gain.setTargetAtTime(0, t, 0.05);
    this.ns.gain.setTargetAtTime(0, t, 0.05);
    this.twG.gain.setTargetAtTime(0, t, 0.05);
    setTimeout(() => { try { [this.o1, this.o2, this.o3, this.lfo, this.sqN, this.nsN, this.tw].forEach((o) => o.stop()); } catch (e) { /* already stopped */ } }, 300);
    this.ok = false;
  }
}

// ── Music: an original synthwave loop in A minor ──
// Each song: chords (root midi notes) per bar, bass pattern, arp pattern, lead.
const SONGS = {
  title: {
    bpm: 108,
    chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], // Am F C G
    lead: [76, 0, 74, 72, 0, 72, 74, 0, 72, 0, 69, 0, 67, 69, 0, 0,
           77, 0, 76, 74, 0, 72, 74, 0, 76, 0, 79, 0, 76, 0, 74, 0],
  },
  diner: {
    bpm: 118,
    chords: [[52, 55, 59], [48, 52, 55], [50, 53, 57], [47, 50, 55]], // Em C Dm Bdim-ish
    lead: [0, 71, 0, 72, 74, 0, 72, 71, 0, 69, 0, 67, 69, 0, 0, 0,
           0, 71, 0, 74, 76, 0, 74, 72, 71, 0, 69, 0, 71, 0, 0, 0],
  },
  race: {
    bpm: 140,
    chords: [[45, 48, 52], [45, 48, 52], [41, 45, 48], [43, 47, 50]],
    lead: [],
  },
};
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

let seq = null;
export const Music = {
  play(name) {
    if (!ctx) return;
    if (seq && seq.name === name) return;
    this.stop();
    const song = SONGS[name]; if (!song) return;
    const step16 = 60 / song.bpm / 4;
    seq = { name, step: 0, next: ctx.currentTime + 0.1, timer: null };
    const tick = () => {
      if (!seq) return;
      while (seq.next < ctx.currentTime + 0.15) {
        schedule(song, seq.step, seq.next, step16);
        seq.next += step16; seq.step++;
      }
      seq.timer = setTimeout(tick, 40);
    };
    tick();
  },
  stop() { if (seq) { clearTimeout(seq.timer); seq = null; } },
};

function schedule(song, s, t, st) {
  const bar = Math.floor(s / 16) % song.chords.length;
  const i = s % 16;
  const ch = song.chords[bar];
  const bus = musicBus;
  // kick on 1 & 3, snare on 2 & 4, hats on off-beats
  if (i % 8 === 0) kick(t);
  if (i % 8 === 4) burst({ dur: 0.18, vol: 0.35, freq: 1800, q: 0.7, delay: t - ctx.currentTime, bus });
  if (i % 2 === 1) burst({ dur: 0.04, vol: 0.12, freq: 8000, type: 'highpass', delay: t - ctx.currentTime, bus });
  // octave bass, 8ths
  if (i % 2 === 0) note(mtof(ch[0] - 12 + (i % 4 === 2 ? 12 : 0)), t, st * 1.8, 'sawtooth', 0.16, 600);
  // arpeggio
  const arp = [0, 1, 2, 1];
  note(mtof(ch[arp[i % 4]] + 12), t, st * 0.9, 'square', 0.05, 2500);
  // pad on bar start
  if (i === 0) ch.forEach((n) => note(mtof(n), t, st * 15, 'triangle', 0.06, 1500));
  // lead
  if (song.lead.length) {
    const ln = song.lead[(s % (song.lead.length * 2)) >> 1];
    if (s % 2 === 0 && ln) note(mtof(ln), t, st * 1.9, 'square', 0.07, 3000, true);
  }
}
function note(f, t, dur, type, vol, cut, vib) {
  const o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
  o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cut;
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 6; lg.gain.value = f * 0.01; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(fl); fl.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + 0.05);
}
function kick(t) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
  g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.22);
}

export const Audio = {
  unlock() {
    playThroughSilentSwitch();
    init();
    if (ctx && ctx.state !== 'running') ctx.resume();
    // iOS: play a silent buffer inside the gesture
    if (ctx) { const b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, 22050); b.connect(ctx.destination); b.start(0); }
  },
  ready: () => !!ctx,
  setSettings(s) {
    settings = { ...settings, ...s };
    setSoundWanted(settings.sound || settings.music);
    if (!ctx) return;
    musicBus.gain.setTargetAtTime(settings.music ? 0.32 : 0, ctx.currentTime, 0.05);
    sfxBus.gain.setTargetAtTime(settings.sound ? 0.9 : 0, ctx.currentTime, 0.05);
  },
};

onAudioGesture(() => Audio.unlock());

// resume after the app returns from background on iOS
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
}
