'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { claimedRate, crossoverLog2n, ppszRate, schoningRate, type ClaimedBound } from '@/lib/complexity/bounds';
import { INK, MONO, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { MathText } from '@/components/shared/MathText';

/**
 * Every bound for 3-SAT drawn as an exponent rate r (time 2^(r·n)) against
 * log₂ n on a doubly logarithmic axis, so n can run past 2^65536. Brute force
 * sits at r = 1, PPSZ at 0.386. The claimed subexponential bounds start far
 * above both and sink toward 0 — but only for astronomically large n.
 */

const HEIGHT = 400;
const X_RANGE: [number, number] = [1, 26]; // x = log₂ log₂ n
const Y_RANGE: [number, number] = [0, 1.6];
const PPSZ = ppszRate(3);
const SCHONING = schoningRate(3);

const BOUNDS: { value: ClaimedBound; label: string; formula: string; dash: number[] }[] = [
  { value: 'lean', label: 'OpenAI’s Lean bound', formula: 'n·(log log n)² / √log n', dash: [7, 5] },
  { value: 'manuscript', label: 'The papers’ bound', formula: 'n·log log n / √log n', dash: [] },
  { value: 'sparse', label: 'Few clauses (m ≤ Dn)', formula: 'n / √log n', dash: [2, 4] },
];

/** Landmarks on the n axis, by log₂ n. */
const LANDMARKS: { L: number; text: string }[] = [
  { L: Math.log2(1000), text: '1,000 variables' },
  { L: Math.log2(1e7), text: '10⁷: big industrial SAT' },
  { L: 266, text: '2²⁶⁶ ≈ atoms in the universe' },
];

function fmtThousands(x: number): string {
  return Math.round(x).toLocaleString('en-US');
}

/** n written from L = log₂ n: plain digits while small, 2^L beyond. */
function formatN(L: number): string {
  if (!Number.isFinite(L)) return 'never';
  if (L <= 2.0001) return 'every n ≥ 4';
  if (L < 30) return fmtThousands(2 ** L);
  return `2^${fmtThousands(L)}`;
}

/** n in decimal digits, for the callout. */
function decimalDigits(L: number): string {
  const d = Math.floor(L * Math.log10(2)) + 1;
  return fmtThousands(d);
}

function tickLabel(x: number): string {
  const L = 2 ** x;
  if (L < 1000) return String(Math.round(L));
  if (L < 1e6) return `${Math.round(L / 1000)}K`;
  return `${Math.round(L / 1e6)}M`;
}

export function WhereTheBoundBites() {
  const [bound, setBound] = useState<ClaimedBound>('manuscript');
  const [logC, setLogC] = useState(0); // c = 2^logC
  const [hoverX, setHoverX] = useState<number | null>(null);
  const c = 2 ** logC;

  const crossBrute = useMemo(() => crossoverLog2n(bound, 1, c), [bound, c]);
  const crossPpsz = useMemo(() => crossoverLog2n(bound, PPSZ, c), [bound, c]);
  const hoverL = hoverX === null ? null : 2 ** hoverX;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, X_RANGE, Y_RANGE, { left: 48, right: 16, top: 16, bottom: 40 });
      const xTicks = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26];
      drawAxes(ctx, plot, xTicks, [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5], {
        xLabel: 'log₂ n   (each step doubles the number of digits of n)',
        yLabel: 'exponent per variable r',
        fmtX: tickLabel,
        fmtY: (v) => v.toFixed(2),
      });

      // landmarks
      for (const { L, text } of LANDMARKS) {
        const px = plot.x(Math.log2(L));
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.translate(px + 4, plot.top + 8);
        ctx.rotate(Math.PI / 2);
        label(ctx, text, 0, 0, INK.muted);
        ctx.restore();
      }

      // reference rates
      const flat = (r: number, color: string, text: string, dash: number[] = [], below = false) => {
        drawCurve(ctx, plot, [[X_RANGE[0], r], [X_RANGE[1], r]], color, 1.6, dash);
        label(ctx, text, plot.left + plot.width - 6, plot.y(r) + (below ? 10 : -9), color, 'right');
      };
      flat(1, INK.brute, 'brute force 2ⁿ');
      flat(SCHONING, INK.cool, 'Schöning 1.334ⁿ', [4, 3]);
      flat(PPSZ, INK.warm, 'best known 1.307ⁿ', [], true);

      // claimed curves: the selected one bold, the others faint
      for (const b of BOUNDS) {
        const pts: [number, number][] = [];
        for (let x = X_RANGE[0]; x <= X_RANGE[1] + 1e-9; x += 0.02) pts.push([x, claimedRate(b.value, 2 ** x, c)]);
        const selected = b.value === bound;
        drawCurve(ctx, plot, pts, selected ? INK.claim : 'rgba(167, 139, 250, 0.3)', selected ? 3 : 1.5, b.dash);
      }

      // off-chart indicator for the selected curve
      let maxRate = 0;
      for (let x = X_RANGE[0]; x <= X_RANGE[1]; x += 0.05) maxRate = Math.max(maxRate, claimedRate(bound, 2 ** x, c));
      if (maxRate > Y_RANGE[1]) label(ctx, `peaks at r ≈ ${maxRate.toFixed(1)} — off the chart`, plot.left + 8, plot.top + 10, INK.claim);

      // crossovers
      const mark = (L: number, r: number, color: string, text: string, dy: number) => {
        if (!Number.isFinite(L) || L <= 2.0001) return;
        const x = Math.log2(L);
        if (x > X_RANGE[1]) {
          label(ctx, `${text} → beyond the chart`, plot.left + plot.width - 6, plot.y(r) + dy, color, 'right');
          return;
        }
        disc(ctx, plot.x(x), plot.y(r), 5, color);
        label(ctx, text, plot.x(x) + 8, plot.y(r) + dy, color);
      };
      mark(crossBrute, 1, INK.brute, `beats 2ⁿ from n ≈ ${formatN(crossBrute)}`, -12);
      mark(crossPpsz, PPSZ, INK.warm, `beats 1.307ⁿ from n ≈ ${formatN(crossPpsz)}`, 14);

      // hover readout
      if (hoverX !== null && hoverX >= X_RANGE[0] && hoverX <= X_RANGE[1]) {
        const px = plot.x(hoverX);
        ctx.save();
        ctx.strokeStyle = INK.accentSoft;
        ctx.beginPath();
        ctx.moveTo(px, plot.top);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
        ctx.restore();
        const r = claimedRate(bound, 2 ** hoverX, c);
        if (r <= Y_RANGE[1]) disc(ctx, px, plot.y(r), 4.5, INK.accent);
        label(ctx, `log₂ n = ${tickLabelPrecise(2 ** hoverX)}`, px + 6, plot.top + plot.height - 12, INK.accent, 'left', MONO);
      }
    },
    [bound, c, hoverX, crossBrute, crossPpsz]
  );

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, HEIGHT, X_RANGE, Y_RANGE, { left: 48, right: 16, top: 16, bottom: 40 });
    const x = plot.xInv(px);
    setHoverX(x >= X_RANGE[0] && x <= X_RANGE[1] ? x : null);
  };

  const hoverRate = hoverL === null ? null : claimedRate(bound, hoverL, c);
  const selected = BOUNDS.find((b) => b.value === bound)!;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair touch-none"
        style={{ height: HEIGHT }}
        aria-label="Exponent per variable of 3-SAT bounds against log n, with the claimed subexponential bounds crossing brute force and the best known algorithm"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHoverX(null)}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Claimed bound"
          options={BOUNDS.map((b) => ({ value: b.value, label: b.label }))}
          value={bound}
          onValueChange={setBound}
        />
        <LabeledSlider
          label={<MathText>{'Hidden constant c in 2^(c · …)'}</MathText>}
          value={logC}
          displayValue={c >= 1 ? `c = ${c.toFixed(c < 10 ? 2 : 0)}` : `c = 1/${(1 / c).toFixed(2)}`}
          min={-2}
          max={3}
          step={0.25}
          onValueChange={setLogC}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`2^(c·${selected.formula})`} label="the selected bound" className="col-span-2" />
          <DemoStat value={<MathText>{formatN(crossBrute)}</MathText>} label="n from which it beats brute force 2ⁿ" />
          <DemoStat value={<MathText>{formatN(crossPpsz)}</MathText>} label="n from which it beats 1.307ⁿ" />
        </div>
        <DemoCallout>
          {hoverL !== null && hoverRate !== null ? (
            <>
              At log₂ n = <MathText>{tickLabelPrecise(hoverL)}</MathText> (n has about <MathText>{decimalDigits(hoverL)}</MathText> decimal digits), the selected
              bound costs 2<sup>{hoverRate.toFixed(3)}·n</sup>, against 2<sup>0.386·n</sup> for the best known algorithm.{' '}
              {hoverRate < PPSZ
                ? 'Here the claimed algorithm would be faster.'
                : hoverRate < 1
                  ? 'Here it beats brute force but still loses to PPSZ.'
                  : 'Here it is slower than simply trying every assignment.'}
            </>
          ) : Number.isFinite(crossPpsz) && crossPpsz > 2.0001 ? (
            <>
              With c = <MathText>{c.toFixed(2)}</MathText>, this bound overtakes the best known algorithm only once n has about{' '}
              <MathText>{decimalDigits(crossPpsz)}</MathText> decimal digits. Every real SAT instance ever written down lies far to the left of
              that point. The rate still falls to 0 as n grows, and that alone is what refutes ETH, which is a
              statement about the limit, not about any particular n.
            </>
          ) : (
            <>
              With a constant this small the curve sits below the best known rate at every n shown. The true constants
              are what decide where the curves cross, and the papers do not make them small: the point of the result
              is the shape, not the speed.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each bound is drawn as its exponent per variable r, meaning a running time of 2<sup>r·n</sup> up to polynomial
          factors. Brute force has r = 1 and PPSZ has r = 2 ln 2 − 1 ≈ 0.386. The claimed bounds have r tending to 0.
          The horizontal axis is log₂ n on a log scale, so it reaches n = 2<sup>2²⁶</sup>. The constants are not stated
          explicitly in the papers, so c is yours to choose; with every constant equal to 1, OpenAI’s Lean bound
          beats 2ⁿ only from n = 2<sup>65,536</sup>. Move the pointer over the chart to read off values.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function tickLabelPrecise(L: number): string {
  if (L < 100) return L.toFixed(1);
  return fmtThousands(L);
}
