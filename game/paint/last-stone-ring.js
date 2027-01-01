// Chalked on the house before the last stone: the ring to beat, and what either side of it is worth.

const TAU = Math.PI * 2;
const GOLD = '#ffd25e';
const CHALK = '#f4fbff';
const THEIRS = '#ffb3a6';
const SKIP_TALKS = [-0.7, -0.1, 0.5, 1.1].map((x) => ({ x, y: -1.7 })); // where the other skip's words hang

export function paintLastStoneRing(g, camera, { reach }) {
  const s = camera.scale;
  const [cx, cy, r] = [camera.screenX(0), camera.screenY(0), reach * s];
  const glow = g.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
  glow.addColorStop(0, 'rgb(255 206 84 / 0.24)');
  glow.addColorStop(1, 'rgb(255 190 60 / 0.56)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(cx, cy, r, 0, TAU);
  g.fill();
  g.setLineDash([s * 0.16, s * 0.09]);
  g.lineCap = 'butt';
  for (const [colour, width] of [['rgb(30 20 8 / 0.75)', 0.075], [GOLD, 0.042]]) {
    g.strokeStyle = colour;
    g.lineWidth = s * width;
    g.stroke();
  }
  g.setLineDash([]);
}

/** What either side of the ring is worth, written where it covers neither a stone nor the line being run. */
export function paintStakes(g, camera, { worth, stones, stone, forecast }) {
  const running = !!forecast;
  if (!worth.spots || worth.running !== running) {
    const busy = [...SKIP_TALKS, ...stones.filter((other) => other !== stone && other.inPlay).map(({ x, y }) => ({ x, y }))];
    if (running) for (let i = 0; i < forecast.path.length; i += 16) busy.push({ x: forecast.path[i], y: forecast.path[i + 1] });
    if (running) busy.push(forecast);
    const within = clearSpot(busy, worth.reach, true);
    for (const along of [-0.5, 0, 0.5]) busy.push({ x: within.x + along, y: within.y });
    worth.spots = [within, clearSpot(busy, worth.reach, false)];
    worth.running = running;
  }
  const { inside, outside, spots } = worth;
  paintWorth(g, camera, spots[0], inside, GOLD, 0.5);
  paintWorth(g, camera, spots[1], outside, outside.points < 0 ? THEIRS : CHALK, 0.4);
}

/** "+2" in the club's big letters, with "we win 6–5" under it. */
function paintWorth(g, camera, spot, { points, means }, ink, size) {
  const s = camera.scale;
  const [x, y] = [camera.screenX(spot.x), camera.screenY(spot.y)];
  const write = (words, font, at, outline) => {
    g.font = font;
    g.lineWidth = outline;
    g.strokeStyle = 'rgb(26 18 10 / 0.9)';
    g.strokeText(words, x, at);
    g.fillStyle = ink;
    g.fillText(words, x, at);
  };
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  write(points > 0 ? `+${points}` : points < 0 ? `−${-points}` : '0', `${s * size}px "Alfa Slab One", serif`, y - s * size * 0.2, s * size * 0.2);
  write(means, `700 ${s * size * 0.42}px "Zilla Slab", serif`, y + s * size * 0.46, s * size * 0.13);
}

/** The emptiest spot for a label: inside the ring or outside it, as far as can be from everything it might cover. */
function clearSpot(busy, reach, inside) {
  let best = { x: 0, y: 0, room: -Infinity };
  for (let x = -2.2; x <= 1.5; x += 0.15) {
    for (let y = -1.8; y <= 1.8; y += 0.15) {
      const d = Math.hypot(x, y);
      if (inside ? d > Math.max(0.15, reach - 0.38) : d < reach + 0.4) continue;
      const room = Math.min(1.1, ...busy.map((s) => Math.hypot((s.x - x) * 0.7, s.y - y))) - (inside ? 0 : d * 0.12);
      if (room > best.room) best = { x, y, room };
    }
  }
  return best;
}
