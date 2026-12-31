// How to play, in six short notes.

const NOTES = [
  ['1. Settle a plan', 'Before each end, pick what you want from it. With the hammer: take two, or blank it and keep the hammer. Without: steal, or force them to one. A plan you keep earns embers.', '<kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd>'],
  ['2. Broom, weight, handle', 'Point the broom: the stone starts at it, then curls away as it slows. Draw weights stop on the brass line, hits run through. In-turn curls down the screen, out-turn up.', '<kbd>Mouse</kbd> or <kbd>W</kbd> <kbd>S</kbd>, <kbd>Wheel</kbd> or <kbd>A</kbd> <kbd>D</kbd>, <kbd>Right-click</kbd> or <kbd>X</kbd>'],
  ['3. Slide and let go', 'Hold to push out of the hack and let go between the lamps. Early comes up light, late runs heavy. A curler throwing to their knack gets a wider gate.', '<kbd>Hold</kbd> mouse or <kbd>Space</kbd>'],
  ['4. Sweep', 'Scrub across the stone to carry it further and straighter, or brush its top or low edge to bend the line that way. Each sweeper has their own wind.', '<kbd>Scrub</kbd> or <kbd>Space</kbd> with <kbd>W</kbd> <kbd>S</kbd>'],
  ['5. Spend an ember', 'One ember before a throw buys hot brooms, a steady hand, or the vice’s own reading of the shot. Rivals keep embers too, and save them for last stones.', '<kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> while aiming'],
  ['6. Count the end', 'The side nearest the pin counts every stone closer than the other side’s best, and gives up the hammer. A blank end keeps it. Worn blue ice runs further and curls less, for them as well as you.', ''],
];

export function howToPlayBoard({ from }) {
  return `<section class="board help"><h2>How to play</h2>
    <div class="steps">${NOTES.map(([title, words, keys]) => `<div><h3>${title}</h3><p>${words}</p>${keys ? `<p>${keys}</p>` : ''}</div>`).join('')}</div>
    <footer><button class="big" data-do="${from === 'pause' ? 'pauseAgain' : 'title'}">Right you are</button></footer>
  </section>`;
}
