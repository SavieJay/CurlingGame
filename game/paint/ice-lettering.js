// Names painted under the frost up the sheet, where a real rink wears its sponsors: the loch's, and tonight's rivals'.

export function paintIceLettering(g, camera, rivals) {
  g.fillStyle = 'rgb(18 52 92 / 0.34)';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${camera.scale * 1.05}px "Alfa Slab One", serif`;
  for (const [words, x] of [['LANTERN LOCH', -13.5], [rivals.toUpperCase(), -23.5]]) {
    if (camera.sees(x, 5)) g.fillText(words, camera.screenX(x), camera.screenY(0));
  }
}
