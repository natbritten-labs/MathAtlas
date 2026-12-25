import { comoving, expansion2, transverse, type Universe } from '@/lib/relativity/cosmology';
import { CMB_ANGLE, DESI_DR2 } from '@/lib/relativity/data/desi-dr2';

/** Distances over the length of the sound ruler, for a universe in which c/H0 is `scale` rulers long. */
export function rulerModel(u: Universe, scale: number, zs: readonly number[]): { DM: number; DH: number; DV: number }[] {
  const chi = comoving(u, zs);
  return zs.map((z, i) => {
    const m = transverse(u, chi[i]);
    const h = 1 / Math.sqrt(Math.max(1e-12, expansion2(u, 1 / (1 + z))));
    return { DM: scale * m, DH: scale * h, DV: scale * Math.cbrt(z * m * m * h) };
  });
}
/** χ² of DESI's 13 distances and of the angle in the microwave background, at a given scale. */
export function rulerMisfit(u: Universe, scale: number): { galaxies: number; background: number } {
  const model = rulerModel(u, scale, [...DESI_DR2.map((d) => d.z), CMB_ANGLE.z]);
  const miss = DESI_DR2.map((d, i) => d.value - model[i][d.kind]);
  let galaxies = 0;
  DESI_DR2.forEach((a, i) => {
    if (a.partner === undefined) galaxies += miss[i] ** 2 / a.variance;
    else if (a.partner > i) {
      const b = DESI_DR2[a.partner];
      const cross = a.covariance ?? 0;
      const det = a.variance * b.variance - cross * cross;
      galaxies += (b.variance * miss[i] ** 2 + a.variance * miss[a.partner] ** 2 - 2 * cross * miss[i] * miss[a.partner]) / det;
    }
  });
  return { galaxies, background: ((CMB_ANGLE.value - model[model.length - 1].DM) / CMB_ANGLE.error) ** 2 };
}
/** Distances such as DESI and Planck would have measured in universe `u`: DESI's in order, then the angle. */
export function pretendRulers(u: Universe, scale: number, normal: () => number): number[] {
  const model = rulerModel(u, scale, [...DESI_DR2.map((d) => d.z), CMB_ANGLE.z]);
  const out = DESI_DR2.map((d, i) => model[i][d.kind]);
  DESI_DR2.forEach((a, i) => {
    const g = normal();
    if (a.partner === undefined) out[i] += Math.sqrt(a.variance) * g;
    else if (a.partner > i) {
      const cross = a.covariance ?? 0;
      const s = Math.sqrt(a.variance);
      out[i] += s * g;
      out[a.partner] += (cross / s) * g + Math.sqrt(DESI_DR2[a.partner].variance - (cross / s) ** 2) * normal();
    }
  });
  return [...out, model[model.length - 1].DM + CMB_ANGLE.error * normal()];
}
/** χ² of a list of distances like the one above, with the overall scale fitted out. */
export function rulerMisfitOf(values: readonly number[], u: Universe, withCmb: boolean): number {
  const model = rulerModel(u, 1, [...DESI_DR2.map((d) => d.z), ...(withCmb ? [CMB_ANGLE.z] : [])]);
  let A = 0;
  let B = 0;
  let D = 0;
  const add = (x: number, m: number, w: number) => {
    A += w * x * x;
    B += w * x * m;
    D += w * m * m;
  };
  DESI_DR2.forEach((a, i) => {
    const m = model[i][a.kind];
    if (a.partner === undefined) return add(values[i], m, 1 / a.variance);
    if (a.partner < i) return;
    // Two correlated numbers become two independent ones: the first, and the second less its share of the first.
    const b = DESI_DR2[a.partner];
    const share = (a.covariance ?? 0) / a.variance;
    add(values[i], m, 1 / a.variance);
    add(values[a.partner] - share * values[i], model[a.partner][b.kind] - share * m, 1 / (b.variance - share * share * a.variance));
  });
  if (withCmb) add(values[DESI_DR2.length], model[DESI_DR2.length].DM, 1 / CMB_ANGLE.error ** 2);
  return A - (B * B) / D;
}
