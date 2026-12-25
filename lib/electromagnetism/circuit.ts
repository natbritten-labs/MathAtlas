/**
 * A circuit solver: modified nodal analysis with the trapezoidal rule in time and Newton's method
 * for diodes. Nodes are any integers; one node of each separate piece is taken as zero volts.
 */

export type Part =
  | { kind: 'resistor'; a: number; b: number; ohms: number }
  | { kind: 'capacitor'; a: number; b: number; farads: number }
  | { kind: 'inductor'; a: number; b: number; henries: number }
  /** Voltage of a above b. */
  | { kind: 'source'; a: number; b: number; wave: 'dc' | 'sine' | 'square'; volts: number; hertz: number }
  /** Conducts from a to b. */
  | { kind: 'diode'; a: number; b: number }
  | { kind: 'switch'; a: number; b: number; closed: boolean };

/** Shockley diode, n V_T = 50 mV: about 0.6 V at 10 mA. */
const IS = 6e-8;
const VT = 0.05;
/** Past this voltage the metal and silicon either side of the junction matter more than the junction, and the law goes on as a straight line. */
const KNEE = 0.9;
/** A closed switch, and the inside of every source: small enough not to matter, but never zero. */
export const CONTACT = 1e-3;
const OPEN = 1e-9;

export interface CircuitState {
  /** Voltage across, and current through (a to b), each part at the last step. */
  volts: number[];
  amps: number[];
  nodeVolts: Map<number, number>;
  time: number;
  ok: boolean;
}

export const restState = (parts: readonly Part[]): CircuitState => ({ volts: parts.map(() => 0), amps: parts.map(() => 0), nodeVolts: new Map(), time: 0, ok: true });

function sourceVolts(p: Extract<Part, { kind: 'source' }>, t: number): number {
  if (p.wave === 'dc') return p.volts;
  const s = Math.sin(2 * Math.PI * p.hertz * t);
  return p.wave === 'sine' ? p.volts * s : s >= 0 ? p.volts : -p.volts;
}

const diodeSlope = (v: number) => (IS / VT) * Math.exp(Math.min(v, KNEE) / VT);
const diodeAmps = (v: number) => IS * (Math.exp(Math.min(v, KNEE) / VT) - 1) + Math.max(0, v - KNEE) * diodeSlope(KNEE);

function eliminate(A: Float64Array[], b: Float64Array): boolean {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (!(Math.abs(A[p][c]) > 1e-15)) return false;
    [A[c], A[p]] = [A[p], A[c]];
    [b[c], b[p]] = [b[p], b[c]];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c];
      if (f === 0) continue;
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  for (let r = n - 1; r >= 0; r--) {
    for (let k = r + 1; k < n; k++) b[r] -= A[r][k] * b[k];
    b[r] /= A[r][r];
  }
  return true;
}

/**
 * One step of length dt. `euler` uses the backward Euler rule, which kills the ringing a trapezoidal
 * step would start after a sudden change such as a switch being thrown.
 */
export function stepCircuit(parts: readonly Part[], s: CircuitState, dt: number, euler = false): CircuitState {
  const nodes = [...new Set(parts.flatMap((p) => [p.a, p.b]))];
  if (!nodes.length) return { ...restState(parts), time: s.time + dt };
  // One zero for each separate piece of circuit.
  const root = new Map(nodes.map((n) => [n, n]));
  const find = (n: number): number => {
    let r = n;
    while (root.get(r) !== r) r = root.get(r) as number;
    return r;
  };
  for (const p of parts) root.set(find(p.a), find(p.b));
  const index = new Map<number, number>();
  for (const n of nodes) if (find(n) !== n) index.set(n, index.size);
  const N = index.size;
  const time = s.time + dt;
  const at = (n: number) => index.get(n) ?? -1;
  let guess = parts.map((p, i) => (p.kind === 'diode' ? s.volts[i] : 0));
  let x = new Float64Array(N);
  let ok = true;
  const hasDiode = parts.some((p) => p.kind === 'diode');
  // For each part: i = g v + j.
  const law = (p: Part, i: number, vd: number): [number, number] => {
    switch (p.kind) {
      case 'resistor':
        return [1 / Math.max(CONTACT, p.ohms), 0];
      case 'switch':
        return [p.closed ? 1 / CONTACT : OPEN, 0];
      case 'source': {
        const g = 1 / CONTACT;
        return [g, -g * sourceVolts(p, time)];
      }
      case 'capacitor': {
        const g = ((euler ? 1 : 2) * p.farads) / dt;
        return [g, -g * s.volts[i] - (euler ? 0 : s.amps[i])];
      }
      case 'inductor': {
        const g = dt / ((euler ? 1 : 2) * p.henries);
        return [g, s.amps[i] + (euler ? 0 : g * s.volts[i])];
      }
      case 'diode': {
        const g = diodeSlope(vd) + OPEN;
        return [g, diodeAmps(vd) + OPEN * vd - g * vd];
      }
    }
  };
  for (let round = 0; round < (hasDiode ? 80 : 1); round++) {
    const A = Array.from({ length: N }, () => new Float64Array(N));
    const b = new Float64Array(N);
    parts.forEach((p, i) => {
      const [g, j] = law(p, i, guess[i]);
      const ia = at(p.a);
      const ib = at(p.b);
      if (ia >= 0) {
        A[ia][ia] += g;
        b[ia] -= j;
        if (ib >= 0) A[ia][ib] -= g;
      }
      if (ib >= 0) {
        A[ib][ib] += g;
        b[ib] += j;
        if (ia >= 0) A[ib][ia] -= g;
      }
    });
    if (N && !eliminate(A, b)) {
      ok = false;
      break;
    }
    x = b;
    if (!hasDiode) break;
    let worst = 0;
    guess = parts.map((p, i) => {
      if (p.kind !== 'diode') return 0;
      const v = (at(p.a) >= 0 ? x[at(p.a)] : 0) - (at(p.b) >= 0 ? x[at(p.b)] : 0);
      const old = guess[i];
      // Limit how fast the voltage may climb the exponential. From the knee on the law is straight and needs no limit.
      const crit = 0.55;
      const next = v >= KNEE ? (old >= KNEE ? v : KNEE) : v > crit && v - old > VT ? (old > crit ? old + VT * Math.log1p((v - old) / VT) : crit) : v;
      // Below 0.2 V only leakage flows, and a hundredth of a volt there changes nothing.
      worst = Math.max(worst, Math.max(Math.abs(next - old), Math.abs(next - v)) * (v < 0.2 && old < 0.2 ? 1e-5 : 1));
      return next;
    });
    if (worst < 1e-6) break;
    if (round === 79) ok = false;
  }
  const nodeVolts = new Map(nodes.map((n) => [n, at(n) >= 0 ? x[at(n)] : 0]));
  const volts = parts.map((p) => (nodeVolts.get(p.a) as number) - (nodeVolts.get(p.b) as number));
  const amps = parts.map((p, i) => {
    const [g, j] = law(p, i, guess[i]);
    return g * volts[i] + j;
  });
  if (volts.some((v) => !Number.isFinite(v)) || amps.some((v) => !Number.isFinite(v))) return { ...s, time, ok: false };
  return { volts, amps, nodeVolts, time, ok };
}

/** Energy held in the capacitors and inductors, J. */
export function storedEnergy(parts: readonly Part[], s: CircuitState): number {
  return parts.reduce((u, p, i) => u + (p.kind === 'capacitor' ? 0.5 * p.farads * s.volts[i] ** 2 : p.kind === 'inductor' ? 0.5 * p.henries * s.amps[i] ** 2 : 0), 0);
}
