/* The desk corner around the keyboard: a wall close behind, a brass lamp, a candlestick, a mug, a small plant and a notebook. Everything here is out of sight (in the fog) by the time the camera reaches the keys, so none of
   it needs to fade. The flame photo and the three photographed props are streamed; the stage lights once they are in. */
import * as THREE from 'three';
import { tex } from '../textures.ts';
import { DESK_Y } from './board.ts';
import { loadProp, type Prop } from '../prop.ts';

export interface Corner {
  group: THREE.Group;
  lights: THREE.Group;
  /** Lights that belong to the corner; the walkthrough scales them with the rest of the lamp rig. */
  setLight: (k: number, now: number, still: boolean) => void;
  /** Resolves when the streamed props are in the scene. */
  arrived: Promise<void>;
}
interface CornerOptions { lampAt: THREE.Vector3; grain: THREE.Texture; blob: THREE.Texture; solo: string | null; onChange: () => void }

const mulberry = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A turned shape. `v` runs by distance along the profile (not by point), so a texture is not stretched on long walls;
    one texture tile covers `tile` cm both ways. */
const lathe = (pts: [number, number][], seg = 64, tile = 0): THREE.LatheGeometry => {
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  if (!tile) return g;
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const uv = g.attributes.uv!, girth = 2 * Math.PI * Math.max(...pts.map((p) => p[0]));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * girth / tile, len[i % pts.length]! / tile);
  return g;
};

/** Soft blotches: where a hand has been. Used as a roughness map so metal and glaze are not evenly clean. */
const smudge = (seed: number, lo: number, hi: number) => tex(256, (g, n) => {
  const r = mulberry(seed); g.fillStyle = `rgb(0,${Math.round(lo * 255)},0)`; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 70; i++) { const x = r() * n, y = r() * n, s = 10 + r() * 46, v = Math.round((lo + (hi - lo) * r()) * 255);
    const rg = g.createRadialGradient(x, y, 0, x, y, s); rg.addColorStop(0, `rgba(0,${v},0,0.55)`); rg.addColorStop(1, `rgba(0,${v},0,0)`); g.fillStyle = rg; g.fillRect(x - s, y - s, s * 2, s * 2); }
}, { repeat: 1 });

