'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { gapSeparates } from '@/lib/pnp/approximation';
import { INK, label, useCanvas } from '../shared/canvas';
import { percent } from './shared';

/**
 * The gap picture (a schematic, not a computation). A gap-producing reduction
 * sends true statements to formulas where every clause can be satisfied and
 * false ones to formulas where at most a fraction ρ can. An approximation
 * algorithm with ratio above ρ would tell the two apart.
 */

type Source = 'hastad' | 'pcp';

const SOUNDNESS: Record<Source, { rho: number; name: string }> = {
  hastad: { rho: 7 / 8 + 0.01, name: '7/8 + ε (Håstad, 2001; drawn with ε = 0.01)' },
  pcp: { rho: 0.97, name: 'some ρ < 1 (the PCP theorem; drawn at 0.97 for illustration)' },
};

export function GapPanel() {
  const [source, setSource] = useState<Source>('hastad');
  const [ratio, setRatio] = useState(0.92);
  const { rho } = SOUNDNESS[source];
  const decides = gapSeparates(ratio, rho);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const left = 20;
      const right = width - 20;
      const base = height - 78;
      const x = (fraction: number) => left + ((fraction - 0.5) / 0.5) * (right - left);

      // The gap: no formula the reduction produces has its best fraction here.
      ctx.save();
      ctx.beginPath();
      ctx.rect(x(rho), 34, x(1) - x(rho), base - 34);
      ctx.clip();
      ctx.strokeStyle = INK.open;
      ctx.lineWidth = 1;
      for (let s = -height; s < width; s += 8) {
        ctx.beginPath();
        ctx.moveTo(x(rho) + s, base);
        ctx.lineTo(x(rho) + s + (base - 34), 34);
        ctx.stroke();
      }
      ctx.restore();

      // False statements: best fraction at most ρ.
      ctx.fillStyle = INK.hardSoft;
      ctx.strokeStyle = INK.hard;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x(rho - 0.16), base);
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const bump = Math.sin(Math.PI * t ** 1.8) ** 1.5;
        ctx.lineTo(x(rho - 0.16 + 0.16 * t), base - bump * (base - 60));
      }
      ctx.lineTo(x(rho), base);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // True statements: every clause satisfiable.
      ctx.strokeStyle = INK.yes;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x(1), base);
      ctx.lineTo(x(1), 44);
      ctx.stroke();

      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, base);
      ctx.lineTo(right, base);
      ctx.stroke();
      for (const tick of [0.5, 0.625, 0.75, 0.875, 1]) {
        ctx.beginPath();
        ctx.moveTo(x(tick), base);
        ctx.lineTo(x(tick), base + 5);
        ctx.stroke();
        label(ctx, tick === 0.875 ? '7/8' : tick === 0.625 ? '5/8' : tick === 0.75 ? '3/4' : tick === 0.5 ? '1/2' : '1', x(tick), base + 14, INK.dim, 'center');
      }
      label(ctx, 'false statements: at most ρ', x(rho - 0.08), 22, INK.hard, 'center');
      label(ctx, 'true: all', x(1), 22, INK.yes, 'right');
      label(ctx, 'gap', (x(rho) + x(1)) / 2, (34 + base) / 2, INK.text, 'center');

      // What the approximation algorithm is guaranteed to report on a fully satisfiable formula.
      ctx.strokeStyle = INK.easy;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x(ratio), 34);
      ctx.lineTo(x(ratio), base + 30);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = INK.easySoft;
      ctx.fillRect(x(ratio), base + 26, x(1) - x(ratio), 10);
      ctx.strokeRect(x(ratio), base + 26, x(1) - x(ratio), 10);
      label(ctx, 'satisfiable formula: the algorithm finds at least this', x(1), base + 48, INK.easy, 'right');
      label(ctx, 'best fraction of clauses that can be satisfied →', left, base + 67, INK.dim);
    },
    [rho, ratio],
  );

  return (
    <>
      <div className="border-t px-4 pb-1 pt-4">
        <h3 className="text-sm font-semibold text-foreground">From checking proofs to hardness of approximation</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          A proof checked by a few random queries is a formula with a gap: either every local check can pass, or a
          constant fraction must fail. Slide the approximation ratio into the gap.
        </p>
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="block h-[250px] w-full"
          role="img"
          aria-label={`Formulas from true statements have every clause satisfiable; from false statements at most ${percent(rho)}. An algorithm with ratio ${percent(ratio)} ${decides ? 'separates' : 'does not separate'} the two.`}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Approximation ratio of an imagined polynomial-time algorithm"
          value={Math.round(ratio * 1000)}
          displayValue={percent(ratio)}
          min={500}
          max={1000}
          step={5}
          onValueChange={(value) => setRatio(value / 1000)}
          tone="cyan"
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">False statements map to formulas with at most</span>
          <OptionGroup
            aria-label="Soundness of the reduction"
            options={[
              { value: 'hastad', label: '7/8 + ε satisfiable' },
              { value: 'pcp', label: 'some ρ < 1 satisfiable' },
            ]}
            value={source}
            onValueChange={setSource}
          />
        </div>
        <DemoCallout tone={decides ? 'rose' : 'cyan'}>
          {decides ? (
            <>
              The ratio is inside the gap. Run the algorithm on the reduction’s output: if it satisfies more than{' '}
              {percent(rho)} of the clauses the original statement was true, and otherwise it was false. That decides an
              NP-complete problem in polynomial time, so an algorithm this good exists only if P = NP.
            </>
          ) : (
            <>
              The ratio is below the gap. On a fully satisfiable formula the algorithm might satisfy only{' '}
              {percent(ratio)}, which an unsatisfiable source could also reach, so its answer separates nothing and the
              gap gives no objection to it.
              {source === 'hastad' ? ' A ratio of 7/8 is exactly what flipping coins achieves in the first demo.' : ''}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          This panel is a diagram of the argument, not a computation: the rose shape only marks where false statements
          can land: at most {SOUNDNESS[source].name}. Emerald: formulas from true statements. Sky: the algorithm’s guarantee.
          Hatched: the gap. Producing a gap at all is the content of the PCP theorem; without it a false statement could
          map to a formula with all clauses but one satisfiable, and no approximation algorithm would notice.
        </DemoNote>
      </DemoControls>
    </>
  );
}
