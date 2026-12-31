import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makeRng } from '@/lib/codes/random';

type At = [number, number, number];

/** Crumpled foil: flat facets at slightly different tilts, as a normal map */
function foilNormals(): THREE.DataTexture {
  const size = 256;
  const rng = makeRng(11);
  const seeds = Array.from({ length: 300 }, () => ({ x: rng() * size, y: rng() * size, a: (rng() - 0.5) * 1.15, b: (rng() - 0.5) * 1.15 }));
  const data = new Uint8Array(size * size * 4);
  const wrap = (d: number) => { const m = Math.abs(d); return Math.min(m, size - m); };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let [best, next, one] = [1e9, 1e9, seeds[0]];
      for (const s of seeds) {
        const d = Math.hypot(wrap(s.x - x), wrap(s.y - y));
        if (d < best) { next = best; best = d; one = s; } else if (d < next) next = d;
      }
      const fold = Math.max(0, 1 - (next - best) / 3); // creases between facets
      const n = new THREE.Vector3(one.a * (1 - fold), one.b * (1 - fold), 1).normalize();
      data.set([128 + 127 * n.x, 128 + 127 * n.y, 128 + 127 * n.z, 255], 4 * (y * size + x));
    }
  }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** Rows of dark solar cells with thin silver lines between them */
function cells(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const g = canvas.getContext('2d')!;
  const rng = makeRng(5);
  g.fillStyle = '#a9b0ba';
  g.fillRect(0, 0, 1024, 512);
  const [w, h] = [1024 / 32, 512 / 12];
  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < 12; j++) {
      const v = rng();
      g.fillStyle = `rgb(${18 + 12 * v},${26 + 18 * v},${62 + 40 * v})`;
      g.fillRect(i * w + 1.6, j * h + 1.6, w - 3.2, h - 3.2);
      g.fillStyle = 'rgb(150 160 175 / .55)';
      for (let k = 1; k < 4; k++) g.fillRect(i * w + 1.6, j * h + (k * h) / 4, w - 3.2, 0.9);
    }
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** What the polished parts reflect: black sky, the sun, and the lit edge of the planet below */
function surroundings(renderer: THREE.WebGLRenderer, sun: THREE.Vector3, down: THREE.Vector3): THREE.WebGLRenderTarget {
  const [w, h] = [256, 128];
  const data = new Float32Array(w * h * 4);
  const d = new THREE.Vector3();
  const flat = sun.clone().addScaledVector(down, -sun.dot(down)).normalize();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [lat, lon] = [((y + 0.5) / h - 0.5) * Math.PI, ((x + 0.5) / w - 0.5) * 2 * Math.PI];
      d.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
      const glare = 14 * Math.exp((d.dot(sun) - 1) * 90);
      const edge = Math.exp(-(((Math.acos(d.dot(down)) - 0.62) / 0.05) ** 2)) * Math.max(0, d.dot(flat) + 0.1) * 5;
      data.set([glare + edge * 0.95 + 0.012, glare * 0.95 + edge * 0.5 + 0.013, glare * 0.88 + edge * 0.26 + 0.018, 1], 4 * (y * w + x));
    }
  }
  const map = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const maker = new THREE.PMREMGenerator(renderer);
  const out = maker.fromEquirectangular(map);
  maker.dispose();
  map.dispose();
  return out;
}

/**
 * A small craft in the manner of the early Mars orbiters: an eight-sided body, four wings of solar cells,
 * wrapped tanks and engine above, cameras below, and a white dish. It is a model, not a copy of any one of them.
 * The dish looks along +z.
 */
