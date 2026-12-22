/**
 * A painter's filter: small detail goes, flat strokes with firm edges stay (a Kuwahara filter with eight soft-edged
 * sectors). In JavaScript for textures at build time, and in GLSL for a pass over the background.
 *
 *   import { paintFilter, PAINT_GLSL } from './paint.mjs'
 *   const out = paintFilter(rgba, width, height, 5);          // rgba: Uint8ClampedArray, radius in pixels
 *   // fragment shader: PAINT_GLSL + your main():  gl_FragColor = vec4(paintAt(uPicture, vUv, uTexel, 4), 1.0);
 *
 * Filter textures once, at build time, wherever you can: it costs nothing in play and cannot shimmer.
 * Self-test: node paint.mjs --test
 */
const SECTORS = 8;

/** Which of the eight sectors around a pixel each neighbour counts toward, and how much. */
function weights(radius) {
  const out = [];
  for (let y = -radius; y <= radius; y++) for (let x = -radius; x <= radius; x++) {
    const d = Math.hypot(x, y) / (radius + 0.5); if (d > 1) continue;
    const a = Math.atan2(y, x), w = Math.exp(-3 * d * d);
    for (let s = 0; s < SECTORS; s++) { const turn = a - (s * 2 * Math.PI) / SECTORS, t = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) / (Math.PI / SECTORS); if (d === 0 || t < 1.25) out.push([x, y, s, d === 0 ? 1 / SECTORS : w * Math.max(0, 1.25 - t)]); }
  }
  return out;
}

export function paintFilter(rgba, width, height, radius = 4, sharp = 8) {
  const W = weights(radius), out = new Uint8ClampedArray(rgba.length), sum = new Float64Array(SECTORS * 7);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    sum.fill(0);
    for (const [dx, dy, s, w] of W) {
      const i = (Math.min(height - 1, Math.max(0, y + dy)) * width + Math.min(width - 1, Math.max(0, x + dx))) * 4, o = s * 7; sum[o] += w;
      for (let c = 0; c < 3; c++) { const v = rgba[i + c] / 255; sum[o + 1 + c] += v * w; sum[o + 4 + c] += v * v * w; }
    }
    const acc = [0, 0, 0]; let total = 0;
    for (let s = 0; s < SECTORS; s++) {
      const o = s * 7, n = sum[o]; if (!n) continue; let spread = 0;
      for (let c = 0; c < 3; c++) spread += Math.max(0, sum[o + 4 + c] / n - (sum[o + 1 + c] / n) ** 2);
      const k = 1 / (1 + (Math.sqrt(spread) * 40) ** sharp); // the calmest sector wins: that is what keeps an edge firm
      for (let c = 0; c < 3; c++) acc[c] += (sum[o + 1 + c] / n) * k; total += k;
    }
    const i = (y * width + x) * 4; for (let c = 0; c < 3; c++) out[i + c] = (acc[c] / total) * 255; out[i + 3] = rgba[i + 3];
  }
  return out;
}

export const PAINT_GLSL = /* glsl */ `
// radius 3 or 4: (2r+1)^2 reads a pixel, 49 or 81. Run it at half size, on the background only.
vec3 paintAt(sampler2D picture, vec2 at, vec2 texel, int radius) {
  vec4 mean[8]; vec3 square[8];
  for (int s = 0; s < 8; s++) { mean[s] = vec4(0.0); square[s] = vec3(0.0); }
  float reach = float(radius) + 0.5;
  for (int y = -radius; y <= radius; y++) for (int x = -radius; x <= radius; x++) {
    float d = length(vec2(x, y)) / reach; if (d > 1.0) continue;
    vec3 c = texture2D(picture, at + vec2(x, y) * texel).rgb;
    float w = exp(-3.0 * d * d), a = d == 0.0 ? 0.0 : atan(float(y), float(x)) * 1.2732395;  // in eighths of a turn
    for (int s = 0; s < 8; s++) {
      float t = abs(a - float(s)); t = min(t, 8.0 - t); t = abs(t - 8.0 * floor(t / 8.0 + 0.5));
      float k = d == 0.0 ? 0.125 : w * max(0.0, 1.25 - 2.0 * t);
      mean[s] += vec4(c, 1.0) * k; square[s] += c * c * k;
    }
  }
  vec4 sum = vec4(0.0);
  for (int s = 0; s < 8; s++) {
    vec3 m = mean[s].rgb / max(mean[s].a, 1e-5), v = max(square[s] / max(mean[s].a, 1e-5) - m * m, vec3(0.0));
    float k = 1.0 / (1.0 + pow(sqrt(v.r + v.g + v.b) * 40.0, 8.0));
    sum += vec4(m, 1.0) * k;
  }
  return sum.rgb / max(sum.a, 1e-6);
}
`;

if (globalThis.process?.argv?.[1]?.endsWith('paint.mjs') && process.argv.includes('--test')) {
  // dark left, light right, with speckle on both: the speckle must go and the edge must stay where it was and as steep
  const w = 48, h = 32, img = new Uint8ClampedArray(w * h * 4); let s = 9; const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - 0.5) * 50;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, v = (x < 24 ? 70 : 180) + r(); img[i] = img[i + 1] = img[i + 2] = v; img[i + 3] = 255; }
  const out = paintFilter(img, w, h, 4), px = (a, x, y) => a[(y * w + x) * 4];
  const spread = (a, x0, x1) => { const v = []; for (let y = 6; y < 26; y++) for (let x = x0; x < x1; x++) v.push(px(a, x, y)); const m = v.reduce((p, q) => p + q) / v.length; return Math.sqrt(v.reduce((p, q) => p + (q - m) ** 2, 0) / v.length); };
  if (spread(out, 6, 18) > spread(img, 6, 18) * 0.45) throw new Error('the speckle stayed: ' + spread(out, 6, 18));
  let step = 0; for (let y = 6; y < 26; y++) step += (px(out, 25, y) - px(out, 22, y)) / 20;
  if (step < 85) throw new Error('the edge went soft: ' + step.toFixed(0));
  console.log(`paint.mjs: ok (speckle ${spread(img, 6, 18).toFixed(0)} to ${spread(out, 6, 18).toFixed(0)}, edge ${step.toFixed(0)} of 110)`);
}
