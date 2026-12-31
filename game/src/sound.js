// Every sound is made here from noise and sine waves: the stone's rumble, granite on granite, brooms, the crowd,
// wind over the loch, and a slow plucked tune by the fire.

const TUNE = [0, 7, 12, 9, 7, 4, 2, 4, 7, 9, 12, 14, 16, 14, 12, 9, 7, 9, 4, 2, 0, -5, 0, 2, 4, 2, 0, -3, 0, 4, 7, 4];
const BASS = [0, 0, -3, -3, -7, -7, -5, -5];

export class RinkSound {
  constructor(notebook) {
    this.enabled = notebook.sound;
    this.musicOn = notebook.music;
    this.beat = 0;
  }

  /** Browsers only let sound start from a click or a key. */
  wake() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return;
    const c = (this.context = new Context());
    this.out = c.createGain();
    this.out.gain.value = this.enabled ? 0.8 : 0;
    const limiter = c.createDynamicsCompressor();
    this.out.connect(limiter).connect(c.destination);
    this.tuneBus = c.createGain();
    this.tuneBus.gain.value = this.musicOn ? 0.22 : 0;
    this.tuneBus.connect(this.out);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = this.noise.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < data.length; i++) {
      brown = brown * 0.96 + (Math.random() * 2 - 1) * 0.28;
      data[i] = brown * 0.5 + (Math.random() * 2 - 1) * 0.5;
    }
    this.rumble = this.loop('lowpass', 170, 1.1);
    this.hiss = this.loop('bandpass', 1500, 0.7);
    this.wind = this.loop('bandpass', 380, 0.6);
    this.wind.gain.gain.value = 0.022;
    this.crowd = this.loop('bandpass', 620, 1.4);
    this.crowd.gain.gain.value = 0.006;
    this.nextNote = c.currentTime + 0.6;
  }

  loop(type, frequency, q) {
    const c = this.context;
    const source = c.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = c.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.out);
    source.start(0, Math.random() * 2);
    return { filter, gain };
  }

  setSound(on) {
    this.enabled = on;
    if (this.out) this.out.gain.setTargetAtTime(on ? 0.8 : 0, this.context.currentTime, 0.05);
  }

  setMusic(on) {
    this.musicOn = on;
    if (this.tuneBus) this.tuneBus.gain.setTargetAtTime(on ? 0.22 : 0, this.context.currentTime, 0.2);
  }

  /** Called every frame with the fastest stone on the sheet and how hard the brooms are working. */
  hearSheet(speed, brushing) {
    if (!this.context) return;
    const now = this.context.currentTime;
    this.rumble.gain.gain.setTargetAtTime(Math.min(0.55, speed * 0.22), now, 0.07);
    this.rumble.filter.frequency.setTargetAtTime(110 + speed * 75, now, 0.07);
    this.hiss.gain.gain.setTargetAtTime(brushing.effort > 0 ? 0.1 * brushing.effort * (0.35 + 0.65 * Math.abs(brushing.pull)) : 0, now, 0.012);
    this.playTune();
  }

  /** Granite rings on a few inharmonic partials, with a thump under a hard hit. */
  clack(force) {
    const loud = Math.min(1, 0.18 + force * 0.42);
    for (const [ratio, level, ring] of [[1, 0.5, 0.1], [1.58, 0.34, 0.075], [2.41, 0.22, 0.05], [3.7, 0.12, 0.03]]) {
      this.tone(760 * ratio * (0.97 + Math.random() * 0.06), level * loud, ring, 'sine', 0.001);
    }
    this.tone(120, 0.5 * loud, 0.13, 'sine', 0.002);
    this.burst(2600, 0.25 * loud, 0.03);
  }

  release() {
    this.burst(900, 0.12, 0.22);
  }

  tick(high) {
    this.tone(high ? 880 : 620, 0.05, 0.05, 'triangle', 0.002);
  }

  plate() {
    this.tone(1240, 0.12, 0.22, 'triangle', 0.001);
    this.tone(1870, 0.06, 0.16, 'sine', 0.001);
  }

  cheer(amount) {
    if (!this.context) return;
    const now = this.context.currentTime;
    const g = this.crowd.gain.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(0.05 + amount * 0.24, now, 0.09);
    g.setTargetAtTime(0.006, now + 0.5 + amount * 1.1, 0.7);
    this.crowd.filter.frequency.setTargetAtTime(620 + amount * 500, now, 0.1);
    this.crowd.filter.frequency.setTargetAtTime(620, now + 1.2, 0.8);
    for (let i = 0; i < amount * 22; i++) this.burst(1500 + Math.random() * 900, 0.05 * amount, 0.02, Math.random() * 1.5);
  }

  groan() {
    this.tone(196, 0.09, 0.7, 'sawtooth', 0.1, 0.72);
    this.tone(233, 0.07, 0.7, 'sawtooth', 0.12, 0.72);
  }

  tone(frequency, level, ring, type, attack, bend = 1) {
    if (!this.context) return;
    const c = this.context;
    const now = c.currentTime;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(frequency, now);
    if (bend !== 1) o.frequency.exponentialRampToValueAtTime(frequency * bend, now + ring);
    const g = c.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(level, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + attack + ring * 2);
    o.connect(g).connect(this.out);
    o.start(now);
    o.stop(now + attack + ring * 2 + 0.05);
  }

  burst(frequency, level, length, delay = 0) {
    if (!this.context) return;
    const c = this.context;
    const at = c.currentTime + delay;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = frequency;
    const g = c.createGain();
    g.gain.setValueAtTime(level, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length * 2);
    s.connect(f).connect(g).connect(this.out);
    s.start(at, Math.random());
    s.stop(at + length * 2 + 0.02);
  }

  playTune() {
    const c = this.context;
    if (c.currentTime + 0.25 < this.nextNote) return;
    const at = Math.max(this.nextNote, c.currentTime + 0.02);
    const root = 220;
    if (this.beat % 4 === 0) this.pluck(root / 2 * 2 ** (BASS[(this.beat / 4) % BASS.length] / 12), at, 0.5, 2.6);
    if (this.beat % 8 !== 7 && (this.beat * 7) % 5 !== 3) this.pluck(root * 2 ** (TUNE[this.beat % TUNE.length] / 12), at + (this.beat % 2) * 0.05, 0.34, 1.7);
    this.beat += 1;
    this.nextNote = at + 0.42;
  }

  pluck(frequency, at, level, ring) {
    const c = this.context;
    for (const [ratio, share] of [[1, 1], [2, 0.42], [3, 0.2], [4.02, 0.08]]) {
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = frequency * ratio;
      const g = c.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(level * share, at + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, at + ring / ratio);
      o.connect(g).connect(this.tuneBus);
      o.start(at);
      o.stop(at + ring / ratio + 0.05);
    }
  }
}