export function buildCraft(renderer: THREE.WebGLRenderer, sun: THREE.Vector3, down: THREE.Vector3) {
  const craft = new THREE.Group();
  const [foilMap, cellMap, env] = [foilNormals(), cells(), surroundings(renderer, sun, down)];
  const metal = (color: number, roughness: number, metalness = 1, more: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, envMap: env.texture, envMapIntensity: 1, ...more });
  const gold = metal(0xf0a742, 0.24, 1, { normalMap: foilMap, normalScale: new THREE.Vector2(1, 1) });
  const silver = metal(0xc9ccd2, 0.32);
  const dark = metal(0x23252b, 0.5, 0.6);
  const white = metal(0xf1efe9, 0.55, 0);
  const inside = metal(0xf1efe9, 0.5, 0, { side: THREE.DoubleSide });
  const black = metal(0x0b0c0f, 0.7, 0.2, { normalMap: foilMap, normalScale: new THREE.Vector2(0.6, 0.6) });
  const wing = metal(0xffffff, 0.24, 0.35, { map: cellMap });
  const lens = metal(0x10142a, 0.05, 1);

  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, at: At = [0, 0, 0], turn: At = [0, 0, 0], to: THREE.Object3D = craft) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.rotation.set(...turn);
    mesh.castShadow = mesh.receiveShadow = true;
    to.add(mesh);
    return mesh;
  };
  const rod = (from: At, end: At, radius: number, material: THREE.Material, to: THREE.Object3D = craft) => {
    const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...end)];
    const mesh = add(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 10), material, [0, 0, 0], [0, 0, 0], to);
    mesh.position.copy(a).lerp(b, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    return mesh;
  };

  // The body, its axis along y, with a different panel on each of its eight sides
  const flat = Math.cos(Math.PI / 8);
  add(new THREE.CylinderGeometry(0.66, 0.66, 0.44, 8), dark, [0, 0, 0], [0, Math.PI / 8, 0]);
  for (const y of [-0.24, 0.24]) add(new THREE.CylinderGeometry(0.7, 0.7, 0.04, 8), silver, [0, y, 0], [0, Math.PI / 8, 0]);
  for (let i = 0; i < 8; i++) {
    const side = new THREE.Group();
    side.rotation.y = (i * Math.PI) / 4;
    craft.add(side);
    const out = 0.66 * flat;
    if (i % 2) {
      add(new RoundedBoxGeometry(0.44, 0.38, 0.05, 2, 0.012), dark, [0, 0, out], [0, 0, 0], side);
      // Shutters that open and close to keep the electronics at the right warmth
      for (let k = 0; k < 9; k++) add(new THREE.BoxGeometry(0.40, 0.030, 0.008), silver, [0, -0.16 + k * 0.04, out + 0.036], [-0.55, 0, 0], side);
    } else {
      add(new RoundedBoxGeometry(0.47, 0.41, 0.08, 3, 0.02), gold, [0, 0, out], [0, 0, 0], side);
    }
    for (const x of [-0.235, 0.235]) for (const y of [-0.17, 0, 0.17]) add(new THREE.SphereGeometry(0.012, 8, 6), silver, [x, y, out + 0.04], [0, 0, 0], side);
  }

  // Above: a foil skirt, two wrapped tanks, and the engine between them
  add(new THREE.CylinderGeometry(0.42, 0.60, 0.18, 24, 1), gold, [0, 0.33, 0]);
  for (const x of [-0.27, 0.27]) {
    add(new THREE.SphereGeometry(0.265, 40, 28), gold, [x, 0.56, 0]);
    add(new THREE.TorusGeometry(0.268, 0.010, 8, 48), silver, [x, 0.56, 0], [Math.PI / 2, 0, 0]);
  }
  const bell = Array.from({ length: 14 }, (_, i) => { const t = i / 13; return new THREE.Vector2(0.045 + 0.125 * t ** 0.6, 0.62 + 0.36 * t); });
  add(new THREE.LatheGeometry(bell, 36), metal(0x6d6a68, 0.35, 1, { side: THREE.DoubleSide }), [0, 0.06, 0.02]);
  for (const [x, z] of [[-0.5, 0.26], [0.5, 0.26], [-0.5, -0.26], [0.5, -0.26]]) rod([x, 0.24, z], [x * 0.35, 0.74, z * 0.4], 0.013, silver);

  // Below: the turning platform with two cameras and their hoods
  const cameras = new THREE.Group();
  cameras.position.set(0, -0.5, 0.04);
  cameras.rotation.set(0.5, -0.5, 0.1);
  craft.add(cameras);
  rod([0, -0.24, 0], [0, -0.42, 0.02], 0.07, silver);
  add(new RoundedBoxGeometry(0.42, 0.24, 0.34, 3, 0.03), black, [0, 0, 0], [0, 0, 0], cameras);
  for (const [x, r, l] of [[-0.11, 0.075, 0.36], [0.10, 0.05, 0.22]]) {
    add(new THREE.CylinderGeometry(r, r, l, 28, 1, true), metal(0xdddcd8, 0.4, 0.2, { side: THREE.DoubleSide }), [x, -0.02, 0.17 + l / 2], [Math.PI / 2, 0, 0], cameras);
    add(new THREE.SphereGeometry(r * 0.92, 24, 12, 0, 6.2832, 0, 0.8), lens, [x, -0.02, 0.13 + l * 0.45], [Math.PI / 2, 0, 0], cameras);
  }
  add(new RoundedBoxGeometry(0.16, 0.13, 0.2, 2, 0.02), gold, [0.27, 0.02, 0.05], [0, 0, 0], cameras);

  // Four wings, two sections each, on struts
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    arm.position.y = 0.22;
    craft.add(arm);
    rod([0.55, 0, -0.18], [0.92, 0, -0.26], 0.016, silver, arm);
    rod([0.55, 0, 0.18], [0.92, 0, 0.26], 0.016, silver, arm);
    rod([0.52, -0.3, 0], [1.25, -0.02, 0], 0.010, silver, arm);
    const board = new THREE.Group();
    board.position.x = 0.92;
    board.rotation.z = -0.06;
    arm.add(board);
    for (const k of [0, 1]) {
      const plate = add(new THREE.BoxGeometry(0.98, 0.022, 0.86), [silver, silver, wing, dark, silver, silver] as unknown as THREE.Material, [0.51 + k * 1.02, 0, 0], [0, 0, 0], board);
      plate.name = 'wing';
      for (const z of [-0.3, 0, 0.3]) add(new THREE.BoxGeometry(0.98, 0.03, 0.018), silver, [0.51 + k * 1.02, -0.024, z], [0, 0, 0], board);
    }
    for (const z of [-0.436, 0.436]) add(new THREE.BoxGeometry(2.02, 0.034, 0.016), silver, [1.02, 0, z], [0, 0, 0], board);
    add(new THREE.BoxGeometry(0.05, 0.07, 0.12), gold, [2.07, 0, 0], [0, 0, 0], board);
  }

  // The dish, on its bracket at the front
  const dish = new THREE.Group();
  dish.position.set(0, 0.16, 0.98);
  craft.add(dish);
  const bowl = Array.from({ length: 26 }, (_, i) => { const r = 0.02 + (0.62 * i) / 25; return new THREE.Vector2(r, r * r * 0.62); });
  add(new THREE.LatheGeometry(bowl, 72), inside, [0, 0, 0], [Math.PI / 2, 0, 0], dish);
  add(new THREE.TorusGeometry(0.64, 0.012, 10, 90), white, [0, 0, 0.255], [0, 0, 0], dish);
  for (let i = 0; i < 12; i++) {
    // Ribs behind it
    const a = (i * Math.PI) / 6;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    rod([0.1 * c, 0.1 * s, -0.03], [0.6 * c, 0.6 * s, 0.205], 0.010, silver, dish);
  }
  add(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 24), silver, [0, 0, -0.05], [Math.PI / 2, 0, 0], dish);
  const horn: At = [0, 0, 0.5];
  add(new THREE.CylinderGeometry(0.055, 0.035, 0.09, 20), gold, horn, [Math.PI / 2, 0, 0], dish);
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 + 0.5;
    rod([0.44 * Math.cos(a), 0.44 * Math.sin(a), 0.12], [0.04 * Math.cos(a), 0.04 * Math.sin(a), 0.5], 0.008, silver, dish);
  }
  rod([0.14, -0.02, 0.6], [0.05, 0, 0.94], 0.022, silver);
  rod([-0.14, -0.02, 0.6], [-0.05, 0, 0.94], 0.022, silver);
  rod([0, 0.24, 0.55], [0, 0.2, 0.94], 0.016, silver);

  // A tall mast for the small aerial
  rod([0.2, 0.3, -0.42], [0.2, 1.75, -0.52], 0.030, silver);
  add(new THREE.CylinderGeometry(0.075, 0.03, 0.1, 20), white, [0.2, 1.8, -0.523]);

  // The light of a flash falls on the dish it leaves
  const spark = new THREE.PointLight(0xffd9a0, 0, 5, 2);
  spark.position.set(0, 0, 0.62);
  dish.add(spark);

  return {
    craft, spark,
    /** Where flashes leave, in the craft's own measure */
    mouth: new THREE.Vector3(0, 0.16, 1.62),
    dispose() { foilMap.dispose(); cellMap.dispose(); env.dispose(); },
  };
}
