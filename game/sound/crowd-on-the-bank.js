// The crowd along the bank and the wind behind them: a murmur that swells for a good stone.

export class CrowdOnTheBank {
  constructor(desk) {
    this.desk = desk;
    this.murmur = desk.loop('bandpass', 620, 1.4, 0.006);
    this.wind = desk.loop('bandpass', 380, 0.6, 0.022);
  }

  cheer(amount) {
    const now = this.desk.now;
    const g = this.murmur.gain.gain;
    const f = this.murmur.filter.frequency;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(0.05 + amount * 0.24, now, 0.09);
    g.setTargetAtTime(0.006, now + 0.5 + amount * 1.1, 0.7);
    f.setTargetAtTime(620 + amount * 500, now, 0.1);
    f.setTargetAtTime(620, now + 1.2, 0.8);
    for (let i = 0; i < amount * 22; i++) this.desk.burst(1500 + Math.random() * 900, 0.05 * amount, 0.02, Math.random() * 1.5);
  }

  groan() {
    this.desk.tone(196, 0.09, 0.7, { type: 'sawtooth', attack: 0.1, bend: 0.72 });
    this.desk.tone(233, 0.07, 0.7, { type: 'sawtooth', attack: 0.12, bend: 0.72 });
  }
}
