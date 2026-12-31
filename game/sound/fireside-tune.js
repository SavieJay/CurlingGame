// A slow plucked tune by the fire, played a note at a time for as long as the evening lasts.

const TUNE = [0, 7, 12, 9, 7, 4, 2, 4, 7, 9, 12, 14, 16, 14, 12, 9, 7, 9, 4, 2, 0, -5, 0, 2, 4, 2, 0, -3, 0, 4, 7, 4];
const BASS = [0, 0, -3, -3, -7, -7, -5, -5];
const ROOT = 220;
const BEAT = 0.42;
const LOUD = 0.22;

export class FiresideTune {
  constructor(desk, on) {
    this.context = desk.context;
    this.bus = this.context.createGain();
    this.bus.gain.value = on ? LOUD : 0;
    this.bus.connect(desk.out);
    this.beat = 0;
    this.nextNote = this.context.currentTime + 0.6;
  }

  turn(on) {
    this.bus.gain.setTargetAtTime(on ? LOUD : 0, this.context.currentTime, 0.2);
  }

  /** Called every frame; plucks the next note when it is nearly due. */
  play() {
    const now = this.context.currentTime;
    if (now + 0.25 < this.nextNote) return;
    const at = Math.max(this.nextNote, now + 0.02);
    const { beat } = this;
    if (beat % 4 === 0) this.pluck((ROOT / 2) * 2 ** (BASS[(beat / 4) % BASS.length] / 12), at, 0.5, 2.6);
    if (beat % 8 !== 7 && (beat * 7) % 5 !== 3) this.pluck(ROOT * 2 ** (TUNE[beat % TUNE.length] / 12), at + (beat % 2) * 0.05, 0.34, 1.7);
    this.beat += 1;
    this.nextNote = at + BEAT;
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
      o.connect(g).connect(this.bus);
      o.start(at);
      o.stop(at + ring / ratio + 0.05);
    }
  }
}
