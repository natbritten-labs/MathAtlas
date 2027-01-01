import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COURT } from './shaders';

const { high, bay, hole, spring, thick, near, open } = COURT;
/** More bays than the longest side will ever need */
const MOST = 420;

/** One bay of the arcade: a round arch in a wall, with a plinth and a cornice. It runs along x and is centred in z. */
function arch(): THREE.BufferGeometry {
  const wall = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(bay / 2 - hole, 0)]);
  wall.lineTo(bay / 2 - hole, spring);
  wall.absarc(bay / 2, spring, hole, Math.PI, 0, true);
  wall.lineTo(bay / 2 + hole, 0);
  wall.lineTo(bay, 0);
  wall.lineTo(bay, high);
  wall.lineTo(0, high);
  wall.closePath();
  const box = (w: number, h: number, d: number, x: number, y: number) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, 0).toNonIndexed();
  const pier = bay / 2 - hole;
  const parts = [
    new THREE.ExtrudeGeometry(wall, { depth: thick, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -thick / 2),
    box(bay, 1.1, thick + 1.6, bay / 2, high - 1.1),
  ];
  for (const x of [pier / 2, bay - pier / 2]) parts.push(box(pier + 0.02, 0.8, thick + 0.9, x, spring - 0.8), box(pier + 0.02, 1.0, thick + 0.9, x, 0));
  return mergeGeometries(parts);
}

/** The gate where the two far sides meet: four arches under a dome */
function gate(): THREE.BufferGeometry {
  const w = 10.5, r = 5.6, up = 13.5, top = 25;
  const face = new THREE.Shape([new THREE.Vector2(-w, 0), new THREE.Vector2(-r, 0)]);
  face.lineTo(-r, up);
  face.absarc(0, up, r, Math.PI, 0, true);
  face.lineTo(r, 0);
  face.lineTo(w, 0);
  face.lineTo(w, top);
  face.lineTo(-w, top);
  face.closePath();
  const side = () => new THREE.ExtrudeGeometry(face, { depth: 2, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, w - 2);
  const parts: THREE.BufferGeometry[] = [0, 1, 2, 3].map((k) => side().rotateY((k * Math.PI) / 2));
  parts.push(new THREE.BoxGeometry(2 * w + 2, 1.2, 2 * w + 2).translate(0, top + 0.6, 0).toNonIndexed());
  const line = [[7.2, 0], [7.2, 3], [7.7, 3.1], [7.7, 3.7]].map(([x, y]) => new THREE.Vector2(x, y + top + 1.2));
  for (let i = 0; i <= 14; i++) { const t = (i / 14) * (Math.PI / 2); line.push(new THREE.Vector2(7.3 * Math.cos(t) + 0.02, top + 4.9 + 7.6 * Math.sin(t))); }
  line.push(new THREE.Vector2(0.28, top + 12.6), new THREE.Vector2(0.01, top + 15.4));
  parts.push(new THREE.LatheGeometry(line, 40).toNonIndexed());
  return mergeGeometries(parts);
}

/** A slim cypress, one unit high */
function cypress(): THREE.BufferGeometry {
  const line = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return new THREE.Vector2(0.098 * Math.pow(1 - t, 0.62) * Math.min(1, 0.72 + 2.4 * t) + 0.002, t); });
  return new THREE.LatheGeometry(line, 14);
}
/** Where they stand: behind which far side, how far from the gate, how far back, how tall */
const TREES = [[0, 26, 9, 33], [0, 34, 12, 27], [0, 121, 9, 35], [0, 130, 13, 29], [0, 138, 8, 25], [0, 236, 10, 34], [1, 25, 10, 30], [1, 76, 9, 35], [1, 84, 13, 28], [1, 178, 9, 33], [1, 187, 12, 36], [1, 262, 9, 29]];

/** The court round the field: an arcade on all four sides. The far corner can move out as the field is used up. */
export function createCourt(stone: THREE.Material, leaves: THREE.Material) {
  const group = new THREE.Group();
  const bays = arch();
  const m = new THREE.Matrix4();
  // Two sides start from the far corner and two from the near one
  const walls = [0, 1, 2, 3].map((k) => {
    const mesh = new THREE.InstancedMesh(bays, stone, MOST);
    for (let i = 0; i < MOST; i++) mesh.setMatrixAt(i, m.makeTranslation(i * bay, 0, 0));
    mesh.frustumCulled = false;
    mesh.rotation.y = [Math.PI / 2, Math.PI, 0, -Math.PI / 2][k];
    group.add(mesh);
    return mesh;
  });
  walls[2].position.set(-near + open * bay, 0, -near);
  walls[3].position.set(-near, 0, -near + open * bay);
  const corner = new THREE.Mesh(gate(), stone);
  corner.rotation.y = Math.PI / 4;
  const trees = new THREE.InstancedMesh(cypress(), leaves, TREES.length);
  for (const mesh of [corner, trees]) { mesh.frustumCulled = false; group.add(mesh); }
  let was = -1;
  return {
    group,
    /** `turn`: the angle of the near corner's first side; `far`: how far off the far sides are */
    set(turn: number, far: number) {
      group.rotation.y = -turn;
      if (far !== was) {
        was = far;
        walls[0].position.set(far, 0, far);
        walls[1].position.set(far, 0, far);
        corner.position.set(far, 0, far);
        for (const w of walls) w.count = Math.min(MOST, Math.ceil((far + near) / bay));
        TREES.forEach(([side, along, back, tall], i) => {
          const [a, b] = [far + back, far - along];
          trees.setMatrixAt(i, m.makeScale(tall, tall, tall).setPosition(side ? b : a, 0, side ? a : b));
        });
        trees.instanceMatrix.needsUpdate = true;
      }
      group.updateMatrixWorld(true);
    },
    dispose() {
      bays.dispose();
      corner.geometry.dispose();
      trees.geometry.dispose();
      for (const mesh of [...walls, trees]) mesh.dispose();
    },
  };
}
