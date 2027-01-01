import * as THREE from 'three';
import { nameOf, type Chain } from '@/lib/model-theory/beyond';
import { lanternShape, letterSheet, poleShape, spell } from './lantern';
import { HEIGHT, SPACE, type rowFrom } from './row';
import { CHAIN_FRAGMENT, CHAIN_VERTEX, CORD_FRAGMENT, CORD_VERTEX, FLAKE_FRAGMENT, FLAKE_VERTEX, LANTERN_FRAGMENT, LANTERN_VERTEX, POLE_FRAGMENT, POLE_VERTEX, ROW_FRAGMENT, ROW_VERTEX } from './shaders';
import { GAP, hang, strandOf, type Fan, type Strand } from './veil';

/** Room for chains that a visitor finds between two others */
const SPARE = 12;
const AHEAD = 320;
const STREAKS = 150;

/** What the lanterns need to know about a moment */
interface Moment {
  eye: THREE.Vector3;
  rest: THREE.Vector3;
  row: ReturnType<typeof rowFrom>;
  /** How many numbers go by in one picture */
  fast: number;
  ground: number;
  wake: number;
  /** Chains that stand out, and how much the others give way */
  lit: THREE.Vector4;
  /** The marked number of the first row, or −1 */
  marked: number;
  /** Where the row is looked at from */
  base: number;
}

