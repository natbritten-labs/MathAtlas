import * as THREE from 'three';
import { DANCER_FRAGMENT, DANCER_VERTEX, SASH_FRAGMENT, SASH_VERTEX } from './shaders';

/** Height of the waist, where the sash is tied */
const WAIST = 1.06;
const LINKS = 20;
const TAILS = [{ link: 0.082, half: 0.062, side: -0.05 }, { link: 0.060, half: 0.050, side: 0.06 }];
/** Across and along for each surface: skirt, bodice, shoulders, head, hair, knot, two sleeves, two arms */
const PARTS: [number, number][] = [[192, 40], [40, 16], [32, 16], [28, 20], [28, 18], [20, 12], [28, 12], [28, 12], [14, 30], [14, 30]];

export function dancerGeometry(small: boolean) {
  const uv: number[] = [];
  const part: number[] = [];
  const index: number[] = [];
  PARTS.forEach(([across, along], k) => {
    const [m, n] = small && k === 0 ? [128, 28] : [across, along];
    const first = part.length;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { uv.push(i / m, j / n); part.push(k); }
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) {
      const a = first + j * (m + 1) + i;
      index.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(part.length * 3), 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  geometry.setIndex(index);
  return geometry;
}

type V3 = [number, number, number];
/** Elbow and hand of the left arm; the right one is its mirror image */
const ARMS: Record<'low' | 'open' | 'high', [V3, V3]> = {
  low: [[0.315, 1.130, 0.040], [0.400, 0.915, 0.170]],
  open: [[0.410, 1.330, 0.030], [0.655, 1.375, 0.150]],
  high: [[0.345, 1.590, 0.050], [0.130, 1.870, 0.080]],
};
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));

export class Dancer {
  readonly group = new THREE.Group();
  x = 0;
  z = 0;
  hem = 0.64;
  yaw: number;
  private vx = 0;
  private vz = 0;
  private ax = 0;
  private az = 0;
  private dragX = 0;
  private dragZ = 0;
  private whirl = 0;
  private beat = 0;
  private placed = false;
  private readonly uniforms;
  private readonly tails: { now: Float32Array; old: Float32Array }[];
  private readonly sash = new THREE.BufferGeometry();

