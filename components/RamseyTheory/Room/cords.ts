import * as THREE from 'three';
import { edgeCount, edgeEndpoints, edgeIndex } from '@/lib/ramsey/colouring';
import { apart, crossings, startOf } from '@/lib/ramsey/loom';
import type { Sun } from './light';
import { BRASS, CLOTH, CORD, TINT_CORD, TURNS } from './shaders';
import { needleShape, pegShape } from './shapes';

/** Room on the loom */
export const MOST = 18;
/** Every pair of pegs has its own cord, kept in the order of `edgeIndex` for eighteen pegs */
const CORDS = edgeCount(MOST);
export const cordOf = (a: number, b: number) => edgeIndex(MOST, a, b);
export const ENDS = Array.from({ length: CORDS }, (_, c) => edgeEndpoints(MOST, c));

const SAMPLES = 128;
/** Thickness of the brass, and the height of the topmost cords */
const CORE = 0.019, TOP = 0.335;
const NEEDLES = 40;
const thickFor = (n: number) => Math.min(0.036, 0.0172 * (17 / n) ** 0.7);

/** A tube told only how far along and how far round each point is */
function tube(along: number, round: number, turn = 1) {
  const g = new THREE.InstancedBufferGeometry(), at: number[] = [], index: number[] = [];
  for (let i = 0; i <= along; i++) for (let j = 0; j <= round; j++) at.push((i / along) * turn, (j / round) * Math.PI * 2, 0);
  for (let i = 0; i < along; i++) for (let j = 0; j < round; j++) {
    const a = i * (round + 1) + j, b = a + round + 1;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  return g;
}

/** The pegs, all the cords between them, and the cloth that shows a group. They live in the plane of the loom. */
export function createCords(wheel: THREE.Object3D, sun: Sun, small: boolean) {
  const live = <T extends THREE.BufferAttribute>(a: T) => { a.setUsage(THREE.DynamicDrawUsage); return a; };
  const ends = live(new THREE.InstancedBufferAttribute(new Float32Array(CORDS * 4), 4));
  const state = live(new THREE.InstancedBufferAttribute(new Float32Array(CORDS * 4), 4));
  const more = live(new THREE.InstancedBufferAttribute(new Float32Array(CORDS * 4), 4));
  // Long fine tubes while there are few cords, plainer ones for many
  const shapes = [tube(small ? 200 : 300, small ? 12 : 18), tube(small ? 72 : 110, small ? 8 : 10)];
  for (const g of shapes) { g.setAttribute('aEnds', ends); g.setAttribute('aState', state); g.setAttribute('aMore', more); g.instanceCount = CORDS; }

  const heights = new Float32Array(CORDS * SAMPLES), wanted = new Float32Array(CORDS * SAMPLES);
  const rise = new THREE.DataTexture(heights, SAMPLES, CORDS, THREE.RedFormat, THREE.FloatType);
  const own = {
    uRise: { value: rise }, uThick: { value: 0.03 }, uTwist: { value: 0.78 }, uDeep: { value: new THREE.Vector2(0, TOP) }, uCore: { value: CORE },
  };
  const material = new THREE.ShaderMaterial({ ...CORD, uniforms: { ...sun.shared, ...own, uWound: { value: 0 } } });
  const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(shapes[0], material);
  const white = new THREE.Color(1, 1, 1);
  const twins = sun.stop(mesh, white, { ...TINT_CORD, uniforms: own });

  const coils = tube(16, 7, Math.PI * 2);
  const coilAt = live(new THREE.InstancedBufferAttribute(new Float32Array(CORDS * 6), 3));
  const coilLook = live(new THREE.InstancedBufferAttribute(new Float32Array(CORDS * 6), 3));
  coils.setAttribute('aAt', coilAt);
  coils.setAttribute('aLook', coilLook);
  coils.instanceCount = CORDS * 2;
  const turns = new THREE.Mesh(coils, new THREE.ShaderMaterial({ ...TURNS, uniforms: { ...sun.shared, ...own, uWound: { value: 1 } } }));

  const brass = new THREE.ShaderMaterial({ ...BRASS, uniforms: { ...sun.shared, uColour: { value: new THREE.Color(0.80, 0.54, 0.22) } } });
  const pins = new THREE.InstancedMesh(pegShape(small ? 16 : 28), brass, MOST);
  const needles = new THREE.InstancedMesh(needleShape(), brass, NEEDLES);
  sun.stop(pins, new THREE.Color(0.1, 0.08, 0.06));
  for (const m of [mesh, turns, pins, needles]) { m.frustumCulled = false; wheel.add(m); }

  // ---- cloth for two groups at once
  const GRID = 14;
  const cloths = [0, 1].map(() => {
    const g = new THREE.PlaneGeometry(1, 1, GRID, GRID);
    const dye = { value: new THREE.Vector4() };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...CLOTH, uniforms: { ...sun.shared, uDye: dye }, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.frustumCulled = false;
    m.visible = false;
    wheel.add(m);
    return { g, dye, m };
  });

  // ---- what stands where
  let n = 6;
  const angle = Array.from({ length: MOST }, (_, i) => Math.PI / 2 - (2 * Math.PI * i) / 6), goal = [...angle];
  const up = new Float32Array(MOST), wantUp = new Float32Array(MOST);
  const grow = new Float32Array(CORDS), plan = Array.from({ length: CORDS }, () => ({ at: 0, last: 1, to: 0 }));
  const colour = new Float32Array(CORDS), wantColour = new Float32Array(CORDS), dyeAt = new Float32Array(CORDS);
  const glow = new Float32Array(CORDS), wantGlow = new Float32Array(CORDS), flash = new Float32Array(CORDS), hint = new Float32Array(CORDS);
  const lift = new Float32Array(CORDS), pluck = new Float32Array(CORDS), pulse = new Float32Array(CORDS);
  const flip = new Uint8Array(CORDS);
  const peg = Array.from({ length: MOST }, () => new THREE.Vector2());
  let thick = thickFor(6), settling = 1;

  const layerHeight = (d: number) => TOP - thickFor(n) * 1.5 - (d - 1) * thickFor(n) * 2.1;
  /** The line of each cord over and under the others joining pegs equally far apart */
  const shapeHeights = (at: (i: number) => number, quick: boolean) => {
    const place = Array.from({ length: n }, (_, i) => [Math.cos(at(i)), Math.sin(at(i))]);
    const t = thickFor(n), bump = t * 0.86;
    const meets = (a: number, b: number, c: number, e: number) => {
      const [p, q, r, s] = [place[a], place[b], place[c], place[e]];
      const [dx, dy, ex, ey] = [q[0] - p[0], q[1] - p[1], s[0] - r[0], s[1] - r[1]];
      return ((r[0] - p[0]) * ey - (r[1] - p[1]) * ex) / (dx * ey - dy * ex);
    };
    const lists = Array.from({ length: Math.floor(n / 2) + 1 }, (_, d) => (d ? crossings(n, d) : []));
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
      const c = cordOf(a, b), d = apart(n, a, b), from = startOf(n, a, b), to = from === a ? b : a;
      flip[c] = from === a ? 0 : 1;
      const base = layerHeight(d);
      const knots: [number, number][] = lists[d].map(({ shift, over }) => {
        const s = (from + shift + n) % n;
        return [meets(from, to, s, (s + d) % n), over ? bump : -bump] as [number, number];
      }).sort((x, y) => x[0] - y[0]);
      if (2 * d === n) for (const [x, k] of [[0.33, 0], [0.46, 1], [0.54, 1], [0.67, 0]]) knots.push([x, k * (from - (n / 2 - 1) / 2) * t * 1.9]);
      knots.unshift([0, bump * 0.6]);
      knots.push([1, -bump * 0.6]);
      let k = 0;
      for (let i = 0; i < SAMPLES; i++) {
        const x = i / (SAMPLES - 1);
        while (k < knots.length - 2 && knots[k + 1][0] < x) k++;
        const [x0, z0] = knots[k], [x1, z1] = knots[k + 1];
        const s = Math.min(1, Math.max(0, (x - x0) / Math.max(1e-5, x1 - x0)));
        wanted[c * SAMPLES + (from === a ? i : SAMPLES - 1 - i)] = base + z0 + (z1 - z0) * (0.5 - 0.5 * Math.cos(Math.PI * s));
      }
    }
    if (quick) { heights.set(wanted); rise.needsUpdate = true; settling = 1; } else settling = 0;
  };

  const matrix = new THREE.Matrix4(), quarter = new THREE.Quaternion(), place = new THREE.Vector3(), scale = new THREE.Vector3(), axis = new THREE.Vector3(0, 0, 1), way = new THREE.Vector3();
  const heightAt = (c: number, t: number) => {
    const x = t * (SAMPLES - 1), i = Math.min(SAMPLES - 2, Math.floor(x));
    return heights[c * SAMPLES + i] * (1 - x + i) + heights[c * SAMPLES + i + 1] * (x - i);
  };

  const api = {
    peg,
    angle,
    grow,
    get n() { return n; },
    /** Stand this many pegs evenly round the ring */
    stand(count: number, now = false) {
      n = count;
      for (let i = 0; i < MOST; i++) {
        wantUp[i] = i < n ? 1 : 0;
        goal[i] = Math.PI / 2 - (2 * Math.PI * Math.min(i, n)) / n;
        // A new peg rises where it will stand
        if (up[i] < 0.01 || now) angle[i] = goal[i];
        if (now) up[i] = wantUp[i];
      }
      if (now) thick = thickFor(n);
      shapeHeights((i) => goal[i], now);
    },
    /** Slide a peg along the ring, as far as its neighbours let it */
    slide(i: number, to: number) {
      const turn = 2 * Math.PI, gap = Math.min(0.19, Math.PI / n);
      const before = angle[(i + n - 1) % n] + (i === 0 ? turn : 0), after = angle[(i + 1) % n] - (i === n - 1 ? turn : 0);
      const near = to + turn * Math.round((angle[i] - to) / turn);
      goal[i] = angle[i] = Math.min(before - gap, Math.max(after + gap, near));
      shapeHeights((k) => goal[k], true);
    },
    /** String a cord, or take it off, starting at a moment and taking so many seconds */
    string(c: number, to: 0 | 1, at: number, last: number) { Object.assign(plan[c], { at, last, to }); },
    dye(c: number, to: number, at = 0) { wantColour[c] = to; dyeAt[c] = at; if (grow[c] === 0) colour[c] = to; },
    /** Light a cord while it belongs to a group that was found */
    light(c: number, to: number) { wantGlow[c] = to; },
    flash(c: number, much: number) { flash[c] = Math.max(flash[c], much); },
    hint(c: number, to: number) { hint[c] = to; },
    pluck(c: number) { pluck[c] = 1; },
    /** Stretch cloth between pegs; `seen` from 0 to 1 */
    cloth(which: 0 | 1, pegs: readonly number[], dye: THREE.Color, seen: number) {
      const { g, dye: u, m } = cloths[which];
      m.visible = seen > 0.01;
      if (!m.visible) return;
      u.value.set(dye.r, dye.g, dye.b, seen);
      const corner = [0, 1, 2, Math.min(3, pegs.length - 1)].map((i) => {
        const p = peg[pegs[i]];
        return [p.x, p.y, TOP + thick * 0.6];
      });
      const mid = [0, 1, 2].map((k) => pegs.reduce((s, p) => s + [peg[p].x, peg[p].y, TOP + thick * 0.6][k], 0) / pegs.length);
      const at = g.attributes.position as THREE.BufferAttribute;
      const edge = (x: number) => 4 * x * (1 - x);
      for (let j = 0, i = 0; j <= GRID; j++) for (let k = 0; k <= GRID; k++, i++) {
        const [s, t] = [k / GRID, j / GRID];
        // Between stretched corners an edge curves inwards
        const pull = 0.13 * (edge(s) * Math.abs(2 * t - 1) ** 5 + edge(t) * Math.abs(2 * s - 1) ** 5);
        const v = [0, 1, 2].map((x) => {
          const flat = (corner[0][x] * (1 - s) + corner[1][x] * s) * (1 - t) + (corner[3][x] * (1 - s) + corner[2][x] * s) * t;
          return flat + (mid[x] - flat) * pull;
        });
        at.setXYZ(i, v[0], v[1], v[2]);
      }
      at.needsUpdate = true;
    },
    /** Where a cord is, t along it, in the plane of the loom */
    point(c: number, t: number, out: THREE.Vector3) {
      const [a, b] = ENDS[c];
      return out.set(peg[a].x + (peg[b].x - peg[a].x) * t, peg[a].y + (peg[b].y - peg[a].y) * t, heightAt(c, t) + lift[c]);
    },
    get thick() { return thick; },
    step(dt: number, clock: number, calm: boolean) {
      const ease = (rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
      if (settling < 1) {
        settling = calm ? 1 : Math.min(1, settling + dt / 1.1);
        const k = settling === 1 ? 1 : ease(5);
        for (let i = 0; i < heights.length; i++) heights[i] += (wanted[i] - heights[i]) * k;
        rise.needsUpdate = true;
      }
      thick += (thickFor(n) - thick) * ease(4);
      own.uThick.value = thick;
      own.uDeep.value.set(layerHeight(Math.floor(n / 2) + 0.6), layerHeight(Math.min(2.2, n / 6)));
      const shape = n > 9 ? shapes[1] : shapes[0];
      if (mesh.geometry !== shape) for (const m of [mesh, ...twins]) m.geometry = shape;
      for (let i = 0; i < MOST; i++) {
        up[i] += (wantUp[i] - up[i]) * ease(6);
        angle[i] += (goal[i] - angle[i]) * ease(5.5);
        peg[i].set(Math.cos(angle[i]), Math.sin(angle[i]));
        const s = up[i] < 0.01 ? 0 : 1;
        place.set(peg[i].x, peg[i].y, -0.03 - 0.5 * (1 - up[i]));
        pins.setMatrixAt(i, matrix.compose(place, quarter.identity(), scale.setScalar(s)));
      }
      pins.instanceMatrix.needsUpdate = true;
      let needle = 0;
      for (let c = 0; c < CORDS; c++) {
        const p = plan[c];
        if (clock >= p.at || calm) grow[c] = calm ? p.to : p.to ? Math.min(1, grow[c] + dt / p.last) : Math.max(0, grow[c] - dt / p.last);
        if (clock >= dyeAt[c] || calm) { const d = wantColour[c] - colour[c]; colour[c] += calm ? d : Math.sign(d) * Math.min(Math.abs(d), dt / 0.55); }
        glow[c] += (wantGlow[c] - glow[c]) * ease(wantGlow[c] > glow[c] ? 5 : 3);
        flash[c] *= calm ? 0 : Math.exp(-dt * 3.2);
        pluck[c] *= calm ? 0 : Math.exp(-dt * 3.6);
        pulse[c] += dt;
        // Just above the topmost cords
        lift[c] = Math.max(0, glow[c]) * Math.max(0.05, TOP + thick * 2.2 - heightAt(c, 0.5));
        const [a, b] = ENDS[c], i = c * 4;
        const g = grow[c], eased = g * g * (3 - 2 * g);
        ends.setXYZW(c, peg[a].x, peg[a].y, peg[b].x, peg[b].y);
        state.array[i] = eased;
        state.array[i + 1] = colour[c];
        state.array[i + 2] = glow[c] + Math.min(0.8, flash[c]) + hint[c] * 0.45;
        state.array[i + 3] = lift[c];
        more.array[i] = c;
        more.array[i + 1] = flip[c];
        more.array[i + 2] = pluck[c] * thick * 1.3 * Math.sin(clock * 46);
        more.array[i + 3] = ((c * 37) % 101) / 101;
        for (const end of [0, 1]) {
          const here = ENDS[c][end], on = end === flip[c] ? (g > 0.01 ? 1 : 0) : (g > 0.985 ? 1 : 0), j = c * 2 + end;
          coilAt.setXYZ(j, peg[here].x, peg[here].y, heights[c * SAMPLES + (end ? SAMPLES - 1 : 0)]);
          coilLook.setXYZ(j, colour[c], on, glow[c] * 0.8);
        }
        if (g > 0 && g < 1 && needle < NEEDLES) {
          const t = flip[c] ? 1 - eased : eased;
          this.point(c, t, place);
          way.set(peg[b].x - peg[a].x, peg[b].y - peg[a].y, 0).normalize().multiplyScalar((flip[c] ? -1 : 1) * (p.to ? 1 : -1));
          needles.setMatrixAt(needle++, matrix.compose(place, quarter.setFromUnitVectors(axis, way), scale.setScalar(Math.max(0.5, thick / 0.03))));
        }
      }
      needles.count = needle;
      needles.instanceMatrix.needsUpdate = true;
      for (const a of [ends, state, more, coilAt, coilLook]) a.needsUpdate = true;
    },
    dispose() { for (const g of shapes) g.dispose(); rise.dispose(); },
  };
  return api;
}
