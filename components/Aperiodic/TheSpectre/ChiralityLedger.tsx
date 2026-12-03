'use client';

/**
 * Which shapes are their own mirror image, and which are not.
 *
 * Every member of the family is chiral: no rotation carries it onto its
 * reflection. Making the two edge lengths equal does not change that — Tile(1,1)
 * is exactly as chiral as the hat. So the spectre's trick cannot be "find a
 * shape symmetric enough that reflections do not matter", and it is not. It is
 * the opposite: decorate the edges so that reflections are actively forbidden.
 *
 * The comparison is done on the turning sequence — the list of edge lengths and
 * the angles between them — which determines a polygon up to a rigid motion.
 */

import React, { useMemo } from 'react';

import { SQRT3, edgeLengths, type Point } from '@/lib/aperiodic/hat';
import { familyAngles, hatFromFamily, spectreSkeleton, tileFamily, turtle } from '@/lib/aperiodic/spectre';

interface Row {
  name: string;
  parameters: string;
  polygon: Point[];
}

const ROWS: Row[] = [
  { name: 'The hat', parameters: 'Tile(1, √3)', polygon: hatFromFamily() },
  { name: 'Tile(1, 1)', parameters: 'the spectre skeleton', polygon: spectreSkeleton() },
  { name: 'The turtle', parameters: 'Tile(√3, 1)', polygon: turtle() },
  { name: 'Tile(2, 1)', parameters: 'an unnamed member', polygon: tileFamily(2, 1) },
  { name: 'Tile(1, 2)', parameters: 'another', polygon: tileFamily(1, 2) },
];

/**
 * The turning sequence: alternating edge length and exterior turn.
 *
 * Reversing the walk and negating every turn gives the mirror image's sequence.
 * A shape is achiral exactly when the two agree up to a cyclic shift.
 */
function turningSequence(polygon: readonly Point[]): { length: number; turn: number }[] {
  const n = polygon.length;
  const lengths = edgeLengths(polygon);
  return polygon.map((_, i) => {
    const p = polygon[i];
    const q = polygon[(i + 1) % n];
    const r = polygon[(i + 2) % n];
    const incoming = Math.atan2(q.y - p.y, q.x - p.x);
    const outgoing = Math.atan2(r.y - q.y, r.x - q.x);
    let turn = ((outgoing - incoming) * 180) / Math.PI;
    while (turn <= -180) turn += 360;
    while (turn > 180) turn -= 360;
    return { length: lengths[i], turn };
  });
}

function sameUpToShift(
  a: readonly { length: number; turn: number }[],
  b: readonly { length: number; turn: number }[],
): boolean {
  const n = a.length;
  if (b.length !== n) return false;
  for (let shift = 0; shift < n; shift++) {
    let ok = true;
    for (let i = 0; i < n && ok; i++) {
      const other = b[(i + shift) % n];
      if (Math.abs(a[i].length - other.length) > 1e-9) ok = false;
      else if (Math.abs(a[i].turn - other.turn) > 1e-6) ok = false;
    }
    if (ok) return true;
  }
  return false;
}

/**
 * The mirror image, traversed the same way round.
 *
 * Reflecting reverses the winding, so the vertex list is reversed as well —
 * otherwise the turning sequence would come out negated for trivial reasons and
 * every shape would look chiral. Building the mirror polygon explicitly and
 * running the same measurement over it is less error-prone than trying to
 * transform the sequence in place.
 */
function mirrorPolygon(polygon: readonly Point[]): Point[] {
  return polygon.map((p) => ({ x: p.x, y: -p.y })).reverse();
}

export function ChiralityLedger() {
  const results = useMemo(
    () =>
      ROWS.map((row) => {
        const sequence = turningSequence(row.polygon);
        const mirror = turningSequence(mirrorPolygon(row.polygon));
        const lengths = edgeLengths(row.polygon);
        return {
          ...row,
          achiral: sameUpToShift(sequence, mirror),
          distinctLengths: new Set(lengths.map((l) => l.toFixed(6))).size,
          sides: row.polygon.length,
        };
      }),
    [],
  );

  const angles = useMemo(familyAngles, []);
  const anyAchiral = results.some((row) => row.achiral);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left uppercase tracking-wide text-muted-foreground">
              <th className="py-1 pr-3">member</th>
              <th className="py-1 pr-3">sides</th>
              <th className="py-1 pr-3">distinct edge lengths</th>
              <th className="py-1 pr-3">interior angles</th>
              <th className="py-1">same as its mirror?</th>
            </tr>
          </thead>
          <tbody className="text-foreground">
            {results.map((row) => (
              <tr key={row.name} className="border-t border-gray-100 dark:border-gray-700">
                <td className="py-1.5 pr-3">
                  {row.name}
                  <span className="ml-1.5 text-[10px] text-muted-foreground">
                    {row.parameters}
                  </span>
                </td>
                <td className="py-1.5 pr-3 font-mono">{row.sides}</td>
                <td className="py-1.5 pr-3 font-mono">{row.distinctLengths}</td>
                <td className="py-1.5 pr-3 font-mono text-muted-foreground">
                  identical
                </td>
                <td className="py-1.5 font-mono">
                  <span className={row.achiral ? 'text-lime-600 dark:text-lime-400' : 'text-rose-500 dark:text-rose-400'}>
                    {row.achiral ? 'yes' : 'no'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat value={String(angles.length)} label="interior angles, the same for every member" />
        <Stat value="30°" label="every angle is a multiple of" />
        <Stat value={String(angles.filter((a) => a > 180).length)} label="reflex corners" />
        <Stat value={SQRT3.toFixed(6)} label="√3, the hat's long edge" />
      </div>

      <div
        className={`rounded-lg p-3 text-sm ${
          anyAchiral
            ? 'bg-primary/10 text-amber-800 dark:text-amber-200'
            : 'bg-muted/50 text-foreground/80'
        }`}
      >
        {anyAchiral ? (
          <>
            <strong>One of these is its own mirror image.</strong>
          </>
        ) : (
          <>
            <strong>Every one of them is chiral.</strong> Making the two edge lengths equal does not
            buy any symmetry — Tile(1, 1) is exactly as chiral as the hat. So the spectre cannot
            work by being symmetric enough for reflections not to matter. It works the other way
            round: the curves make reflections impossible to use.
          </>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        The comparison is on the turning sequence — the edge lengths in order with the angles
        between them — which pins a polygon down up to a rigid motion. The mirror&rsquo;s sequence
        is the same walk taken backwards with every turn negated, and no cyclic shift makes the two
        agree for any member of the family. The angles themselves never change along the family at
        all; only the lengths move.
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
