import * as THREE from 'three';
import { Flight, type Moment } from '@/lib/rl/soaring';
import { UNIT } from './glider';
import { RIBBON_FRAGMENT, RIBBON_VERTEX } from './shaders';

/** Seconds between the moments of a flight that are worked out, and drawn */
const PIECE = 0.25;
/** Room for the longest flight */
const MOST = 2420;
/** The silk takes up a new bank over this many moments before and after, so that it bends without a crease */
const EASE = 5;

/** One flight, second by second, and the silk it leaves in the air */
export class Trace {
  readonly moments: Moment[] = [];
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** Seconds of flight shown so far */
  head = 0;
  /** 1 when new, 0 when it has faded away */
  fade = 1;
  flight: Flight | null = null;
  /** The chances of this flight alone, so that others in the air never change it */
  rng: () => number = Math.random;
  private written = 0;
  private readonly place: THREE.BufferAttribute;
  private readonly side: THREE.BufferAttribute;

  constructor(shared: Record<string, THREE.IUniform>, key: number) {
    const g = new THREE.BufferGeometry();
    this.place = new THREE.BufferAttribute(new Float32Array(MOST * 6), 3).setUsage(THREE.DynamicDrawUsage);
    this.side = new THREE.BufferAttribute(new Float32Array(MOST * 8), 4).setUsage(THREE.DynamicDrawUsage);
    const time = new Float32Array(MOST * 2);
    const index = new Uint16Array((MOST - 1) * 6);
    for (let i = 0; i < MOST; i++) {
      time[2 * i] = time[2 * i + 1] = i * PIECE;
      if (i) index.set([2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i], 6 * (i - 1));
    }
    g.setAttribute('position', this.place);
    g.setAttribute('aSide', this.side);
    g.setAttribute('aTime', new THREE.BufferAttribute(time, 1));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERTEX, fragmentShader: RIBBON_FRAGMENT, side: THREE.DoubleSide, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...shared, uHead: { value: 0 }, uFade: { value: 1 }, uTail: { value: 60 }, uWide: { value: 0.03 }, uTips: { value: 0 }, uKey: { value: key } },
    }));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  /** Begin again with a new flight */
  clear(flight: Flight | null, rng: () => number = Math.random): void {
    this.flight = flight;
    this.rng = rng;
    this.moments.length = 0;
    this.written = this.head = 0;
    this.fade = 1;
    if (flight) this.moments.push({ x: flight.x, y: flight.y, z: flight.z, heading: flight.heading, bank: 0 });
  }

  private bankAt(i: number): number {
    let [sum, all] = [0, 0];
    for (let j = Math.max(0, i - EASE); j <= Math.min(this.moments.length - 1, i + EASE); j++) { sum += this.moments[j].bank; all++; }
    return sum / all;
  }

  /** Put what has been flown since last time into the ribbon */
  write(): void {
    const due = Math.min(MOST, this.flight?.over || !this.flight ? this.moments.length : this.moments.length - EASE);
    if (due <= this.written) return;
    const [p, s] = [this.place.array as Float32Array, this.side.array as Float32Array];
    for (let i = this.written; i < due; i++) {
      const m = this.moments[i];
      const bank = this.bankAt(i);
      const [c, n] = [Math.cos(bank), Math.sin(bank)];
      const across = [Math.sin(m.heading) * c, n, Math.cos(m.heading) * c];
      for (const edge of [0, 1]) {
        p.set([m.x / UNIT, m.z / UNIT, -m.y / UNIT], 6 * i + 3 * edge);
        s.set([...across, edge ? 1 : -1], 8 * i + 4 * edge);
      }
    }
    for (const [a, each] of [[this.place, 6], [this.side, 8]] as const) {
      a.clearUpdateRanges();
      a.addUpdateRange(this.written * each, (due - this.written) * each);
      a.needsUpdate = true;
    }
    this.written = due;
    this.mesh.geometry.setDrawRange(0, Math.max(0, due - 1) * 6);
  }

  show(wide: number, tail: number): void {
    const u = this.mesh.material.uniforms;
    u.uHead.value = this.head;
    u.uFade.value = this.fade;
    u.uWide.value = wide;
    u.uTail.value = tail;
    this.mesh.visible = this.written > 1 && this.fade > 0.01 && this.head > 0;
  }

  /** Seconds that have been flown, seen or not */
  get flown(): number { return (this.moments.length - 1) * PIECE; }

  /** Where the glider is after `time` seconds, between the points that were worked out */
  at(time: number): Moment {
    const k = Math.max(0, Math.min(this.moments.length - 1.001, time / PIECE)), i = Math.floor(k), f = k - i;
    const a = this.moments[i], b = this.moments[Math.min(i + 1, this.moments.length - 1)];
    const mix = (x: number, y: number) => x + (y - x) * f;
    return { x: mix(a.x, b.x), y: mix(a.y, b.y), z: mix(a.z, b.z), heading: mix(a.heading, b.heading), bank: mix(this.bankAt(i), this.bankAt(Math.min(i + 1, this.moments.length - 1))) };
  }

  /** The middle of its last `seconds` of flight: the middle of the circle, once it circles */
  middle(seconds: number): { x: number; y: number } {
    const to = Math.min(this.moments.length - 1, Math.floor(this.head / PIECE)), from = Math.max(0, to - Math.round(seconds / PIECE));
    let [x, y] = [0, 0];
    for (let i = from; i <= to; i++) { x += this.moments[i].x; y += this.moments[i].y; }
    return { x: x / (to - from + 1), y: y / (to - from + 1) };
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
