'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { hawkingCurve, pageCurve, pageEntropy } from '@/lib/black-holes/information';
import { CanvasBox, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, label, makePlot, useCanvas, vmark } from '../shared/kit';

/**
 * A toy black hole of N qubits in a random pure state radiates them one at a time. The entropy of
 * the radiation is measured exactly, by diagonalising its reduced density matrix, and set against
 * Hawking's thermal answer, Page's average and the most the remaining hole could hold.
 */

const LN2 = Math.LN2;

export function PageCurveDemo() {
  const [n, setN] = useState(10);
  const [k, setK] = useState(3);
  const [seed, setSeed] = useState(1);
  const kk = Math.min(k, n);

  const measured = useMemo(() => pageCurve(n, seed).map((s) => s / LN2), [n, seed]);
  const hawking = useMemo(() => hawkingCurve(n).map((s) => s / LN2), [n]);
  const average = useMemo(() => Array.from({ length: n + 1 }, (_, j) => pageEntropy(2 ** j, 2 ** (n - j)) / LN2), [n]);
  const capacity = n - kk;
  const s = measured[kk];

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, n], [0, n], { left: 46, right: 14, top: 16, bottom: 40 });
      const step = n > 8 && width < 500 ? 2 : 1;
      const ticks = Array.from({ length: Math.floor(n / step) + 1 }, (_, j) => j * step);
      drawAxes(ctx, plot, ticks, ticks, { xLabel: 'qubits radiated', yLabel: 'entropy of the radiation (bits)' });
      vmark(ctx, plot.x(n / 2), plot.top, plot.top + plot.height, INK.muted);
      label(ctx, 'Page time', plot.x(n / 2) + 5, plot.top + 12, INK.dim);
      drawCurve(ctx, plot, hawking.map((v, j) => [j, v] as [number, number]), INK.light, 2);
      drawCurve(ctx, plot, [[0, n], [n, 0]], INK.horizonEdge, 1.3, [3, 4]);
      drawCurve(ctx, plot, average.map((v, j) => [j, v] as [number, number]), INK.exact, 1.4, [6, 4]);
      drawCurve(ctx, plot, measured.map((v, j) => [j, v] as [number, number]), INK.gr, 2.4);
      measured.forEach((v, j) => disc(ctx, plot.x(j), plot.y(v), 3, INK.gr));
      disc(ctx, plot.x(kk), plot.y(s), 6.5, INK.gr);
    },
    [n, kk, seed, measured, hawking, average],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas
          ref={ref}
          className="h-[300px] w-full sm:h-[340px]"
          role="img"
          aria-label={`After ${kk} of ${n} qubits are radiated, the radiation's entropy is ${fmt(s, 2)} bits; Hawking's answer is ${kk} bits`}
        />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Qubits in the black hole" value={n} displayValue={String(n)} min={4} max={12} step={1} onValueChange={(v) => { setN(v); setK((old) => Math.min(old, v)); }} />
        <LabeledSlider label="Qubits radiated" value={kk} displayValue={`${kk} of ${n}`} min={0} max={n} step={1} onValueChange={setK} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((v) => v + 1)}>New random state</ActionButton>
          <ActionButton onClick={() => setK(Math.floor(n / 2))}>Go to the Page time</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(s, 3)} bits`} label="measured entropy" tone="teal" />
          <DemoStat value={`${kk} bits`} label="Hawking’s thermal answer" tone="amber" />
          <DemoStat value={`${fmt(average[kk], 3)} bits`} label="Page’s average" tone="fuchsia" />
          <DemoStat value={`${capacity} bits`} label="most the hole can hold" />
        </div>
        <DemoCallout>
          {kk === 0 ? (
            <>Nothing has been radiated yet, so the radiation has no entropy. Step the radiated qubits up and watch the teal curve.</>
          ) : kk === n ? (
            <>The hole is gone and the radiation’s entropy is {fmt(s, 3)}: the radiation is in a pure state again, holding everything that fell in. Hawking’s answer of {n} bits would mean it had all been lost.</>
          ) : kk <= n / 2 ? (
            <>
              Before the Page time the radiation looks thermal. Its entropy, {fmt(s, 2)} bits, sits just under Hawking’s {kk}, and each new qubit adds nearly a full bit. No measurement on so little
              of the radiation could tell it from Hawking’s.
            </>
          ) : (
            <>
              Hawking’s answer is now {kk} bits, but the radiation can only be entangled with what is left, and the hole holds at most {capacity}. The measured entropy, {fmt(s, 2)} bits, follows the
              hole down: each qubit radiated now carries information out.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.gr}>measured, this random state</Key>
          <Key colour={INK.exact} dashed>
            Page’s average over random states
          </Key>
          <Key colour={INK.light}>Hawking: thermal radiation, one bit per qubit</Key>
          <Key colour={INK.horizonEdge} dashed>
            what is left in the hole
          </Key>
        </Legend>
        <DemoNote>
          The state is drawn from a seeded random generator; entropies are exact, from the eigenvalues of the reduced density matrix. A real black hole is not a handful of random qubits, but Page
          argued in 1993 that any unitary evaporation must give a curve of this shape.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
