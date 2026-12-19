'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { isingLowest, isingMode, isingSectors } from '@/lib/yang-mills/chains';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { sci } from '../shared/sci';

/** First excitation above the ground state of each sector of an n-site ring, from the exact solution. */
function excitations(n: number, h: number): { flip: number; pair: number } {
  const s = isingSectors(n, h);
  return { flip: Math.max(0, s.odd - s.even), pair: 2 * isingMode(h, Math.PI / n) };
}

/** A ring of quantum magnets: its two lowest excitations against the field, and the infinite limit. */
export function QuantumChain() {
  const [h, setH] = useState(1.5);
  const [k, setK] = useState(3);
  const n = [4, 6, 8, 10, 20, 50, 200][k];
  const fields = useMemo(() => Array.from({ length: 121 }, (_, i) => (i * 2.5) / 120), []);
  const curves = useMemo(() => fields.map((x) => ({ x, ...excitations(n, x) })), [fields, n]);
  const now = excitations(n, h);
  const lanczos = useMemo(() => (n <= 10 ? isingLowest(n, h, -1, 1)[0] - isingLowest(n, h, 1, 1)[0] : null), [n, h]);
  const infinite = h >= 1 ? 2 * (h - 1) : 4 * (1 - h);

  return (
    <DemoFrame>
      <Chart
        label="Lowest excitation energies of the quantum Ising ring against the transverse field"
        x={[0, 2.5]}
        y={[0, 5]}
        xLabel="transverse field h"
        yLabel="energy above the ground state"
        series={[
          { kind: 'line', color: C.exact, name: 'gap of the infinite chain', points: [[0, 4], [1, 0], [2.5, 3]], dashed: true },
          { kind: 'line', color: C.gauge, name: `one flip, ${n} sites`, points: curves.map((c) => [c.x, c.flip]) },
          { kind: 'line', color: C.matter, name: `two flips, ${n} sites`, points: curves.map((c) => [c.x, c.pair]) },
          { kind: 'dots', color: C.data, points: [[h, now.flip], [h, now.pair]], width: 5 },
        ]}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Transverse field h" value={h} displayValue={h.toFixed(2)} min={0} max={2.5} step={0.05} onValueChange={setH} />
          <LabeledSlider label="Sites on the ring" value={k} displayValue={n} min={0} max={6} onValueChange={setK} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <DemoStat value={now.flip < 1e-9 ? '0' : now.flip < 0.001 ? sci(now.flip) : now.flip.toFixed(4)} label="least excitation, exact formula" />
          <DemoStat value={lanczos === null ? 'too big' : Math.abs(lanczos) < 1e-7 ? '0' : lanczos.toFixed(4)} label={`same, from the ${n <= 10 ? 2 ** n : `2^${n}`}-state matrix`} tone="blue" />
          <DemoStat value={infinite.toFixed(2)} label="gap of the infinite chain" tone="emerald" />
          <DemoStat value={infinite > 0 ? (1 / Math.abs(Math.log(Math.max(h, 1e-3)))).toFixed(1) : '∞'} label="correlation length, in sites" tone="amber" />
        </div>
        <DemoCallout>
          {Math.abs(h - 1) < 0.026 ? (
            <><strong>At h = 1 the gap closes.</strong> With {n} sites the least energy is {now.flip.toFixed(3)}, close to π/2n, so it goes to zero as the ring grows. Correlations reach across the whole chain.</>
          ) : h > 1 ? (
            <><strong>A gap.</strong> Lengthen the ring and the orange dot settles at 2(h − 1) = {infinite.toFixed(2)}. No state of the infinite chain has less energy than that, apart from its one ground state.</>
          ) : (
            <><strong>Two vacua.</strong> The orange curve sinks to zero, but not because of a light particle. “All up” and “all down” are both ground states here. Above the pair, the blue curve keeps a gap of {infinite.toFixed(2)}.</>
          )}
        </DemoCallout>
        <DemoNote>H = −Σ Z<sub>i</sub>Z<sub>i+1</sub> − h Σ X<sub>i</sub> on a ring. Pierre Pfeuty solved it exactly in 1970. Up to ten sites the energy is also found directly from the full matrix by Lanczos iteration.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
