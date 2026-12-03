'use client';

/**
 * The surfaces this lesson's 3D demos use, with everything that is slow to compute: the Hodge stars, a
 * harmonic basis, the standard loops snapped to the mesh and drawn smoothly, and the harmonic forms
 * dual to those loops. Built once per surface and shared by the demos on the page; `useSurface` builds
 * it after first paint, so the page shows "computing…" instead of freezing.
 */
import { useEffect, useState } from 'react';
import { genusMesh, sphereMesh, standardLoopPoints, torusLoopPoints, torusMesh, type Mesh } from '@/lib/hodge/mesh';
import { harmonicBasis, hodgeStars, loopThroughPoints, type Loop, type Stars } from '@/lib/hodge/dec';
import { dualHarmonicBasis } from '@/lib/hodge/harmonic';

/**
 * 'sphere', 'torus', 'genus2', 'genus3' are light meshes (for the spectrum and the forms one per hole);
 * 'torus-fine' and 'genus2-fine' are finer, for heat flow.
 */
export type SurfaceId = 'sphere' | 'torus' | 'genus2' | 'genus3' | 'torus-fine' | 'genus2-fine';

export interface Surface {
  id: SurfaceId;
  genus: number;
  mesh: Mesh;
  stars: Stars;
  /** how many harmonic forms `harmonicBasis` found: the dimension of the kernel of the Laplacian */
  basisCount: number;
  /** harmonic forms dual to the loops: ∫ over loop i of form j = δᵢⱼ (empty on the sphere) */
  dual: Float64Array[];
  /** a₁, b₁, a₂, b₂, … along edges */
  loops: Loop[];
  /** the same loops as smooth curves, lifted a little off the surface for drawing */
  drawn: [number, number, number][][];
}

const GENUS: Record<SurfaceId, number> = { sphere: 0, torus: 1, genus2: 2, genus3: 3, 'torus-fine': 1, 'genus2-fine': 2 };

function makeMesh(id: SurfaceId): Mesh {
  switch (id) {
    case 'sphere':
      return sphereMesh(3);
    case 'torus':
      return torusMesh(32, 16);
    case 'torus-fine':
      return torusMesh(48, 24);
    case 'genus2':
      return genusMesh(2, 10);
    case 'genus2-fine':
      return genusMesh(2, 12);
    case 'genus3':
      return genusMesh(3, 10);
  }
}

const cache = new Map<SurfaceId, Surface>();

function build(id: SurfaceId): Surface {
  const genus = GENUS[id];
  const mesh = makeMesh(id);
  const stars = hodgeStars(mesh);
  const basis = harmonicBasis(mesh, stars);
  const points = genus === 0 ? [] : genus === 1 ? torusLoopPoints(1.6, 0.6, 64) : standardLoopPoints(genus, 64);
  const loops = points.map((p) => loopThroughPoints(mesh, p));
  const drawn = genus === 0 ? [] : genus === 1 ? torusLoopPoints(1.6, 0.6, 96, 1.04) : standardLoopPoints(genus, 96, 1.06);
  const dual = dualHarmonicBasis(basis, loops) ?? [];
  return { id, genus, mesh, stars, basisCount: basis.length, dual, loops, drawn };
}

/** The surface, or null while it is being computed. */
export function useSurface(id: SurfaceId): Surface | null {
  const [surface, setSurface] = useState<Surface | null>(null);
  useEffect(() => {
    const ready = cache.get(id);
    if (ready) {
      setSurface(ready);
      return;
    }
    setSurface(null);
    let cancelled = false;
    // Let the "computing…" state paint before the main thread is busy.
    const timer = window.setTimeout(() => {
      const s = cache.get(id) ?? build(id);
      cache.set(id, s);
      if (!cancelled) setSurface(s);
    }, 30);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [id]);
  return surface && surface.id === id ? surface : null;
}

/** A number with a fixed count of decimals and a true minus sign; "—" if it is missing or not finite. */
export function fmt(x: number | null | undefined, digits = 6): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  if (/^-0\.?0*$/.test(s)) return s.slice(1);
  return s.replace('-', '−');
}

const SUPERSCRIPT: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

/** A small size, like a residual, as "3.0 × 10⁻¹²"; exact zero as "0"; "—" if missing. */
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
  const exp = String(e)
    .split('')
    .map((c) => SUPERSCRIPT[c])
    .join('');
  return `${x < 0 ? '−' : ''}${m.toFixed(1)} × 10${exp}`;
}

/** Blend two #rrggbb colours: t = 0 gives a, t = 1 gives b. */
export function mixColour(a: string, b: string, t: number): string {
  const u = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((x, i) => Math.round(x + (pb[i] - x) * u).toString(16).padStart(2, '0')).join('')}`;
}