export function createLights(scene: THREE.Scene, shared: Record<string, THREE.IUniform>, chains: readonly Chain[], fan: Fan, small: boolean) {
  const strands: Strand[] = chains.map((chain) => strandOf(chain, fan)).sort((a, b) => b.depth - a.depth);
  const drawn = strands.length;
  const slots = drawn + SPARE;
  const table = new Float32Array(slots * 4 * 4);
  const texture = new THREE.DataTexture(table, slots, 4, THREE.RGBAFormat, THREE.FloatType);
  const write = (i: number, s: Strand | null, delay: number, pause: number) => {
    const put = (row: number, ...four: number[]) => table.set(four, (row * slots + i) * 4);
    if (!s) { put(2, 0, 0, 0, 1e9); return; }
    put(0, s.middle.x, s.middle.y, s.middle.z, s.far);
    put(1, s.left.x, s.left.y, s.left.z, s.across);
    put(2, s.right.x, s.right.y, s.right.z, delay);
    put(3, s.colour.r, s.colour.g, s.colour.b, pause);
    texture.needsUpdate = true;
  };
  /** When each chain lights up, in seconds after c */
  const delays = (s: Strand, i: number): [number, number] => {
    if (s.chain.top === 1 && s.chain.bottom === 1 && s.chain.power === 1) return [0, 1.5];
    if (s.chain.top === 2 && s.chain.bottom === 1 && s.chain.power === 1) return [5.0, 0.5];
    return [6.4 + 0.62 * s.depth + 0.5 * ((i * 0.618) % 1), 0.1];
  };
  strands.forEach((s, i) => write(i, s, ...delays(s, i)));
  for (let i = drawn; i < slots; i++) write(i, null, 0, 0);
  shared.uStrands = { value: texture };

  // ---- far lanterns, as small pictures
  const reach = (s: Strand | undefined) => (!s || s.depth <= 3 ? 300 : Math.max(220, Math.min(520, Math.ceil((5 * s.far) / GAP))));
  const steps: number[] = [];
  /** First instance of each slot, and how many steps it has to either side */
  const reaches = Array.from({ length: slots }, (_, i) => reach(strands[i]));
  reaches.forEach((r, i) => { for (let j = -r; j <= r; j++) steps.push(i, j, ((i * 0.377 + j * 0.618) % 1 + 1) % 1); });
  const card = () => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  };
  const add = (g: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, order: number, more: THREE.ShaderMaterialParameters = {}) => {
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: shared, ...more }));
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  };
  // A body that covers what is behind it, with a glow that adds to it
  const glow: THREE.ShaderMaterialParameters = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const far = card();
  far.setAttribute('aStep', new THREE.InstancedBufferAttribute(new Float32Array(steps), 3));
  const farChains = add(far, CHAIN_VERTEX, CHAIN_FRAGMENT, 3, glow);
  const ahead: number[] = [];
  for (let i = AHEAD; i >= -3; i--) ahead.push(i, 0);
  for (let i = STREAKS; i >= -3; i--) ahead.push(i, 1);
  const line = card();
  line.setAttribute('aAhead', new THREE.InstancedBufferAttribute(new Float32Array(ahead), 2));
  const farRow = add(line, ROW_VERTEX, ROW_FRAGMENT, 4, glow);

  const pole = poleShape();
  const poles = new THREE.InstancedBufferGeometry();
  poles.setIndex(pole.index);
  poles.setAttribute('position', pole.getAttribute('position'));
  poles.setAttribute('normal', pole.getAttribute('normal'));
  poles.setAttribute('aAhead', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: 76 }, (_, i) => i - 3)), 1));
  const posts = add(poles, POLE_VERTEX, POLE_FRAGMENT, 0);

  // ---- cords, for the chains that come close
  const cord: number[] = [];
  const PARTS = 8;
  strands.forEach((s, i) => {
    if (s.depth > 4) return;
    for (let k = -44 * PARTS; k < 44 * PARTS; k++) {
      const [a, b] = [k / PARTS, (k + 1) / PARTS - 1e-4];
      for (const [at, side] of [[a, -1], [b, -1], [b, 1], [a, -1], [b, 1], [a, 1]]) cord.push(i, at, side);
    }
  });
  const ropes = new THREE.BufferGeometry();
  ropes.setAttribute('aCord', new THREE.Float32BufferAttribute(cord, 3));
  ropes.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(cord.length), 3));
  const cords = add(ropes, CORD_VERTEX, CORD_FRAGMENT, 1, { side: THREE.DoubleSide });

  // ---- near lanterns, with a body
  const MOST = small ? 220 : 420;
  const near = new THREE.InstancedBufferGeometry();
  const body = lanternShape();
  for (const name of ['position', 'normal', 'aPart']) near.setAttribute(name, body.getAttribute(name));
  const own = (name: string, n: number) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * n), n);
    a.setUsage(THREE.DynamicDrawUsage);
    near.setAttribute(name, a);
    return a;
  };
  const [place, tint, more, ...text] = [own('aPlace', 4), own('aTint', 4), own('aMore', 4), own('aText0', 4), own('aText1', 4), own('aText2', 4)];
  const letters = letterSheet();
  shared.uLetters = { value: letters };
  const lanterns = add(near, LANTERN_VERTEX, LANTERN_FRAGMENT, 1);

  const flake = card();
  const FLAKES = small ? 500 : 1100;
  const own4 = new Float32Array(FLAKES * 4);
  for (let i = 0; i < own4.length; i++) own4[i] = Math.abs(Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1;
  flake.setAttribute('aFlake', new THREE.InstancedBufferAttribute(own4, 4));
  const flakes = add(flake, FLAKE_VERTEX, FLAKE_FRAGMENT, 5, glow);

  const v = new THREE.Vector3();
  const rowColour = shared.uRowTint.value as THREE.Color;
  const mark = new THREE.Color(1, 0.20, 0.045);

  const cached = new Map<string, number[]>();
  let added = 0;
  const spellOf = (name: string) => {
    let s = cached.get(name);
    if (!s) { if (cached.size > 3000) cached.clear(); s = spell(name); cached.set(name, s); }
    return s;
  };
  const nearby: { d: number; put(i: number): void }[] = [];
  const put = (i: number, at: THREE.Vector3, turn: number, c: THREE.Color, burn: number, seed: number, hung: number, name: string, solid = 1) => {
    place.setXYZW(i, at.x, at.y, at.z, turn);
    tint.setXYZW(i, c.r, c.g, c.b, burn);
    const s = spellOf(name);
    more.setXYZW(i, seed, hung, s.length, solid);
    text.forEach((t, k) => t.setXYZW(i, s[4 * k] ?? 15, s[4 * k + 1] ?? 15, s[4 * k + 2] ?? 15, s[4 * k + 3] ?? 15));
  };

  return {
    strands,
    reaches,
    /** Where a lantern hangs */
    at(strand: number, step: number, rest: THREE.Vector3, out = new THREE.Vector3()) { return hang(strands[strand], step, out).add(rest); },
    indexOf(chain: Chain) { return strands.findIndex((s) => s.chain.power === chain.power && s.chain.top === chain.top && s.chain.bottom === chain.bottom); },
    /** Hang up one more chain. When there is no room, the oldest of those goes. */
    hangUp(chain: Chain, wake: number): number {
      const there = this.indexOf(chain);
      if (there >= 0) return there;
      let i = strands.length;
      if (i >= slots) i = drawn + (added % SPARE);
      added++;
      strands[i] = strandOf(chain, fan);
      write(i, strands[i], wake + 0.6, 0.2);
      return i;
    },
    update(m: Moment) {
      const nearer = shared.uNear.value as number;
      nearby.length = 0;
      if (m.ground > 0.02 && m.fast < 1.2) {
        const fade = 1 - Math.min(1, Math.max(0, (m.fast - 0.25) / 0.95));
        for (let k = Math.max(-3, m.row.first); k < 40; k++) {
          const a = k - m.row.part, n = Math.floor(m.base) + k;
          const at = new THREE.Vector3(m.row.side(a), HEIGHT, -a * SPACE);
          const d = at.distanceTo(m.eye);
          if (d > nearer) continue;
          const chosen = n === m.marked;
          nearby.push({ d, put: (i) => put(i, at, 0.35 * Math.sin(n * 2.4), chosen ? mark : rowColour, m.ground * (chosen ? 1.25 : 1), (n * 0.377 + 0.11) % 1, 0, n < 0 ? '' : String(n), fade) });
        }
      }
      if (m.wake > 0) strands.forEach((s, i) => {
        // Only the part of a chain that can be near enough
        const delay = table[(2 * slots + i) * 4 + 3], pause = table[(3 * slots + i) * 4 + 3];
        const out = m.lit.x === i || m.lit.y === i || m.lit.z === i ? 1.25 : 1 - m.lit.w;
        for (let j = -reaches[i]; j <= reaches[i]; j++) {
          hang(s, j, v).add(m.rest);
          const d = v.distanceTo(m.eye);
          // No step is longer than GAP, so the next ones are too far as well
          if (d > nearer) { j += Math.max(0, Math.floor((d - nearer) / GAP) - 1); continue; }
          const x = Math.min(1, Math.max(0, (m.wake - delay - Math.sqrt(Math.abs(j)) * 0.34 - (j ? pause : 0)) / 0.7));
          const on = x * x * (3 - 2 * x);
          if (on < 0.01) continue;
          const seed = ((i * 0.377 + j * 0.618) % 1 + 1) % 1;
          const at = v.clone();
          nearby.push({ d, put: (k) => put(k, at, 0.9 * Math.sin(seed * 37), i === shared.uC.value && j === 0 ? mark : s.colour, on * out * (0.84 + 0.32 * seed), seed, 1, d < 32 ? nameOf({ chain: s.chain, step: j }) : '') });
        }
      });
      nearby.sort((a, b) => a.d - b.d);
      const shown = Math.min(MOST, nearby.length);
      for (let i = 0; i < shown; i++) nearby[i].put(i);
      near.instanceCount = shown;
      for (const a of [place, tint, more, ...text]) { a.clearUpdateRanges(); a.addUpdateRange(0, shown * 4); a.needsUpdate = true; }
      lanterns.visible = shown > 0;
      posts.visible = farRow.visible = m.ground > 0.02;
      flakes.visible = m.ground > 0.05;
      farChains.visible = cords.visible = m.wake > 0;
    },
    dispose() { texture.dispose(); letters.dispose(); body.dispose(); pole.dispose(); },
  };
}
