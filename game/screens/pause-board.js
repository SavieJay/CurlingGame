// Kettle's on: the game waits, and the reading of the line can be changed.

import { chips, READS } from './friendly-board.js';

export function pauseBoard({ notebook }) {
  return `<section class="board small"><h2>Kettle's on</h2>
    <div class="choice"><span>Your skip shows</span>${chips('readNow', READS, notebook.read)}</div>
    <nav class="menu"><button class="big" data-do="resume">Back to the ice</button><button data-do="help:pause">How to play</button><button data-do="restart">Start this one again</button><button data-do="leave">Leave the sheet</button></nav>
  </section>`;
}
