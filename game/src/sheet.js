// The sheet, in metres. x runs down the ice from the hack to the scoring house, whose tee is the origin;
// y runs across it, down the screen. Every other file measures from here.

export const STONE_RADIUS = 0.165;

export const SHEET = {
  halfWidth: 2.2,
  hack: -38.4,
  farTee: -34.75,
  releaseLine: -28.35,
  hogLine: -6.4,
  tee: 0,
  backLine: 1.83,
  start: -39.9,
  end: 2.25,
};

export const HOUSE_RADIUS = 1.83;

export const RINGS = [
  { name: 'button', radius: 0.17 },
  { name: 'four-foot', radius: 0.61 },
  { name: 'eight-foot', radius: 1.22 },
  { name: 'twelve-foot', radius: HOUSE_RADIUS },
];

export function distanceToTee(stone) {
  return Math.hypot(stone.x - SHEET.tee, stone.y);
}

export function ringUnder(stone) {
  const d = distanceToTee(stone) - STONE_RADIUS;
  const ring = RINGS.find((r) => d <= r.radius);
  return ring ? ring.name : null;
}
