// The brazier by the hack. Kept plans fill it with embers, and an ember can be spent before a stone is thrown.

export const EMBER_TOOLS = [
  { id: 'hotBrooms', name: 'Hot brooms', does: 'Sweeping bites half as hard again and costs no wind' },
  { id: 'steadyHand', name: 'Steady hand', does: 'The clean release opens twice as wide' },
  { id: 'viceWord', name: 'Ask the vice', does: 'Your vice sets broom, weight and turn' },
];

export const MOST_EMBERS = 4;

export class Brazier {
  constructor(embers = 1) {
    this.embers = embers;
    this.burning = new Set();
  }

  add(count) {
    const before = this.embers;
    this.embers = Math.min(MOST_EMBERS, this.embers + count);
    return this.embers - before;
  }

  /** One ember buys one tool for the stone in hand. */
  spend(tool) {
    if (this.embers < 1 || this.burning.has(tool)) return false;
    this.embers -= 1;
    this.burning.add(tool);
    return true;
  }

  has(tool) {
    return this.burning.has(tool);
  }

  coolDown() {
    this.burning.clear();
  }
}

/** A rival warms their hands for the stones that decide an end, and hoards for them until then. */
export function rivalWarmsUp(brazier, stonesLeft) {
  if (stonesLeft <= 1) brazier.spend('steadyHand');
  if (stonesLeft <= 2 && brazier.embers > 1) brazier.spend('hotBrooms');
}