  constructor(geometry: THREE.BufferGeometry, silk: THREE.Vector3, private readonly seed: number, air: Record<string, THREE.IUniform>) {
    this.yaw = seed * 1.3;
    this.uniforms = {
      ...air, uSilk: { value: silk }, uAt: { value: new THREE.Vector3() }, uLean: { value: new THREE.Vector2() }, uDrag: { value: new THREE.Vector2() },
      uHem: { value: 0.64 }, uWhirl: { value: 0 }, uSeed: { value: seed * 2.4 }, uBeat: { value: 0 }, uGlow: { value: 0 }, uHead: { value: new THREE.Vector3() },
      uElbow: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uHand: { value: [new THREE.Vector3(), new THREE.Vector3()] },
    };
    const body = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: DANCER_VERTEX, fragmentShader: DANCER_FRAGMENT, uniforms: this.uniforms, side: THREE.DoubleSide }));
    this.tails = TAILS.map(() => ({ now: new Float32Array(LINKS * 3), old: new Float32Array(LINKS * 3) }));
    const count = TAILS.length * LINKS * 2;
    const [uv, along, index]: number[][] = [[], [], []];
    TAILS.forEach((_, t) => {
      for (let i = 0; i < LINKS; i++) {
        uv.push(0, 0, 1, 0);
        along.push(i / (LINKS - 1), i / (LINKS - 1));
        const a = (t * LINKS + i) * 2;
        if (i < LINKS - 1) index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    });
    this.sash.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    this.sash.setAttribute('normal2', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    this.sash.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    this.sash.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 1));
    this.sash.setIndex(index);
    const silkMaterial = new THREE.ShaderMaterial({ vertexShader: SASH_VERTEX, fragmentShader: SASH_FRAGMENT, uniforms: { ...air, uSilk: { value: silk } }, side: THREE.DoubleSide });
    for (const mesh of [body, new THREE.Mesh(this.sash, silkMaterial)]) { mesh.frustumCulled = false; this.group.add(mesh); }
  }
  glow(on: number) { this.uniforms.uGlow.value = on; }

  /** Stand at a place. Everything else, the turn, the lean, the swing of the cloth, follows from how the place changes. */
  move(dt: number, x: number, z: number, nearest: number, rest = 0.16) {
    if (dt <= 0) return;
    if (!this.placed) { this.x = x; this.z = z; }
    const [vx, vz] = [(x - this.x) / dt, (z - this.z) / dt];
    [this.x, this.z] = [x, z];
    const soft = ease(9, dt);
    const [wasX, wasZ] = [this.vx, this.vz];
    this.vx += (vx - this.vx) * soft;
    this.vz += (vz - this.vz) * soft;
    const slow = ease(5, dt);
    this.ax += ((this.vx - wasX) / dt - this.ax) * slow;
    this.az += ((this.vz - wasZ) / dt - this.az) * slow;
    const speed = Math.hypot(this.vx, this.vz);
    const turning = clamp(speed / 0.56, 0, 6.5) + 0.35 + 2.2 * rest;
    this.yaw += turning * dt;
    this.beat += dt * (1 + 0.5 * this.whirl);
    this.whirl += (Math.max(rest, clamp(turning / 5.2, 0, 1)) - this.whirl) * ease(1.9, dt);
    const roomFor = Math.min(0.78, nearest / 2 - 0.03);
    this.hem += (Math.max(0.30, Math.min(roomFor, 0.56 + 0.20 * this.whirl)) - this.hem) * ease(nearest < 1.7 ? 12 : 3, dt);

    // Into the curve, like anybody who turns fast
    const u = this.uniforms;
    const lean = u.uLean.value as THREE.Vector2;
    const sway = 0.018 * Math.sin(this.beat * 1.1 + this.seed * 2);
    lean.x += (clamp(this.ax * 0.034 + this.vx * 0.012, -0.24, 0.24) + sway * Math.cos(this.yaw) - lean.x) * ease(5, dt);
    lean.y += (clamp(this.az * 0.034 + this.vz * 0.012, -0.24, 0.24) - sway * Math.sin(this.yaw) - lean.y) * ease(5, dt);
    this.dragX += (clamp(-this.vx * 0.075, -0.26, 0.26) - this.dragX) * ease(4, dt);
    this.dragZ += (clamp(-this.vz * 0.075, -0.26, 0.26) - this.dragZ) * ease(4, dt);
    u.uDrag.value.set(this.dragX, this.dragZ);
    u.uAt.value.set(x, z, this.yaw);
    u.uHem.value = this.hem;
    u.uWhirl.value = this.whirl;
    u.uBeat.value = this.beat;

    // Arms drift between three positions, lower at rest and wider at speed
    const lively = clamp((this.whirl - 0.12) * 1.7, 0, 1);
    [0, 1].forEach((i) => {
      const side = i ? -1 : 1;
      const lift = lively * clamp(0.5 + 1.1 * Math.sin(this.beat * 0.55 + this.seed * 1.9 + i * 2.4), 0, 1);
      const wide = lively * (1 - lift) + (1 - lively) * 0.18 * (1 + Math.sin(this.beat * 0.7 + this.seed + i));
      const low = 1 - lift - wide;
      const point = (k: 0 | 1, out: THREE.Vector3) => out.set(
        side * (low * ARMS.low[k][0] + wide * ARMS.open[k][0] + lift * ARMS.high[k][0]),
        low * ARMS.low[k][1] + wide * ARMS.open[k][1] + lift * ARMS.high[k][1] + 0.012 * Math.sin(this.beat * 1.6 + i * 2 + k),
        low * ARMS.low[k][2] + wide * ARMS.open[k][2] + lift * ARMS.high[k][2],
      );
      point(0, u.uElbow.value[i]);
      point(1, u.uHand.value[i]);
    });
    u.uHead.value.set(0.34 * Math.sin(this.beat * 0.55 + this.seed * 1.9), -0.10 + 0.16 * lively * Math.sin(this.beat * 0.4 + this.seed), 0.14 * Math.sin(this.beat * 0.55 + this.seed * 1.9 + 0.6));
    this.swing(Math.min(dt, 1 / 40), lean);
    this.placed = true;
  }

  /** The two tails of the sash are chains pulled along at the back of the waist, kept outside the skirt */
  private swing(dt: number, lean: THREE.Vector2) {
    const [co, si] = [Math.cos(this.yaw), Math.sin(this.yaw)];
    const at = this.sash.getAttribute('position') as THREE.BufferAttribute;
    const normal = this.sash.getAttribute('normal2') as THREE.BufferAttribute;
    const bend = WAIST * (0.55 + 0.30 * WAIST);
    TAILS.forEach(({ link, half, side }, t) => {
      const { now, old } = this.tails[t];
      const [lx, lz] = [side, -0.118];
      now[0] = this.x + co * lx + si * lz + lean.x * bend;
      now[1] = WAIST - 0.02;
      now[2] = this.z + co * lz - si * lx + lean.y * bend;
      if (!this.placed) for (let i = 1; i < LINKS; i++) {
        now[3 * i] = now[0] - si * i * link * 0.6; now[3 * i + 1] = now[1] - i * link * 0.7; now[3 * i + 2] = now[2] - co * i * link * 0.6;
        old.set(now.subarray(3 * i, 3 * i + 3), 3 * i);
      }
      // The air goes round with the gown, and a little of its own way
      const spin = 1.2 * this.whirl;
      for (let i = 1; i < LINKS; i++) {
        const k = 3 * i;
        const [dx, dz] = [now[k] - this.x, now[k + 2] - this.z];
        const flutter = Math.sin(this.beat * 5.1 + i * 0.75 + t * 2 + this.seed) * (0.6 + 2.2 * this.whirl);
        const d = Math.hypot(dx, dz) + 1e-4;
        const push = [dx / d * spin * 1.3 + (dz / d) * spin * 2.0 + flutter * dx / d, -4.6 + flutter * 0.9, dz / d * spin * 1.3 + flutter * dz / d - (dx / d) * spin * 2.0];
        for (let c = 0; c < 3; c++) {
          const v = (now[k + c] - old[k + c]) * (1 - 3.4 * dt);
          old[k + c] = now[k + c];
          now[k + c] += clamp(v, -0.16, 0.16) + push[c] * dt * dt;
        }
      }
      for (let round = 0; round < 7; round++) for (let i = 1; i < LINKS; i++) {
        const [a, b] = [3 * i - 3, 3 * i];
        const [dx, dy, dz] = [now[b] - now[a], now[b + 1] - now[a + 1], now[b + 2] - now[a + 2]];
        const off = (Math.hypot(dx, dy, dz) - link) / (Math.hypot(dx, dy, dz) + 1e-6);
        const share = i === 1 ? 1 : 0.5;
        if (i > 1) { now[a] += dx * off * 0.5; now[a + 1] += dy * off * 0.5; now[a + 2] += dz * off * 0.5; }
        now[b] -= dx * off * share; now[b + 1] -= dy * off * share; now[b + 2] -= dz * off * share;
        const down = clamp((WAIST - now[b + 1]) / WAIST, 0, 1);
        const [cx, cz] = [this.x + this.dragX * down * down, this.z + this.dragZ * down * down];
        // the same bell as in the shader, seen from its height, with room for the folds
        const skirt = 0.125 + 0.055 * Math.min(1, down * 3) + (this.hem + 0.025 - 0.116) * Math.pow(down, 0.53 + 0.04 * this.whirl);
        const [ex, ez] = [now[b] - cx, now[b + 2] - cz];
        const e = Math.hypot(ex, ez) + 1e-5;
        if (e < skirt) { now[b] = cx + (ex / e) * skirt; now[b + 2] = cz + (ez / e) * skirt; }
        if (now[b + 1] < 0.03) now[b + 1] = 0.03;
      }
      for (let i = 0; i < LINKS; i++) {
        const [a, b, k] = [3 * Math.max(0, i - 1), 3 * Math.min(LINKS - 1, i + 1), 3 * i];
        const d = new THREE.Vector3(now[b] - now[a], now[b + 1] - now[a + 1], now[b + 2] - now[a + 2]).normalize();
        const out = new THREE.Vector3(now[k] - this.x, 0.25, now[k + 2] - this.z).normalize();
        const twist = 0.35 * Math.sin(this.beat * 1.3 + i * 0.33 + t);
        const across = new THREE.Vector3().crossVectors(d, out).normalize().addScaledVector(out, twist).normalize();
        const n = new THREE.Vector3().crossVectors(across, d).normalize();
        const w = half * (0.45 + 0.55 * clamp(i / 5, 0, 1));
        // a ripple that runs down the silk, larger towards the end
        const loose = clamp(i / LINKS, 0, 1) * (0.2 + this.whirl);
        const ripple = 0.085 * loose * Math.sin(i * 0.62 - this.beat * 6.5 + t * 2);
        const snake = 0.14 * loose * loose * Math.sin(i * 0.41 - this.beat * 4.3 + t * 2.6 + this.seed);
        const [px, py, pz] = [now[k] + n.x * ripple + across.x * snake, now[k + 1] + n.y * ripple + across.y * snake, now[k + 2] + n.z * ripple + across.z * snake];
        const first = (t * LINKS + i) * 2;
        at.setXYZ(first, px - across.x * w, Math.max(0.012, py - across.y * w), pz - across.z * w);
        at.setXYZ(first + 1, px + across.x * w, Math.max(0.012, py + across.y * w), pz + across.z * w);
        normal.setXYZ(first, n.x, n.y, n.z);
        normal.setXYZ(first + 1, n.x, n.y, n.z);
      }
    });
    at.needsUpdate = normal.needsUpdate = true;
  }
}
