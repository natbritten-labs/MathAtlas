/**
 * A snow crystal growing from water vapour: the two-dimensional lattice model of
 * Janko Gravner and David Griffeath, "Modeling snow crystal growth II" (Physica D
 * 237, 2008). Each cell of a triangular lattice holds vapour, a half-frozen
 * boundary layer, and ice. Vapour spreads, freezes where it meets the crystal, and a
 * boundary cell joins once it has gathered enough, which is easier in a hollow
 * than on a flat side or a tip.
 *
 * Without noise the model keeps the symmetry of the seed, so only one twelfth of
 * the plane is worked out: the cells q ≥ r ≥ 0, where cell (q, r) sits at
 * q(1, 0) + r(1/2, √3/2). The rest are its mirror images.
 */

export interface Climate {
  /** Vapour far away, as mass per cell */
  rho: number;
  /** Boundary mass a tip or flat side needs to join. A hollow needs 1. */
  beta: number;
  /** With little vapour nearby (less than theta), a hollow needs only alpha */
  alpha: number;
  theta: number;
  /** Part of the arriving vapour that turns straight to ice */
  kappa: number;
  /** Parts of the boundary layer and of its ice that go back to vapour each step */
  mu: number;
  gamma: number;
}

export const AIR = 0;
export const EDGE = 1;
export const ICE = 2;
/** Outside the lattice */
const WALL = 3;
/** One row of mirror images is kept beyond the wedge, so that every cell has its six neighbours */
const PAD = 1;

/** The cell of the wedge that (q, r) is a mirror image of */
export function fold(q: number, r: number): [number, number] {
  // The symmetries permute the three cube coordinates and change all their signs
  const [small, middle] = [Math.abs(q), Math.abs(r), Math.abs(q + r)].sort((a, b) => a - b);
  return [middle, small];
}

export class SnowCrystal {
  /** Cells from the centre to the edge of the lattice */
  readonly reach: number;
  readonly width: number;
  readonly height: number;
  /** AIR, EDGE (touches the crystal) or ICE */
  readonly kind: Uint8Array;
  vapour: Float64Array;
  /** The half-frozen layer, and the ice */
  readonly film: Float64Array;
  readonly ice: Float64Array;
  /** The step at which a cell joined */
  readonly joined: Float32Array;
  /** How far the tips had come when a cell joined, in cells. Where it is the same, the crystal's edge once ran. */
  readonly line: Float32Array;
  steps = 0;
  /** Hexagonal distance of the farthest cell of the crystal */
  radius = 0;
  private next: Float64Array;
  private edge: number[] = [];
  /** Cells that joined since this was last emptied */
  fresh: number[] = [];
  /** Cells just outside the wedge, and what they mirror */
  private readonly mirrors: Int32Array;
  private readonly around: number[];
  /** The cell of the wedge that each cell stands for, itself for most */
  private readonly home: Int32Array;
  /** Steps since the tips last moved on, and how many that took lately */
  private waited = 0;
  private usual = 40;
  /** While it melts: how far each cell is from the middle along the ice, and how far there is ice still */
  private melt: { path: Float32Array; front: number; most: number } | null = null;

  constructor(reach: number, public climate: Climate, private readonly open = true) {
    this.reach = reach;
    this.width = reach + 2 * PAD + 1;
    this.height = (reach >> 1) + 2 * PAD + 1;
    const size = this.width * this.height;
    this.kind = new Uint8Array(size).fill(WALL);
    this.vapour = new Float64Array(size);
    this.next = new Float64Array(size);
    this.film = new Float64Array(size);
    this.ice = new Float64Array(size);
    this.joined = new Float32Array(size).fill(-1e6);
    this.line = new Float32Array(size);
    this.home = Int32Array.from({ length: size }, (_, i) => i);
    this.around = [1, -1, this.width, -this.width, 1 - this.width, this.width - 1];
    const mirrors: number[] = [];
    for (let r = -PAD; r < this.height - PAD; r++) for (let q = -PAD; q < this.width - PAD; q++) {
      const [a, b] = fold(q, r);
      if (a + b > reach) continue;
      const i = this.at(q, r);
      if (a === q && b === r) { this.kind[i] = AIR; this.vapour[i] = climate.rho; } else mirrors.push(i, this.at(a, b));
    }
    this.mirrors = Int32Array.from(mirrors);
    for (let k = 0; k < mirrors.length; k += 2) this.home[mirrors[k]] = mirrors[k + 1];
    this.vapour[this.at(0, 0)] = 0;
    this.join([this.at(0, 0)]);
    this.ice[this.at(0, 0)] = 1;
  }

