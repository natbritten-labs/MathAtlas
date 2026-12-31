import * as THREE from 'three';
import { BAKE_FRAGMENT, BAKE_VERTEX } from './paint';

type Outline = [number, number][];
interface Species {
  name: string;
  about: string;
  /** Right half of each wing, from the leading edge at the root round to the trailing edge. The body lies along x = 0. */
  fore: Outline;
  hind: Outline;
}

/** The order is that of the numbers on the tiles, from 1 */
export const MOTHS: Species[] = [
  {
    name: 'Luna moth', about: 'Actias luna, from North America. The grown moth has no working mouth, and lives for about a week.',
    fore: [[0, 0.135], [0.07, 0.2], [0.19, 0.222], [0.31, 0.158], [0.392, 0.086], [0.362, 0.03], [0.3, -0.03], [0.245, -0.072], [0.1, -0.045], [0, -0.01]],
    hind: [[0, 0.05], [0.15, 0.05], [0.262, 0.0], [0.288, -0.07], [0.25, -0.145], [0.19, -0.19], [0.158, -0.24], [0.163, -0.29], [0.16, -0.325], [0.135, -0.345], [0.112, -0.325], [0.104, -0.25], [0.085, -0.18], [0.04, -0.125], [0, -0.06]],
  },
  {
    name: 'Madagascan sunset moth', about: 'Chrysiridia rhipheus. It flies by day. Its colours come from the shape of its scales, and shift as it turns.',
    fore: [[0, 0.135], [0.09, 0.21], [0.22, 0.24], [0.335, 0.15], [0.385, 0.085], [0.335, 0.012], [0.27, -0.055], [0.12, -0.05], [0, -0.01]],
    hind: [[0, 0.05], [0.16, 0.04], [0.26, -0.01], [0.285, -0.062], [0.245, -0.115], [0.262, -0.175], [0.246, -0.182], [0.2, -0.158], [0.197, -0.21], [0.19, -0.285], [0.17, -0.29], [0.15, -0.21], [0.133, -0.2], [0.123, -0.29], [0.104, -0.3], [0.088, -0.19], [0.04, -0.13], [0, -0.06]],
  },
  {
    name: 'Elephant hawk-moth', about: 'Deilephila elpenor, from Europe and Asia. It feeds at night, hovering at honeysuckle.',
    fore: [[0, 0.14], [0.1, 0.19], [0.24, 0.175], [0.36, 0.105], [0.43, 0.048], [0.36, 0.0], [0.26, -0.03], [0.15, -0.072], [0, -0.01]],
    hind: [[0, 0.05], [0.18, 0.03], [0.27, -0.035], [0.255, -0.095], [0.19, -0.155], [0.11, -0.19], [0.05, -0.15], [0, -0.06]],
  },
  {
    name: 'Garden tiger', about: 'Arctia caja. The scarlet warns birds that it tastes bad. No two have quite the same pattern.',
    fore: [[0, 0.135], [0.09, 0.2], [0.21, 0.215], [0.315, 0.155], [0.362, 0.078], [0.325, -0.01], [0.26, -0.085], [0.12, -0.065], [0, -0.01]],
    hind: [[0, 0.05], [0.2, 0.01], [0.292, -0.065], [0.285, -0.14], [0.215, -0.222], [0.12, -0.248], [0.045, -0.18], [0, -0.07]],
  },
  {
    name: 'Death’s-head hawk-moth', about: 'Acherontia atropos. It has a mark like a skull on its back. It creeps into beehives to steal honey, and squeaks if disturbed.',
    fore: [[0, 0.145], [0.1, 0.215], [0.24, 0.21], [0.36, 0.118], [0.428, 0.052], [0.385, 0.01], [0.3, -0.03], [0.225, -0.085], [0.12, -0.065], [0, -0.01]],
    hind: [[0, 0.05], [0.2, 0.01], [0.29, -0.065], [0.27, -0.14], [0.19, -0.21], [0.1, -0.215], [0.035, -0.15], [0, -0.06]],
  },
  {
    name: 'Clifden nonpareil', about: 'Catocala fraxini, also called the blue underwing. At rest its grey wings hide the blue.',
    fore: [[0, 0.135], [0.09, 0.205], [0.23, 0.23], [0.34, 0.142], [0.375, 0.07], [0.335, -0.015], [0.27, -0.09], [0.12, -0.065], [0, -0.01]],
    hind: [[0, 0.05], [0.22, 0.01], [0.31, -0.08], [0.29, -0.16], [0.21, -0.238], [0.12, -0.252], [0.045, -0.185], [0, -0.07]],
  },
];

