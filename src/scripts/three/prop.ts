/* Loads one photographed prop written by tools/props.mjs: a small geometry file and its three textures. Units are cm. */
import * as THREE from 'three';

export interface Prop { geometry: THREE.BufferGeometry; diff: THREE.Texture; nor: THREE.Texture; arm: THREE.Texture }

/** Resolves to null if any part fails, so the desk simply goes without that prop. `big` picks the 2048 px photos. */
export async function loadProp(id: string, big: boolean): Promise<Prop | null> {
  const base = `/assets/${id}`, loader = new THREE.TextureLoader();
  const photo = async (file: string, srgb = false) => { const t = await loader.loadAsync(`${base}/${file}.webp`); t.flipY = false; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const s = big ? '' : '-1k';
  try {
    const [buf, diff, nor, arm] = await Promise.all([fetch(`${base}/model.bin`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }), photo(`diff${s}`, true), photo(`nor${s}`), photo('arm')]);
    const [nv, ni] = new Uint32Array(buf, 0, 2) as unknown as [number, number], box = new Float32Array(buf, 8, 6);
    const q = new Uint16Array(buf, 32, nv * 4), n = new Int8Array(buf, 32 + nv * 8, nv * 4), pos = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = box[k]! + (q[i * 4 + k]! / 65535) * box[3 + k]!;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(n, 4, true));
    geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, 32 + nv * 12, nv * 2), 2));
    geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, 32 + nv * 20, ni), 1));
    return { geometry, diff, nor, arm };
  } catch { return null; }
}
