import * as THREE from 'three';
import { DOORS, LAMP_PLACES, LAMPS, PLAN } from './plan';
import {
  CAP_FRAGMENT, CAP_VERTEX, FLOOR_FRAGMENT, FLOOR_VERTEX, GLOBE_FRAGMENT, GLOBE_VERTEX, ROOMS_FRAGMENT, WALL_FRAGMENT, WALL_VERTEX,
} from './shaders';
import { createThings } from './things';

type Plane = [number, number];
const { long: FAR, wall: HIGH, low: LOW, thick: THICK, alcove: ALCOVE } = PLAN;

/** Triangles with any attributes, a corner at a time */
class Sheet {
  private readonly data = new Map<string, { size: number; list: number[] }>();
  private readonly index: number[] = [];
  private count = 0;
  /** Four corners, in order round the edge */
  quad(corners: Record<string, number[]>[]) {
    for (const corner of corners) for (const [name, value] of Object.entries(corner)) {
      if (!this.data.has(name)) this.data.set(name, { size: value.length, list: [] });
      this.data.get(name)!.list.push(...value);
    }
    const n = this.count;
    this.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    this.count += 4;
  }
  build() {
    const g = new THREE.BufferGeometry();
    for (const [name, { size, list }] of this.data) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    g.setIndex(this.index);
    return g;
  }
}

/** The outer wall as seen in the plan, from the far end of the first arm, round the corner, to the far end of the second */
const OUTER: Plane[] = (() => {
  const { from, to, deep } = ALCOVE;
  const arm: Plane[] = [[1 - FAR, 1], [1 - to, 1], [1 - to, 1 + deep], [1 - from, 1 + deep], [1 - from, 1]];
  return [...arm, [1, 1], ...arm.map(([x, y]): Plane => [y, x]).reverse()];
})();

/** The line of a wall, moved sideways by `by`, with its corners mitred */
function beside(line: Plane[], by: number): Plane[] {
  const normal = (a: Plane, b: Plane): Plane => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return line.map((p, i) => {
    const n = normal(line[Math.max(0, i - 1)], line[Math.max(1, i)]), m = normal(line[Math.min(line.length - 2, i)], line[Math.min(line.length - 1, i + 1)]);
    const k = by / (1 + n[0] * m[0] + n[1] * m[1]);
    return [p[0] + (n[0] + m[0]) * k, p[1] + (n[1] + m[1]) * k];
  });
}

/** Lamp places in the corridor: the first arm, then the second */
export const lampSpots = (): THREE.Vector3[] => [-1, 1].flatMap((arm) => LAMP_PLACES.map((e) => {
  const [a, b] = [1 - e, 1 - PLAN.lampOut];
  return arm < 0 ? new THREE.Vector3(a, b, PLAN.lampHigh) : new THREE.Vector3(b, a, PLAN.lampHigh);
}));

/** The numbers on the doors, one above the other */
function numbers(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [256, 440];
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, 256, 440);
  pen.fillStyle = '#fff';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.font = 'bold 92px Georgia, serif';
  // Lining figures in every browser: each is drawn to the same height
  DOORS.forEach(({ number }, i) => { pen.fillText(number, 128, 110 * i + 58, 236); });
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  return t;
}

export type Shared = Record<'uLamp' | 'uTall' | 'uPose' | 'uEdge' | 'uBox', THREE.IUniform>;

