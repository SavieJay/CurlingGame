// Where the broom heads meet the ice, and the strokes they leave in the frost.

const STRIDE = 0.06; // metres of ice between strokes

/** Just ahead of the stone, or ahead and to one side when only an edge is being brushed. */
export function broomHeadAt(stone, side) {
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const across = side * 0.12;
  return { x: stone.x + ux * 0.31 - uy * across, y: stone.y + uy * 0.31 + ux * across };
}

export class BroomStrokes {
  constructor() {
    this.last = null;
    this.slant = 1;
  }

  lift() {
    this.last = null;
  }

  /** Lays strokes for the ice travelled since the last one. */
  lay(stone, crew, frost) {
    if (crew.effort < 0.1) return this.lift();
    const head = broomHeadAt(stone, crew.side);
    this.last ??= head;
    let gone = Math.hypot(head.x - this.last.x, head.y - this.last.y);
    while (gone >= STRIDE) {
      const t = STRIDE / gone;
      this.last = { x: this.last.x + (head.x - this.last.x) * t, y: this.last.y + (head.y - this.last.y) * t };
      this.slant = -this.slant;
      frost.recordBroomStroke(this.last.x, this.last.y, Math.PI / 2 + this.slant * 0.17, 0.45 + crew.effort * 0.55);
      gone -= STRIDE;
    }
  }
}