  placeOf(i: number): [number, number] { return [(i % this.width) - PAD, Math.floor(i / this.width) - PAD]; }
  at(q: number, r: number): number { return (r + PAD) * this.width + q + PAD; }
  /** Copy the wedge into its mirror images */
  reflect(field: Float64Array | Uint8Array | Float32Array): void {
    const m = this.mirrors;
    for (let k = 0; k < m.length; k += 2) field[m[k]] = field[m[k + 1]];
  }

  /** How many cells of the whole crystal the cell (q, r) of the wedge stands for */
  static copies(q: number, r: number): number { return q === 0 ? 1 : r === 0 || q === r ? 6 : 12; }

  /** Everything on the lattice: vapour, film and ice */
  water(): number {
    let sum = 0;
    this.each((q, r, i) => { sum += SnowCrystal.copies(q, r) * (this.vapour[i] + this.film[i] + this.ice[i]); });
    return sum;
  }

  each(visit: (q: number, r: number, i: number) => void): void {
    for (let r = 0; 2 * r <= this.reach; r++) for (let q = r; q + r <= this.reach; q++) visit(q, r, this.at(q, r));
  }

  /** Change the air. More or less moisture arrives everywhere at once, as in the paper's own experiments. */
  setClimate(climate: Climate): void {
    const change = climate.rho / this.climate.rho;
    if (change !== 1) for (let i = 0; i < this.vapour.length; i++) this.vapour[i] *= change;
    this.climate = climate;
  }

  /** Fresh air blows in, with as much vapour everywhere as there is far away */
  renew(): void {
    this.each((_, __, i) => { if (this.kind[i] !== ICE) this.vapour[i] = this.climate.rho; });
  }

  step(): void {
    const { kind, film, ice, around, reach, width } = this;
    const { rho, beta, alpha, theta, kappa, mu, gamma } = this.climate;
    this.reflect(this.vapour);
    let d = this.vapour;
    const e = this.next;
    // Vapour spreads. The crystal and the wall turn it back.
    for (let r = 0; 2 * r <= reach; r++) {
      const row = (r + PAD) * width + PAD;
      for (let i = row + r, end = row + reach - r; i <= end; i++) {
        if (kind[i] === AIR && i < end) {
          e[i] = (d[i] + d[i + 1] + d[i - 1] + d[i + width] + d[i - width] + d[i + 1 - width] + d[i + width - 1]) / 7;
        } else if (kind[i] === ICE) e[i] = 0;
        else {
          let sum = d[i];
          for (const step of around) sum += kind[i + step] >= ICE ? d[i] : d[i + step];
          e[i] = sum / 7;
        }
      }
      // Air from farther away has the moisture it always had
      if (this.open) e[row + reach - r] = rho;
    }
    [this.vapour, this.next] = [e, d];
    d = e;
    for (const i of this.edge) {
      film[i] += (1 - kappa) * d[i];
      ice[i] += kappa * d[i];
      d[i] = 0;
    }
    if (theta > 0) this.reflect(d);
    const joining: number[] = [];
    for (const i of this.edge) {
      let [n, near] = [0, 0];
      for (const step of around) if (kind[i + step] === ICE) n++; else near += d[i + step];
      const b = film[i];
      if (n >= 4 || b >= beta || (n === 3 && (b >= 1 || (near < theta && b >= alpha)))) joining.push(i);
    }
    if (joining.length) this.join(joining);
    for (const i of this.edge) {
      d[i] += mu * film[i] + gamma * ice[i];
      film[i] *= 1 - mu;
      ice[i] *= 1 - gamma;
    }
    this.steps++;
    this.waited++;
  }

  /** How many cells each cell of ice lies in from the nearest open side, up to `most`, written into `depth` */
  depths(depth: Uint8Array, most: number): void {
    const { kind, around, home } = this;
    depth.fill(0);
    let layer = this.edge;
    for (let k = 1; k <= most; k++) {
      const inner: number[] = [];
      for (const i of layer) for (const step of around) {
        const j = home[i + step];
        if (kind[j] === ICE && depth[j] === 0) { depth[j] = k; inner.push(j); }
      }
      layer = inner;
    }
    this.each((_, __, i) => { if (kind[i] === ICE && depth[i] === 0) depth[i] = most; });
  }

