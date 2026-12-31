import * as THREE from 'three';

/** What things are made of, as the shader knows them */
const STUFF = { zinc: 0, brass: 1, iron: 2, soil: 3, lamp: 4, light: 5 } as const;

/** Joins shapes into one, each with its material */
function join(parts: [THREE.BufferGeometry, number][]): THREE.BufferGeometry {
  const at: number[] = [];
  const normal: number[] = [];
  const stuff: number[] = [];
  const index: number[] = [];
  for (const [g, kind] of parts) {
    const first = at.length / 3;
    const [p, n] = [g.getAttribute('position'), g.getAttribute('normal')];
    for (let i = 0; i < p.count; i++) {
      at.push(p.getX(i), p.getY(i), p.getZ(i));
      normal.push(n.getX(i), n.getY(i), n.getZ(i));
      stuff.push(kind);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) index.push(first + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) index.push(first + i);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  out.setAttribute('aStuff', new THREE.Float32BufferAttribute(stuff, 1));
  out.setIndex(index);
  return out;
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const rod = (r: number, h: number, x: number, y: number, z: number, along: 'x' | 'y' | 'z' = 'y') => {
  const g = new THREE.CylinderGeometry(r, r, h, 14, 1);
  if (along === 'x') g.rotateZ(Math.PI / 2);
  if (along === 'z') g.rotateX(Math.PI / 2);
  return g.translate(x, y, z);
};

/** A bed: a long iron trough with a rolled zinc lip, standing on short feet. `side` is −1 for the one on the left. */
export function trough(side: number, from: number, wide: number, front: number, back: number, high: number): THREE.BufferGeometry {
  const [long, middle] = [front - back, (front + back) / 2];
  const x = (d: number) => side * (from + d);
  return join([
    [box(0.05, high - 0.16, long, x(0), 0.16 + (high - 0.16) / 2, middle), STUFF.iron],
    [rod(0.055, long, x(0), high, middle, 'z'), STUFF.zinc],
    [rod(0.035, long, x(-0.02), 0.36, middle, 'z'), STUFF.zinc],
    [box(wide, 0.04, long, x(wide / 2), high - 0.14, middle), STUFF.soil],
    [box(wide, high - 0.16, 0.05, x(wide / 2), 0.16 + (high - 0.16) / 2, back), STUFF.zinc],
  ]);
}

/** The trolley that brings each lot, with its bucket. It stands at the origin. */
export function trolley(rim: number): THREE.BufferGeometry {
  const outline: [number, number][] = [[0.50, 0.62], [0.52, 0.62], [0.60, 1.2], [0.625, 1.22], [0.625, 1.28], [0.62, 1.3], [0.74, rim - 0.10], [0.77, rim - 0.09], [0.79, rim - 0.04], [0.77, rim], [0.73, rim - 0.02], [0.60, 1.2]];
  const parts: [THREE.BufferGeometry, number][] = [
    [new THREE.LatheGeometry(outline.map(([x, y]) => new THREE.Vector2(x, y)), 56), STUFF.zinc],
    [new THREE.CylinderGeometry(0.70, 0.70, 0.02, 40).translate(0, rim - 0.26, 0), STUFF.soil],
    [box(1.9, 0.07, 2.3, 0, 0.57, 0), STUFF.iron],
    [box(1.96, 0.12, 0.05, 0, 0.55, 1.16), STUFF.zinc],
  ];
  for (const sx of [-0.8, 0.8]) for (const sz of [-0.95, 0.95]) {
    parts.push([rod(0.19, 0.1, sx, 0.19, sz, 'x'), STUFF.iron], [box(0.05, 0.35, 0.09, sx * 0.9, 0.4, sz), STUFF.iron]);
  }
  for (const sx of [-0.85, 0.85]) parts.push([rod(0.035, 2.6, sx, 1.85, -1.1), STUFF.iron]);
  parts.push([rod(0.035, 1.7, 0, 3.15, -1.1, 'x'), STUFF.iron]);
  return join(parts);
}

/** What carries the clock: a round housing, and an iron post with a foot */
export function clockStand(radius: number, high: number): THREE.BufferGeometry {
  return join([
    [new THREE.CylinderGeometry(radius * 1.05, radius * 1.0, 0.5, 90, 1, true).rotateX(Math.PI / 2).translate(0, high, -0.28), STUFF.iron],
    [rod(0.13, high - radius, 0, (high - radius) / 2, -0.3), STUFF.iron],
    [new THREE.CylinderGeometry(0.2, 0.62, 0.3, 40).translate(0, 0.15, -0.3), STUFF.iron],
    [new THREE.SphereGeometry(0.2, 24, 16).translate(0, high - radius - 0.12, -0.3), STUFF.brass],
  ]);
}

/** A brass rail beside a bed. It is drawn at the height of the bed's average price. */
export function rail(front: number, back: number): THREE.BufferGeometry {
  const parts: [THREE.BufferGeometry, number][] = [[rod(0.05, front - back, 0, 0, (front + back) / 2, 'z'), STUFF.brass]];
  for (let z = back; z <= front; z += 4) parts.push([rod(0.028, 5, 0, -2.5, z), STUFF.brass], [new THREE.SphereGeometry(0.085, 20, 12).translate(0, 0, z), STUFF.brass]);
  return join(parts);
}

const LAMP_HEIGHT = 9.3;
/** Pairs of hanging lamps down the hall, one over each pool of light */
export function lamps(aside: number): THREE.BufferGeometry {
  const shade: [number, number][] = [[0.10, 0.62], [0.14, 0.60], [0.20, 0.42], [0.62, 0.10], [0.72, 0.0], [0.70, 0.0], [0.60, 0.09]];
  const parts: [THREE.BufferGeometry, number][] = [];
  for (const z of [-3, -12, -21, -30]) for (const x of [-aside, aside]) {
    parts.push(
      [new THREE.LatheGeometry(shade.map(([r, y]) => new THREE.Vector2(r, y)), 36).translate(x, LAMP_HEIGHT, z), STUFF.iron],
      [new THREE.SphereGeometry(0.30, 20, 12).translate(x, LAMP_HEIGHT + 0.10, z), STUFF.lamp],
      [rod(0.02, 8, x, LAMP_HEIGHT + 4.6, z), STUFF.iron],
    );
  }
  return join(parts);
}

/** A brass post in the middle of the aisle, 1 high, on which the two averages meet */
export function post(): THREE.BufferGeometry {
  return join([[rod(0.026, 1, 0, 0.5, 0), STUFF.brass], [new THREE.CylinderGeometry(0.10, 0.30, 0.02, 32).translate(0, 0.01, 0), STUFF.brass]]);
}

/** A level thread of light from the middle outwards, with a bead where it meets the post */
export function thread(side: number, long: number): THREE.BufferGeometry {
  return join([
    [rod(0.016, long, (side * long) / 2, 0, 0, 'x'), STUFF.light],
    [new THREE.SphereGeometry(0.055, 18, 12).translate(side * 0.10, 0, 0), STUFF.light],
  ]);
}
