import * as THREE from 'three';
import type { Route } from '@/lib/optimization/tour';
import { MARK_FRAGMENT, MARK_VERTEX, ROUTE_FRAGMENT, ROUTE_VERTEX } from './shaders';

/** The marks lie in a texture this many wide (the shaders know it too) */
const WIDE = 128;
const STEPS = 7;
/** Seconds that a new mark takes to pull the line out to itself */
const REACH = 0.4;

export interface Air { uEye: THREE.IUniform; uHalf: THREE.IUniform; uRows: THREE.IUniform }

/** The line of one route. Every stretch has a place in a buffer, and a swap rewrites only two of them. */
export class Ribbon {
  readonly line: THREE.Mesh;
  readonly dots: THREE.Mesh;
  readonly uniforms: Record<string, THREE.IUniform>;
  private marks: THREE.DataTexture;
  private at: Float32Array;
  private ends: THREE.InstancedBufferAttribute;
  private born: THREE.InstancedBufferAttribute;
  /** Which place in the buffer a stretch has, by its two marks */
  private places = new Map<number, number>();
  private geometry: THREE.InstancedBufferGeometry;
  private dotted: THREE.InstancedBufferGeometry;
  private coming: { mark: number; x: number; y: number; since: number }[] = [];
  private bent = new Set<number>();
  route!: Route;
  clock = 0;

