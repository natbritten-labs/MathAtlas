/**
 * A small rigid-sphere physics engine for the pour demo.
 *
 * Position-based dynamics: integrate positions, then satisfy non-overlap and
 * wall constraints by projection, iterated a few times per step. It is not a
 * faithful simulation of granular matter, but it reproduces the one behaviour
 * the lesson needs — poured spheres settle near 64% density, and shaking
 * drives them toward the crystalline 74%.
 *
 * A uniform spatial hash keeps collision detection linear in the sphere count.
 */

interface PourConfig {
  /** Half-width of the box in x and z. */
  halfWidth: number;
  /** Sphere radius. */
  radius: number;
  /** Gravity, in units per second squared. */
  gravity: number;
  /** Velocity retained per second, as a damping factor. */
  damping: number;
  /** Constraint iterations per step. More is stiffer and slower. */
  iterations: number;
}

const DEFAULT_POUR_CONFIG: PourConfig = {
  halfWidth: 5,
  radius: 0.5,
  gravity: 22,
  damping: 0.86,
  iterations: 4,
};

export class PourSimulation {
  readonly config: PourConfig;

  /** Flat xyz positions, length 3 * capacity. */
  positions: Float32Array;
  /** Previous positions, for Verlet integration. */
  previous: Float32Array;

  count = 0;
  private readonly capacity: number;

  /** Vertical shake offset applied to the floor. */
  private shakePhase = 0;
  shakeAmplitude = 0;

  private readonly cellSize: number;
  private readonly buckets = new Map<number, number[]>();

  constructor(capacity: number, config: Partial<PourConfig> = {}) {
    this.capacity = capacity;
    this.config = { ...DEFAULT_POUR_CONFIG, ...config };
    this.positions = new Float32Array(capacity * 3);
    this.previous = new Float32Array(capacity * 3);
    this.cellSize = this.config.radius * 2;
  }

  reset() {
    this.count = 0;
    this.shakePhase = 0;
    this.positions.fill(0);
    this.previous.fill(0);
  }

  /**
   * Drop a sphere in from above at a random horizontal position.
   * `random` is injected so the demo can seed it and stay reproducible.
   */
  spawn(height: number, random: () => number): boolean {
    if (this.count >= this.capacity) return false;
    const { halfWidth, radius } = this.config;
    const span = halfWidth - radius;
    const x = (random() * 2 - 1) * span;
    const z = (random() * 2 - 1) * span;
    const i = this.count * 3;
    this.positions[i] = x;
    this.positions[i + 1] = height;
    this.positions[i + 2] = z;
    // A small initial downward velocity, encoded as a previous position.
    this.previous[i] = x;
    this.previous[i + 1] = height + 0.05;
    this.previous[i + 2] = z;
    this.count++;
    return true;
  }

  private hash(x: number, y: number, z: number): number {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    const cz = Math.floor(z / this.cellSize);
    // Cheap spatial hash; collisions between distant cells are harmless
    // because positions are re-checked before resolving.
    return (cx * 73856093) ^ (cy * 19349663) ^ (cz * 83492791);
  }

  private rebuildBuckets() {
    this.buckets.clear();
    for (let i = 0; i < this.count; i++) {
      const p = i * 3;
      const key = this.hash(this.positions[p], this.positions[p + 1], this.positions[p + 2]);
      const bucket = this.buckets.get(key);
      if (bucket) bucket.push(i);
      else this.buckets.set(key, [i]);
    }
  }

  /** Advance the simulation by `dt` seconds. */
  step(dt: number) {
    const { gravity, damping, iterations, halfWidth, radius } = this.config;
    const clamped = Math.min(dt, 1 / 50);

    this.shakePhase += clamped * 34;
    const floorY = this.shakeAmplitude * Math.sin(this.shakePhase);

    // Verlet integration.
    const decay = Math.pow(damping, clamped);
    for (let i = 0; i < this.count; i++) {
      const p = i * 3;
      for (let k = 0; k < 3; k++) {
        const current = this.positions[p + k];
        const velocity = (current - this.previous[p + k]) * decay;
        this.previous[p + k] = current;
        this.positions[p + k] = current + velocity + (k === 1 ? -gravity * clamped * clamped : 0);
      }
    }

    for (let iter = 0; iter < iterations; iter++) {
      this.resolveCollisions();
      this.resolveWalls(halfWidth, radius, floorY);
    }
  }

