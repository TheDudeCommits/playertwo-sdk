#!/usr/bin/env node
/**
 * What is really inside a .glb: triangles, size in metres, materials, pictures and their pixels, clips, compression,
 * and what looks wrong. No packages needed.
 *
 *   node glb-report.mjs model.glb [more.glb ...] [--json]
 *
 * Run it on every model before it goes in the game, and on a folder before a release: node glb-report.mjs art/*.glb
 * Self-test: node glb-report.mjs --test
 */
import fs from 'node:fs';
import path from 'node:path';

/** Width and height of a PNG, JPEG, WebP or KTX2 from its first bytes; null when unknown. */
export function pictureSize(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.length > 28 && b[0] === 0xab && b.toString('latin1', 1, 7) === 'KTX 20') return [b.readUInt32LE(20), b.readUInt32LE(24)];
  if (b.length > 30 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >>> 14) & 0x3fff)]; }
  }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += m === 0xff ? 1 : (m >= 0xd0 && m <= 0xd9) || m === 1 ? 2 : 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

const mul = (a, b) => Array.from({ length: 16 }, (_, i) => { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + (i % 4)] * b[(i >> 2) * 4 + k]; return s; });
function local(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [a, b, c] = n.scale ?? [1, 1, 1], t = n.translation ?? [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0,
    2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0,
    2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, ...t, 1];
}

export function readGlb(buf) {
  if (buf.length < 20 || buf.toString('latin1', 0, 4) !== 'glTF') throw new Error('not a .glb file');
  const jsonLength = buf.readUInt32LE(12), j = JSON.parse(buf.toString('utf8', 20, 20 + jsonLength));
  const bin = buf.subarray(20 + jsonLength + 8);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let triangles = 0, vertices = 0, draws = 0;
  const seen = new Set();
  const visit = (i, parent) => {
    if (seen.has(i)) return;
    seen.add(i);
    const n = j.nodes[i], m = mul(parent, local(n));
    for (const p of n.mesh === undefined ? [] : j.meshes[n.mesh].primitives) {
      const pos = j.accessors[p.attributes.POSITION], count = p.indices === undefined ? pos.count : j.accessors[p.indices].count;
      triangles += (p.mode ?? 4) === 4 ? count / 3 : p.mode > 4 ? count - 2 : 0;
      vertices += pos.count; draws++;
      const unit = pos.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[pos.componentType] : 1; // packed positions
      if (pos.min) for (let c = 0; c < 8; c++) {
        const v = [0, 1, 2].map((a) => ((c >> a) & 1 ? pos.max[a] : pos.min[a]) / unit);
        for (let a = 0; a < 3; a++) { const w = m[a] * v[0] + m[4 + a] * v[1] + m[8 + a] * v[2] + m[12 + a]; min[a] = Math.min(min[a], w); max[a] = Math.max(max[a], w); }
      }
    }
    for (const c of n.children ?? []) visit(c, m);
  };
  const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const i of j.scenes?.[j.scene ?? 0]?.nodes ?? []) visit(i, id);
  const pictures = (j.images ?? []).map((img, i) => {
    if (img.bufferView === undefined) return { name: img.name ?? img.uri?.slice(0, 40) ?? `#${i}`, bytes: null, size: null };
    const v = j.bufferViews[img.bufferView], b = bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength);
    return { name: img.name ?? `#${i}`, bytes: b.length, size: pictureSize(b) };
  });
  const clips = (j.animations ?? []).map((a) => ({ name: a.name ?? '', seconds: +Math.max(0, ...a.samplers.map((s) => j.accessors[s.input].max?.[0] ?? 0)).toFixed(2) }));
  const metres = min[0] === Infinity ? null : max.map((v, a) => +(v - min[a]).toFixed(3));
  return { bytes: buf.length, triangles: Math.round(triangles), vertices, draws, materials: j.materials?.length ?? 0, bones: Math.max(0, ...(j.skins ?? []).map((s) => s.joints.length)), metres, floor: metres && +min[1].toFixed(3), pictures, clips, packed: (j.extensionsUsed ?? []).filter((e) => /meshopt|draco|basisu|webp|quantization/i.test(e)) };
}

