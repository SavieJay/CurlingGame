// Runs the ice shader over the whole view, or, where a browser has no WebGL2, paints a plainer sheet on a 2D canvas.

import { SHEET, RINGS, STONE_RADIUS } from '../rules/sheet-lines.js';
import { ICE_FRAGMENT, ICE_VERTEX } from './ice-shader.js';

const CLUB_RINGS = { outer: [0.09, 0.31, 0.58], inner: [0.07, 0.43, 0.42] };

export class IcePainter {
  constructor(canvas) {
    this.canvas = canvas;
    this.rings = CLUB_RINGS;
    this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
    if (this.gl) this.prepareShader();
    else this.flat = canvas.getContext('2d');
  }

  prepareShader() {
    const gl = this.gl;
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, ICE_VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, ICE_FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'corner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    this.at = {};
    for (const name of ['uRes', 'uView', 'uTime', 'uMemory', 'uLamps', 'uStones', 'uStoneCount', 'uRingOuter', 'uRingInner']) {
      this.at[name] = gl.getUniformLocation(program, name);
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.uniform1i(this.at.uMemory, 0);
    this.lampData = new Float32Array(32);
    this.stoneData = new Float32Array(64);
  }

  /** Every rink paints its house in its own two colours. */
  paintRings(rings = CLUB_RINGS) {
    this.rings = rings;
  }

  resize(width, height, ratio) {
    this.ratio = ratio;
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
  }

  /** lamps: [{ x, y, reach, glow }]; stones: those in play. */
  paint(camera, memory, lamps, stones, time) {
    if (!this.gl) return this.paintFlat(camera, stones);
    const gl = this.gl;
    const { x, y } = camera.centre;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    if (memory.changed) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, memory.texWidth, memory.texHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, memory.texture);
      memory.changed = false;
    }
    const near = [...lamps].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, 8);
    this.lampData.fill(0);
    near.forEach((l, i) => this.lampData.set([l.x, l.y, l.reach, l.glow], i * 4));
    const shown = stones.slice(0, 16);
    shown.forEach((s, i) => this.stoneData.set([s.x, s.y, ...shadowFrom(s, near)], i * 4));
    gl.uniform2f(this.at.uRes, this.canvas.width, this.canvas.height);
    gl.uniform3f(this.at.uView, x, y, camera.scale * this.ratio);
    gl.uniform1f(this.at.uTime, time);
    gl.uniform3fv(this.at.uRingOuter, this.rings.outer);
    gl.uniform3fv(this.at.uRingInner, this.rings.inner);
    gl.uniform4fv(this.at.uLamps, this.lampData);
    gl.uniform4fv(this.at.uStones, this.stoneData);
    gl.uniform1i(this.at.uStoneCount, shown.length);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  paintFlat(camera, stones) {
    const g = this.flat;
    const s = camera.scale * this.ratio;
    const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#5f78a6';
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(s, 0, 0, s, this.canvas.width / 2 - camera.centre.x * s, this.canvas.height / 2 - camera.centre.y * s);
    g.fillStyle = '#cfe4ee';
    g.fillRect(SHEET.start, -SHEET.halfWidth, SHEET.end - SHEET.start, SHEET.halfWidth * 2);
    for (const tee of [0, SHEET.farTee]) {
      [css(this.rings.outer), '#dcebf2', css(this.rings.inner), '#f6fafb'].forEach((fill, i) => {
        g.fillStyle = fill;
        g.beginPath();
        g.arc(tee, 0, RINGS[3 - i].radius, 0, 7);
        g.fill();
      });
      g.fillStyle = '#17304a';
      g.fillRect(tee - 0.01, -SHEET.halfWidth, 0.02, SHEET.halfWidth * 2);
    }
    g.fillRect(SHEET.hack, -0.008, SHEET.backLine - SHEET.hack, 0.016);
    g.fillStyle = '#b3262b';
    for (const hog of [SHEET.hogLine, SHEET.releaseLine]) g.fillRect(hog - 0.05, -SHEET.halfWidth, 0.1, SHEET.halfWidth * 2);
    g.fillStyle = 'rgb(16 32 56 / 0.35)';
    for (const stone of stones) {
      g.beginPath();
      g.arc(stone.x + 0.05, stone.y + 0.07, STONE_RADIUS * 1.1, 0, 7);
      g.fill();
    }
  }
}

function shadowFrom(stone, lamps) {
  let sx = 0.12;
  let sy = 0.16;
  for (const lamp of lamps) {
    const dx = stone.x - lamp.x;
    const dy = stone.y - lamp.y;
    const pull = (0.55 * lamp.glow) / (1 + (dx * dx + dy * dy) / (lamp.reach * lamp.reach)) ** 2;
    const d = Math.hypot(dx, dy) || 1;
    sx += (dx / d) * pull;
    sy += (dy / d) * pull;
  }
  return [sx, sy];
}
