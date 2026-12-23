/* The key switch (stops 1 and 2): two hollow mouldings, the stem, the spring and the two contact leaves.
   1 unit is about 10 mm. Every part keeps the origin and the overall size the timeline poses it by. */
import * as THREE from 'three';
import { roundBox, loop, sweep, face, join, strip } from '../geometry.ts';

export interface SwitchMats { top: THREE.Material; bottom: THREE.Material; stem: THREE.Material; spring: THREE.Material; contactA: THREE.Material; contactB: THREE.Material; pin: THREE.Material; post: THREE.Material; lens: THREE.Material; hollow: THREE.Material; cap: THREE.Material }

const at = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.translate(x, y, z);

/** Top moulding: a sloped shell with a collared opening for the stem, a light window and four latch legs. y 0..0.55. */
function topShell(): THREE.BufferGeometry {
  const body = loop(1.12, 1.12, 0.12), hole = loop(0.78, 0.62, 0.05, 6);
  const legs = [-0.36, 0.36].flatMap((x) => [-1, 1].flatMap((s) => [
    at(roundBox(0.2, 0.2, 0.045, 0.014, { seg: [6, 6, 3] }), x, -0.19, s * 0.625),
    at(roundBox(0.2, 0.045, 0.075, 0.014, { seg: [6, 3, 4] }), x, -0.19, s * 0.645), // the hook that snaps under the lower half
  ]));
  return join([
    sweep(body, [[0.08, 0], [0.13, 0], [0.14, 0.01], [0.14, 0.055], [0.125, 0.07], [0.105, 0.075], [0.03, 0.41], [0.015, 0.45], [-0.01, 0.48], [-0.04, 0.49]]),
    face(body, 0.49, hole, -0.04, 0.05),
    sweep(hole, [[0.05, 0.49], [0.05, 0.535], [0.038, 0.55], [0.012, 0.55], [0, 0.538], [0, 0.2]]),
    sweep(body, [[-0.09, 0.43], [-0.03, 0.4], [0.05, 0.07], [0.08, 0]]), // the inside of the wall
    ...[-0.42, 0.42].map((x) => at(roundBox(0.03, 0.03, 0.62, 0.01, { seg: [3, 3, 6] }), x * 1.12, 0.482, 0)), // moulded ribs on the roof
    ...legs,
  ]);
}