/** Plain sentences about what to look at. The limits are starting points for a browser game: change them to yours. */
export function warnings(r, { triangles = 30_000, picture = 2048, draws = 4 } = {}) {
  const w = [];
  if (r.triangles > triangles) w.push(`${r.triangles} triangles: over ${triangles}, is it that close to the camera?`);
  if (r.draws > draws) w.push(`${r.draws} draw calls for one model: join parts that share a material`);
  if (r.metres && Math.max(...r.metres) > 100) w.push(`${Math.max(...r.metres)} m across: made in centimetres?`);
  if (r.metres && Math.max(...r.metres) < 0.02) w.push(`${Math.max(...r.metres)} m across: far too small, check its unit`);
  if (r.floor !== null && r.metres && Math.abs(r.floor) > r.metres[1] * 0.02) w.push(`lowest point is at ${r.floor} m, not 0: it will float or sink`);
  for (const p of r.pictures) if (p.size && Math.max(...p.size) > picture) w.push(`picture ${p.name} is ${p.size.join('x')}`);
  const memory = r.pictures.reduce((s, p) => s + (p.size ? p.size[0] * p.size[1] * 4 * 1.33 : 0), 0) / 1e6;
  if (memory > 64) w.push(`its pictures take about ${Math.round(memory)} MB of GPU memory unpacked`);
  if (r.bytes > 1e6 && !r.packed.length) w.push('no compression of any kind in it');
  for (const c of r.clips) if (c.seconds > 0 && c.seconds < 0.1) w.push(`clip "${c.name}" is ${c.seconds} s long`);
  return w;
}

function tiny() { // one 1 x 2 x 0 m triangle, lifted half a metre, with a 4 x 2 PNG header as its picture
  const pos = Buffer.from(new Float32Array([0, 0, 0, 1, 0, 0, 0, 2, 0]).buffer), png = Buffer.alloc(28);
  png.writeUInt32BE(0x89504e47, 0); png.writeUInt32BE(4096, 16); png.writeUInt32BE(2, 20);
  const bin = Buffer.concat([pos, png]);
  let json = JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ translation: [0, 0.5, 0], children: [1] }, { mesh: 0, scale: [2, 1, 1] }], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }], accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 2, 0] }], bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 36 }, { buffer: 0, byteOffset: 36, byteLength: 28 }], images: [{ name: 'skin', bufferView: 1, mimeType: 'image/png' }], buffers: [{ byteLength: bin.length }] });
  json = json.padEnd(Math.ceil(json.length / 4) * 4);
  const h = Buffer.alloc(20), b = Buffer.alloc(8);
  h.write('glTF', 0, 'latin1'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + json.length + bin.length, 8); h.writeUInt32LE(json.length, 12); h.writeUInt32LE(0x4e4f534a, 16);
  b.writeUInt32LE(bin.length, 0); b.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([h, Buffer.from(json), b, bin]);
}

const SELF = path.basename(process.argv[1] ?? '') === 'glb-report.mjs';
if (SELF && process.argv.includes('--test')) {
  const r = readGlb(tiny()), w = warnings(r).join(' ');
  const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${JSON.stringify(a)} is not ${JSON.stringify(b)}`); };
  eq(r.triangles, 1); eq(r.metres, [2, 2, 0]); eq(r.floor, 0.5); eq(r.pictures[0].size, [4096, 2]);
  if (!w.includes('4096x2') || !w.includes('not 0')) throw new Error('warnings missed: ' + w);
  console.log('glb-report.mjs: ok');
} else if (SELF) {
  for (const f of process.argv.slice(2).filter((a) => !a.startsWith('--'))) {
    const r = readGlb(fs.readFileSync(f));
    if (process.argv.includes('--json')) { console.log(JSON.stringify({ file: f, ...r, warnings: warnings(r) })); continue; }
    console.log(`${f}: ${(r.bytes / 1e6).toFixed(2)} MB, ${r.triangles} triangles, ${r.draws} draws, ${r.materials} materials, ${r.bones} bones, ${r.metres?.join(' x ') ?? '?'} m${r.packed.length ? ', ' + r.packed.join(' ') : ''}`);
    for (const p of r.pictures) console.log(`  picture ${p.name}: ${p.size?.join('x') ?? '?'}, ${p.bytes ? Math.round(p.bytes / 1e3) + ' kB' : 'outside the file'}`);
    if (r.clips.length) console.log('  clips: ' + r.clips.map((c) => `${c.name} ${c.seconds}s`).join(', '));
    for (const w of warnings(r)) console.log('  ! ' + w);
  }
}
