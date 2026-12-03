'use client';

/**
 * The surfaces the lesson's 3D demos use, built after first paint (so the page can show "computing…")
 * and cached: the mesh, the lesson's stars (`cotanStars`), an orthonormal harmonic basis and the
 * standard loops, from `preparedTorus` / `preparedGenus` in `lib/hodge/complex-structure`.
 */
import { useEffect, useState } from 'react';
import { type PreparedSurface, preparedGenus, preparedTorus } from '@/lib/hodge/complex-structure';

export type SurfaceSpec = { kind: 'torus'; n: number; m: number; R: number; r: number } | { kind: 'genus'; g: number; resolution: number };

const specKey = (s: SurfaceSpec) => (s.kind === 'torus' ? `t:${s.n}:${s.m}:${s.R.toFixed(3)}:${s.r.toFixed(3)}` : `g:${s.g}:${s.resolution}`);

const cache = new Map<string, PreparedSurface>();
const CACHE_LIMIT = 10;

function build(spec: SurfaceSpec): PreparedSurface {
  const key = specKey(spec);
  const hit = cache.get(key);
  if (hit) return hit;
  const s = spec.kind === 'torus' ? preparedTorus(spec.n, spec.m, spec.R, spec.r) : preparedGenus(spec.g, spec.resolution);
  cache.set(key, s);
  if (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  return s;
}

/**
 * The surface for `spec`, built `delay` ms after the spec last changed (so dragging a slider does not
 * rebuild on every step). `surface` is the one matching the current spec or null while computing;
 * `latest` (with `latestSpec`) is the most recent surface built, kept on screen while the next one computes.
 */
export function usePreparedSurface(spec: SurfaceSpec, delay = 30): { surface: PreparedSurface | null; latest: PreparedSurface | null; latestSpec: SurfaceSpec | null } {
  const key = specKey(spec);
  const [state, setState] = useState<{ key: string; spec: SurfaceSpec; surface: PreparedSurface } | null>(null);
  useEffect(() => {
    const ready = cache.get(key);
    if (ready) {
      setState({ key, spec, surface: ready });
      return;
    }
    let cancelled = false;
    const id = window.setTimeout(() => {
      const s = build(spec);
      if (!cancelled) setState({ key, spec, surface: s });
    }, delay);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
    // `spec` is described completely by `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, delay]);
  return { surface: state && state.key === key ? state.surface : null, latest: state?.surface ?? null, latestSpec: state?.spec ?? null };
}
