import * as THREE from 'three';
import { stack, tallest } from '@/lib/random-matrix/wires';

/** Streams in which the birds come and go */
const RIBBONS = 7;

/**
 * The great crowd: every bird at its own place along the wires, on the lowest wire where its stretch is free.
 * A wire is so far above the next that a full half circle, by the half circle law, would reach the sun’s edge.
 */
export class Crowd {
  readonly from: THREE.InstancedBufferAttribute;
  readonly to: THREE.InstancedBufferAttribute;
  readonly when: THREE.InstancedBufferAttribute;
  /** The wires’ distance from each other, in the world */
  pitch = 1;
  /** How many wires the birds need */
  highest = 0;
  private places: ArrayLike<number> = [];
  private rows: ArrayLike<number> = [];
  private sun = new THREE.Vector4(0, 0, 0, 1);

  constructor(readonly birds: number, private stretch: number, private random: () => number) {
    const list = (w: number) => new THREE.InstancedBufferAttribute(new Float32Array(birds * w), w).setUsage(THREE.DynamicDrawUsage);
    [this.from, this.to, this.when] = [list(3), list(3), list(4)];
    for (let i = 0; i < birds; i++) this.when.setXYZW(i, -100, 1, i % RIBBONS, random());
  }

  /** Lays the places out in front of a sun of this size. The birds already there move with it. */
  layout(sun: THREE.Vector4) {
    this.sun.copy(sun);
    this.pitch = sun.w / tallest(this.birds, this.stretch);
    this.put();
    this.from.array.set(this.to.array);
    this.from.needsUpdate = true;
  }

  private put() {
    for (let i = 0; i < this.rows.length; i++) this.to.setXYZ(i, this.sun.x + (this.places[i] * this.sun.w) / 2, this.sun.y + this.rows[i] * this.pitch, this.sun.z);
    this.to.needsUpdate = true;
  }

  /**
   * Gives the birds their places, in a random order, and with that the wires they will find free. Places of chance
   * pile up so unevenly that they are given stretches three times as wide, for three birds abreast.
   */
  take(places: ArrayLike<number>, abreast: 1 | 3) {
    const order = Float64Array.from(places);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    this.places = order;
    this.rows = stack(order, this.stretch * abreast).map((r) => Math.floor(r / abreast));
    this.highest = Math.max(...Array.from(this.rows)) + 1;
    this.put();
  }

  /** They come out of the far sky, and the first to arrive sit lowest */
  arrive(now: number, lasts: number) {
    for (let i = 0; i < this.birds; i++) {
      const lands = now + lasts * (0.10 + 0.90 * (i / this.birds) ** 0.85) + 0.5 * this.random();
      this.when.setX(i, now - 12);
      this.when.setY(i, lands - now + 12);
    }
    this.when.needsUpdate = true;
  }

  /** They all go up from where they sit, and come down at their places */
  rise(now: number, places: ArrayLike<number> | null, abreast: 1 | 3) {
    this.from.array.set(this.to.array);
    this.from.needsUpdate = true;
    if (places) this.take(places, abreast);
    for (let i = 0; i < this.birds; i++) {
      this.when.setX(i, now + 0.9 * this.random());
      this.when.setY(i, 3.6 + 2.6 * (i / this.birds) + 0.5 * this.random());
    }
    this.when.needsUpdate = true;
  }

  /** A few take a turn in the air and come back */
  stroll(now: number) {
    const ribbon = Math.floor(this.random() * RIBBONS);
    for (let i = Math.floor(this.birds * 0.72); i < this.birds; i++) {
      if (i % RIBBONS !== ribbon || this.random() < 0.3 || this.when.getX(i) + this.when.getY(i) > now) continue;
      this.from.setXYZ(i, this.to.getX(i), this.to.getY(i), this.to.getZ(i));
      this.when.setX(i, now + 1.4 * this.random());
      this.when.setY(i, 5.5 + 1.8 * this.random());
    }
    this.from.needsUpdate = this.when.needsUpdate = true;
  }

  sit(now: number) {
    for (let i = 0; i < this.birds; i++) { this.when.setX(i, now - 100); this.when.setY(i, 1); }
    this.when.needsUpdate = true;
  }
}
