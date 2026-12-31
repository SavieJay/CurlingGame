// What the rink sounds like, for the director to call on. Silent until the player's first click or key wakes it.

import { SoundDesk } from './sound-desk.js';
import { GraniteAndBrooms } from './granite-and-brooms.js';
import { CrowdOnTheBank } from './crowd-on-the-bank.js';
import { FiresideTune } from './fireside-tune.js';

const LOUD = 0.8;

export class RinkSound {
  constructor(notebook) {
    this.enabled = notebook.sound;
    this.musicOn = notebook.music;
  }

  /** Browsers only let sound start from a click or a key. */
  wake() {
    if (this.desk) {
      if (this.desk.context.state === 'suspended') this.desk.context.resume();
      return;
    }
    if (!(window.AudioContext ?? window.webkitAudioContext)) return;
    this.desk = new SoundDesk(this.enabled ? LOUD : 0);
    this.ice = new GraniteAndBrooms(this.desk);
    this.bank = new CrowdOnTheBank(this.desk);
    this.tune = new FiresideTune(this.desk, this.musicOn);
  }

  setSound(on) {
    this.enabled = on;
    this.desk?.out.gain.setTargetAtTime(on ? LOUD : 0, this.desk.now, 0.05);
  }

  setMusic(on) {
    this.musicOn = on;
    this.tune?.turn(on);
  }

  hearSheet(speed, brushing) {
    this.ice?.hear(speed, brushing);
    this.tune?.play();
  }

  clack(force) {
    this.ice?.clack(force);
  }

  cheer(amount) {
    this.bank?.cheer(amount);
  }

  groan() {
    this.bank?.groan();
  }

  release() {
    this.desk?.burst(900, 0.12, 0.22);
  }

  tick(high) {
    this.desk?.tone(high ? 880 : 620, 0.05, 0.05, { type: 'triangle' });
  }

  /** A tin plate hung on the scoreboard. */
  plate() {
    this.desk?.tone(1240, 0.12, 0.22, { type: 'triangle', attack: 0.001 });
    this.desk?.tone(1870, 0.06, 0.16, { attack: 0.001 });
  }

  /** An ember caught, or spent. */
  ember() {
    this.desk?.burst(420, 0.2, 0.3);
    this.desk?.tone(523, 0.07, 0.35, { type: 'triangle', attack: 0.03, bend: 1.5 });
  }
}