  private resolveCollisions() {
    const { radius } = this.config;
    const minDistance = radius * 2;
    const minDistance2 = minDistance * minDistance;

    this.rebuildBuckets();

    for (let i = 0; i < this.count; i++) {
      const pi = i * 3;
      const x = this.positions[pi];
      const y = this.positions[pi + 1];
      const z = this.positions[pi + 2];

      // Visit the 27 neighbouring cells.
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dz = -1; dz <= 1; dz++) {
            const key = this.hash(
              x + dx * this.cellSize,
              y + dy * this.cellSize,
              z + dz * this.cellSize,
            );
            const bucket = this.buckets.get(key);
            if (!bucket) continue;

            for (const j of bucket) {
              if (j <= i) continue;
              const pj = j * 3;
              let ax = this.positions[pj] - this.positions[pi];
              let ay = this.positions[pj + 1] - this.positions[pi + 1];
              let az = this.positions[pj + 2] - this.positions[pi + 2];
              const d2 = ax * ax + ay * ay + az * az;
              if (d2 >= minDistance2 || d2 === 0) continue;

              const d = Math.sqrt(d2);
              const overlap = (minDistance - d) * 0.5;
              ax /= d;
              ay /= d;
              az /= d;
              this.positions[pi] -= ax * overlap;
              this.positions[pi + 1] -= ay * overlap;
              this.positions[pi + 2] -= az * overlap;
              this.positions[pj] += ax * overlap;
              this.positions[pj + 1] += ay * overlap;
              this.positions[pj + 2] += az * overlap;
            }
          }
        }
      }
    }
  }

  private resolveWalls(halfWidth: number, radius: number, floorY: number) {
    const limit = halfWidth - radius;
    for (let i = 0; i < this.count; i++) {
      const p = i * 3;
      if (this.positions[p] < -limit) this.positions[p] = -limit;
      if (this.positions[p] > limit) this.positions[p] = limit;
      if (this.positions[p + 2] < -limit) this.positions[p + 2] = -limit;
      if (this.positions[p + 2] > limit) this.positions[p + 2] = limit;
      const floor = floorY + radius;
      if (this.positions[p + 1] < floor) this.positions[p + 1] = floor;
    }
  }

  /** Height of the highest sphere centre. */
  fillHeight(): number {
    let max = 0;
    for (let i = 0; i < this.count; i++) {
      const y = this.positions[i * 3 + 1];
      if (y > max) max = y;
    }
    return max;
  }

  /**
   * Packing density measured in a central sample box, away from the walls and
   * the free surface.
   *
   * Measuring the whole container would report a number dragged down by
   * boundary effects — spheres cannot straddle a wall, so the layer against it
   * is always sparse. Sampling the interior is what the physical literature
   * does, and it is the same "density is a limit, not a count" point the plane
   * lesson makes.
   *
   * Returns null when the packing is too shallow to contain a valid sample.
   */
  centralDensity(): number | null {
    const { halfWidth, radius } = this.config;
    const sampleHalf = halfWidth - radius * 3;
    if (sampleHalf <= radius) return null;

    const top = this.fillHeight();
    const sampleBottom = radius * 3;
    const sampleTop = top - radius * 3;
    if (sampleTop - sampleBottom < radius * 2) return null;

    const sphereVolume = (4 / 3) * Math.PI * radius ** 3;
    let contained = 0;

    for (let i = 0; i < this.count; i++) {
      const p = i * 3;
      const x = this.positions[p];
      const y = this.positions[p + 1];
      const z = this.positions[p + 2];
      if (
        x > -sampleHalf && x < sampleHalf &&
        z > -sampleHalf && z < sampleHalf &&
        y > sampleBottom && y < sampleTop
      ) {
        contained++;
      }
    }

    const sampleVolume = (2 * sampleHalf) ** 2 * (sampleTop - sampleBottom);
    if (sampleVolume <= 0) return null;
    return (contained * sphereVolume) / sampleVolume;
  }

  /**
   * A crude order parameter: the average number of neighbours in contact.
   * Random close packing sits near 6; a crystalline arrangement approaches 12,
   * which is the kissing number in three dimensions.
   */
  averageContacts(): number {
    const { radius } = this.config;
    const threshold = radius * 2.08;
    const threshold2 = threshold * threshold;
    if (this.count === 0) return 0;

    this.rebuildBuckets();
    let contacts = 0;

    for (let i = 0; i < this.count; i++) {
      const pi = i * 3;
      const x = this.positions[pi];
      const y = this.positions[pi + 1];
      const z = this.positions[pi + 2];

      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dz = -1; dz <= 1; dz++) {
            const bucket = this.buckets.get(
              this.hash(x + dx * this.cellSize, y + dy * this.cellSize, z + dz * this.cellSize),
            );
            if (!bucket) continue;
            for (const j of bucket) {
              if (j === i) continue;
              const pj = j * 3;
              const ax = this.positions[pj] - x;
              const ay = this.positions[pj + 1] - y;
              const az = this.positions[pj + 2] - z;
              const d2 = ax * ax + ay * ay + az * az;
              if (d2 < threshold2) contacts++;
            }
          }
        }
      }
    }

    return contacts / this.count;
  }
}

/** A small seeded generator, so a pour can be replayed exactly. */
export function makeSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
