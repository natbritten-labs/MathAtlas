'use client';

/**
 * The surfaces the lesson's 3D demos use, with everything that is slow to compute: the Hodge stars,
 * a harmonic basis (refined so homologous loops agree to rounding), the standard loops snapped to the
 * mesh, and their smooth versions for drawing. Built once per surface and shared by the demos on the
 * page; `useSurface` builds it after first paint, so the page shows "computing…" instead of freezing.
 */
import { useEffect, useState } from 'react';
import { genusMesh, standardLoopPoints, torusLoopPoints, torusMesh, type Mesh } from '@/lib/hodge/mesh';
import { harmonicBasis, hodgeStars, loopThroughPoints, type Loop, type Stars } from '@/lib/hodge/dec';
import { refineBasis } from '@/lib/hodge/periods';

/** 1 is the doughnut `torusMesh`; 2 and 3 are `genusMesh` surfaces. */
export type Genus = 1 | 2 | 3;

export interface Surface {
  genus: Genus;
  mesh: Mesh;
  stars: Stars;
  basis: Float64Array[];
  /** a₁, b₁, a₂, b₂, … along edges */
  loops: Loop[];
  /** the same loops as smooth curves, lifted a little off the surface for drawing */
  drawn: [number, number, number][][];
  /** the argument `tubeLoopPoints` and `tubeShiftRange` take for this surface */
  tubeKind: number | 'torus';
}

const cache = new Map<Genus, Surface>();

function build(genus: Genus): Surface {
  // genusMesh(2) at its default resolution of 20 fails to build (an orientation clash), so the
  // resolutions are given explicitly.
  const mesh = genus === 1 ? torusMesh(48, 24) : genusMesh(genus, genus === 2 ? 14 : 12);
  const stars = hodgeStars(mesh);
  const basis = refineBasis(mesh, stars, harmonicBasis(mesh, stars));
  const points = genus === 1 ? torusLoopPoints(1.6, 0.6, 64) : standardLoopPoints(genus, 64);
  const loops = points.map((p) => loopThroughPoints(mesh, p));
  const drawn = genus === 1 ? torusLoopPoints(1.6, 0.6, 96, 1.04) : standardLoopPoints(genus, 96, 1.06);
  return { genus, mesh, stars, basis, loops, drawn, tubeKind: genus === 1 ? 'torus' : genus };
}

/** The surface of the given genus, or null while it is being computed. */
export function useSurface(genus: Genus): Surface | null {
  const [surface, setSurface] = useState<Surface | null>(null);
  useEffect(() => {
    const ready = cache.get(genus);
    if (ready) {
      setSurface(ready);
      return;
    }
    setSurface(null);
    let cancelled = false;
    // Let the "computing…" state paint before the main thread is busy.
    const id = window.setTimeout(() => {
      const s = cache.get(genus) ?? build(genus);
      cache.set(genus, s);
      if (!cancelled) setSurface(s);
    }, 30);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [genus]);
  return surface && surface.genus === genus ? surface : null;
}

/** A number with a fixed count of decimals and a true minus sign; "—" if it is missing or not finite. */
export function fmt(x: number | null | undefined, digits = 6): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  // Avoid "−0.000000".
  if (/^-0\.?0*$/.test(s)) return s.slice(1);
  return s.replace('-', '−');
}

/** A small size, like a residual, as "3 × 10⁻¹²"; exact zero as "0"; "—" if missing. */
export function sci(x: number | null | undefined): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  if (a === 0) return '0';
  if (a >= 0.01) return fmt(x, 3);
  let e = Math.floor(Math.log10(a));
  let m = a / 10 ** e;
  if (m >= 9.95) {
    m /= 10;
    e += 1;
  }
  const sup: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const exp = String(e).split('').map((c) => sup[c]).join('');
  return `${x < 0 ? '−' : ''}${m.toFixed(1)} × 10${exp}`;
}

/** Blend two #rrggbb colours: t = 0 gives a, t = 1 gives b. */
export function mixColour(a: string, b: string, t: number): string {
  const u = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((x, i) => Math.round(x + (pb[i] - x) * u).toString(16).padStart(2, '0')).join('')}`;
}
