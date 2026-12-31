// Curlers and onlookers, seen from straight above: woolly hats, broad coats, long scarves and brooms.
// Everything is drawn in metres, facing +x, so a figure sits on the sheet at its true size.

const TAU = Math.PI * 2;

function ellipse(g, x, y, rx, ry, fill, turn = 0) {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, TAU);
  g.fill();
}

function limb(g, points, width, colour) {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) g.lineTo(x, y);
  g.stroke();
}

function broom(g, hand, head, turn, colour) {
  limb(g, [hand, head], 0.034, '#3a2a1c');
  limb(g, [hand, head], 0.018, '#d8b077');
  g.save();
  g.translate(head[0], head[1]);
  g.rotate(turn);
  g.fillStyle = '#20303f';
  g.beginPath();
  g.roundRect(-0.055, -0.15, 0.11, 0.3, 0.04);
  g.fill();
  g.fillStyle = colour;
  g.beginPath();
  g.roundRect(-0.035, -0.125, 0.07, 0.25, 0.03);
  g.fill();
  g.restore();
}

/** A knitted hat: a dark brim, ribs running up to the crown, and a pompom. */
function woollyHat(g, x, y, kit) {
  ellipse(g, x, y, 0.158, 0.158, 'rgb(12 20 34 / 0.6)');
  ellipse(g, x, y, 0.147, 0.147, kit.trim);
  ellipse(g, x, y, 0.118, 0.118, kit.hat);
  g.strokeStyle = 'rgb(0 0 0 / 0.17)';
  g.lineWidth = 0.012;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    g.moveTo(x + Math.cos(a) * 0.05, y + Math.sin(a) * 0.05);
    g.lineTo(x + Math.cos(a) * 0.145, y + Math.sin(a) * 0.145);
  }
  g.stroke();
  ellipse(g, x - 0.05, y - 0.055, 0.062, 0.045, 'rgb(255 255 255 / 0.22)', -0.8);
  ellipse(g, x + 0.008, y + 0.012, 0.062, 0.062, 'rgb(20 24 40 / 0.4)');
  ellipse(g, x, y, 0.056, 0.056, '#fbf7ec');
}

/** Shoulders and back: narrower at the waist than an egg, with a yoke and a lit side. */
function coat(g, x, y, kit, lean = 0) {
  const shape = (grow) => {
    g.beginPath();
    g.moveTo(x + 0.1 + grow, y - 0.2);
    g.quadraticCurveTo(x + 0.06, y - 0.31 - grow, x - 0.06, y - 0.28 - grow);
    g.quadraticCurveTo(x - 0.2 - lean - grow, y - 0.2, x - 0.19 - lean - grow, y);
    g.quadraticCurveTo(x - 0.2 - lean - grow, y + 0.2, x - 0.06, y + 0.28 + grow);
    g.quadraticCurveTo(x + 0.06, y + 0.31 + grow, x + 0.1 + grow, y + 0.2);
    g.quadraticCurveTo(x + 0.19 + grow, y, x + 0.1 + grow, y - 0.2);
    g.fill();
  };
  g.fillStyle = 'rgb(10 18 32 / 0.7)';
  shape(0.016);
  g.fillStyle = kit.coat;
  shape(0);
  g.strokeStyle = 'rgb(255 255 255 / 0.2)';
  g.lineWidth = 0.03;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - 0.05, y - 0.24);
  g.quadraticCurveTo(x - 0.16 - lean, y - 0.17, x - 0.155 - lean, y - 0.04);
  g.stroke();
  g.strokeStyle = 'rgb(0 0 0 / 0.22)';
  g.lineWidth = 0.022;
  g.beginPath();
  g.moveTo(x - 0.18 - lean, y);
  g.lineTo(x, y);
  g.stroke();
}

function scarf(g, x, y, kit, flutter) {
  const tail = [[x - 0.08, y + 0.07], [x - 0.2, y + 0.11 + flutter * 0.02], [x - 0.31, y + 0.09 - flutter * 0.03]];
  limb(g, tail, 0.088, 'rgb(10 18 32 / 0.6)');
  limb(g, tail, 0.066, kit.scarf ?? kit.trim);
  ellipse(g, x, y, 0.172, 0.172, 'rgb(10 18 32 / 0.6)');
  ellipse(g, x, y, 0.16, 0.16, kit.scarf ?? kit.trim);
}

