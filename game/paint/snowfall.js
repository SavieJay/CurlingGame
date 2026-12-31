// Snow drifting between the lamps and the eye, slower and smaller the further down it is.

const FLAKES = Array.from({ length: 90 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, depth: 0.4 + ((i * 0.731) % 1) * 0.9 }));

export function paintSnowfall(g, camera, time) {
  g.fillStyle = 'rgb(255 255 255 / 0.62)';
  for (const f of FLAKES) {
    const x = (((f.x * 1.7 + time * 0.012 * f.depth + Math.sin(time * 0.6 + f.y * 9) * 0.01 - camera.x * 0.05 * f.depth) % 1) + 1) % 1;
    const y = (f.y + time * 0.035 * f.depth) % 1;
    g.beginPath();
    g.arc(x * camera.width, y * camera.height, 0.7 + f.depth * 1.5, 0, 7);
    g.fill();
  }
}
