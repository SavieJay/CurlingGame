// The loch at night, one pixel at a time: frosted ice over dark water, painted rings, lantern light, worn tracks,
// broom strokes, stone shadows and the snowbanks along the sides.

import { SHEET, STONE_RADIUS } from '../rules/sheet-lines.js';

const f = (n) => n.toFixed(4);

export const ICE_VERTEX = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

export const ICE_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec3 uView;        // centre x, centre y, device pixels to the metre
uniform float uTime;
uniform sampler2D uMemory; // r frost worn, g fresh brushing, b broom strokes
uniform vec4 uLamps[8];    // x, y, reach, brightness
uniform vec4 uStones[16];  // x, y, shadow x, shadow y
uniform int uStoneCount;
uniform vec3 uRingOuter;
uniform vec3 uRingInner;
out vec4 colour;

const float HALF_WIDTH = ${f(SHEET.halfWidth)};
const float START = ${f(SHEET.start)};
const float END = ${f(SHEET.end)};
const float R = ${f(STONE_RADIUS)};

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}
// Wind-packed snow: long soft ridges, each with one sharp side.
float drift(vec2 p) {
  float bend = 1.6 * noise(p * 0.55) + 0.5 * noise(p * 1.7 + 7.0);
  float ridge = fract(p.y * 0.95 + p.x * 0.22 + bend);
  return smoothstep(0.0, 0.82, ridge) * smoothstep(1.0, 0.9, ridge) + 0.10 * noise(p * 9.0);
}
float cracks(vec2 p) {
  vec2 q = p + 0.55 * vec2(fbm(p * 0.8), fbm(p * 0.8 + 9.0));
  float n = abs(fbm(q * 0.55 + 3.7) - 0.47);
  return smoothstep(0.012, 0.0, n);
}
float line(float d, float halfWidth) { float px = 1.2 / uView.z; return smoothstep(halfWidth + px, halfWidth - px * 0.4, abs(d)); }
float inside(float d) { float px = 1.0 / uView.z; return smoothstep(px, -px, d); }

vec3 paintedSheet(vec2 w, vec3 ice, out float painted) {
  painted = 0.0;
  vec3 c = ice;
  float wobble = (noise(w * 7.0) - 0.5) * 0.014 + (noise(w * 31.0) - 0.5) * 0.008;
  for (int side = 0; side < 2; side++) {
    vec2 tee = vec2(side == 0 ? 0.0 : ${f(SHEET.farTee)}, 0.0);
    float r = length(w - tee) + wobble;
    float streak = 0.86 + 0.24 * noise(vec2(atan(w.y - tee.y, w.x - tee.x) * 9.0, r * 26.0));
    float outer = inside(r - 1.83) * (1.0 - inside(r - 1.22));
    float inner = inside(r - 0.61) * (1.0 - inside(r - 0.17));
    c = mix(c, uRingOuter * streak, outer * 0.88);
    c = mix(c, uRingInner * streak, inner * 0.9);
    c = mix(c, vec3(0.97, 0.98, 0.98), inside(r - 0.17) * 0.8);
    painted = max(painted, max(outer, inner));
    float edges = line(r - 1.83, 0.008) + line(r - 1.22, 0.008) + line(r - 0.61, 0.008) + line(r - 0.17, 0.008);
    c = mix(c, vec3(0.05, 0.12, 0.2), clamp(edges, 0.0, 1.0) * 0.55);
    float across = step(abs(w.y), HALF_WIDTH);
    c = mix(c, vec3(0.06, 0.13, 0.22), line(w.x - tee.x, 0.011) * across * 0.7);
    float back = side == 0 ? 1.83 : ${f(SHEET.farTee - 1.83)};
    c = mix(c, vec3(0.06, 0.13, 0.22), line(w.x - back, 0.012) * across * 0.7);
  }
  c = mix(c, vec3(0.06, 0.13, 0.22), line(w.y, 0.009) * step(${f(SHEET.hack)}, w.x) * step(w.x, 1.83) * 0.55);
  float hog = line(w.x - ${f(SHEET.hogLine)}, 0.05) + line(w.x - ${f(SHEET.releaseLine)}, 0.05);
  c = mix(c, vec3(0.72, 0.13, 0.15) * (0.85 + 0.3 * noise(w * vec2(9.0, 26.0))), clamp(hog, 0.0, 1.0) * 0.88);
  return c;
}

