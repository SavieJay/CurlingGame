// The stone's rumble on the pebble, the brooms' hiss, and the crack of granite on granite.

export class GraniteAndBrooms {
  constructor(desk) {
    this.desk = desk;
    this.rumble = desk.loop('lowpass', 170, 1.1);
    this.hiss = desk.loop('bandpass', 1500, 0.7);
  }

  /** Every frame: the fastest stone on the sheet and how hard the brooms are working. */
  hear(speed, { effort, pull }) {
    const now = this.desk.now;
    this.rumble.gain.gain.setTargetAtTime(Math.min(0.55, speed * 0.22), now, 0.07);
    this.rumble.filter.frequency.setTargetAtTime(110 + speed * 75, now, 0.07);
    this.hiss.gain.gain.setTargetAtTime(effort > 0 ? 0.1 * effort * (0.35 + 0.65 * Math.abs(pull)) : 0, now, 0.012);
  }

  /** Granite rings on a few inharmonic partials, with a thump under a hard hit. */
  clack(force) {
    const loud = Math.min(1, 0.18 + force * 0.42);
    for (const [ratio, level, ring] of [[1, 0.5, 0.1], [1.58, 0.34, 0.075], [2.41, 0.22, 0.05], [3.7, 0.12, 0.03]]) {
      this.desk.tone(760 * ratio * (0.97 + Math.random() * 0.06), level * loud, ring, { attack: 0.001 });
    }
    this.desk.tone(120, 0.5 * loud, 0.13);
    this.desk.burst(2600, 0.25 * loud, 0.03);
  }
}
