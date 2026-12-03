'use client';

/**
 * The golden ratio, counted rather than asserted.
 *
 * Two columns, arrived at independently. One applies the substitution matrix
 * [[2,1],[1,1]] to the seed's counts — pure arithmetic, no geometry. The other
 * deflates the actual triangles, pairs them back into rhombi and counts what
 * came out. They track each other, and the fat-to-thin ratio walks to φ from
 * both.
 *
 * They are not identical, and should not be: the geometric patch has a boundary
 * where triangles have no partner, so it holds slightly fewer rhombi than the
 * matrix — an effect that shrinks as the patch grows.
 */

import React, { useMemo } from 'react';

import {
  PHI,
  RHOMB_SUBSTITUTION,
  assembleRhombi,
  countRhombi,
  deflateTimes,
  halvesOf,
  substituteRhombs,
  sun,
} from '@/lib/aperiodic/penrose';

const STEPS = 7;

export function RhombCounts() {
  const rows = useMemo(() => {
    const seed = sun();
    let predicted = countRhombi(seed);
    const out: {
      step: number;
      predicted: { fat: number; thin: number };
      measured: { fat: number; thin: number };
      ratio: number;
    }[] = [];
    for (let step = 0; step <= STEPS; step++) {
      const measured = countRhombi(
        assembleRhombi(deflateTimes(halvesOf(seed), step)).rhombi,
      );
      out.push({
        step,
        predicted,
        measured,
        ratio: measured.thin > 0 ? measured.fat / measured.thin : Number.NaN,
      });
      predicted = substituteRhombs(predicted);
    }
    return out;
  }, []);

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left uppercase tracking-wide text-muted-foreground">
              <th className="py-1 pr-3">deflations</th>
              <th className="py-1 pr-3">fat, by matrix</th>
              <th className="py-1 pr-3">thin, by matrix</th>
              <th className="py-1 pr-3">fat, counted</th>
              <th className="py-1 pr-3">thin, counted</th>
              <th className="py-1">fat ÷ thin</th>
            </tr>
          </thead>
          <tbody className="font-mono text-foreground">
            {rows.map((row) => (
              <tr key={row.step} className="border-t border-gray-100 dark:border-gray-700">
                <td className="py-1 pr-3">{row.step}</td>
                <td className="py-1 pr-3">{row.predicted.fat.toLocaleString()}</td>
                <td className="py-1 pr-3">{row.predicted.thin.toLocaleString()}</td>
                <td className="py-1 pr-3 text-module">
                  {row.measured.fat.toLocaleString()}
                </td>
                <td className="py-1 pr-3 text-sky-600 dark:text-sky-400">
                  {row.measured.thin.toLocaleString()}
                </td>
                <td className="py-1">
                  {Number.isFinite(row.ratio) ? row.ratio.toFixed(6) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg bg-primary/10 p-3">
        <Figure value={PHI.toFixed(9)} label="φ, the limit of fat ÷ thin" />
        <Figure value={(PHI ** 2).toFixed(9)} label="φ², the growth per deflation" />
        <Figure
          value={`fat → ${RHOMB_SUBSTITUTION.fat.fat} fat + ${RHOMB_SUBSTITUTION.fat.thin} thin`}
          label={`thin → ${RHOMB_SUBSTITUTION.thin.fat} fat + ${RHOMB_SUBSTITUTION.thin.thin} thin`}
        />
      </div>

      <p className="text-xs text-muted-foreground">
        The matrix [[2, 1], [1, 1]] has trace 3 and determinant 1, so its eigenvalues are
        (3 ± √5)/2 and the larger is φ² = {(PHI ** 2).toFixed(6)}. The dominant eigenvector is
        (φ, 1), which is why the two tiles settle into that proportion — and why a Penrose tiling
        cannot be periodic, since a repeating patch would force the ratio to be a fraction.
      </p>
    </div>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-mono text-sm font-bold text-module">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
