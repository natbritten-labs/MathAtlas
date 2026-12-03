'use client';

import React, { useMemo, useState } from 'react';
import { seededRandom, wedgeIntegral } from '@/lib/hodge/dec';
import { bilinearFromPeriods, harmonicWithPeriods, periodVector } from '@/lib/hodge/periods';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { type Surface, fmt, sci } from './surfaces';
import { LoopName } from './shared';

/**
 * Riemann's bilinear relation, two routes: ∫ h ∧ k summed over the triangles of the surface, beside
 * Σᵢ (∫_{aᵢ} h · ∫_{bᵢ} k − ∫_{bᵢ} h · ∫_{aᵢ} k) computed from the periods alone.
 */

type Second = 'b1' | 'a1' | 'random';

function secondTargets(kind: Second, n: number, seed: number): number[] {
  if (kind === 'b1') return Array.from({ length: n }, (_, i) => (i === 1 ? 1 : 0));
  if (kind === 'a1') return Array.from({ length: n }, (_, i) => (i === 0 ? 1 : 0));
  const r = seededRandom(500 + seed);
  return Array.from({ length: n }, () => Math.round(40 * r() - 20) / 10);
}

export function BilinearPanel({ surface, omega, periods }: { surface: Surface; omega: Float64Array; periods: number[] }) {
  const { mesh, basis, loops, genus } = surface;
  const [kind, setKind] = useState<Second>('b1');
  const [seed, setSeed] = useState(0);
  const targets = useMemo(() => secondTargets(kind, loops.length, seed), [kind, loops.length, seed]);
  const k = useMemo(() => harmonicWithPeriods(basis, loops, targets, mesh.edgeCount)?.form ?? null, [basis, loops, targets, mesh]);
  const kPeriods = useMemo(() => (k ? periodVector(k, loops) : null), [k, loops]);
  const wedge = useMemo(() => (k ? wedgeIntegral(mesh, omega, k) : null), [mesh, omega, k]);
  const fromPeriods = kPeriods ? bilinearFromPeriods(periods, kPeriods) : null;
  const diff = wedge !== null && fromPeriods !== null ? Math.abs(wedge - fromPeriods) : null;
  const terms = kPeriods ? Array.from({ length: genus }, (_, i) => periods[2 * i] * kPeriods[2 * i + 1] - periods[2 * i + 1] * kPeriods[2 * i]) : [];

  return (
    <DemoControls>
      <div className="text-sm font-medium">Two flows, two routes to one number</div>
      <p className="text-xs text-muted-foreground">
        Take the flow above as h and a second harmonic flow k. Wedging them and adding over every triangle gives ∫ h ∧ k; Riemann’s
        relation says the periods alone already know the answer.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <OptionGroup
          options={[
            { value: 'b1' as Second, label: 'k: 1 round b₁, 0 round the rest' },
            { value: 'a1' as Second, label: 'k: 1 round a₁, 0 round the rest' },
            { value: 'random' as Second, label: 'k: random periods' },
          ]}
          value={kind}
          onValueChange={setKind}
          aria-label="Which second flow k"
        />
        {kind === 'random' && (
          <ActionButton size="sm" onClick={() => setSeed((s) => s + 1)}>
            New random k
          </ActionButton>
        )}
      </div>
      {kind === 'random' && kPeriods && (
        <p className="text-xs text-muted-foreground">
          Periods of k:{' '}
          {kPeriods.map((p, i) => (
            <span key={i} className="mr-2 whitespace-nowrap">
              <LoopName index={i} /> {fmt(p, 1)}
            </span>
          ))}
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <DemoStat value={fmt(wedge, 7)} label="∫ h ∧ k, added up over every triangle" tone="emerald" />
        <DemoStat value={fmt(fromPeriods, 7)} label={
            <>
              Σ (∫<sub>aᵢ</sub> h · ∫<sub>bᵢ</sub> k − ∫<sub>bᵢ</sub> h · ∫<sub>aᵢ</sub> k), from the periods alone
            </>
          } tone="amber" />
        <DemoStat value={sci(diff)} label="difference between the two routes" />
      </div>
      {terms.length > 0 && (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[300px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">hole</th>
                <th className="py-1 font-normal">its term in the sum, from the periods</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {terms.map((t, i) => (
                <tr key={i} className="border-t border-border/50">
                  <td className="py-1 pr-3 font-sans">
                    <LoopName index={2 * i} /> and <LoopName index={2 * i + 1} />
                  </td>
                  <td className="py-1">{fmt(t, 7)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <DemoCallout tone="emerald">
        One route walks over all {mesh.faceCount.toLocaleString('en-GB')} triangles; the other multiplies {2 * genus} pairs of periods. Their difference is {sci(diff)},
        and a gradient added above changes neither. Each hole contributes on its own, through the one place where its a-loop crosses
        its b-loop.
      </DemoCallout>
      <DemoNote>
        On the mesh the relation holds for any closed flows, not only harmonic ones, up to the rounding of the solver; it is a
        statement about how the loops cross, not about the metric.
      </DemoNote>
    </DemoControls>
  );
}
