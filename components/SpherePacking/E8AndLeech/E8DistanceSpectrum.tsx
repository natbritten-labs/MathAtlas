'use client';

import React, { useMemo, useState } from 'react';
import { e8Roots, dot, norm2 } from '@/lib/sphere-packing/e8';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * The distances that actually occur in E8, counted.
 *
 * Every squared distance between roots is an even integer, and only a handful
 * of values occur at all. That rigidity is what a certificate function has to
 * match: to prove E8 optimal, a function must vanish to second order at every
 * one of these radii, and nowhere is there any slack to exploit.
 */

export function E8DistanceSpectrum() {
  const [reference, setReference] = useState(0);

  const { spectrum, total } = useMemo(() => {
    const roots = e8Roots();
    const base = roots[reference];
    const counts = new Map<number, number>();

    for (const r of roots) {
      // Squared distance |a - b|^2 = |a|^2 + |b|^2 - 2(a.b) = 4 - 2(a.b),
      // since every root has squared length 2.
      const d2 = norm2(base) + norm2(r) - 2 * dot(base, r);
      const key = Math.round(d2);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    const spectrum = [...counts.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([squared, count]) => ({
        squared,
        distance: Math.sqrt(squared),
        count,
      }));

    return { spectrum, total: roots.length };
  }, [reference]);

  const maxCount = Math.max(...spectrum.map((s) => s.count));

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex items-center gap-3">
        <label className="text-xs text-muted-foreground shrink-0">
          Reference root
        </label>
        <RangeInput
          min={0}
          max={239}
          value={reference}
          onChange={(e) => setReference(parseInt(e.target.value, 10))}
          className="flex-1"
        />
        <span className="text-xs font-mono text-muted-foreground w-10 text-right">
          #{reference}
        </span>
      </div>

      <div className="space-y-1.5">
        {spectrum.map((entry) => (
          <div key={entry.squared} className="flex items-center gap-3">
            <span className="text-xs font-mono text-foreground/80 w-16 shrink-0">
              {entry.squared === 0 ? '0' : `√${entry.squared}`}
            </span>
            <span className="flex-1 h-5 bg-secondary rounded overflow-hidden">
              <span
                className="block h-full bg-violet-500 dark:bg-violet-400 rounded transition-all"
                style={{ width: `${(entry.count / maxCount) * 100}%` }}
              />
            </span>
            <span className="text-xs font-mono text-muted-foreground w-12 text-right shrink-0">
              {entry.count}
            </span>
          </div>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Distances from one root to all {total}, including itself. Only five
        values occur, every squared distance is an even integer, and the counts
        are identical no matter which root you measure from — drag the slider
        and nothing changes. The 56 roots at distance √2 are the nearest
        neighbours; the single root at √8 is the antipode. A function proving E₈
        optimal has to touch zero at every one of these radii and stay negative
        between them, which is why such functions were so hard to find.
      </p>
    </div>
  );
}
