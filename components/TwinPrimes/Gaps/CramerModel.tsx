'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { grouped } from '@/lib/abc/bigint';
import { cramerModel } from '@/lib/twin-primes/gaps';
import { twinPrediction } from '@/lib/twin-primes/hardy-littlewood';
import { scanTwins } from '@/lib/twin-primes/twin-scan';
import { INK, drawAxes, makePlot, useCanvas } from '../shared/canvas';

/**
 * Cramér's model: call each n "prime" with probability 1/log n. It gets the count of primes and the
 * size of the largest gaps about right, but not the small gaps: it has odd gaps, and the wrong number
 * of twins, because it forgets that primes avoid 2, 3, 5, ….
 */

type Variant = 'cramer' | 'odd';

export function CramerModel() {
  // Random draws compared against 1/log n can differ in the last bit between server and browser.
  return (
    <ClientOnly minHeight={560}>
      <CramerModelInner />
    </ClientOnly>
  );
}

function CramerModelInner() {
  const [t, setT] = useState(6);
  const N = Math.round(10 ** t);
  const [seed, setSeed] = useState(1);
  const [variant, setVariant] = useState<Variant>('cramer');
  const model = useMemo(() => cramerModel(N, seed, variant === 'odd'), [N, seed, variant]);
  const real = useMemo(() => {
    const s = scanTwins([N]);
    let maxGap = 0;
    for (const g of s.maximalGaps) maxGap = Math.max(maxGap, g.gap);
    return { primes: s.primes, twins: s.twins, maxGap, gapCounts: s.gapCounts };
  }, [N]);
  const L = Math.log(N);

  const ref = useCanvas(
    (ctx, width, height) => {
      const G = 30;
      const realTotal = Math.max(1, real.gapCounts.reduce((a, b) => a + b, 0));
      const modelTotal = Math.max(1, model.gapCounts.reduce((a, b) => a + b, 0));
      let top = 0;
      for (let g = 1; g <= G; g++) top = Math.max(top, (real.gapCounts[g] ?? 0) / realTotal, (model.gapCounts[g] ?? 0) / modelTotal);
      const plot = makePlot(width, height, [0, G + 1], [0, top * 1.1 || 1], { left: 48, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [2, 6, 10, 14, 18, 22, 26, 30], [0, top / 2, top].map((v) => Math.round(v * 1000) / 1000), {
        xLabel: 'gap',
        fmtY: (v) => `${Math.round(v * 100)}%`,
      });
      const bw = (plot.width / (G + 1)) * 0.38;
      for (let g = 1; g <= G; g++) {
        const r = (real.gapCounts[g] ?? 0) / realTotal;
        const m = (model.gapCounts[g] ?? 0) / modelTotal;
        ctx.fillStyle = g === 2 ? INK.twin : INK.prime;
        ctx.fillRect(plot.x(g) - bw, plot.y(r), bw, plot.y(0) - plot.y(r));
        ctx.fillStyle = INK.prediction;
        ctx.fillRect(plot.x(g), plot.y(m), bw, plot.y(0) - plot.y(m));
      }
    },
    [model, real]
  );

  const ratio = model.twins / Math.max(1, real.twins);
  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[280px] w-full sm:h-[320px]" role="img" aria-label="Gap frequencies of the real primes and of Cramér's random model" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${grouped(model.count)} / ${grouped(real.primes)}`} label="model “primes” / real primes" tone="amber" />
          <DemoStat value={`${grouped(model.twins)} / ${grouped(real.twins)}`} label="model twins / real twins" />
          <DemoStat value={grouped(model.oddGaps)} label="odd gaps in the model (real: 1)" tone="rose" />
          <DemoStat value={`${model.maxGap} / ${real.maxGap}`} label={`largest gap, model / real; (log N)² = ${Math.round(L * L)}`} tone="cyan" />
        </div>
        <OptionGroup
          aria-label="Model"
          options={[
            { value: 'cramer', label: 'Cramér: every n, chance 1/log n' },
            { value: 'odd', label: 'odd n only, chance 2/log n' },
          ]}
          value={variant}
          onValueChange={setVariant}
        />
        <LabeledSlider label="up to N (log scale)" min={3} max={7} step={0.01} value={t} displayValue={grouped(N)} onValueChange={setT} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Roll the model again</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.prime}>real primes</Key>
          <Key colour={INK.twin}>real gap 2</Key>
          <Key colour={INK.prediction}>random model</Key>
        </Legend>
        <DemoCallout tone="amber">
          {variant === 'cramer'
            ? `The model picks about the right number of “primes” and its largest gap, ${model.maxGap}, is the same order as the real ${real.maxGap}. But ${grouped(model.oddGaps)} of its gaps are odd, which never happens among odd primes, and it has ${(ratio * 100).toFixed(0)}% of the real number of twins: it predicts about x/(log x)², missing the factor 2C₂ ≈ 1.32 that comes from divisibility by 2, 3, 5, ….`
            : `Keeping only odd numbers fixes the odd gaps, but now there are too many twins, ${(ratio * 100).toFixed(0)}% of the real count: about 2x/(log x)², because it still lets n and n + 2 both be multiples of 3. Correcting for every odd prime p multiplies by ∏(1 − 1/(p − 1)²) = C₂ and lands on Hardy–Littlewood’s ${grouped(Math.round(twinPrediction(N)))}.`}
        </DemoCallout>
        <DemoNote>
          The model is random (rerolled with the button); the real counts come from a sieve. Cramér (1936) used this model to conjecture that gaps are
          O((log p)²). Granville (1995) showed it underestimates the largest gaps for the same reason it gets twins wrong.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
