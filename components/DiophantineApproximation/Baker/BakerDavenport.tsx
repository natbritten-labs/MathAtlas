'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { bakerDavenport, searchThreeTwo } from '@/lib/diophantine/linear-forms';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { short } from '../shared/NumberPicker';
import { sup, tenTo } from '../Ineffective/format';

/**
 * Solve 3^b − 2^a = c completely. Baker’s theory bounds a by some huge 10^L; one continued
 * fraction convergent of log 3 / log 2 cuts that to a few hundred (the Baker–Davenport
 * reduction), and an exact search finishes the job.
 */

const CS = [1, -1, 5, -5, 7, -7, 13, 23, -13, 65] as const;

export function BakerDavenport() {
  const [c, setC] = useState<number>(1);
  const [L0, setL0] = useState(60);
  // The reduction repeats until the bound stops falling; drop the final repeat.
  const steps = useMemo(() => bakerDavenport(c, L0).filter((s, i, all) => i === 0 || s.after < all[i - 1].after), [c, L0]);
  const final = steps.length ? steps[steps.length - 1].after : Math.ceil(10 ** Math.min(L0, 3));
  const A = Math.max(final, 8);
  const sols = useMemo(() => searchThreeTwo(c, Math.min(2000, A)), [c, A]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const rows = steps.length + 1;
      const plot = makePlot(width, height, [0, L0 * 1.02], [rows, 0], { left: 14, right: 14, top: 10, bottom: 38 });
      drawAxes(ctx, plot, [0, L0 / 4, L0 / 2, (3 * L0) / 4, L0].map((v) => Math.round(v)), [], { xLabel: 'log₁₀ of the bound on a', fmtX: (v) => String(v) });
      const rowH = plot.height / rows;
      const bar = (i: number, value: number, colour: string, text: string) => {
        const y = plot.top + i * rowH + rowH * 0.2;
        const w = Math.max(2, plot.x(Math.min(value, L0 * 1.02)) - plot.left);
        ctx.fillStyle = colour;
        ctx.fillRect(plot.left, y, w, rowH * 0.6);
        const inside = w > 170;
        label(ctx, text, inside ? plot.left + 6 : plot.left + w + 6, y + rowH * 0.3, INK.text, 'left');
      };
      bar(0, L0, INK.ineffective, `Baker: a < ${tenTo(L0)}`);
      steps.forEach((s, i) => {
        bar(i + 1, Math.log10(Math.max(2, s.after)), INK.effective, `step ${i + 1}: a ≤ ${s.after}`);
      });
    },
    [steps, L0]
  );

  return (
    <DemoFrame>
      <div className="p-4">
        <canvas
          ref={ref}
          className="h-[200px] w-full rounded"
          role="img"
          aria-label="Bars showing the bound on a: Baker's huge bound, then the much smaller bounds after each reduction step"
        />
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 sm:grid-cols-4">
        <DemoStat value={tenTo(L0)} label="starting bound, the size Baker gives" tone="violet" />
        <DemoStat value={final} label="bound after reduction" tone="emerald" />
        <DemoStat value={steps.length ? short(steps[0].convergent.q) : '–'} label="convergent denominator used first" />
        <DemoStat value={sols.length ? sols.map(([a, b]) => `3${sup(b)} − 2${sup(a)}`).join(', ') : 'none'} label={`every solution of 3ᵇ − 2ᵃ = ${c}`} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="c" value={c} onValueChange={setC} options={CS.map((v) => ({ value: v, label: v > 0 ? `c = ${v}` : `c = −${-v}` }))} />
        <LabeledSlider label="the bound Baker’s theorem hands you: a < 10^L" min={10} max={400} step={1} value={L0} displayValue={`L = ${L0}`} onValueChange={setL0} />
        <Legend>
          <Key colour={INK.ineffective}>Baker’s bound (effective, but huge)</Key>
          <Key colour={INK.effective}>after the continued-fraction reduction</Key>
        </Legend>
        <ReductionCallout c={c} L0={L0} first={steps.length ? steps[0].after : final} final={final} sols={sols} />
        <DemoNote>
          From 3ᵇ = 2ᵃ + c, once 2ᵃ ≥ 2|c|, |b·θ − a| &lt; 2|c|/(2ᵃ log 2) with θ = log 3 / log 2. Take a convergent pₖ/qₖ of θ with qₖ₊₁ above the current
          bound; every b below it has |bθ − a| ≥ |qₖθ − pₖ|, which forces 2ᵃ &lt; 2|c|/(log 2·|qₖθ − pₖ|). θ is computed to {2 * L0 + 60} digits. Small a are
          covered by the final search, which checks every a up to the new bound exactly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ReductionCallout({ c, L0, first, final, sols }: { c: number; L0: number; first: number; final: number; sols: [number, number][] }) {
  const list = sols.map(([a, b]) => `3${sup(b)} − 2${sup(a)} = ${c}`).join(', ');
  return (
    <DemoCallout tone="emerald">
      Starting from a &lt; {tenTo(L0)}, the first step alone brings the bound down to a ≤ {first}, about 3.3 times L, because the new bound is roughly
      log₂ of the convergent’s denominator. That convergent has about L digits, which only costs digits of log 3 / log 2. Repeating the step ends at a ≤ {final}. A search of every a up to {final} then finds {sols.length ? list : 'no solutions at all'}
      {c === 1 ? '. The solution 3² − 2³ = 1 is the one Catalan’s conjecture says is the only pair of consecutive perfect powers.' : '.'}
    </DemoCallout>
  );
}
