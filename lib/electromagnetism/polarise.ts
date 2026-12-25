/** Polarised light as two complex amplitudes (Jones, 1941): polarisers and wave plates at any angle. */

/** Ex and Ey, each as [real, imaginary]. */
export type Light = [[number, number], [number, number]];
export type Optic = { kind: 'polariser' | 'quarter' | 'half'; angle: number };

export const linear = (angle: number): Light => [[Math.cos(angle), 0], [Math.sin(angle), 0]];
export const brightness = (l: Light) => l[0][0] ** 2 + l[0][1] ** 2 + l[1][0] ** 2 + l[1][1] ** 2;

export function pass(l: Light, o: Optic): Light {
  const c = Math.cos(o.angle);
  const s = Math.sin(o.angle);
  // Along the optic's axis and across it.
  const u: [number, number] = [c * l[0][0] + s * l[1][0], c * l[0][1] + s * l[1][1]];
  let v: [number, number] = [-s * l[0][0] + c * l[1][0], -s * l[0][1] + c * l[1][1]];
  if (o.kind === 'polariser') v = [0, 0];
  else if (o.kind === 'half') v = [-v[0], -v[1]];
  else v = [-v[1], v[0]];
  return [[c * u[0] - s * v[0], c * u[1] - s * v[1]], [s * u[0] + c * v[0], s * u[1] + c * v[1]]];
}
/** Light of no fixed direction, sent through the first polariser: half gets in. Returns the light between each pair of optics, the share of power left with it, and whether it is still unpolarised. */
export function throughAll(optics: readonly Optic[]): { light: Light | null; share: number }[] {
  const out: { light: Light | null; share: number }[] = [{ light: null, share: 1 }];
  for (const o of optics) {
    const last = out[out.length - 1];
    if (!last.light) out.push(o.kind === 'polariser' ? { light: linear(o.angle), share: 0.5 } : last);
    else {
      const next = pass(last.light, o);
      const b = brightness(next);
      const a = brightness(last.light);
      out.push({ light: next, share: a > 0 ? (last.share * b) / a : 0 });
    }
  }
  return out;
}
/** How round the light's track is: 0 for a line, ±1 for a circle. */
export function roundness(l: Light): number {
  const b = brightness(l);
  return b > 0 ? (2 * (l[0][0] * l[1][1] - l[0][1] * l[1][0])) / b : 0;
}
