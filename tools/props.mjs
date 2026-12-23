#!/usr/bin/env node
// Turns downloaded Poly Haven models (glTF, 2k) into the small files the site ships. Usage: node tools/props.mjs <folder with the downloads>
// Geometry: one .bin per prop: [vertices, indices] u32, [min xyz, size xyz] f32, position u16x4, normal i8x4, uv f32x2, index u16. Units: cm.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const src = process.argv[2], out = 'public/assets';
const PROPS = [ // id, the nodes to keep, the materials to leave out, the texture stem
  { id: 'brass_candleholders', nodes: ['brass_candleholder_01'], skip: /flame/, tex: 'brass_candleholders_01' },
  { id: 'potted_plant_04', nodes: null, skip: /^$/, tex: 'potted_plant_04' },
  { id: 'binder_notebook', nodes: ['binder_notebook_closed'], skip: /^$/, tex: 'binder_notebook' },
];
const COMP = { 5123: [Uint16Array, 2], 5125: [Uint32Array, 4], 5126: [Float32Array, 4] }, WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3 };
for (const { id, nodes, skip, tex } of PROPS) {
  const dir = path.join(src, id), g = JSON.parse(fs.readFileSync(path.join(dir, fs.readdirSync(dir).find((f) => f.endsWith('.gltf')))));
  const bins = g.buffers.map((b) => fs.readFileSync(path.join(dir, path.basename(b.uri))));
  const read = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], [T, s] = COMP[a.componentType], w = WIDTH[a.type], at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), b = bins[v.buffer];
    if (v.byteStride && v.byteStride !== s * w) throw new Error('interleaved'); return new T(b.buffer.slice(b.byteOffset + at, b.byteOffset + at + a.count * s * w)); };
  const P = [], N = [], U = [], I = [];
  for (const n of g.nodes) { if (nodes && !nodes.includes(n.name)) continue;
    if (n.rotation || n.scale) throw new Error(`${n.name} is rotated or scaled`);
    for (const p of g.meshes[n.mesh].primitives) { if (skip.test(g.materials[p.material].name)) continue;
      const base = P.length / 3; for (const v of read(p.attributes.POSITION)) P.push(v * 100); N.push(...read(p.attributes.NORMAL)); U.push(...read(p.attributes.TEXCOORD_0)); for (const v of read(p.indices)) I.push(base + v); } }
  const nv = P.length / 3; if (nv > 65535) throw new Error('too many vertices');
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  P.forEach((v, i) => { min[i % 3] = Math.min(min[i % 3], v); max[i % 3] = Math.max(max[i % 3], v); });
  const size = max.map((v, k) => v - min[k]), pos = new Uint16Array(nv * 4), nor = new Int8Array(nv * 4);
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { pos[i * 4 + k] = Math.round((P[i * 3 + k] - min[k]) / size[k] * 65535); nor[i * 4 + k] = Math.round(N[i * 3 + k] * 127); }
  fs.mkdirSync(path.join(out, id), { recursive: true });
  const buf = (t) => Buffer.from(t.buffer, t.byteOffset, t.byteLength);
  fs.writeFileSync(path.join(out, id, 'model.bin'), Buffer.concat([new Uint32Array([nv, I.length]), new Float32Array([...min, ...size]), pos, nor, new Float32Array(U), new Uint16Array(I)].map(buf)));
  for (const [name, file, q] of [['diff', 'diff', 88], ['nor', 'nor_gl', 86], ['arm', 'arm', 80]]) for (const [suffix, px] of [['', name === 'arm' ? 1024 : 2048], ['-1k', 1024]]) {
    if (name === 'arm' && suffix) continue; // one size of the occlusion, roughness and metal map is enough for every screen
    await sharp(path.join(dir, 'textures', `${tex}_${file}_2k.jpg`)).resize(px).webp({ quality: q, smartSubsample: true }).toFile(path.join(out, id, `${name}${suffix}.webp`)); }
  console.log(id, nv, 'vertices', I.length / 3, 'triangles', 'min', min.map((v) => v.toFixed(1)), 'size', size.map((v) => v.toFixed(1)));
}