void main() {
  vec2 w = uView.xy + vec2(gl_FragCoord.x - uRes.x * 0.5, uRes.y * 0.5 - gl_FragCoord.y) / uView.z;

  // How far off the sheet this pixel is; the snow's lip is soft and uneven.
  float off = max(abs(w.y) - HALF_WIDTH, max(START - w.x, w.x - END));
  float lip = off - 0.06 - 0.10 * noise(w * 2.3) - 0.035 * noise(w * 9.0);

  // Lantern light and the moon.
  vec3 lamp = vec3(0.0);
  float pool = 0.0;
  float near = 0.0;
  vec3 glint = vec3(0.0);
  vec2 bump = vec2(noise(w * 46.0 + 3.1) - 0.5, noise(w * 46.0 + 71.7) - 0.5);
  vec2 swell = vec2(noise(w * 6.0) - 0.5, noise(w * 6.0 + 40.0) - 0.5);
  for (int i = 0; i < 8; i++) {
    vec2 to = uLamps[i].xy - w;
    float d2 = dot(to, to) / (uLamps[i].z * uLamps[i].z);
    float fall = uLamps[i].w / ((1.0 + d2) * (1.0 + d2));
    lamp += vec3(1.0, 0.68, 0.32) * fall;
    pool += fall;
    near += uLamps[i].w * exp(-d2 * 6.5);
    vec3 h = normalize(normalize(vec3(to, 1.1)) + vec3(0.0, 0.0, 1.0));
    float shine = pow(max(dot(normalize(vec3(bump * 1.5 + swell * 0.5, 1.0)), h), 0.0), 130.0);
    glint += vec3(1.0, 0.8, 0.5) * shine * fall;
  }

  vec4 memory = texture(uMemory, vec2((w.x - START) / (END - START), (w.y + HALF_WIDTH) / (2.0 * HALF_WIDTH)));
  if (off > 0.0) memory = vec4(0.0);

  // Hoarfrost over blue ice.
  float clouding = fbm(w * 0.85 + 5.0);
  float feather = fbm(w * vec2(13.0, 17.0));
  vec3 ice = mix(vec3(0.60, 0.775, 0.88), vec3(0.85, 0.93, 0.965), clouding * 0.95 + 0.08);
  ice *= 0.955 + 0.09 * feather;
  float painted;
  vec3 c = paintedSheet(w, ice, painted);
  c = mix(c, vec3(0.93, 0.97, 1.0), (feather * 0.2 + 0.03) * mix(1.0, 0.55, painted));
  c = mix(c, vec3(0.96, 0.99, 1.0), cracks(w * 0.9) * 0.3);

  // What stones and brooms have done to it.
  float worn = memory.r;
  float brushed = memory.g;
  float strokes = memory.b;
  c = mix(c, c * vec3(0.70, 0.86, 0.95), worn * 0.62);
  c = mix(c, mix(vec3(0.08, 0.58, 0.80), c, painted * 0.3), brushed * 0.74);
  c = mix(c, vec3(0.86, 0.985, 1.0), smoothstep(0.25, 0.8, strokes) * 0.86);

  float swirl = fbm(vec2(w.x * 0.16 + uTime * 0.02, w.y * 0.7 - uTime * 0.03));
  vec3 aurora = mix(vec3(0.12, 0.75, 0.55), vec3(0.45, 0.3, 0.85), noise(w * 0.3 + uTime * 0.02)) * smoothstep(0.42, 0.75, swirl);
  vec3 light = vec3(0.22, 0.37, 0.68) + pool * vec3(0.60, 0.55, 0.38) + lamp * pool * vec3(0.27, 0.13, 0.0) + near * vec3(0.42, 0.20, -0.04);
  c *= light;
  c += aurora * 0.2 * (0.7 + worn + brushed);
  c += glint * (0.2 + worn * 0.6 + brushed * 0.7);
  float spark = hash(floor(w * 58.0));
  c += step(0.9965, spark) * pow(0.5 + 0.5 * sin(uTime * 2.2 + spark * 900.0), 9.0) * 0.5;

  // Stones hold off the light: a dark contact ring, and a long soft shadow away from the nearest lantern.
  float shade = 0.0;
  for (int i = 0; i < uStoneCount; i++) {
    vec2 p = w - uStones[i].xy;
    vec2 s = uStones[i].zw;
    if (dot(p, p) > 1.4) continue;
    float t = clamp(dot(p, s) / max(dot(s, s), 1e-4), 0.0, 1.0);
    float d = length(p - s * t);
    shade = max(shade, smoothstep(R * (1.12 + 0.75 * t), R * (0.86 - 0.3 * t), d) * (1.0 - 0.72 * t) * 0.62);
    shade = max(shade, smoothstep(R * 1.42, R * 0.92, length(p)) * 0.42);
  }
  c *= mix(vec3(1.0), vec3(0.18, 0.27, 0.42), shade);

  // The banks: split logs along the sheet, drifted snow gold under the lanterns, then the black ice of the open loch.
  if (off > -0.12) {
    c *= mix(1.0, 0.62, smoothstep(-0.12, 0.0, off));
    float ridge = drift(w);
    // Blue night in the hollows, gold on every crest that faces a lantern.
    vec3 snow = mix(vec3(0.115, 0.19, 0.37), vec3(0.235, 0.35, 0.585), ridge);
    snow += vec3(1.0, 0.70, 0.34) * near * (0.42 + 0.62 * ridge);
    snow += lamp * vec3(0.10, 0.10, 0.06);
    snow += step(0.9955, hash(floor(w * 44.0))) * (0.16 + 0.4 * near);
    float loch = smoothstep(1.7, 2.5, off + 0.9 * (fbm(w * 0.7) - 0.5));
    vec3 deep = vec3(0.035, 0.085, 0.16) + 0.08 * fbm(w * 1.8) * vec3(0.5, 0.8, 1.0) + cracks(w * 1.4) * 0.1 + aurora * 0.14 + lamp * 0.08;
    snow = mix(snow, deep, loch);
    float along = abs(w.y) > HALF_WIDTH ? w.x : w.y;
    float logs = fract(along / 1.72);
    float round_ = clamp((off - 0.012) / 0.098, 0.0, 1.0);
    vec3 bark = mix(vec3(0.30, 0.19, 0.12), vec3(0.62, 0.45, 0.29), sin(round_ * 3.1416)) * (0.72 + 0.5 * noise(vec2(along * 3.0, off * 90.0)));
    bark *= (vec3(0.62, 0.68, 0.80) + lamp * 0.8) * smoothstep(0.0, 0.012, min(logs, 1.0 - logs) * 1.72 - 0.006);
    c = mix(c, bark, inside(-off + 0.004));
    c = mix(c, snow * mix(0.62, 1.0, smoothstep(0.0, 0.14, lip - 0.03)), inside(-(lip - 0.03)));
  }

  vec2 q = gl_FragCoord.xy / uRes - 0.5;
  c *= 1.0 - 0.45 * smoothstep(0.4, 0.86, length(q * vec2(1.0, 1.02)));
  // A soft shoulder keeps the lantern pools from bleaching the ice.
  c = max(c, 0.0) * 1.12;
  c = mix(c, 1.0 - exp(-c * 1.75), smoothstep(0.45, 1.05, max(c.r, max(c.g, c.b))));
  colour = vec4(c + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;
