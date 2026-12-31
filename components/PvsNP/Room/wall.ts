import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MOTH_FRAGMENT, MOTH_VERTEX, SHADE_FRAGMENT, SHADE_OF_LAMP_FRAGMENT, SHADE_OF_LAMP_VERTEX, SHADE_VERTEX, TABLE_FRAGMENT, TABLE_VERTEX, TILE_FRAGMENT, TILE_VERTEX } from './shaders';
import { paintMoths } from './species';

/** How thick a tile is, and its most: 10 × 10 */
export const THICK = 0.14;
const TILES = 100;
/** A board of n × n has 4n(n − 1) halves, and a few moths fly about the lamp */
const HALVES = 368;
/** A tile can throw its shadow on several others */
export const SHADES = 500;

/** Everything that is drawn: velvet, rail, tiles, moths and what they shade. It draws what it is told and knows no rules. */
export function createWall(scene: THREE.Scene, renderer: THREE.WebGLRenderer, small: boolean) {
  const pictures = paintMoths(renderer, small);
  const shared = {
    uLamp: { value: new THREE.Vector3(-4, 1, 2.5) }, uPool: { value: new THREE.Vector4(0, 0, 6, 1) },
    uSweep: { value: new THREE.Vector4(0.8, -0.6, -99, 0) }, uCell: { value: 1 }, uHigh: { value: 6 },
  };
  const see = { depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
  const mesh = <M extends THREE.Mesh>(m: M, order: number) => { m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };

  const velvet = mesh(new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShaderMaterial({ vertexShader: TABLE_VERTEX, fragmentShader: TABLE_FRAGMENT, uniforms: { ...shared, uBoard: { value: 4 } } })), 0);

  const box = new RoundedBoxGeometry(0.993, 0.993, THICK, 3, 0.024);
  const numbers = (count: number, size: number) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    return a;
  };
  const edges = numbers(TILES, 4), tile = numbers(TILES, 2), from = numbers(SHADES, 4), on = numbers(SHADES, 1);
  for (let i = 0; i < TILES; i++) tile.setX(i, (i * 0.618) % 1);
  box.setAttribute('aEdges', edges);
  box.setAttribute('aTile', tile);
  const tiles = mesh(new THREE.InstancedMesh(box, new THREE.ShaderMaterial({ vertexShader: TILE_VERTEX, fragmentShader: TILE_FRAGMENT, uniforms: { ...shared, uBar: { value: 0 } } }), TILES), 2);
  const under = new THREE.PlaneGeometry(1, 1);
  under.setAttribute('aFrom', from);
  under.setAttribute('aOn', on);
  const shades = mesh(new THREE.InstancedMesh(under, new THREE.ShaderMaterial({ vertexShader: SHADE_VERTEX, fragmentShader: SHADE_FRAGMENT, uniforms: shared, ...see }), SHADES), 3);

  // A low rail round the board, mitred at the corners. Its section: how far out from the board, and how high.
  const SECTION = [[0.015, 0], [0.015, 0.180], [0.024, 0.192], [0.050, 0.192], [0.062, 0.176], [0.105, 0.150], [0.127, 0.110], [0.132, 0]];
  const railAt = new THREE.Float32BufferAttribute(new Float32Array(4 * (SECTION.length - 1) * 6 * 3), 3);
  const rail = new THREE.BufferGeometry();
  const [railNormals, gilt]: number[][] = [[], []];
  for (let s = 0; s < 4; s++) for (let k = 0; k + 1 < SECTION.length; k++) {
    const [[o1, z1], [o2, z2]] = [SECTION[k], SECTION[k + 1]];
    const long = Math.hypot(o2 - o1, z2 - z1), a = (s * Math.PI) / 2;
    const [out, up] = [(z1 - z2) / long, (o2 - o1) / long];
    for (let v = 0; v < 6; v++) { railNormals.push(out * Math.cos(a), out * Math.sin(a), up); gilt.push(k === 2 ? 1 : 0, 0); }
  }
  rail.setAttribute('position', railAt);
  rail.setAttribute('normal', new THREE.Float32BufferAttribute(railNormals, 3));
  rail.setAttribute('aEdges', new THREE.InstancedBufferAttribute(new Float32Array(4).fill(1), 4));
  rail.setAttribute('aTile', new THREE.Float32BufferAttribute(gilt, 2));
  const rails = mesh(new THREE.InstancedMesh(rail, new THREE.ShaderMaterial({ vertexShader: TILE_VERTEX, fragmentShader: TILE_FRAGMENT, side: THREE.DoubleSide, uniforms: { ...shared, uBar: { value: 1 } } }), 1), 1);
  rails.setMatrixAt(0, new THREE.Matrix4());

  // The lamp: its shade, turned on a lathe, on an arm that comes in from outside
  const lamp = new THREE.Group();
  const metal = new THREE.ShaderMaterial({ vertexShader: SHADE_OF_LAMP_VERTEX, fragmentShader: SHADE_OF_LAMP_FRAGMENT, side: THREE.DoubleSide, uniforms: { ...shared, uGlow2: { value: 1 } } });
  const outline = [[0.485, 0.005], [0.5, 0.0], [0.51, 0.02], [0.505, 0.04], [0.488, 0.05], [0.47, 0.13], [0.43, 0.235], [0.37, 0.325], [0.29, 0.4], [0.2, 0.45], [0.115, 0.48], [0.1, 0.495], [0.06, 0.505], [0.03, 0.52], [0.035, 0.54], [0.052, 0.57], [0.035, 0.595], [0.001, 0.6]];
  const dome = new THREE.LatheGeometry(outline.map(([x, y]) => new THREE.Vector2(x, y)), 72).rotateX(Math.PI / 2);
  const arm = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0.56), new THREE.Vector3(-0.35, 0.3, 0.95), new THREE.Vector3(-2.2, 1.1, 0.8)), 32, 0.028, 12);
  lamp.add(new THREE.Mesh(dome, metal), new THREE.Mesh(arm, metal));
  scene.add(lamp);

  // One half moth: three sheets, the hindwing first
  const [across, along] = small ? [12, 8] : [18, 10];
  const sheet = { position: [] as number[], uv: [] as number[], part: [] as number[], index: [] as number[] };
  for (const part of [1, 0, 2]) {
    const from = sheet.part.length;
    for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) {
      // Closer together near the body, which is round
      const x = part === 2 ? (i / across) ** 1.7 : i / across;
      sheet.position.push(0, 0, 0);
      sheet.uv.push(x, j / along);
      sheet.part.push(part);
      if (i < across && j < along) {
        const k = from + j * (across + 1) + i;
        sheet.index.push(k, k + 1, k + across + 1, k + 1, k + across + 2, k + across + 1);
      }
    }
  }
  const wings = new THREE.BufferGeometry();
  wings.setAttribute('position', new THREE.Float32BufferAttribute(sheet.position, 3));
  wings.setAttribute('uv', new THREE.Float32BufferAttribute(sheet.uv, 2));
  wings.setAttribute('aPart', new THREE.Float32BufferAttribute(sheet.part, 1));
  wings.setIndex(sheet.index);
  const half = numbers(HALVES, 4), look = numbers(HALVES, 4);
  wings.setAttribute('aHalf', half);
  wings.setAttribute('aLook', look);
  const moths = [1, 0].map((cast) => mesh(new THREE.InstancedMesh(wings, new THREE.ShaderMaterial({
    vertexShader: MOTH_VERTEX, fragmentShader: MOTH_FRAGMENT, side: THREE.DoubleSide, ...see,
    uniforms: { ...shared, uColour: { value: pictures.colour }, uLie: { value: pictures.lie }, uCast: { value: cast } },
  }), HALVES), 5 - cast));
  moths[1].instanceMatrix = moths[0].instanceMatrix;

  let fenced = 0;
  return {
    shared, tiles, shades, moths, lamp,
    edges, tile, from, on, half, look,
    /** The rail fits a board this wide, which may be on its way from one size to another */
    fence(width: number) {
      velvet.material.uniforms.uBoard.value = width;
      if (Math.abs(width - fenced) < 1e-4) return;
      fenced = width;
      let at = 0;
      for (let s = 0; s < 4; s++) for (let k = 0; k + 1 < SECTION.length; k++) {
        const [c, d] = [Math.cos((s * Math.PI) / 2), Math.sin((s * Math.PI) / 2)];
        for (const [end, way] of [[0, -1], [0, 1], [1, 1], [0, -1], [1, 1], [1, -1]]) {
          const [out, z] = SECTION[k + end];
          const r = width / 2 + out;
          railAt.setXYZ(at++, c * r - d * r * way, d * r + c * r * way, z);
        }
      }
      railAt.needsUpdate = true;
    },
    /** Send the numbers to the graphics card */
    send(tileCount: number, shadeCount: number, halfCount: number) {
      tiles.count = tileCount;
      shades.count = shadeCount;
      moths.forEach((m) => { m.count = halfCount; });
      for (const a of [tiles.instanceMatrix, shades.instanceMatrix, moths[0].instanceMatrix, edges, tile, from, on, half, look]) a.needsUpdate = true;
    },
    dispose() {
      pictures.dispose();
      for (const m of [velvet, tiles, shades, rails, ...moths]) m.geometry.dispose();
      dome.dispose();
      arm.dispose();
    },
  };
}