/** The part of the plane that each picture shows, in tiles */
export const FRAME = { wing: [0.445, 0.65, 0.375], body: [0.2, 0.65, 0.375] };
/** Where the wings are hinged */
const ROOTS = { fore: [0.012, 0.085], hind: [0.012, 0.0] };
const RAYS = 512;

/** A smooth closed curve through the points */
function rounded(outline: Outline, each = 14): Outline {
  const n = outline.length;
  const out: Outline = [];
  for (let i = 0; i < n - 1; i++) {
    const p = [Math.max(0, i - 1), i, i + 1, Math.min(n - 1, i + 2)].map((k) => outline[k]);
    for (let s = 0; s < each; s++) {
      const t = s / each;
      out.push([0, 1].map((c) => {
        const [a, b, d, e] = p.map((q) => q[c]);
        return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)));
      }) as [number, number]);
    }
  }
  out.push(outline[n - 1]);
  return out;
}

/** How far the wing reaches from its root in each direction, from straight down to straight up. Every wing here is a single stretch along any such ray. */
function reaches(outline: Outline, [rx, ry]: number[]): number[] {
  const line = rounded(outline);
  return Array.from({ length: RAYS }, (_, i) => {
    const a = ((i + 0.5) / RAYS - 0.5) * Math.PI;
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    let far = 0;
    line.forEach(([x1, y1], k) => {
      const [x2, y2] = line[(k + 1) % line.length];
      const [ax, ay, bx, by] = [x1 - rx, y1 - ry, x2 - x1, y2 - y1];
      const det = cx * by - cy * bx;
      if (Math.abs(det) < 1e-9) return;
      const t = (ax * by - ay * bx) / det, s = (ax * cy - ay * cx) / det;
      if (s >= 0 && s <= 1) far = Math.max(far, t);
    });
    return far;
  });
}

/** Paint every wing and body once, into two stacks of pictures: colour, and the lie and gloss of the scales */
export function paintMoths(renderer: THREE.WebGLRenderer, small: boolean) {
  const layers = MOTHS.length * 3;
  const make = (w: number, h: number) => {
    const t = new THREE.WebGLArrayRenderTarget(w, h, layers, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    t.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  };
  const colour = small ? make(400, 584) : make(704, 1028);
  const lie = small ? make(256, 374) : make(448, 654);
  const table = new Float32Array(RAYS * MOTHS.length * 2);
  MOTHS.forEach((m, i) => {
    table.set(reaches(m.fore, ROOTS.fore), RAYS * 2 * i);
    table.set(reaches(m.hind, ROOTS.hind), RAYS * (2 * i + 1));
  });
  const reach = new THREE.DataTexture(table, RAYS, MOTHS.length * 2, THREE.RedFormat, THREE.FloatType);
  reach.needsUpdate = true;
  const material = new THREE.ShaderMaterial({
    vertexShader: BAKE_VERTEX, fragmentShader: BAKE_FRAGMENT, depthTest: false, depthWrite: false,
    uniforms: { uReach: { value: reach }, uKind: { value: 0 }, uPart: { value: 0 }, uLie: { value: 0 }, uFrame: { value: new THREE.Vector3() }, uRoot: { value: new THREE.Vector2() } },
  });
  const scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);
  const eye = new THREE.Camera();
  const u = material.uniforms;
  for (const [target, isLie] of [[colour, 0], [lie, 1]] as const) {
    for (let i = 0; i < layers; i++) {
      const part = i % 3;
      u.uKind.value = Math.floor(i / 3);
      u.uPart.value = part;
      u.uLie.value = isLie;
      u.uFrame.value.fromArray(part === 2 ? FRAME.body : FRAME.wing);
      u.uRoot.value.fromArray(part ? ROOTS.hind : ROOTS.fore);
      renderer.setRenderTarget(target, i);
      renderer.render(scene, eye);
    }
  }
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  material.dispose();
  reach.dispose();
  return { colour: colour.texture, lie: lie.texture, dispose() { colour.dispose(); lie.dispose(); } };
}
