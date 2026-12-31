// The curl. A turning stone is pulled sideways by a steady force, so the slower it goes the harder it breaks.
// Brushing across the face holds it straight; brushing one edge drags the line that way.

const BREAK = 0.0172; // sideways pull of a turning stone
const LEAN = 0.0074; // sideways pull of brushing one edge

/** Sideways acceleration, to the right of the stone's travel. spin's sign is the turn; broom.side -1 | 0 | 1. */
export function curlAt(speed, spin, ice, keen, broom) {
  const turning = Math.min(1, Math.abs(spin) / 0.3) * Math.sign(spin);
  let pull = ((BREAK * ice.curl * (1 - 0.3 * keen)) / (0.55 + speed)) * turning;
  if (broom.effort > 0) {
    pull *= 1 - (broom.side === 0 ? 0.55 : 0.12) * Math.min(1, broom.effort);
    pull += broom.side * LEAN * broom.effort;
  }
  return pull;
}

/** The turn dies away as the stone slows. */
export function slowTurn(spin, speed, dt) {
  return spin - Math.sign(spin) * Math.min(Math.abs(spin), (0.012 / Math.sqrt(speed)) * dt);
}