export function buildCorner(o: CornerOptions): Corner {
  const group = new THREE.Group(), props: Record<string, THREE.Object3D> = {};
  const add = (name: string, obj: THREE.Object3D) => { props[name] = obj; obj.visible = !o.solo || o.solo === name; group.add(obj); return obj; };
  const shadows = (obj: THREE.Object3D) => obj.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.castShadow = m.receiveShadow = true; });
  const contact = (w: number, d: number, x: number, z: number, opacity = 0.7) => { // a soft dark patch where something meets the desk
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: o.blob, transparent: true, depthWrite: false, opacity }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, DESK_Y + 0.015, z); return m;
  };
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xb08d4f, metalness: 1, roughness: 1, roughnessMap: smudge(11, 0.22, 0.42), envMapIntensity: 1.25 });

  /* ---------- wall: plain warm plaster, close behind the desk. It only ever shows as a soft falloff of lamplight ---------- */
  const wallGrain = o.grain.clone(); wallGrain.repeat.set(40, 16); wallGrain.needsUpdate = true;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(420, 170), new THREE.MeshStandardMaterial({ color: 0x3a312b, roughness: 0.96, normalMap: wallGrain, normalScale: new THREE.Vector2(0.25, 0.25), envMapIntensity: 0.25 }));
  wall.position.set(-20, DESK_Y + 85, -46); wall.receiveShadow = true; add('wall', wall);

  /* ---------- lamp: a spun brass base in steps, a knurled dimmer, a reeded stem that leaves the top of the frame; the head is above it ---------- */
  const spun = new THREE.MeshPhysicalMaterial({ color: 0xb08d4f, metalness: 1, roughness: 1, roughnessMap: smudge(11, 0.24, 0.44), envMapIntensity: 1.3, anisotropy: 0.65 }); // turned on a lathe: highlights stretch round the disc
  const bronze = new THREE.MeshPhysicalMaterial({ color: 0x4a3823, metalness: 1, roughness: 0.42, envMapIntensity: 1.1 });
  const lamp = new THREE.Group(); lamp.position.set(-32, DESK_Y, -41);
  const plinth = new THREE.Mesh(lathe([[0, 0], [7.12, 0], [7.2, 0.08], [7.2, 0.5], [7.12, 0.6], [6.9, 0.62]], 128), bronze);
  const base = new THREE.Mesh(lathe([[7.0, 0.6], [7.08, 0.66], [7.1, 0.78], [7.1, 1.2], [7.04, 1.34], [6.9, 1.42], [6.3, 1.46], [6.22, 1.4], [6.12, 1.4], [6.04, 1.47], [4.6, 1.56], [4.52, 1.5], [4.42, 1.5], [4.34, 1.58], [2.9, 1.74], [2.7, 1.84], [2.62, 2.0], [2.6, 2.3], [2.5, 2.42], [2.0, 2.5], [1.55, 2.7], [1.28, 3.05], [1.12, 3.6], [1.06, 4.2]], 128), spun);
  const ridged = (r: number, h: number, count: number, deep: number, seg = 6) => { // a cylinder with ridges cut down its length: knurling when fine, reeding when broad
    const g = new THREE.CylinderGeometry(r, r, h, count * seg, 1, true), q = g.attributes.position!;
    for (let i = 0; i < q.count; i++) { const an = Math.atan2(q.getZ(i), q.getX(i)), k = r - deep * Math.pow(Math.abs(Math.sin(an * count / 2)), 1.6); q.setX(i, Math.cos(an) * k); q.setZ(i, Math.sin(an) * k); }
    g.computeVertexNormals(); return g;
  };
  const ring = (y: number, r: number, h: number, mat: THREE.Material) => { const m = new THREE.Mesh(lathe([[0.4, 0], [r - 0.07, 0], [r, 0.06], [r, h - 0.06], [r - 0.07, h], [0.4, h]], 64), mat); m.position.y = y; return m; };
  const dimmer = new THREE.Mesh(ridged(1.2, 0.85, 44, 0.07), brass); dimmer.position.y = 4.75;
  const reach = o.lampAt.clone().sub(lamp.position);
  const reeds = new THREE.Mesh(ridged(0.56, 27, 14, 0.1, 8), brass); reeds.position.y = 5.7 + 13.5;
  const arm = new THREE.CatmullRomCurve3([[0, 32, 0], [0, 34, 0], [0.02, 36, 0.3], [reach.x * 0.25, reach.y + 3.5, reach.z * 0.3], [reach.x * 0.7, reach.y + 6, reach.z * 0.72], [reach.x, reach.y + 4, reach.z]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
  const stem = new THREE.Mesh(new THREE.TubeGeometry(arm, 60, 0.52, 20, false), brass);
  // The shade, in case a tall window ever shows it: spun brass outside, white enamel inside.
  const shadeOut = new THREE.Mesh(lathe([[1.1, 5.6], [2.6, 5.3], [5.2, 3.8], [7.4, 1.2], [8.5, -1.6], [8.7, -2.0], [8.55, -2.15]], 72), brass);
  const shadeIn = new THREE.Mesh(lathe([[8.5, -2.1], [8.3, -1.6], [7.2, 1.1], [5.0, 3.6], [2.5, 5.1], [0, 5.3]], 72), new THREE.MeshStandardMaterial({ color: 0xfff4e0, emissive: 0xffd9a8, emissiveIntensity: 2.2, roughness: 0.6, side: THREE.BackSide }));
  const head = new THREE.Group(); head.add(shadeOut, shadeIn); head.position.copy(reach).add(new THREE.Vector3(0, 1.5, 0)); head.rotation.set(0.42, 0, -0.5);
  lamp.add(plinth, base, ring(4.15, 1.3, 0.22, brass), dimmer, ring(5.15, 1.3, 0.22, brass), ring(5.37, 0.86, 0.34, bronze), reeds, stem, head); shadows(lamp); shadeIn.castShadow = false; shadeOut.castShadow = false;
  const lampFoot = contact(21, 21, 0, 0, 0.75); lampFoot.position.set(0, 0.015, 0); lamp.add(lampFoot);
  add('lamp', lamp);

  /* ---------- candle: an aged brass candlestick (Poly Haven, CC0), its candle part burned ---------- */
  const candle = new THREE.Group(), tall = innerWidth < innerHeight, CANDLE = tall ? 0.34 : 0.52, FS = CANDLE / 0.52, WAX = 20.2, BURN = 0.36; // on a phone it stands smaller and nearer, so its flame clears the logo
  if (tall) candle.position.set(-3.6, DESK_Y, -22); else candle.position.set(-12.5, DESK_Y, -29);
  const waxTop = (y: number) => (y > 32.4 ? y - (32.4 - WAX) * (1 - BURN) : y > WAX ? WAX + (y - WAX) * BURN : y); // the candle is shorter, its tip and wick keep their shape
  const FLAME = new THREE.Vector3(0, waxTop(34.4) * CANDLE, 0);
  const candleFoot = contact(10, 10, 0, 0, 0.8); candleFoot.position.set(0, 0.015, 0); candle.add(candleFoot);
  const flameMat = new THREE.SpriteMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false });
  const flame = new THREE.Sprite(flameMat); flame.scale.set(1.7 * FS, 3.5 * FS, 1); flame.center.set(0.5, 0.12); flame.position.copy(FLAME).y -= 0.25; candle.add(flame);
  const candleLight = new THREE.PointLight(0xff9d4d, 0, 90, 2); const lights = new THREE.Group(); // kept apart from the props: hiding a light would make every material recompile mid-scroll
  candleLight.position.copy(FLAME).add(new THREE.Vector3(0, 1.6, 0)).add(candle.position); lights.add(candleLight);
  add('candle', candle);

  /* ---------- mug: wheel-thrown stoneware, the clay left bare at the foot, coffee in it ---------- */
  const mug = new THREE.Group(); mug.position.set(-39, DESK_Y, -19.5); mug.rotation.y = 0.55;
  const wall2 = new THREE.CatmullRomCurve3(([[2.75, 0], [3.1, 0.06], [3.3, 0.4], [3.75, 1.2], [4.15, 2.4], [4.3, 3.9], [4.24, 5.6], [4.12, 7.0], [4.16, 7.9], [4.2, 8.2], [4.12, 8.36], [3.98, 8.38], [3.86, 8.26], [3.8, 7.8], [3.78, 6.6], [3.84, 4.4], [3.6, 2.4], [2.6, 1.2], [0.01, 1.0]] as [number, number][]).map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  const prof = wall2.getSpacedPoints(220), OUT = prof.findIndex((q) => q.x < 4.05 && q.y > 8.3) / 220; // v below OUT is the outside wall
  const bodyGeo = new THREE.LatheGeometry(prof.map((q) => new THREE.Vector2(q.x, q.y)), 144);
  { const q = bodyGeo.attributes.position!; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), an = Math.atan2(z, x); // the finger rings left by throwing, and a rim that is not quite level
      const k = 1 + 0.0034 * Math.sin(y * 5.2 + an + 1.3 * Math.sin(y * 1.7)) * (0.6 + 0.4 * Math.sin(y * 2.3 + 1)) * THREE.MathUtils.smoothstep(y, 0.8, 2) + 0.004 * Math.sin(an * 2 + 0.6); q.setXYZ(i, x * k, y + 0.05 * Math.sin(an + 1.1) * THREE.MathUtils.smoothstep(y, 6, 8.3), z * k); }
    for (let i = 0; i < bodyGeo.attributes.uv!.count; i++) bodyGeo.attributes.uv!.setY(i, (i % prof.length) / (prof.length - 1));
    bodyGeo.computeVertexNormals();
    const nn = bodyGeo.attributes.normal!, row = prof.length, last = row * 144; for (let j = 0; j < row; j++) nn.setXYZ(last + j, nn.getX(j), nn.getY(j), nn.getZ(j)); } // close the seam
  const edgeAt = (u: number) => OUT * (0.235 + 0.018 * Math.sin(u * 12.566 + 1) + 0.012 * Math.sin(u * 31.416) + 0.008 * Math.sin(u * 69.1 + 2)); // where the glaze stopped running
  const rm = mulberry(77), glazeMap = tex(1024, (g, n) => {
    const Y = (v: number) => n * (1 - v); g.fillStyle = '#e2d6be'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 90; i++) { const x = rm() * n, y = rm() * n, s = 40 + rm() * 130, rg = g.createRadialGradient(x, y, 0, x, y, s); rg.addColorStop(0, i % 3 ? 'rgba(196,176,142,0.3)' : 'rgba(240,232,214,0.35)'); rg.addColorStop(1, 'rgba(196,176,142,0)'); g.fillStyle = rg; g.fillRect(x - s, y - s, s * 2, s * 2); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${74 + rm() * 40},${46 + rm() * 26},${26 + rm() * 18},${0.18 + rm() * 0.55})`; g.beginPath(); g.ellipse(rm() * n, rm() * n, 0.4 + rm() * rm() * 2.4, 0.4 + rm() * rm() * 1.6, 0, 0, 6.3); g.fill(); }
    const lip = g.createLinearGradient(0, Y(OUT + 0.035), 0, Y(OUT - 0.045)); lip.addColorStop(0, 'rgba(120,70,34,0)'); lip.addColorStop(0.45, 'rgba(120,70,34,0.85)'); lip.addColorStop(0.62, 'rgba(133,82,42,0.6)'); lip.addColorStop(1, 'rgba(120,70,34,0)'); g.fillStyle = lip; g.fillRect(0, Y(OUT + 0.035), n, n * 0.08); // glaze runs thin over the rim and the iron shows
    for (let x = 0; x < n; x++) { const y = Y(edgeAt(x / n)); g.fillStyle = 'rgba(126,82,46,0.5)'; g.fillRect(x, y - 9, 1, 9); g.fillStyle = 'rgba(112,68,36,0.7)'; g.fillRect(x, y - 4, 1, 4); g.fillStyle = '#8d6a4b'; g.fillRect(x, y, 1, n - y); }
    for (let i = 0; i < 5200; i++) { const x = rm() * n, y = Y(edgeAt(x / n)) + 2 + rm() * n * 0.14; g.fillStyle = rm() > 0.5 ? `rgba(60,38,22,${rm() * 0.35})` : `rgba(196,160,122,${rm() * 0.3})`; g.fillRect(x, y, 1 + rm() * 2, 1 + rm()); }
  }, { srgb: true, repeat: 1 });
  const glazeRough = tex(512, (g, n) => { const Y = (v: number) => n * (1 - v), r = mulberry(23); g.fillStyle = 'rgb(0,62,0)'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 60; i++) { const x = r() * n, y = r() * n, s = 14 + r() * 60, v = 40 + r() * 60, rg = g.createRadialGradient(x, y, 0, x, y, s); rg.addColorStop(0, `rgba(0,${v},0,0.5)`); rg.addColorStop(1, `rgba(0,${v},0,0)`); g.fillStyle = rg; g.fillRect(x - s, y - s, s * 2, s * 2); }
    for (let x = 0; x < n; x++) { const y = Y(edgeAt(x / n)); g.fillStyle = 'rgb(0,225,0)'; g.fillRect(x, y, 1, n - y); } }, { repeat: 1 });
  const glaze = new THREE.MeshPhysicalMaterial({ map: glazeMap, roughness: 1, roughnessMap: glazeRough, envMapIntensity: 1.15, side: THREE.DoubleSide });
  const body = new THREE.Mesh(bodyGeo, glaze);
  const crema = tex(512, (g, n) => { const r = mulberry(9), c = n / 2, rg = g.createRadialGradient(c, c, 0, c, c, c); rg.addColorStop(0, '#1b0d06'); rg.addColorStop(0.8, '#1f1007'); rg.addColorStop(0.92, '#4a2a13'); rg.addColorStop(0.975, '#8a5a2e'); rg.addColorStop(1, '#5a3417'); g.fillStyle = rg; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 240; i++) { const an = r() * 6.283, d = c * (0.86 + 0.12 * Math.sqrt(r())), s = 0.8 + r() * r() * 4; g.strokeStyle = `rgba(190,138,84,${0.2 + r() * 0.5})`; g.lineWidth = 0.9; g.beginPath(); g.arc(c + Math.cos(an) * d, c + Math.sin(an) * d, s, 0, 6.3); g.stroke(); } }, { srgb: true });
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(3.8, 72), new THREE.MeshPhysicalMaterial({ map: crema, roughness: 0.07, envMapIntensity: 1.6 })); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 7.15;
  const loop = new THREE.CatmullRomCurve3([[3.9, 6.75, 0], [4.7, 7.05, 0], [5.9, 6.95, 0], [6.75, 6.1, 0], [6.8, 4.8, 0], [6.1, 3.5, 0], [5.0, 2.65, 0], [3.95, 2.35, 0]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), HS = 80, HR = 24;
  const handleGeo = new THREE.TubeGeometry(loop, HS, 0.4, HR, false);
  { const q = handleGeo.attributes.position!, uv = handleGeo.attributes.uv!, c = new THREE.Vector3(); // a pulled strap: wide and thin, swelling where it was pressed onto the wall
    for (let i = 0; i < q.count; i++) { const t = Math.floor(i / (HR + 1)) / HS, end = Math.pow(Math.abs(t * 2 - 1), 5), w = 1.75 - 0.35 * t + 1.0 * end, h = 0.82 + 0.85 * end; loop.getPointAt(t, c);
      q.setXYZ(i, c.x + (q.getX(i) - c.x) * h, c.y + (q.getY(i) - c.y) * h, q.getZ(i) * w); uv.setXY(i, 0.2 + uv.getX(i) * 0.5, OUT * (0.45 + 0.25 * uv.getY(i))); }
    handleGeo.computeVertexNormals(); }
  const handle = new THREE.Mesh(handleGeo, glaze);
  mug.add(body, coffee, handle); shadows(mug); coffee.castShadow = false; const mugFoot = contact(12, 12, 0, 0, 0.8); mugFoot.position.set(0, 0.015, 0); mug.add(mugFoot);
  add('mug', mug);

  /* ---------- a small succulent in a cream pot, and a leather notebook with a pen (models: Poly Haven, CC0) ---------- */
  const plant = new THREE.Group(); plant.position.set(4.6, DESK_Y + 2.32, -35.4); plant.rotation.y = 0.6; plant.scale.setScalar(0.5);
  const plantFoot = contact(21, 21, 0, 0, 0.6); plantFoot.position.set(0, 0.05, 0); plant.add(plantFoot); add('plant', plant);
  const book = new THREE.Group(); book.position.set(4.2, DESK_Y, -34.6); book.rotation.y = -1.28; const bookFoot = contact(24, 27, 0, 0, 0.75); bookFoot.position.set(0, 0.015, 0); book.add(bookFoot);
  add('book', book);

  /* ---------- lights ---------- */
  const spill = new THREE.PointLight(0xffc793, 0, 160, 2); spill.position.copy(o.lampAt).add(new THREE.Vector3(0, 2, -1)); lights.add(spill); // what escapes the shade: the glow on the wall
  const setLight = (k: number, now: number, still: boolean) => {
    const t = now / 1000, f = still ? 1 : 1 + 0.05 * Math.sin(t * 2.3) + 0.035 * Math.sin(t * 5.1 + 1.3) + 0.02 * Math.sin(t * 8.7 + 0.4); // a slow breath, never a strobe
    candleLight.intensity = 420 * k * f; spill.intensity = 60 * k;
    if (!still) { flame.scale.set(1.7 * FS * (1 + 0.03 * Math.sin(t * 3.7)), 3.5 * FS * (0.97 + 0.05 * (f - 1) * 10), 1); flame.material.rotation = 0.03 * Math.sin(t * 1.9) + 0.015 * Math.sin(t * 4.3); }
  };

  /* ---------- streamed: the flame photo (Poly Haven, CC0) ---------- */
  const texLoader = new THREE.TextureLoader();
  const flameIn = new Promise<void>((res) => texLoader.load('/assets/candle/flame.webp', (t) => { t.colorSpace = THREE.SRGBColorSpace; flameMat.map = t; flameMat.opacity = 1; flameMat.needsUpdate = true; res(); }, undefined, () => res()));
  const big = innerWidth >= 900;
  const photographed = (p: Prop, look: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ map: p.diff, normalMap: p.nor, roughnessMap: p.arm, metalnessMap: p.arm, aoMap: p.arm, roughness: 1, metalness: 1, side: THREE.DoubleSide, ...look });
  const place = (parent: THREE.Group, p: Prop, mat: THREE.Material) => { const m = new THREE.Mesh(p.geometry, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const candleIn = loadProp('brass_candleholders', big).then((p) => {
    if (!p) return;
    const q = p.geometry.attributes.position!; for (let i = 0; i < q.count; i++) q.setY(i, waxTop(q.getY(i)));
    const mat = photographed(p, { envMapIntensity: 1.5 });
    mat.onBeforeCompile = (sh) => { // light soaking down through the wax: only where the photo says "not metal", brightest under the flame
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat waxK = (1.0 - metalnessFactor) * smoothstep(${WAX.toFixed(1)}, ${waxTop(33).toFixed(1)}, vUp); totalEmissiveRadiance += vec3(1.0, 0.42, 0.13) * waxK * waxK * 0.75;`);
    };
    place(candle, p, mat).scale.setScalar(CANDLE);
  });
  const plantIn = loadProp('potted_plant_04', big).then((p) => { if (p) place(plant, p, photographed(p, { metalness: 0, metalnessMap: null, envMapIntensity: 1.1 })); });
  const bookIn = loadProp('binder_notebook', big).then((p) => { if (!p) return; const m = place(book, p, photographed(p, { color: 0xa87c5e, envMapIntensity: 1.1 })); m.position.set(-7.5, 0.2, 0); });
  const arrived = Promise.all([flameIn, candleIn, plantIn, bookIn]).then(() => o.onChange());
  return { group, lights, setLight, arrived };
}
