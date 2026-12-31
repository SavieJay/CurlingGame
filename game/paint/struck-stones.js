// After a hit: a ring where each struck stone was sitting and a streak to where it has gone, so a double can be read.

const MOVED = 0.28; // metres before a knock is worth drawing

export function paintScatter(g, camera, { scatter, stones, teams, stone }) {
  const s = camera.scale;
  stones.forEach((now, i) => {
    const was = scatter[i];
    if (!was || now === stone || Math.hypot(now.x - was.x, now.y - was.y) < MOVED) return;
    const [x0, y0, x1, y1] = [camera.screenX(was.x), camera.screenY(was.y), camera.screenX(now.x), camera.screenY(now.y)];
    const streak = g.createLinearGradient(x0, y0, x1, y1);
    streak.addColorStop(0, 'rgb(255 255 255 / 0.1)');
    streak.addColorStop(1, teams[now.team].css);
    g.strokeStyle = streak;
    g.lineWidth = s * 0.13;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
    g.setLineDash([s * 0.07, s * 0.06]);
    g.strokeStyle = 'rgb(20 16 12 / 0.75)';
    g.lineWidth = s * 0.03;
    g.beginPath();
    g.arc(x0, y0, s * 0.165, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
  });
}
