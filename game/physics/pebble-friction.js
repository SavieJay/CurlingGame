// Friction on pebbled ice falls as speed rises, so a stone loses pace slowly, then all at once.

const DRAG = 0.0785; // deceleration is DRAG / sqrt(speed)
const HARDEST = 0.55; // however slow the stone, the pebble never bites harder than this

/** How fast a stone loses speed here. keen 0..1 is how far the frost is worn; brushing warms the pebble. */
export function frictionAt(speed, ice, keen, broom) {
  let drag = (DRAG * ice.drag * (1 - 0.085 * keen)) / Math.sqrt(speed);
  if (broom.effort > 0) drag *= 1 - (broom.side === 0 ? 0.135 : 0.05) * broom.effort;
  return Math.min(drag, HARDEST);
}

/** Speed that, on ice of this drag, runs a stone exactly this far. */
export function speedToRun(distance, ice) {
  return Math.pow(2.5 * DRAG * ice.drag * Math.max(0.05, distance), 0.4);
}
