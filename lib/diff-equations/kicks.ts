/** Linear systems described by poles and zeros: their answer to a tap, to a drawn push, and to a steady tone; and Laplace's transform of a recording. */

export type C = readonly [number, number];
export const cmul = ([a, b]: C, [c, d]: C): C => [a * c - b * d, a * d + b * c];
export const cdiv = ([a, b]: C, [c, d]: C): C => {
  const m = c * c + d * d || 1e-300;
  return [(a * c + b * d) / m, (b * c - a * d) / m];
};
export const cexp = ([a, b]: C): C => [Math.exp(a) * Math.cos(b), Math.exp(a) * Math.sin(b)];

export interface Machine {
  /** Every pole in the upper half-plane stands for itself and its mirror image; one on the real line stands for itself alone. */
  poles: readonly C[];
  zeros: readonly C[];
  gain?: number;
}
/** The whole list, mirror images included. Poles that coincide are moved a hair apart, so that each has a residue. */
export function allRoots(half: readonly C[], apart = false): C[] {
  const out: C[] = [];
  for (const [a, b] of half) {
    if (Math.abs(b) < 1e-6) out.push([a, 0]);
    else out.push([a, Math.abs(b)], [a, -Math.abs(b)]);
  }
  if (apart) for (let i = 0; i < out.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(out[i][0] - out[j][0], out[i][1] - out[j][1]) < 1e-5) out[i] = [out[i][0] + 1e-4 * (i + 1), out[i][1]];
  return out;
}
/** H(s) = gain · ∏(s − zero) / ∏(s − pole). */
export function transfer(m: Machine, s: C): C {
  let v: C = [m.gain ?? 1, 0];
  for (const z of allRoots(m.zeros)) v = cmul(v, [s[0] - z[0], s[1] - z[1]]);
  for (const p of allRoots(m.poles)) v = cdiv(v, [s[0] - p[0], s[1] - p[1]]);
  return v;
}
/** The share of e^{pt} in the answer to a tap, for every pole. Needs fewer zeros than poles. */
export function residues(m: Machine): { pole: C; weight: C }[] {
  const poles = allRoots(m.poles, true);
  const zeros = allRoots(m.zeros);
  return poles.map((p, i) => {
    let v: C = [m.gain ?? 1, 0];
    for (const z of zeros) v = cmul(v, [p[0] - z[0], p[1] - z[1]]);
    poles.forEach((q, j) => {
      if (j !== i) v = cdiv(v, [p[0] - q[0], p[1] - q[1]]);
    });
    return { pole: p, weight: v };
  });
}
/** The answer to a tap at time 0. */
export const tapped = (r: readonly { pole: C; weight: C }[], t: number): number => (t < 0 ? 0 : r.reduce((s, { pole, weight }) => s + cmul(weight, cexp([pole[0] * t, pole[1] * t]))[0], 0));
/** The answer to a push given by samples dt apart (straight lines between), starting from rest. Exact for such a push: each pole is one running sum. */
export function driven(r: readonly { pole: C; weight: C }[], push: ArrayLike<number>, dt: number): Float64Array {
  const out = new Float64Array(push.length);
  for (const { pole: p, weight } of r) {
    const e = cexp([p[0] * dt, p[1] * dt]);
    // ∫₀^dt e^{p(dt−u)} (a + (b−a)u/dt) du = a·I0 + (b−a)·I1/dt
    const z: C = [p[0] * dt, p[1] * dt];
    const small = Math.hypot(...z) < 1e-3;
    const i0: C = small ? [dt * (1 + z[0] / 2), (dt * z[1]) / 2] : cdiv([e[0] - 1, e[1]], p);
    const i1: C = small ? [dt * (0.5 + z[0] / 6), (dt * z[1]) / 6] : cdiv([e[0] - 1 - z[0], e[1] - z[1]], cmul(z, p));
    let c: C = [0, 0];
    for (let n = 1; n < push.length; n++) {
      const [a, d] = [push[n - 1], push[n] - push[n - 1]];
      c = cmul(c, e);
      c = [c[0] + a * i0[0] + d * i1[0], c[1] + a * i0[1] + d * i1[1]];
      out[n] += cmul(weight, c)[0];
    }
  }
  return out;
}
/** F(s) = ∫ f(t) e^{−st} dt over a recording, by Simpson's rule. */
export function laplaceOf(f: ArrayLike<number>, dt: number, [a, b]: C): C {
  let [re, im] = [0, 0];
  const n = f.length - 1 - ((f.length - 1) % 2);
  for (let i = 0; i <= n; i++) {
    const w = (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * f[i] * Math.exp(-a * i * dt);
    re += w * Math.cos(b * i * dt);
    im -= w * Math.sin(b * i * dt);
  }
  return [(re * dt) / 3, (im * dt) / 3];
}
