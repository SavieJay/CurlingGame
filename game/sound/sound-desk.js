// The mixing desk: one output, a loop of noise, and two ways of making a short sound out of nothing.

export class SoundDesk {
  constructor(loudness) {
    const Context = window.AudioContext ?? window.webkitAudioContext;
    const c = (this.context = new Context());
    this.out = c.createGain();
    this.out.gain.value = loudness;
    this.out.connect(c.createDynamicsCompressor()).connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = this.noise.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < data.length; i++) {
      brown = brown * 0.96 + (Math.random() * 2 - 1) * 0.28;
      data[i] = brown * 0.5 + (Math.random() * 2 - 1) * 0.5;
    }
  }

  get now() {
    return this.context.currentTime;
  }

  /** A steady breath of filtered noise, silent until its gain is raised. */
  loop(type, frequency, q, level = 0) {
    const c = this.context;
    const source = c.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = c.createGain();
    gain.gain.value = level;
    source.connect(filter).connect(gain).connect(this.out);
    source.start(0, Math.random() * 2);
    return { filter, gain };
  }

  tone(frequency, level, ring, { type = 'sine', attack = 0.002, bend = 1 } = {}) {
    const c = this.context;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(frequency, this.now);
    if (bend !== 1) o.frequency.exponentialRampToValueAtTime(frequency * bend, this.now + ring);
    const g = c.createGain();
    g.gain.setValueAtTime(0, this.now);
    g.gain.linearRampToValueAtTime(level, this.now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, this.now + attack + ring * 2);
    o.connect(g).connect(this.out);
    o.start(this.now);
    o.stop(this.now + attack + ring * 2 + 0.05);
  }

  burst(frequency, level, length, delay = 0) {
    const c = this.context;
    const at = this.now + delay;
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
}
