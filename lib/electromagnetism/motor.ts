/** Electric motors: a commutator motor that is also a generator, and coils that make a turning field. SI. */

export interface DcMachine {
  /** Number of coils spread evenly round the rotor. */
  coils: number;
  /** N·B·A of one coil: peak torque per ampere, and peak volts per rad/s. */
  k: number;
  ohms: number;
  henries: number;
  inertia: number;
  /** Bearing friction, N·m per rad/s, and a steady drag, N·m. */
  friction: number;
  load: number;
  /** A commutator swaps the connections every half turn; slip rings never do. */
  commutator: boolean;
}
export interface DcState {
  angle: number;
  omega: number;
  amps: number;
  t: number;
}

/**
 * Which coil touches the brushes and how strongly it couples: the coil whose own angle is nearest
 * to square with the field, with its sign swapped by the commutator. A single coil has a dead spot.
 */
export function coupling(m: DcMachine, angle: number): { coil: number; c: number } {
  if (!m.commutator) return { coil: 0, c: Math.sin(angle) };
  const sector = Math.PI / m.coils;
  const k = Math.round((angle - Math.PI / 2) / sector);
  const coil = ((k % m.coils) + m.coils) % m.coils;
  const off = angle - Math.PI / 2 - k * sector;
  // The brushes bridge the gap between bars for a few degrees with one coil.
  const c = Math.cos(off);
  return { coil, c: m.coils === 1 && c < 0.06 ? 0 : c };
}

export const backEmf = (m: DcMachine, s: DcState) => m.k * coupling(m, s.angle).c * s.omega;
export const torque = (m: DcMachine, s: DcState) => m.k * coupling(m, s.angle).c * s.amps;

/** One step with `volts` applied, plus an outside torque such as a hand. */
export function stepDc(m: DcMachine, s: DcState, volts: number, extra: number, dt: number): DcState {
  const { c } = coupling(m, s.angle);
  const kc = m.k * c;
  // Implicit in the current and the speed together, so that stiff cases stay calm.
  const i0 = s.amps;
  const a = m.henries / dt + m.ohms;
  // i = (L i0/dt + V − kc ω) / a ;  J (ω − ω0)/dt = kc i + extra − b ω
  const drive = (m.henries * i0) / dt + volts;
  const J = m.inertia / dt;
  let omega = (J * s.omega + (kc * drive) / a + extra) / (J + m.friction + (kc * kc) / a);
  // Dry friction opposes the motion and can hold the shaft still.
  const grip = m.load / (J + m.friction + (kc * kc) / a);
  omega = Math.abs(omega) <= grip ? 0 : omega - Math.sign(omega) * grip;
  const amps = (drive - kc * omega) / a;
  return { angle: s.angle + omega * dt, omega, amps, t: s.t + dt };
}
/** Steady speed of an ideal many-coil machine, rad/s. */
export function steadySpeed(m: DcMachine, volts: number): number {
  const t = (m.k * volts) / m.ohms - m.load;
  return t <= 0 ? 0 : t / ((m.k * m.k) / m.ohms + m.friction);
}

/* ---- Three coils and a turning field ---- */

/** Field in the middle of three coils set 120° apart round a circle, for currents cos(ωt − phase), in units of one coil's peak. */
export function statorField(phases: readonly number[], amps: readonly number[], wt: number): [number, number] {
  let x = 0;
  let y = 0;
  phases.forEach((p, k) => {
    const i = amps[k] * Math.cos(wt - p);
    x += i * Math.cos((2 * Math.PI * k) / 3);
    y += i * Math.sin((2 * Math.PI * k) / 3);
  });
  return [x, y];
}

export interface Cage {
  /** Two closed rotor loops at right angles: area × peak field (Wb), resistance, inductance. */
  flux: number;
  ohms: number;
  henries: number;
  inertia: number;
  friction: number;
}
export interface CageState {
  angle: number;
  omega: number;
  i: [number, number];
  t: number;
}
/** One step of a squirrel-cage rotor in the field f(t) (units of `flux`), with a drag torque on the shaft. */
export function stepCage(c: Cage, s: CageState, f: (t: number) => [number, number], load: number, dt: number): CageState {
  const link = (t: number, a: number, k: number) => {
    const [x, y] = f(t);
    const n = a + (k * Math.PI) / 2;
    return c.flux * (x * Math.cos(n) + y * Math.sin(n));
  };
  const [x, y] = f(s.t);
  let tau = 0;
  for (let k = 0; k < 2; k++) {
    const n = s.angle + (k * Math.PI) / 2;
    tau += s.i[k] * c.flux * (-x * Math.sin(n) + y * Math.cos(n));
  }
  let omega = (s.omega + (tau * dt) / c.inertia) / (1 + (c.friction * dt) / c.inertia);
  const grip = (load * dt) / c.inertia;
  omega = Math.abs(omega) <= grip ? 0 : omega - Math.sign(omega) * grip;
  const angle = s.angle + omega * dt;
  const i = [0, 1].map((k) => (c.henries * s.i[k] - (link(s.t + dt, angle, k) - link(s.t, s.angle, k))) / (c.henries + c.ohms * dt)) as [number, number];
  return { angle, omega, i, t: s.t + dt };
}
/** Average torque of the cage in a steadily turning field of size 1.5 at speed `omega`, N·m. */
export function cageTorque(c: Cage, sync: number, omega: number, size = 1.5): number {
  const s = sync - omega;
  return ((c.flux * size) ** 2 * s * c.ohms) / (c.ohms ** 2 + (s * c.henries) ** 2);
}
