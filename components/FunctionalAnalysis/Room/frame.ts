import * as THREE from 'three';
import type { Grid } from '@/lib/functional-analysis/veil';

/** How much higher than elsewhere the hoop is bent, to the left and towards us */
export const raised = (g: Grid, x: number, y: number) => {
  const [a, b] = [(x - 0.72 * g.x0) / 0.95, (y + 0.72 * g.y0) / 0.62];
  return 0.50 * Math.exp(-a * a - b * b) + 0.05 * (1 + Math.sin((2.2 * x) / -g.x0 + 0.6));
};
/** Places round the hoop, with the direction out of it and the way along it */
function round(g: Grid, steps: number) {
  const places: { at: THREE.Vector3; out: THREE.Vector3; far: number }[] = [];
  let far = 0;
  for (let i = 0; i <= steps; i++) {
    const w = (2 * Math.PI * i) / steps, [c, s] = [Math.cos(w), Math.sin(w)], [x, y] = [-g.x0 * c, -g.y0 * s];
    const at = new THREE.Vector3(x, raised(g, x, y), y);
    if (i) far += at.distanceTo(places[i - 1].at);
    places.push({ at, out: new THREE.Vector3(c / -g.x0, 0, s / -g.y0).normalize(), far });
  }
  return places;
}
const built = (place: number[], index: number[], more: Record<string, [number[], number]>) => {
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  for (const [name, [data, size]] of Object.entries(more)) body.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
  body.setIndex(index);
  return body;
};
/** The bent hoop of dark wood that holds the edge */
export function hoopOf(g: Grid): THREE.BufferGeometry {
  const ring = round(g, 360), SIDES = 14, R = 0.021;
  const [place, normal, index]: [number[], number[], number[]] = [[], [], []];
  const [along, side, up] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  ring.forEach(({ at }, i) => {
    along.copy(ring[(i + 1) % 360].at).sub(ring[(i + 359) % 360].at).normalize();
    side.crossVectors(along, up.set(0, 1, 0)).normalize();
    up.crossVectors(side, along);
    for (let k = 0; k <= SIDES; k++) {
      const w = (2 * Math.PI * k) / SIDES, [c, s] = [Math.cos(w), Math.sin(w)];
      const n = [side.x * c + up.x * s, side.y * c + up.y * s, side.z * c + up.z * s];
      place.push(at.x + R * n[0], at.y + R * n[1], at.z + R * n[2]);
      normal.push(...n);
      if (i && k) { const q = i * (SIDES + 1) + k; index.push(q, q - 1, q - SIDES - 2, q, q - SIDES - 2, q - SIDES - 1); }
    }
  });
  return built(place, index, { normal: [normal, 3] });
}
/** The spare cloth past the hoop. Its shader lets it fall in folds. */
export function hemOf(g: Grid, steps: number): THREE.BufferGeometry {
  const DOWN = 22, ring = round(g, steps);
  const [place, out, hem, index]: [number[], number[], number[], number[]] = [[], [], [], []];
  ring.forEach(({ at, out: o, far }, i) => {
    for (let k = 0; k <= DOWN; k++) {
      place.push(at.x, at.y, at.z);
      out.push(o.x, o.y, o.z);
      // The folds close up when they come round again
      hem.push((far / ring[steps].far) * 2 * Math.PI, k / DOWN);
      if (i && k) { const q = i * (DOWN + 1) + k; index.push(q, q - 1, q - DOWN - 2, q, q - DOWN - 2, q - DOWN - 1); }
    }
  });
  return built(place, index, { aOut: [out, 3], aHem: [hem, 2] });
}
/** A flat mesh with a corner at each place of the grid, `finer` times as many each way */
export function meshOf(g: Grid, finer = 1): THREE.BufferGeometry {
  const [nx, ny] = [(g.nx - 1) * finer + 1, (g.ny - 1) * finer + 1];
  const uv = new Float32Array(nx * ny * 2), index = new Uint32Array((nx - 1) * (ny - 1) * 6);
  for (let j = 0, k = 0, n = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
    uv[2 * k] = i / (nx - 1);
    uv[2 * k + 1] = j / (ny - 1);
    if (i && j) { index.set([k, k - nx - 1, k - 1, k, k - nx, k - nx - 1], n); n += 6; }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nx * ny * 3), 3));
  mesh.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  mesh.setIndex(new THREE.BufferAttribute(index, 1));
  return mesh;
}