function shadowUnder(g, rx, ry) {
  g.save();
  g.translate(0.07, 0.1);
  g.scale(rx * 1.25, ry * 1.25);
  const soft = g.createRadialGradient(0, 0, 0.35, 0, 0, 1);
  soft.addColorStop(0, 'rgb(10 20 42 / 0.5)');
  soft.addColorStop(1, 'rgb(10 20 42 / 0)');
  g.fillStyle = soft;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

/** Scrubbing ahead of the stone. pull runs -1..1 with the broom's stroke; reach is the broom head, from the feet. */
export function drawSweeper(g, kit, { stride, pull, reach }) {
  shadowUnder(g, 0.36, 0.34);
  limb(g, [[-0.08, -0.1], [-0.26 + stride * 0.16, -0.14]], 0.12, '#1d2736');
  limb(g, [[-0.08, 0.1], [-0.26 - stride * 0.16, 0.14]], 0.12, '#1d2736');
  const head = [reach[0], reach[1] + pull * 0.13];
  const low = [head[0] * 0.55, head[1] * 0.55];
  const high = [0.02, head[1] > 0 ? 0.1 : -0.1];
  broom(g, high, head, 0, kit.trim);
  coat(g, 0, 0, kit, 0.03);
  limb(g, [[0.04, 0.22], low], 0.105, kit.coat);
  limb(g, [[0.04, -0.22], high], 0.105, kit.coat);
  ellipse(g, low[0], low[1], 0.062, 0.062, '#f0e6d2');
  ellipse(g, high[0], high[1], 0.058, 0.058, '#f0e6d2');
  scarf(g, 0.05, 0, kit, pull);
  woollyHat(g, 0.1, 0, kit);
}

/** Low in the lunge, one hand on the stone and the broom out for balance. push runs 0..1 down the slide. */
export function drawThrower(g, kit, push) {
  shadowUnder(g, 0.55, 0.3);
  limb(g, [[-0.1, 0.06], [-0.5, 0.1], [-0.72 - push * 0.28, 0.06]], 0.13, '#1d2736');
  ellipse(g, -0.78 - push * 0.28, 0.06, 0.1, 0.06, '#0f1722');
  ellipse(g, 0.05, -0.12, 0.17, 0.085, '#0f1722');
  broom(g, [0.05, -0.3], [0.34, -0.78], 0.5, kit.trim);
  coat(g, -0.04, 0, kit, 0.09);
  limb(g, [[0.02, -0.22], [0.12, -0.42]], 0.105, kit.coat);
  limb(g, [[0.04, 0.2], [0.34, 0.1], [0.56, 0.0]], 0.105, kit.coat);
  ellipse(g, 0.58, 0, 0.06, 0.06, '#f0e6d2');
  ellipse(g, 0.13, -0.44, 0.058, 0.058, '#f0e6d2');
  scarf(g, 0.09, 0, kit, push * 2 - 1);
  woollyHat(g, 0.15, 0.01, kit);
}

/** Standing behind the house with the broom planted as a target; the broom head is at the origin. */
export function drawSkip(g, kit, bob) {
  g.save();
  g.translate(0.86, 0);
  g.rotate(Math.PI);
  shadowUnder(g, 0.26, 0.34);
  ellipse(g, 0.03, -0.13, 0.13, 0.07, '#0f1722');
  ellipse(g, 0.03, 0.13, 0.13, 0.07, '#0f1722');
  coat(g, 0, 0, kit);
  limb(g, [[0.05, 0.22], [0.26, 0.07]], 0.105, kit.coat);
  limb(g, [[0.05, -0.22], [0.16, -0.36 - bob * 0.05]], 0.105, kit.coat);
  ellipse(g, 0.17, -0.38 - bob * 0.05, 0.058, 0.058, '#f0e6d2');
  scarf(g, 0.02, 0, kit, bob);
  g.restore();
  broom(g, [0.62, -0.07], [0, 0], 0, kit.trim);
  ellipse(g, 0.6, -0.07, 0.06, 0.06, '#f0e6d2');
  g.save();
  g.translate(0.83, 0);
  woollyHat(g, 0, 0, kit);
  g.restore();
}

/** One of the crowd, hands round a mug or stuffed in pockets until there is something to cheer. */
export function drawOnlooker(g, kit, cheer, sway) {
  shadowUnder(g, 0.25, 0.31);
  g.save();
  g.translate(0.03 * sway, 0);
  ellipse(g, 0.14, -0.1, 0.09, 0.055, '#10161f');
  ellipse(g, 0.14, 0.1, 0.09, 0.055, '#10161f');
  const lift = mixUp(0.2, 0.36, cheer);
  const wide = mixUp(0.07, 0.27, cheer);
  for (const side of [-1, 1]) {
    limb(g, [[0, side * 0.21], [0.1, side * (0.24 + cheer * 0.05)], [lift, side * wide]], 0.115, 'rgb(10 18 32 / 0.7)');
    limb(g, [[0, side * 0.21], [0.1, side * (0.24 + cheer * 0.05)], [lift, side * wide]], 0.095, kit.coat);
    ellipse(g, lift + 0.02, side * wide, 0.052, 0.052, kit.trim);
  }
  if (kit.mug && cheer < 0.1) {
    ellipse(g, 0.27, 0, 0.055, 0.055, '#e9e2d0');
    ellipse(g, 0.27, 0, 0.036, 0.036, '#6b3a1c');
  }
  coat(g, 0, 0, kit);
  scarf(g, 0.02, 0, kit, sway);
  woollyHat(g, 0.03 + cheer * 0.03, 0, kit);
  g.restore();
}

const mixUp = (a, b, t) => a + (b - a) * t;

/** A sheepdog, asleep or up on its paws. */
export function drawDog(g, wag, up) {
  shadowUnder(g, 0.34, 0.17);
  limb(g, [[-0.24, 0], [-0.4, wag * 0.12]], 0.07, '#e9e4da');
  ellipse(g, 0, 0, 0.27, 0.125, '#1c1d22');
  ellipse(g, 0.1, 0, 0.1, 0.13, '#efe9dd');
  if (up) for (const [x, y] of [[0.18, 0.12], [0.18, -0.12], [-0.17, 0.12], [-0.17, -0.12]]) ellipse(g, x, y, 0.055, 0.036, '#efe9dd');
  ellipse(g, 0.3, 0, 0.115, 0.09, '#1c1d22');
  ellipse(g, 0.35, 0, 0.085, 0.03, '#efe9dd');
  ellipse(g, 0.25, 0.08, 0.05, 0.035, '#101116', 0.6);
  ellipse(g, 0.25, -0.08, 0.05, 0.035, '#101116', -0.6);
}