  /**
   * Melt some part of what a whole crystal is. The ice draws back towards the middle along
   * its own branches, thin ones first, so that nothing ever comes loose.
   * This is not part of the published model. Returns the mass of the water.
   */
  thaw(part: number): number {
    const { kind, ice, film } = this;
    this.melt ??= this.paths();
    const { path, most } = this.melt;
    const band = 0.12 * most + 1;
    const before = this.melt.front;
    const front = (this.melt.front -= part * (most + band));
    const left = (i: number, at: number) => Math.min(1, Math.max(0, (at - path[i]) / band));
    let water = 0;
    this.radius = 0;
    this.each((q, r, i) => {
      if (kind[i] !== ICE) return;
      const stays = left(i, front);
      const lost = stays > 0 ? ice[i] * (1 - stays / left(i, before)) : ice[i];
      ice[i] -= lost;
      water += lost * SnowCrystal.copies(q, r);
      if (stays <= 0) kind[i] = AIR; else this.radius = Math.max(this.radius, q + r);
    });
    // What had frozen beside the crystal without joining it yet goes too
    for (const i of this.edge) {
      water += (film[i] + ice[i]) * SnowCrystal.copies(...this.placeOf(i));
      film[i] = ice[i] = 0;
    }
    this.reflect(kind);
    this.findEdge();
    return water;
  }

  /** The shortest way along the ice from the middle to each cell, where thin ice counts for more */
  private paths() {
    const { kind, around, home } = this;
    const path = new Float32Array(kind.length).fill(Infinity);
    const middle = this.at(0, 0);
    path[middle] = 0;
    // Each way is a whole number, so the cells can wait in line by their distance
    const waiting: number[][] = [[middle]];
    let most = 0;
    for (let far = 0; far < waiting.length; far++) for (const i of waiting[far] ?? []) {
      if (path[i] < far) continue;
      most = far;
      for (const step of around) {
        const j = home[i + step];
        if (kind[j] !== ICE) continue;
        let open = 0;
        for (const way of around) if (kind[j + way] !== ICE) open++;
        const to = far + 2 + open;
        if (to < path[j]) { path[j] = to; (waiting[to] ??= []).push(j); }
      }
    }
    const band = 0.12 * most + 1;
    return { path, front: most + band, most };
  }

  private join(cells: number[]): void {
    const { kind, film, ice } = this;
    this.melt = null;
    const line = this.radius + Math.min(0.95, this.waited / this.usual);
    const before = this.radius;
    for (const i of cells) {
      kind[i] = ICE;
      ice[i] += film[i];
      film[i] = 0;
      this.joined[i] = this.steps;
      this.line[i] = line;
      this.fresh.push(i);
      const [q, r] = this.placeOf(i);
      this.radius = Math.max(this.radius, q + r);
    }
    if (this.radius > before) {
      this.usual += (this.waited - this.usual) * 0.25;
      this.waited = 0;
    }
    this.reflect(kind);
    this.reflect(this.joined);
    this.findEdge();
  }

  private findEdge(): void {
    this.edge = [];
    const most = Math.min(this.reach, this.radius + 1);
    for (let r = 0; 2 * r <= most; r++) for (let q = r; q + r <= most; q++) {
      const i = this.at(q, r);
      if (this.kind[i] === ICE) continue;
      const touches = this.around.some((step) => this.kind[i + step] === ICE);
      this.kind[i] = touches ? EDGE : AIR;
      if (touches) this.edge.push(i);
    }
    this.reflect(this.kind);
  }
}

const between = (a: number, b: number, t: number) => a + (b - a) * t;

/** What the visitor steers: the temperature, and how far the moisture is above what ice at that temperature is in balance with */
export const DRIEST = 0.02;
export const MOISTEST = 0.3;

/**
 * Settings of the model that give the flat crystals seen at a temperature and moisture: plates in drier
 * air, sectored plates in moister air, and branching stars and ferns in moist air near −15 °C.
 * The model knows nothing of temperature. This table is fitted to what is observed (the Nakaya
 * diagram), using values close to those of the paper's figures 2, 10 and 16.
 */
export function climateAt(celsius: number, excess: number): Climate {
  const moist = Math.min(1, Math.max(0, (excess - DRIEST) / (MOISTEST - DRIEST)));
  const near = Math.max(0, 1 - Math.abs(celsius + 15) / 4.5);
  const branching = near * near * (3 - 2 * near) * Math.min(1, moist * 1.6);
  return {
    rho: between(0.68, 0.86, moist), beta: between(2.6, 1.65, branching),
    alpha: between(0.006, 0.1, branching), theta: between(0.005, 0.012, branching),
    kappa: 0.05, mu: 0.015, gamma: 0.0001,
  };
}
