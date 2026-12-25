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
