import * as THREE from 'three';

/** A tube with `long` pieces along it and `round` about it, for many ropes at once. y goes round, x runs along. */
export function tube(long: number, round: number): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry(), at: number[] = [], index: number[] = [];
  for (let i = 0; i <= long; i++) for (let j = 0; j <= round; j++) {
    // A tenth of the pieces are kept for the tassel at the end
    const x = i <= long - 12 ? (0.9 * i) / (long - 12) : 0.9 + (0.1 * (i - long + 12)) / 12;
    at.push(x, j / round, 0);
    if (i < long && j < round) { const a = i * (round + 1) + j, b = a + round + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  return g;
}
/** A flat band, to see the same ropes from above */
export function band(long: number): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry(), at: number[] = [], index: number[] = [];
  for (let i = 0; i <= long; i++) { at.push(i / long, -1, 0, i / long, 1, 0); if (i < long) { const a = 2 * i; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  return g;
}

/** Room for a number of ropes: their tracks and heights, and what the shaders are told about each */
export function createRack(ropes: number, places: number) {
  const track = new Float32Array(ropes * places * 2), high = new Float32Array(ropes * places);
  const seen = new Float32Array(ropes * places * 2);
  const trackMap = new THREE.DataTexture(seen, places, ropes, THREE.RGFormat, THREE.FloatType);
  const highMap = new THREE.DataTexture(high, places, ropes, THREE.RedFormat, THREE.FloatType);
  for (const t of [trackMap, highMap]) { t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; }
  const data = { aRope: 4, aNow: 1, aDye: 3, aDye2: 3 };
  const put = Object.fromEntries(Object.entries(data).map(([name, size]) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(ropes * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    return [name, a];
  })) as Record<keyof typeof data, THREE.InstancedBufferAttribute>;
  return {
    /** Tracks in the plan, x and y by turns */
    track, high, put, trackMap, highMap,
    wear(g: THREE.InstancedBufferGeometry) { for (const [name, a] of Object.entries(put)) g.setAttribute(name, a); g.instanceCount = ropes; return g; },
    setRope(i: number, length: number, thick: number, held: boolean) { put.aRope.setXYZW(i, i, length, thick, held ? 1 : 0); put.aRope.needsUpdate = true; },
    setDye(i: number, a: THREE.Color, b: THREE.Color) { put.aDye.setXYZ(i, a.r, a.g, a.b); put.aDye2.setXYZ(i, b.r, b.g, b.b); put.aDye.needsUpdate = put.aDye2.needsUpdate = true; },
    /** After a track has been changed: the picture has z where the plan has −y */
    sent() { for (let k = 0; k < track.length; k += 2) { seen[k] = track[k]; seen[k + 1] = -track[k + 1]; } trackMap.needsUpdate = true; },
    dispose() { trackMap.dispose(); highMap.dispose(); },
  };
}
