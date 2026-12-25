'use client';

import { useMemo, useState } from 'react';
import { frac, minus, plus, times, type Fraction } from '@/lib/measure-theory/fraction';

export const DEEPEST = 50;
/** Points of the Cantor set to dive towards. All but the last are points that no round ever puts at an end of a piece. */
export const TARGETS: Record<string, Fraction> = { '1/4': frac(1, 4), '3/10': frac(3, 10), '1/13': frac(1, 13), '1/3': frac(1, 3) };

/** A window of the line, 3^−z wide, held in exact fractions so that it can be made as small as we like. */
export function useDeepZoom(start = 0.35) {
  const [target, setTarget] = useState('1/4');
  const [z, setZ] = useState(start);
  const [centre, setCentre] = useState<Fraction | null>(null);
  const size = useMemo(() => {
    const whole = Math.floor(z);
    return frac(BigInt(Math.round(4096 * 3 ** (whole - z))), BigInt(4096) * BigInt(3) ** BigInt(whole));
  }, [z]);
  const from = useMemo(() => {
    const c = centre ?? TARGETS[target];
    // The window starts at the whole line and closes in on the target.
    const share = frac(BigInt(Math.round(1000 * (z < 1 ? 0.25 + 0.25 * z : 0.5))), BigInt(1000));
    const x = minus(c, times(size, share));
    const unit = BigInt(3) ** BigInt(Math.floor(z) + 10);
    return frac((x.n * unit) / x.d, unit);
  }, [centre, target, size, z]);
  const zoom = (at: number, factor: number): boolean => {
    const next = Math.max(0, Math.min(DEEPEST, z + Math.log(factor) / Math.log(3)));
    if (next === z) return false;
    // Keep the place under the pointer still.
    const place = plus(from, times(size, frac(BigInt(Math.round(at * 4096)), BigInt(4096))));
    const half = frac(1, 2);
    const scale = frac(BigInt(Math.max(1, Math.round(4096 * 3 ** (z - next)))), BigInt(4096));
    const middle = plus(place, times(times(size, scale), minus(half, frac(BigInt(Math.round(at * 4096)), BigInt(4096)))));
    const unit = BigInt(3) ** BigInt(Math.floor(next) + 12);
    setCentre(frac((middle.n * unit) / middle.d, unit));
    setZ(next);
    return true;
  };
  /** Head for one of the targets; anything else stays with the middle of the window as it is. */
  const aim = (t: string) => {
    if (t in TARGETS) {
      setTarget(t);
      setCentre(null);
    } else setCentre(plus(from, times(size, frac(1, 2))));
  };
  const pan = (share: number) => {
    const c = plus(plus(from, times(size, frac(1, 2))), times(size, frac(BigInt(Math.round(share * 4096)), BigInt(4096))));
    if (c.n < BigInt(0) || c.n > c.d) return;
    const unit = BigInt(3) ** BigInt(Math.floor(z) + 12);
    setCentre(frac((c.n * unit) / c.d, unit));
  };
  return { z, setZ, from, size, target, aim, zoom, pan, free: centre !== null };
}
