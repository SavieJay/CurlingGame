// A few words on a small painted plate, for anything on the ice that needs a name.

export function paintLabel(g, x, y, words, { size, ink = '#fff7e2', back = 'rgb(20 15 12 / 0.88)', edge = null, face = '700 SIZEpx "Zilla Slab", serif' }) {
  g.font = face.replace('SIZE', size.toFixed(1));
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const wide = g.measureText(words).width + size * 0.9;
  const tall = size * 1.42;
  g.fillStyle = back;
  g.beginPath();
  g.roundRect(x - wide / 2, y - tall / 2, wide, tall, size * 0.28);
  g.fill();
  if (edge) {
    g.fillStyle = edge;
    g.fillRect(x - wide / 2, y - tall / 2, size * 0.24, tall);
  }
  g.fillStyle = ink;
  g.fillText(words, x + (edge ? size * 0.12 : 0), y + size * 0.05);
  return wide;
}
