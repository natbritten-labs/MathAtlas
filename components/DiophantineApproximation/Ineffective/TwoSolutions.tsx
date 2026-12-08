'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { countExponentSolutions } from '@/lib/diophantine/approx';
import { rothDilemma } from '@/lib/diophantine/effective';
import { numberCF, numberValue } from '@/lib/diophantine/numbers';
import { INK, disc, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { sup, tenTo } from './format';

/**
 * Roth’s argument from two solutions, as a thought experiment on a log log scale. If a first
 * large solution q₁ exists, the proof puts every later one below q₁^K and the gap principle caps
 * how many lie in between. The bound is in terms of q₁, which the proof cannot locate.
 */

const DIGITS = 1000;
const SEARCHED = 400; // log₁₀ of the horizon the browser has searched for ∛2
const X_MAX = 80;

export function TwoSolutions() {
  const [delta, setDelta] = useState(0.1);
  const [loglogQ1, setLoglogQ1] = useState(12);
  const [logK, setLogK] = useState(4);
  const K = 10 ** logK;
  const d = rothDilemma(loglogQ1, K, delta);
  const sols = useMemo(
    () => countExponentSolutions(numberValue('cbrt2', DIGITS), numberCF('cbrt2', DIGITS), 2 + delta, SEARCHED).solutions,
    [delta]
  );
  const searchedLL = Math.log10(SEARCHED);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-1, X_MAX], [0, 1], { left: 14, right: 14, top: 22, bottom: 40 });
      drawAxes(ctx, plot, [0, 20, 40, 60, 80], [], { xLabel: 'log₁₀ log₁₀ q   (q has 10^x digits)' });
      const band = (a: number, b: number, colour: string) => {
        const x0 = plot.x(Math.max(-1, a));
        const x1 = plot.x(Math.min(X_MAX, b));
        if (x1 > x0) {
          ctx.fillStyle = colour;
          ctx.fillRect(x0, plot.top, x1 - x0, plot.height);
        }
      };
      band(-1, searchedLL, 'rgba(52, 211, 153, 0.22)');
      band(searchedLL, d.loglogQ1, 'rgba(148, 163, 184, 0.08)');
      band(d.loglogQ1, d.loglogCeiling, 'rgba(167, 139, 250, 0.3)');
      band(d.loglogCeiling, X_MAX, 'rgba(52, 211, 153, 0.12)');
      const mid = plot.top + plot.height / 2;
      for (const s of sols) if (s.log10q >= 1) disc(ctx, plot.x(Math.log10(s.log10q)), mid, 3, INK.convergent);
      // q₁ and the ceiling
      ctx.strokeStyle = INK.ineffective;
      ctx.lineWidth = 2;
      for (const x of [d.loglogQ1, d.loglogCeiling]) {
        if (x > X_MAX) continue;
        ctx.beginPath();
        ctx.moveTo(plot.x(x), plot.top);
        ctx.lineTo(plot.x(x), plot.top + plot.height);
        ctx.stroke();
      }
      // Top labels, each drawn only where it clears its neighbour.
      if (plot.x(d.loglogQ1) - plot.x(-0.5) > 80) label(ctx, 'searched', plot.x(-0.5), plot.top - 10, INK.effective, 'left');
      label(ctx, 'q₁?', plot.x(d.loglogQ1), plot.top - 10, INK.ineffective, 'center');
      if (d.loglogCeiling <= X_MAX - 4 && plot.x(d.loglogCeiling) - plot.x(d.loglogQ1) > 36)
        label(ctx, 'q₁^K', plot.x(d.loglogCeiling), plot.top - 10, INK.ineffective, 'center');
      const gapMid = (searchedLL + d.loglogQ1) / 2;
      if (plot.x(d.loglogQ1) - plot.x(searchedLL) > 40) label(ctx, '?', plot.x(gapMid), mid, INK.dim, 'center');
      if (d.loglogCeiling < X_MAX - 6) label(ctx, 'ruled out', plot.x((d.loglogCeiling + X_MAX) / 2), mid, INK.effective, 'center');
    },
    [sols, d, searchedLL]
  );

  return (
    <DemoFrame>
      <div className="p-4">
        <canvas
          ref={ref}
          className="h-[170px] w-full rounded"
          role="img"
          aria-label="A log log scale of denominators: the searched region, a hypothetical first large solution q₁, and the window up to q₁ to the K where any later solutions would have to lie"
        />
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 sm:grid-cols-4">
        <DemoStat value={`10^(10${sup(Math.round(d.loglogQ1))})`} label="a first large solution q₁, if one exists" tone="violet" />
        <DemoStat value={`10^(10${sup(Math.round(d.loglogCeiling))})`} label="every later one below q₁^K" tone="violet" />
        <DemoStat value={d.countInWindow} label="at most this many in between" tone="emerald" />
        <DemoStat value={sols.length} label={`found for ∛2 below ${tenTo(SEARCHED)}`} />
      </div>
      <DemoControls>
        <LabeledSlider label="δ" min={0.1} max={1} step={0.01} value={delta} displayValue={delta.toFixed(2)} onValueChange={setDelta} />
        <LabeledSlider
          label="where a first large solution q₁ might be: 10^(10^x)"
          min={3}
          max={60}
          step={1}
          value={loglogQ1}
          displayValue={`x = ${loglogQ1}`}
          onValueChange={setLoglogQ1}
        />
        <LabeledSlider label="the proof’s exponent K" min={1} max={12} step={1} value={logK} displayValue={tenTo(logK)} onValueChange={setLogK} />
        <Legend>
          <Key colour={INK.effective}>searched, or ruled out</Key>
          <Key colour={INK.ineffective}>q₁ and the window [q₁, q₁<sup>K</sup>]</Key>
          <Key colour={INK.convergent}>the exceptions actually found for ∛2</Key>
        </Legend>
        <DilemmaCallout x={loglogQ1} ceiling={d.loglogCeiling} count={d.countInWindow} />
        <DemoNote>
          A thought experiment: the positions of q₁ and the size of K are yours to choose, because the proof does not supply them. Roth’s proof needs q₁ beyond a
          threshold depending on α and δ, and K grows as δ shrinks. The count in the window comes from the gap principle, q₂ &gt; q₁<sup>1+δ</sup>/2.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function DilemmaCallout({ x, ceiling, count }: { x: number; ceiling: number; count: number }) {
  return (
    <DemoCallout tone="violet">
      Suppose the first solution past the threshold has {tenTo(x)} digits. Then the proof shows every other solution has at most {tenTo(ceiling)} digits,
      and the gap principle allows at most {count} of them in that window. Slide q₁ anywhere and the count stays the same: that is why the number of exceptions
      is bounded. But the bound on their size moves with q₁, and nothing tells you where q₁ is, or whether it exists. Between the searched region and q₁ lies a
      gap no computer can cross.
    </DemoCallout>
  );
}
