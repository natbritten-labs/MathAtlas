'use client';

/**
 * The angles do not move.
 *
 * The family changes lengths and nothing else. Measuring the thirteen interior
 * angles at a scatter of points across the parameter plane and comparing them
 * against the hat's makes that concrete: the largest deviation anywhere is at
 * the level of floating-point noise, and every angle is a multiple of thirty
 * degrees.
 *
 * That is what makes the family a family rather than a collection: the tiles all
 * have the same shape in the sense that matters for fitting together, and differ
 * only in how far each edge runs before it turns.
 *
 * The drift is reported against a threshold rather than printed raw, and that is
 * deliberate twice over. It is more honest — a figure like 1.4e-14 degrees is
 * not a measurement of anything, it is the last bit of a double — and it is
 * necessary, because `atan2` is not required to be correctly rounded and Node
 * and the browser disagree about that last bit. Printing it produced a genuine
 * hydration mismatch, the server rendering 1.4e-14 where the client computed 0.
 */

import React, { useMemo } from 'react';

import { SQRT3, edgeLengths, signedArea, type Point } from '@/lib/aperiodic/hat';
import { familyAngles, tileFamily } from '@/lib/aperiodic/spectre';

/** Below this, an angle difference is double-precision noise and nothing else. */
const NEGLIGIBLE_DEGREES = 1e-9;

function describeDrift(drift: number): string {
  return drift < NEGLIGIBLE_DEGREES ? '< 1e-9' : drift.toExponential(1);
}

const SAMPLES: { a: number; b: number; label: string }[] = [
  { a: 1, b: SQRT3, label: 'the hat' },
  { a: 1, b: 1, label: 'Tile(1,1)' },
  { a: SQRT3, b: 1, label: 'the turtle' },
  { a: 0.4, b: 2.6, label: 'a: 0.4, b: 2.6' },
  { a: 2.6, b: 0.4, label: 'a: 2.6, b: 0.4' },
  { a: 3, b: 3, label: 'a: 3, b: 3' },
  { a: 0.25, b: 0.9, label: 'a: 0.25, b: 0.9' },
  { a: 1.7, b: 2.2, label: 'a: 1.7, b: 2.2' },
];

/** Interior angles of a polygon, in degrees, in vertex order. */
function interiorAngles(polygon: readonly Point[]): number[] {
  const n = polygon.length;
  const orientation = Math.sign(signedArea(polygon));
  return polygon.map((p, i) => {
    const before = polygon[(i + n - 1) % n];
    const after = polygon[(i + 1) % n];
    const incoming = Math.atan2(p.y - before.y, p.x - before.x);
    const outgoing = Math.atan2(after.y - p.y, after.x - p.x);
    let turn = ((outgoing - incoming) * 180) / Math.PI;
    while (turn <= -180) turn += 360;
    while (turn > 180) turn -= 360;
    return 180 - orientation * turn;
  });
}

export function ConstantAngles() {
  const reference = useMemo(familyAngles, []);

  const rows = useMemo(
    () =>
      SAMPLES.map((sample) => {
        const polygon = tileFamily(sample.a, sample.b);
        const angles = interiorAngles(polygon);
        const drift = Math.max(...angles.map((angle, i) => Math.abs(angle - reference[i])));
        const lengths = edgeLengths(polygon);
        return {
          ...sample,
          drift,
          shortest: Math.min(...lengths),
          longest: Math.max(...lengths),
        };
      }),
    [reference],
  );

  const worst = Math.max(...rows.map((row) => row.drift));
  const allMultiples = reference.every(
    (angle) => Math.abs(angle / 30 - Math.round(angle / 30)) < 1e-9,
  );

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {reference.map((angle, i) => (
          <span
            key={i}
            className={`rounded-md px-2 py-1 font-mono text-xs ${
              angle > 180
                ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300'
                : 'bg-primary/10 text-module'
            }`}
          >
            {Math.round(angle)}&deg;
          </span>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left uppercase tracking-wide text-muted-foreground">
              <th className="py-1 pr-3">member</th>
              <th className="py-1 pr-3">shortest edge</th>
              <th className="py-1 pr-3">longest edge</th>
              <th className="py-1">largest angle drift from the hat</th>
            </tr>
          </thead>
          <tbody className="font-mono text-foreground">
            {rows.map((row) => (
              <tr key={row.label} className="border-t border-gray-100 dark:border-gray-700">
                <td className="py-1.5 pr-3">{row.label}</td>
                <td className="py-1.5 pr-3">{row.shortest.toFixed(4)}</td>
                <td className="py-1.5 pr-3">{row.longest.toFixed(4)}</td>
                <td className="py-1.5 text-lime-600 dark:text-lime-400">
                  {describeDrift(row.drift)}&deg;
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat value={String(reference.length)} label="interior angles" />
        <Stat
          value={reference.reduce((s, a) => s + a, 0).toFixed(0) + '°'}
          label="summing to (13 − 2) × 180"
        />
        <Stat value={String(reference.filter((a) => a > 180).length)} label="reflex corners" />
        <Stat value={describeDrift(worst) + '°'} label="worst drift over every sample" />
      </div>

      <p className="text-xs text-muted-foreground">
        {allMultiples
          ? 'Every angle is a multiple of 30 degrees, which is what lets the tile meet itself in so many ways.'
          : 'Some angle is not a multiple of 30 degrees, which would be a surprise.'}{' '}
        Four of the thirteen exceed 180&deg; and are shown in red — the tile is markedly non-convex
        at both ends of the family and everywhere between. Walking from the hat to the turtle swaps
        the two edge classes — the six unit edges stretch to {SQRT3.toFixed(4)} while the six edges
        of length {SQRT3.toFixed(4)} shrink to 1, so the shortest edge stays 1 and the longest, the
        doubled edge, grows from 2 to {(2 * SQRT3).toFixed(4)} — and moves no angle at all: every
        drift here is below a billionth of a degree, which is to say it is the last bit of a double
        rather than a difference in the shape.
      </p>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-mono text-sm font-bold text-module">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