export function createBuilding(scene: THREE.Scene, shared: Shared) {
  const material = (vertexShader: string, fragmentShader: string, more: Record<string, THREE.IUniform> = {}) => new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms: { ...shared, ...more }, side: THREE.DoubleSide,
  });
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };

  // The floor: both arms with their shared corner, and the two alcoves
  const floor = new Sheet();
  const tile = (x0: number, y0: number, x1: number, y1: number, z = 0) => floor.quad([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => ({ position: [x, y, z] })));
  tile(1 - FAR, 0, 1, 1);
  tile(0, 1 - FAR, 1, 0);
  tile(1 - ALCOVE.to, 1, 1 - ALCOVE.from, 1 + ALCOVE.deep);
  tile(1, 1 - ALCOVE.to, 1 + ALCOVE.deep, 1 - ALCOVE.from);
  add(floor.build(), material(FLOOR_VERTEX, FLOOR_FRAGMENT));

  const plates = numbers();
  const walls = new Sheet();
  OUTER.forEach((a, i) => {
    const b = OUTER[i + 1];
    if (!b) return;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), face = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    const first = a[1] === 1 && b[1] === 1, second = a[0] === 1 && b[0] === 1;
    const far = (p: Plane) => (first ? 1 - p[0] : second ? 1 - p[1] : Math.hypot(p[0] - a[0], p[1] - a[1]));
    const corner = (p: Plane, z: number) => ({ position: [p[0], p[1], z], aFace: [...face, first ? -1 : second ? 1 : 0], aAlong: [far(p)] });
    walls.quad([corner(a, 0), corner(b, 0), corner(b, HIGH), corner(a, HIGH)]);
  });
  add(walls.build(), material(WALL_VERTEX, WALL_FRAGMENT, { uNumbers: { value: plates } }));

  // The tops of the walls, and the walls between the rooms
  const caps = new Sheet();
  const strip = (line: Plane[], by: number, z: number) => {
    const other = beside(line, by);
    line.slice(1).forEach((_, i) => caps.quad([
      { position: [...line[i], z], aAcross: [0] }, { position: [...line[i + 1], z], aAcross: [0] },
      { position: [...other[i + 1], z], aAcross: [1] }, { position: [...other[i], z], aAcross: [1] },
    ]));
    // The side towards the rooms
    other.slice(1).forEach((_, i) => caps.quad([[other[i], 0], [other[i + 1], 0], [other[i + 1], z], [other[i], z]].map(([p, h]) => ({ position: [...(p as Plane), h as number], aAcross: [-1] }))));
  };
  strip(OUTER, THICK, HIGH);
  strip([[1 - FAR, 0], [0, 0], [0, 1 - FAR]], -THICK, LOW);
  const between = (x0: number, y0: number, x1: number, y1: number, z: number) => {
    const ring: Plane[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    caps.quad(ring.map((p) => ({ position: [...p, z], aAcross: [0.6] })));
    ring.forEach((p, i) => { const q = ring[(i + 1) % 4]; caps.quad([[p, 0], [q, 0], [q, z], [p, z]].map(([c, h]) => ({ position: [...(c as Plane), h as number], aAcross: [-1] }))); });
  };
  for (const e of [1.72, 3.0, 4.4]) {
    between(1 - e - 0.025, 1 + THICK, 1 - e + 0.025, 5, HIGH);
    between(1 + THICK, 1 - e - 0.025, 5, 1 - e + 0.025, HIGH);
  }
  for (const e of [1.55, 3.1]) {
    between(-e - 0.025, -5, -e + 0.025, -THICK, LOW);
    between(-5, -e - 0.025, -THICK, -e + 0.025, LOW);
  }
  add(caps.build(), material(CAP_VERTEX, CAP_FRAGMENT));

  const moon = { value: 1 };
  const rooms = new Sheet();
  rooms.quad([[-12, -12], [12, -12], [12, 12], [-12, 12]].map((p) => ({ position: [...p, -0.02] })));
  add(rooms.build(), material(FLOOR_VERTEX, ROOMS_FRAGMENT, { uMoon: moon }));

  // Opal lamps
  const spots = lampSpots();
  const lit = new THREE.InstancedBufferAttribute(new Float32Array(LAMPS).fill(1), 1);
  const ball = new THREE.SphereGeometry(0.056, 28, 20);
  ball.setAttribute('aLit', lit);
  const globes = new THREE.InstancedMesh(ball, material(GLOBE_VERTEX, GLOBE_FRAGMENT), LAMPS);
  spots.forEach((p, i) => globes.setMatrixAt(i, new THREE.Matrix4().setPosition(p)));
  globes.frustumCulled = false;
  scene.add(globes);

  const things = createThings(scene, shared, spots);
  return {
    light(i: number, on: number) { lit.setX(i, on); lit.needsUpdate = true; },
    dispose() { plates.dispose(); things.dispose(); },
  };
}