/** Lower moulding: an open tray with a flange, a spring tube and its webs. y -0.375..0.375. */
function bottomShell(): THREE.BufferGeometry {
  const body = loop(1.4, 1.4, 0.09);
  const tube = new THREE.LatheGeometry([[0.29, -0.31], [0.262, -0.28], [0.262, 0.03], [0.25, 0.045], [0.235, 0.045], [0.224, 0.03], [0.224, -0.31]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
  const webs = [0, 1, 2, 3].map((i) => { const g = at(roundBox(0.34, 0.22, 0.03, 0.01, { seg: [6, 4, 3] }), 0.43, -0.31, 0); g.rotateY(i * Math.PI / 2 + Math.PI / 4); return g; });
  const clips = [-1, 1].flatMap((s) => [
    at(roundBox(0.05, 0.16, 0.34, 0.016, { seg: [4, 5, 8] }), s * 0.712, 0, 0),
    at(roundBox(0.03, 0.3, 0.03, 0.01, { seg: [3, 6, 3] }), s * 0.707, -0.1, 0.23),
    at(roundBox(0.03, 0.3, 0.03, 0.01, { seg: [3, 6, 3] }), s * 0.707, -0.1, -0.23),
  ]);
  return join([
    sweep(body, [[-0.05, -0.375], [-0.015, -0.36], [0, -0.33], [0, 0.2], [0.012, 0.212], [0.07, 0.212], [0.08, 0.222], [0.08, 0.272], [0.07, 0.284], [0.012, 0.284], [0, 0.296], [0, 0.355], [-0.012, 0.372], [-0.05, 0.375], [-0.07, 0.36], [-0.07, -0.3]]),
    at(roundBox(1.31, 0.07, 1.31, 0.02, { seg: [6, 3, 6] }), 0, -0.375, 0),
    tube, ...webs, ...clips,
    ...[-0.1, 0.1].map((z) => at(roundBox(0.3, 0.34, 0.03, 0.01, { seg: [5, 6, 3] }), 0.5, -0.31, z * 2.3)), // walls that hold the contact leaves
  ]);
}

/** The stem: a cross for the cap, a stepped body with guide rails, two sloped legs that work the contact, and a pole down the spring. */
function stemShape(): THREE.BufferGeometry {
  const legSide = new THREE.Shape([[0, 0.16], [0.075, 0.16], [0.075, 0.03], [0.02, -0.1], [0, -0.1]].map(([x, y]) => new THREE.Vector2(x, y)));
  const leg = (z: number) => { const g = new THREE.ExtrudeGeometry(legSide, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3 }); return at(g, 0.235, 0, z - 0.035); };
  const pole = new THREE.LatheGeometry([[0, -0.5], [0.05, -0.5], [0.085, -0.47], [0.095, -0.43], [0.1, 0.02], [0.13, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
  return join([
    at(roundBox(0.4, 0.2, 0.115, 0.022, { seg: [10, 6, 6] }), 0, 0.55, 0), at(roundBox(0.115, 0.2, 0.4, 0.022, { seg: [6, 6, 10] }), 0, 0.55, 0), // the cross
    at(roundBox(0.62, 0.07, 0.5, 0.022, { seg: [12, 5, 10] }), 0, 0.49, 0),   // the shoulder that stops against the roof
    at(roundBox(0.5, 0.44, 0.44, 0.03, { seg: [12, 26, 10] }), 0, 0.055, 0),
    at(roundBox(0.54, 0.075, 0.48, 0.02, { seg: [12, 5, 10] }), 0, 0, 0),     // the skirt
    ...[-1, 1].map((s) => at(roundBox(0.12, 0.42, 0.05, 0.014, { seg: [5, 8, 4] }), 0, 0.05, s * 0.232)), // guide rails, front and back
    ...[-1, 1].flatMap((s) => [-1, 1].map((x) => at(roundBox(0.03, 0.36, 0.03, 0.01, { seg: [3, 7, 3] }), x * 0.19, 0.09, s * 0.222))),
    leg(-0.13), leg(0.13), pole,
  ]);
}

/** Baked shade where parts meet: under the shoulder, above the skirt and at the foot of the cross. */
function shadeStem(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.attributes.position!, c = new Float32Array(p.count * 3), dip = (y: number, a: number, w: number) => Math.max(0, 1 - Math.abs(y - a) / w);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), out = Math.max(Math.abs(p.getX(i)) / 0.31, Math.abs(p.getZ(i)) / 0.25);
    const k = 1 - 0.72 * (out < 0.99 && y < 0.5 ? dip(y, 0.49, 0.14) ** 1.5 : 0) - 0.5 * (y > 0.075 ? dip(y, 0.075, 0.07) : 0) - 0.55 * (y > 0.555 ? dip(y, 0.56, 0.07) : 0) - (y < -0.02 ? 0.35 : 0);
    c[i * 3] = k; c[i * 3 + 1] = k ** 1.25; c[i * 3 + 2] = k ** 1.5; // shade in plastic goes warmer, not greyer
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}

/** One contact: a stamped foot and blade that splits into two sprung fingers, with a small crosspoint bar at the touch height. */
function leaf(foot: number, top: [number, number][], touch: [number, number], up: boolean): THREE.BufferGeometry {
  const t = 0.034;
  const blade = strip([[foot * 1.15, 0.022], [foot * 0.35, 0.022], [0, 0.07], [0, 0.17], [0, 0.27]], t, 0.38);
  const fingers = [-0.115, 0.115].map((z) => at(strip([[0, 0.24], [0, 0.3], ...top], t, 0.13), 0, 0, z));
  const bar = new THREE.CapsuleGeometry(0.022, up ? 0.07 : 0.2, 5, 14); if (!up) bar.rotateX(Math.PI / 2);
  const bars = up ? [-0.115, 0.115].map((z) => at(bar.clone(), touch[0], touch[1], z)) : [at(bar.clone(), touch[0], touch[1], 0)];
  const stake = [-0.12, 0.12].map((z) => { const g = new THREE.CylinderGeometry(0.03, 0.034, 0.018, 20); return at(g, foot * 0.8, 0.046, z); }); // the staked heads that fix the foot
  bar.dispose();
  return join([blade, ...fingers, ...bars, ...stake]);
}

/** The cap's hollow underside: the round socket the cross pushes into. Hangs at the cap's own base (y 0). */
function capUnderside(cap: THREE.Material, hollow: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), hollow); dark.rotation.x = Math.PI / 2; dark.position.y = -0.002; g.add(dark);
  const ring = new THREE.LatheGeometry([[0.17, 0.0], [0.17, -0.045], [0.18, -0.055], [0.265, -0.055], [0.275, -0.045], [0.275, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
  g.add(new THREE.Mesh(ring, cap));
  return g;
}

export function buildSwitch(m: SwitchMats) {
  const add = (g: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, order = 0) => { const o = new THREE.Mesh(geo, mat); o.renderOrder = order; g.add(o); return o; };
  const topH = new THREE.Group(), botH = new THREE.Group(), stem = new THREE.Group();
  const top = add(topH, topShell(), m.top, 2); top.position.y = -0.25;
  const lens = add(topH, roundBox(0.34, 0.03, 0.1, 0.012, { seg: [8, 3, 5] }), m.lens, 3); lens.position.set(0, 0.235, 0.435);

  add(botH, bottomShell(), m.bottom, 2);
  const blade = roundBox(0.11, 0.34, 0.05, 0.014, { taper: 0.45, seg: [6, 10, 5] }); blade.rotateX(Math.PI); // tapered so it finds its hole
  [[-0.38, 0.2], [0.24, -0.34]].forEach(([x, z]) => add(botH, blade, m.pin).position.set(x!, -0.37, z!));
  add(botH, new THREE.LatheGeometry([[0, -0.29], [0.15, -0.29], [0.185, -0.255], [0.195, -0.22], [0.195, -0.03], [0.225, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 40), m.post).position.y = -0.375;

  add(stem, shadeStem(stemShape()), m.stem);

  // The spring: ground steel wire, its first and last turns closed up so it sits flat. Only the open turns squash.
  const H = 0.975, BASE = -0.9, TURNS = 10, CLOSED = 1.25, WIRE = 0.024, SEG = 460, RAD = 10;
  const heightAt = (t: number, s: number) => {
    const n = t * TURNS, end = WIRE * 2.05 * CLOSED, open = H * s - end * 2;
    return n < CLOSED ? n * WIRE * 2.05 : n > TURNS - CLOSED ? H * s - (TURNS - n) * WIRE * 2.05 : end + open * (n - CLOSED) / (TURNS - CLOSED * 2);
  };
  class Helix extends THREE.Curve<THREE.Vector3> {
    constructor() { super(); }
    override getPoint(t: number, o = new THREE.Vector3()) { const a = t * Math.PI * 2 * TURNS; return o.set(Math.cos(a) * 0.185, heightAt(t, 1), Math.sin(a) * 0.185); }
    override getPointAt(t: number, o?: THREE.Vector3) { return this.getPoint(t, o); }
  }
  const springGeo = new THREE.TubeGeometry(new Helix(), SEG, WIRE, RAD, false);
  const pos = springGeo.attributes.position as THREE.BufferAttribute, rest = pos.array.slice();
  const spring = new THREE.Mesh(springGeo, m.spring); spring.position.y = BASE;
  let scale = 1;
  const setSpring = (s: number) => {
    if (Math.abs(s - scale) < 1e-4) return; scale = s;
    for (let i = 0; i <= SEG; i++) { const dy = heightAt(i / SEG, s) - heightAt(i / SEG, 1); for (let j = 0; j <= RAD; j++) { const k = i * (RAD + 1) + j; pos.setY(k, rest[k * 3 + 1]! + dy); } }
    pos.needsUpdate = true;
  };

  const contactA = new THREE.Mesh(leaf(-0.13, [[0.004, 0.42], [0.024, 0.52], [0.022, 0.58], [-0.012, 0.66]], [0.036, 0.52], true), m.contactA);
  const contactB = new THREE.Mesh(leaf(0.13, [[0, 0.4], [-0.012, 0.5], [0.012, 0.56]], [-0.03, 0.5], false), m.contactB);
  contactA.position.y = contactB.position.y = -0.74;

  return { topH, botH, stem, spring, setSpring, contactA, contactB, underside: capUnderside(m.cap, m.hollow), SPRING_H: H, SPRING_BASE: BASE, springScale: () => scale };
}
