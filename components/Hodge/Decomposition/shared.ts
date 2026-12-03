'use client';

/**
 * Helpers for the "Splitting a Flow in Three" demos: number formatting, a diverging colour for flat
 * canvases (the same emerald / slate / rose scale `divergingFaceColours` uses on surfaces), surfaces
 * built after first paint so the page can say "computing…", and an arrow scale shared by every view of
 * one flow so the parts can be compared by eye.
 */
import { useEffect, useState } from 'react';
import { genusMesh, sphereMesh, type Mesh } from '@/lib/hodge/mesh';
import { hodgeStars, type Stars } from '@/lib/hodge/dec';

/** A number to `digits` decimal places with a typographic minus and no "−0", or "—" if it is missing or not finite. */
export function fmt(x: number | null | undefined, digits = 2): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−');
}

const SUPERSCRIPT: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

/** A small size, such as a residual, as "3.1 × 10⁻¹²" (plain decimals from 0.01 up); exact zero as "0"; "—" if missing. */
export function sci(x: number | null | undefined, digits = 1): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 0.01 && a < 1000) return fmt(x, a >= 10 ? 1 : 3);
  const [mantissa, exponent] = x.toExponential(digits).split('e');
  const power = String(Number(exponent))
    .split('')
    .map((c) => SUPERSCRIPT[c] ?? c)
    .join('');
  return `${mantissa.replace('-', '−')} × 10${power}`;
}

/** 10 to an integer power, written with superscripts: "10⁻¹²". */
export function tenTo(e: number): string {
  return `10${String(e)
    .split('')
    .map((c) => SUPERSCRIPT[c] ?? c)
    .join('')}`;
}

const NEG = [251, 113, 133];
const MID = [20, 27, 45];
const POS = [52, 211, 153];

/** A dim diverging colour for t in [−1, 1]: rose below zero, dark slate at zero, emerald above. */
export function divergingRgb(t: number, strength = 0.6): string {
  const u = Number.isFinite(t) ? Math.max(-1, Math.min(1, t)) : 0;
  const target = u < 0 ? NEG : POS;
  const k = Math.abs(u) * strength;
  const c = MID.map((m, i) => Math.round(m + (target[i] - m) * k));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

export interface Surface {
  genus: number;
  mesh: Mesh;
  stars: Stars;
  /** the mean edge length, for arrow scales */
  edge: number;
}

const cache = new Map<string, Surface>();

function build(genus: number, resolution: number): Surface {
  const mesh = genus === 0 ? sphereMesh(3) : genusMesh(genus, resolution);
  const stars = hodgeStars(mesh);
  const p = mesh.positions;
  let edge = 0;
  for (let e = 0; e < mesh.edgeCount; e++) {
    const a = mesh.edges[2 * e];
    const b = mesh.edges[2 * e + 1];
    edge += Math.hypot(p[3 * a] - p[3 * b], p[3 * a + 1] - p[3 * b + 1], p[3 * a + 2] - p[3 * b + 2]);
  }
  return { genus, mesh, stars, edge: edge / Math.max(1, mesh.edgeCount) };
}

/**
 * The surface of the given genus (a sphere for genus 0, otherwise `genusMesh(genus, resolution)`) with
 * its Hodge stars, or null while it is being built: the build waits for one paint so a "computing…"
 * message can show first.
 */
export function useSurface(genus: number, resolution: number): Surface | null {
  const key = `${genus}:${resolution}`;
  const [surface, setSurface] = useState<Surface | null>(null);
  useEffect(() => {
    const ready = cache.get(key);
    if (ready) {
      setSurface(ready);
      return;
    }
    setSurface(null);
    let cancelled = false;
    const id = window.setTimeout(() => {
      const s = cache.get(key) ?? build(genus, resolution);
      cache.set(key, s);
      if (!cancelled) setSurface(s);
    }, 30);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [key, genus, resolution]);
  return surface && surface.genus === genus && surface === cache.get(key) ? surface : null;
}

/**
 * The arrow length per unit of a face vector that makes the longest arrow of `reference` about the
 * length `SurfaceView` would choose itself; use the same number for every part of one flow.
 */
export function arrowScale(surface: Surface, reference: ArrayLike<number>, maxArrows: number): number {
  const { mesh } = surface;
  const stride = Math.max(1, Math.ceil(mesh.faceCount / maxArrows));
  let longest = 0;
  for (let f = 0; f < mesh.faceCount; f += stride) longest = Math.max(longest, Math.hypot(reference[3 * f], reference[3 * f + 1], reference[3 * f + 2]));
  return longest > 0 && Number.isFinite(longest) ? (2.2 * surface.edge * Math.sqrt(stride)) / longest : 0;
}