  constructor(room: number, air: Air, thin: number) {
    const rows = Math.ceil(room / WIDE);
    this.at = new Float32Array(WIDE * rows * 4);
    this.marks = new THREE.DataTexture(this.at, WIDE, rows, THREE.RGBAFormat, THREE.FloatType);
    const corners: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= STEPS; i++) {
      corners.push(i / STEPS, -1, 0, i / STEPS, 1, 0);
      if (i < STEPS) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3);
    }
    this.geometry = new THREE.InstancedBufferGeometry();
    this.geometry.setIndex(index);
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
    this.ends = new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4);
    this.born = new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3);
    for (const a of [this.ends, this.born]) a.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('aEnds', this.ends);
    this.geometry.setAttribute('aBorn', this.born);
    this.uniforms = {
      ...air, uMarks: { value: this.marks }, uClock: { value: 0 }, uThin: { value: thin }, uPull: { value: 0.55 },
      uDrawn: { value: 1e9 }, uCut: { value: 1e9 }, uLight: { value: 0 }, uFrost: { value: 1 }, uTrail: { value: 0.7 }, uReach: { value: new THREE.Vector4(0, 0, 1e6, 0) },
    };
    this.line = new THREE.Mesh(this.geometry, new THREE.ShaderMaterial({
      vertexShader: ROUTE_VERTEX, fragmentShader: ROUTE_FRAGMENT, uniforms: this.uniforms, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      // The brightest wins, so that joins and close lines do not add up
      blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    }));
    this.line.frustumCulled = false;
    const quad = new THREE.PlaneGeometry(2, 2);
    this.dotted = new THREE.InstancedBufferGeometry();
    this.dotted.index = quad.index;
    this.dotted.setAttribute('position', quad.attributes.position);
    this.dotted.setAttribute('aMark', new THREE.InstancedBufferAttribute(Float32Array.from({ length: room }, (_, i) => i), 1));
    this.dots = new THREE.Mesh(this.dotted, new THREE.ShaderMaterial({
      vertexShader: MARK_VERTEX, fragmentShader: MARK_FRAGMENT, uniforms: this.uniforms, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false,
    }));
    this.dots.frustumCulled = false;
  }

  /** Draw this route, starting at the mark `from` */
  show(route: Route, from = 0) {
    this.route = route;
    this.places.clear();
    this.coming = [];
    this.bent.clear();
    const order = route.visit(from);
    order.forEach((a, i) => {
      const b = order[(i + 1) % order.length];
      this.places.set(this.key(a, b), i);
      this.ends.setXYZW(i, a, b, i, 0);
      this.born.setXYZ(i, 0, 0, -1e3);
    });
    this.refresh();
    this.count();
    this.touch();
  }
  private count() { this.geometry.instanceCount = this.dotted.instanceCount = this.route.n; }
  private key(a: number, b: number) { return a < b ? a * 65536 + b : b * 65536 + a; }
  private touch() { this.ends.needsUpdate = this.born.needsUpdate = true; }

  /** Where a mark is drawn, and the direction in which the line goes through it */
  private lay(a: number) {
    const { x, y } = this.route;
    const [p, q] = [this.route.prev(a), this.route.next(a)];
    const at = this.at;
    const come = this.coming.find((c) => c.mark === a);
    at[a * 4] = x[a] / 100;
    at[a * 4 + 1] = y[a] / 100;
    if (come) {
      const u = 1 - Math.min(1, (this.clock - come.since) / REACH);
      at[a * 4] += (come.x - x[a] / 100) * u * u * u;
      at[a * 4 + 1] += (come.y - y[a] / 100) * u * u * u;
    }
    const [b, c] = [this.route.d(p, a) || 1, this.route.d(a, q) || 1];
    let [tx, ty] = [(x[a] - x[p]) / b + (x[q] - x[a]) / c, (y[a] - y[p]) / b + (y[q] - y[a]) / c];
    let size = Math.hypot(tx, ty);
    if (size < 1e-3) { [tx, ty] = [-(y[q] - y[a]) / c, (x[q] - x[a]) / c]; size = Math.hypot(tx, ty) || 1; }
    at[a * 4 + 2] = tx / size;
    at[a * 4 + 3] = ty / size;
  }
  refresh() {
    for (let a = 0; a < this.route.n; a++) this.lay(a);
    this.marks.needsUpdate = true;
  }

  /** Stretches ab and cd have gone, ac and bd have come. If the old ones crossed, the new ones start out bent through that place. */
  swapped = (a: number, b: number, c: number, d: number) => {
    const { x, y } = this.route;
    const [one, two] = [this.places.get(this.key(a, b)), this.places.get(this.key(c, d))];
    if (one === undefined || two === undefined) return;
    this.places.delete(this.key(a, b));
    this.places.delete(this.key(c, d));
    this.places.set(this.key(a, c), one);
    this.places.set(this.key(b, d), two);
    const [rx, ry, sx, sy] = [x[b] - x[a], y[b] - y[a], x[d] - x[c], y[d] - y[c]];
    const across = rx * sy - ry * sx;
    const t = across ? ((x[c] - x[a]) * sy - (y[c] - y[a]) * sx) / across : -1;
    const u = across ? ((x[c] - x[a]) * ry - (y[c] - y[a]) * rx) / across : -1;
    const crossed = t > 0 && t < 1 && u > 0 && u < 1;
    for (const [i, p, q] of [[one, a, c], [two, b, d]]) {
      const [mx, my] = crossed ? [x[a] + rx * t, y[a] + ry * t] : [(x[p] + x[q]) / 2, (y[p] + y[q]) / 2];
      this.ends.setXYZW(i, p, q, this.ends.getZ(i), 1);
      this.born.setXYZ(i, mx / 100, my / 100, this.clock);
      this.bent.add(p).add(q);
    }
    this.touch();
  };

  /** Let a stretch glow, while it is being talked about */
  warm(a: number, b: number) {
    const i = this.places.get(this.key(a, b));
    if (i === undefined) return;
    if (this.clock - this.born.getZ(i) > 4) {
      const { x, y } = this.route;
      this.born.setXYZ(i, (x[a] + x[b]) / 200, (y[a] + y[b]) / 200, this.clock - 3);
    }
    this.ends.setW(i, 1.1 * Math.exp(1.6 * (this.clock - this.born.getZ(i))));
    this.touch();
  }

  /** A new mark has been put in between two others */
  inserted(mark: number, from: number, to: number) {
    const { x, y } = this.route;
    const old = this.places.get(this.key(from, to));
    if (old === undefined) return;
    const last = this.route.n - 1;
    this.places.delete(this.key(from, to));
    for (const [i, p, q] of [[old, from, mark], [last, mark, to]]) {
      this.places.set(this.key(p, q), i);
      this.ends.setXYZW(i, p, q, this.ends.getZ(old), 1.3);
      this.born.setXYZ(i, (x[p] + x[q]) / 200, (y[p] + y[q]) / 200, this.clock);
    }
    // It is drawn out from the nearest place on the old stretch
    const [dx, dy] = [x[to] - x[from], y[to] - y[from]];
    const t = Math.max(0.05, Math.min(0.95, ((x[mark] - x[from]) * dx + (y[mark] - y[from]) * dy) / (dx * dx + dy * dy || 1)));
    this.coming.push({ mark, x: (x[from] + dx * t) / 100, y: (y[from] + dy * t) / 100, since: this.clock });
    this.bent.add(mark).add(from).add(to);
    this.count();
    this.touch();
  }

  moved(marks: number[]) {
    for (const a of marks) this.bent.add(a).add(this.route.prev(a)).add(this.route.next(a));
  }

  /** Each picture: only what has changed is worked out again */
  step(clock: number) {
    this.clock = this.uniforms.uClock.value = clock;
    for (const { mark } of this.coming) this.bent.add(mark);
    if (!this.bent.size) return;
    this.bent.forEach((a) => this.lay(a));
    this.bent.clear();
    this.coming = this.coming.filter((c) => clock - c.since < REACH);
    this.marks.needsUpdate = true;
  }

  /** The place t of the way from mark a to mark b, on the line as it is drawn */
  along(a: number, b: number, t: number): [number, number] {
    const at = this.at;
    const [ax, ay, bx, by] = [at[a * 4], at[a * 4 + 1], at[b * 4], at[b * 4 + 1]];
    const [dx, dy] = [bx - ax, by - ay];
    const size = Math.min(Math.hypot(dx, dy) * 0.3, 0.35);
    const [s, u] = [a, b].map((m) => (at[m * 4 + 2] * dx + at[m * 4 + 3] * dy < 0 ? -size : size));
    const q = 1 - t;
    const [w0, w1, w2, w3] = [q * q * q, 3 * q * q * t, 3 * q * t * t, t * t * t];
    return [
      w0 * ax + w1 * (ax + s * at[a * 4 + 2]) + w2 * (bx - u * at[b * 4 + 2]) + w3 * bx,
      w0 * ay + w1 * (ay + s * at[a * 4 + 3]) + w2 * (by - u * at[b * 4 + 3]) + w3 * by,
    ];
  }

  dispose() {
    this.marks.dispose();
    for (const mesh of [this.line, this.dots]) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  }
}
