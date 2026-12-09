'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { zetaReal } from '@/lib/rh/zeta';
import {
  CUTOFFS,
  cutoffMoment,
  formatFraction,
  fractionValue,
  maxCutoffScale,
  powerSum,
  smoothedSum,
  zetaAtNegativeInteger,
  type CutoffId,
  type SmoothedSum,
} from '@/lib/rh/continuation';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import {
  INK,
  SERIES,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { Key, Legend, PanelHeading, cleanTicks, formatReal, grouped } from './shared';

/**
 * What ζ(−1) = −1/12 says about 1 + 2 + 3 + …: cut the sum off smoothly at
 * scale N, remove the part that grows with N, and the number left over is
 * −1/12 whichever smooth cutoff was used. The same for the other powers.
 */

const ORDER: CutoffId[] = ['sharp', 'exponential', 'gaussian', 'bump', 'quadratic', 'ramp'];
const SMOOTH: CutoffId[] = ['exponential', 'gaussian', 'bump'];

const COLOUR: Record<CutoffId, string> = {
  sharp: INK.prime,
  exponential: SERIES[0],
  gaussian: SERIES[2],
  bump: SERIES[6],
  quadratic: SERIES[5],
  ramp: INK.error,
};

/** Names as strings in the label syntax; rendered through the demo controls or the canvas. */
const NAME: Record<CutoffId, string> = {
  sharp: 'sharp stop at N',
  exponential: 'e^(−x)',
  gaussian: 'e^(−x²)',
  bump: 'smooth bump',
  quadratic: '(1 − x)²',
  ramp: 'ramp 1 − x',
};

const CUTOFF_OPTIONS = ORDER.map((id) => ({ value: id, label: NAME[id] }));

const SERIES_TEXT = ['1 + 1 + 1 + …', '1 + 2 + 3 + …', '1 + 4 + 9 + …', '1 + 8 + 27 + …', '1 + 16 + 81 + …', '1 + 32 + 243 + …'];
const EXPONENTS = SERIES_TEXT.map((text, k) => ({ value: k, label: text }));

const SLIDER_STEPS = 1000;
const N_MIN = 2;
const SAMPLES = 90;

/** How far along x = n/N the terms are drawn for each cutoff. */
function reach(id: CutoffId, k: number): number {
  if (id === 'exponential') return 7 + 1.6 * k;
  if (id === 'gaussian') return 3.2;
  return 1.35;
}

interface Curves {
  ns: number[];
  /** values[id][i] = S_w(N_i) − C_w N_i^(k+1); filled up to `done`. */
  values: Record<CutoffId, number[]>;
  done: number;
}

function makeCurves(k: number): Curves {
  const top = maxCutoffScale(k);
  const ns: number[] = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const n = Math.round(N_MIN * Math.pow(top / N_MIN, i / SAMPLES));
    if (ns[ns.length - 1] !== n) ns.push(n);
  }
  const values = Object.fromEntries(ORDER.map((id) => [id, [] as number[]])) as Record<CutoffId, number[]>;
  return { ns, values, done: 0 };
}

const money = (value: number) =>
  value.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
const moneyOrPending = (value: number | undefined) => (value === undefined ? '…' : money(value));
const fixedOrPending = (value: number | undefined) => (value === undefined ? '…' : fixed(value, 6));

export function MinusOneTwelfth() {
  const [k, setK] = useState(1);
  const [chosen, setChosen] = useState<CutoffId>('exponential');
  const [u, setU] = useState(520);
  const [playing, setPlaying] = useState(false);
  const [working, setWorking] = useState(true);
  const [, setTick] = useState(0);

  const curvesRef = useRef(new Map<number, Curves>());
  /** table[k][cutoff] at N = maxCutoffScale(k), for the three smooth cutoffs. */
  const tableRef = useRef<(Record<string, SmoothedSum> | null)[]>([null, null, null, null, null, null]);

  const top = maxCutoffScale(k);
  const N = Math.max(N_MIN, Math.round(N_MIN * Math.pow(top / N_MIN, u / SLIDER_STEPS)));
  const exactFraction = zetaAtNegativeInteger(k);
  const exact = fractionValue(exactFraction);
  const zetaName = k === 0 ? 'ζ(0)' : `ζ(−${k})`;

  useEffect(() => {
    setWorking(true);
  }, [k]);

  // Every curve and every entry of the table is a sum the browser adds up, a slice at a time.
  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      let curves = curvesRef.current.get(k);
      if (!curves) {
        curves = makeCurves(k);
        curvesRef.current.set(k, curves);
      }
      while (curves.done < curves.ns.length && performance.now() - start < budgetMs) {
        const n = curves.ns[curves.done];
        for (const id of ORDER) curves.values[id].push(smoothedSum(k, CUTOFFS[id], n).constant);
        curves.done++;
      }
      const table = tableRef.current;
      let pending = table.findIndex((row) => row === null);
      while (curves.done >= curves.ns.length && pending >= 0 && performance.now() - start < budgetMs) {
        const row: Record<string, SmoothedSum> = {};
        for (const id of SMOOTH) row[id] = smoothedSum(pending, CUTOFFS[id], maxCutoffScale(pending));
        table[pending] = row;
        pending = table.findIndex((r) => r === null);
      }
      setTick((value) => value + 1);
      if (curves.done >= curves.ns.length && pending < 0) return false;
    },
    working,
    { budgetMs: 8, onDone: () => setWorking(false) },
  );

  useAnimationLoop((dt) => {
    setU((value) => {
      const next = value + (dt * SLIDER_STEPS) / 9;
      if (next >= SLIDER_STEPS) {
        setPlaying(false);
        return SLIDER_STEPS;
      }
      return next;
    });
  }, playing);

  const cutoff = CUTOFFS[chosen];
  const now = useMemo(() => smoothedSum(k, cutoff, N), [k, cutoff, N]);
  const sharpSum = useMemo(() => powerSum(k, N), [k, N]);
  const moment = cutoffMoment(cutoff, k);

  const curves = curvesRef.current.get(k);
  const progress = curves ? curves.done / curves.ns.length : 0;
  const table = tableRef.current;

  // --- Left: the terms being added -------------------------------------------------------

  const termsRef = useCanvas(
    (ctx, width, height) => {
      const xMax = reach(chosen, k) * N;
      let yMax = Math.pow(N, k);
      const count = Math.min(600, Math.max(60, Math.floor(width)));
      const shape: [number, number][] = [];
      for (let i = 0; i <= count; i++) {
        const x = (i / count) * xMax;
        const y = Math.pow(x, k) * cutoff.w(x / N);
        if (y > yMax) yMax = y;
        shape.push([x, y]);
      }
      const plot = makePlot(width, height, [0, xMax], [0, yMax * 1.12], { left: 14, right: 14, top: 30, bottom: 36 });
      drawAxes(ctx, plot, [N, ...(xMax > 2.4 * N ? niceTicks(0, xMax / N, 4).filter((v) => v > 1.5).map((v) => v * N) : [])], [], {
        xLabel: 'n, in units of the cutoff scale N',
        fmtX: (v) => (Math.abs(v / N - 1) < 1e-9 ? 'N' : `${sig(v / N, 2)}N`),
      });
      const stems = xMax <= plot.width / 3;
      // The sharp sum: every term in full, then nothing.
      ctx.save();
      ctx.strokeStyle = INK.prime;
      ctx.fillStyle = INK.primeSoft;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plot.x(0), plot.y(0));
      for (let i = 0; i <= 80; i++) {
        const x = (i / 80) * N;
        ctx.lineTo(plot.x(x), plot.y(Math.pow(x, k)));
      }
      ctx.lineTo(plot.x(N), plot.y(0));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      // The smoothed sum.
      const colour = COLOUR[chosen];
      if (chosen !== 'sharp') {
        if (stems) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = Math.max(1, Math.min(4, plot.width / xMax / 2));
          ctx.beginPath();
          for (let n = 1; n <= xMax; n++) {
            const y = Math.pow(n, k) * cutoff.w(n / N);
            ctx.moveTo(plot.x(n), plot.y(0));
            ctx.lineTo(plot.x(n), plot.y(y));
          }
          ctx.stroke();
        } else {
          ctx.save();
          ctx.globalAlpha = 0.35;
          ctx.fillStyle = colour;
          ctx.beginPath();
          ctx.moveTo(plot.x(0), plot.y(0));
          for (const [x, y] of shape) ctx.lineTo(plot.x(x), plot.y(y));
          ctx.lineTo(plot.x(xMax), plot.y(0));
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        drawCurve(ctx, plot, shape, colour, 2);
      }
      // The cutoff itself, scaled to the height of the plot.
      const weight: [number, number][] = [];
      for (let i = 0; i <= count; i++) {
        const x = (i / count) * xMax;
        weight.push([x, cutoff.w(x / N) * yMax]);
      }
      drawCurve(ctx, plot, weight, INK.dim, 1.2, [4, 4]);
      label(ctx, `the terms n^${k} · w(n/N) at N = ${grouped(N)}`, plot.left + 2, 12, INK.text);
      label(ctx, 'w(n/N), from 1 down to 0', plot.left + plot.width - 2, 12, INK.dim, 'right');
    },
    [k, chosen, N],
  );

  // --- Right: what is left over, against N ------------------------------------------------

  const half = Math.max(0.03, 3 * Math.abs(exact));
  const constantRef = useCanvas(
    (ctx, width, height) => {
      const x0 = Math.log10(N_MIN);
      const x1 = Math.log10(top);
      const plot = makePlot(width, height, [x0, x1], [exact - half, exact + half], { left: 58, right: 16, top: 30, bottom: 36 });
      const xTicks = [2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].filter((v) => v <= top).map(Math.log10);
      drawAxes(ctx, plot, xTicks, cleanTicks(niceTicks(exact - half, exact + half, 5)), {
        xLabel: 'cutoff scale N',
        fmtX: (v) => grouped(10 ** v),
        fmtY: (v) => formatReal(v, half < 0.1 ? 3 : 2),
      });
      // ζ(−k): where the theorem says every smooth cutoff must land.
      drawCurve(ctx, plot, [[x0, exact], [x1, exact]], INK.proved, 2);
      label(ctx, `${zetaName} = ${formatFraction(exactFraction)}`, plot.left + plot.width - 4, plot.y(exact) - 10, INK.proved, 'right');
      if (curves) {
        for (const id of ORDER) {
          if (id === chosen) continue;
          const pts = curves.values[id].map((v, i) => [Math.log10(curves.ns[i]), v] as [number, number]);
          drawCurve(ctx, plot, pts, COLOUR[id], 1.4, CUTOFFS[id].smooth ? [] : [5, 3]);
        }
        const pts = curves.values[chosen].map((v, i) => [Math.log10(curves.ns[i]), v] as [number, number]);
        drawCurve(ctx, plot, pts, COLOUR[chosen], 3, CUTOFFS[chosen].smooth ? [] : [5, 3]);
      }
      drawCurve(ctx, plot, [[Math.log10(N), exact - half], [Math.log10(N), exact + half]], INK.accent, 1.2, [3, 3]);
      const y = plot.y(now.constant);
      if (y > plot.top && y < plot.top + plot.height) {
        ctx.fillStyle = COLOUR[chosen];
        ctx.beginPath();
        ctx.arc(plot.x(Math.log10(N)), y, 4.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      label(ctx, `what is left: the smoothed sum minus C_w N^${k + 1}`, plot.left + 2, 12, INK.text);
    },
    [k, chosen, N, now, curves?.done, exact, half, top],
  );

  const settled = Math.abs(now.constant - exact) < Math.max(5e-4, 0.03 * Math.abs(exact));
  const leftOver = Math.abs(now.constant) >= 100 ? `${now.constant < 0 ? '−' : ''}${money(Math.abs(now.constant))}` : formatReal(now.constant, 6);

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={termsRef}
          className="h-[300px] w-full sm:h-[340px]"
          role="img"
          aria-label={`The terms of the sum ${SERIES_TEXT[k]} multiplied by the cutoff, for a cutoff scale of ${N}: the sharp sum stops dead at N, the smoothed one fades out`}
        />
        <canvas
          ref={constantRef}
          className="h-[300px] w-full sm:h-[340px]"
          role="img"
          aria-label={`What is left of each smoothed sum after its growing part is removed, against the cutoff scale, with a line at zeta of ${k === 0 ? 'zero' : `minus ${k}`}, which is ${formatFraction(exactFraction)}`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && u >= SLIDER_STEPS) setU(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Play: raise the cutoff'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setU(0);
            }}
          >
            Reset
          </ActionButton>
          <span className="font-mono text-xs tabular-nums text-muted-foreground" aria-live="polite">
            {working ? `adding up: ${Math.round(100 * progress)}%` : 'all sums added up'}
          </span>
        </div>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">The divergent sum</div>
          <OptionGroup
            options={EXPONENTS}
            value={k}
            onValueChange={(value) => {
              setK(value);
              setPlaying(false);
            }}
            aria-label="Which divergent sum"
          />
        </div>
        <div>
          <div className="mb-1 text-xs text-muted-foreground">The cutoff w(x) shown on the left and drawn thick on the right</div>
          <OptionGroup options={CUTOFF_OPTIONS} value={chosen} onValueChange={setChosen} aria-label="Cutoff function" />
        </div>

        <LabeledSlider
          label={`Cutoff scale N (up to ${grouped(top)} for this sum)`}
          value={u}
          displayValue={`N = ${grouped(N)}`}
          min={0}
          max={SLIDER_STEPS}
          step={1}
          onValueChange={(value) => {
            setPlaying(false);
            setU(value);
          }}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <DemoStat value={grouped(sharpSum)} label={`the ordinary partial sum, ${N} terms: it only grows`} tone="amber" />
          <DemoStat value={money(now.sum)} label={`smoothed sum S_w(N), ${grouped(now.terms)} terms added`} />
          <DemoStat value={money(now.main)} label={`growing part C_w N^${k + 1}, with C_w = ${sig(moment, 6)}`} />
          <DemoStat value={leftOver} label={`what is left; ${zetaName} = ${formatFraction(exactFraction)} = ${formatReal(exact, 6)}`} alarming={!settled} tone="teal" />
        </div>

        <DemoCallout tone={settled ? 'teal' : 'rose'}>
          {chosen === 'sharp' && k === 0 && (
            <>
              The sharp cutoff counts N terms and the growing part is N, so nothing is left: 0, not −½. A sum that
              stops dead counts its last term in full; a smooth cutoff, in effect, counts half of it.
            </>
          )}
          {chosen === 'sharp' && k > 0 && (
            <>
              Stop the sum dead at N and no constant appears: what is left after removing the leading part is{' '}
              {leftOver}, and it keeps growing with N. The sharp edge is the problem, not the sum.
            </>
          )}
          {chosen !== 'sharp' && settled && cutoff.smooth && (
            <>
              With this cutoff the sum is {money(now.sum)} and its growing part is {money(now.main)}. The growing part
              depends on the cutoff. What is left, {leftOver}, does not: every smooth cutoff lands on {zetaName} ={' '}
              {formatFraction(exactFraction)}.
            </>
          )}
          {chosen !== 'sharp' && settled && !cutoff.smooth && (
            <>
              This cutoff is not smooth, and here it gets away with it: {leftOver} at whole-number N. Try a higher
              power, where its corner at x = 1 starts to show.
            </>
          )}
          {chosen !== 'sharp' && !settled && cutoff.smooth && (
            <>
              At N = {grouped(N)} this cutoff has not settled yet: {leftOver} is left, against {zetaName} ={' '}
              {formatFraction(exactFraction)}. The difference is one of the terms that vanish as N grows. Raise N.
            </>
          )}
          {chosen !== 'sharp' && !settled && !cutoff.smooth && (
            <>
              This cutoff has a corner at x = 1, and for this sum that is enough to spoil the answer: {leftOver} is
              left, not {formatFraction(exactFraction)}. The constant is only independent of the cutoff when the cutoff
              is smooth enough.
            </>
          )}
        </DemoCallout>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="border-b px-3 py-2 text-left text-xs text-muted-foreground">
              ζ at the negative integers, against the constant left by three smooth cutoffs at the largest N this page
              allows for each sum
            </caption>
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="px-3 py-2 font-medium">
                  Divergent sum
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  ζ(−k) = −B<sub>k+1</sub>/(k + 1)
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  ζ(−k), continued
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  e<sup>−x</sup>
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  e<sup>−x²</sup>
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  bump
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  at N
                </th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {SERIES_TEXT.map((text, row) => (
                <tr key={text} className={`border-b last:border-b-0 ${row === k ? 'bg-primary/10' : ''}`}>
                  <th scope="row" className="whitespace-nowrap px-3 py-1.5 font-sans font-normal">
                    {text}
                  </th>
                  <td className="px-3 py-1.5">{formatFraction(zetaAtNegativeInteger(row))}</td>
                  <td className="px-3 py-1.5">{fixed(zetaReal(-row), 6)}</td>
                  {SMOOTH.map((id) => (
                    <td key={id} className="px-3 py-1.5">
                      {fixedOrPending(table[row]?.[id].constant)}
                    </td>
                  ))}
                  <td className="px-3 py-1.5 text-muted-foreground">{grouped(maxCutoffScale(row))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Legend>
          {ORDER.map((id) => (
            <Key key={id} colour={COLOUR[id]} dashed={!CUTOFFS[id].smooth && id !== 'sharp'}>
              {id === 'exponential' ? (
                <>
                  e<sup>−x</sup>
                </>
              ) : id === 'gaussian' ? (
                <>
                  e<sup>−x²</sup>
                </>
              ) : (
                NAME[id]
              )}
            </Key>
          ))}
          <Key colour={INK.proved}>ζ(−k), a theorem</Key>
        </Legend>
        <DemoNote>
          Each curve is a sum your browser adds up: ∑ n<sup>k</sup> w(n/N) over every n where the cutoff is not yet
          zero, minus C<sub>w</sub> N<sup>k+1</sup>, where C<sub>w</sub> is the integral of x<sup>k</sup> w(x). Solid
          curves are smooth cutoffs (the bump is exp(−4x²/(1 − x²)) inside x &lt; 1 and exactly zero outside); dashed
          ones have a corner at x = 1. N is capped lower for higher powers, because the constant is what remains after
          two numbers as large as 10<sup>11</sup> are subtracted, and double precision keeps sixteen digits.
        </DemoNote>
      </DemoControls>

      <PanelHeading step="In use" title="A force from the part that does not depend on the cutoff">
        Where physics does this honestly.
      </PanelHeading>
      <div className="space-y-3 px-4 pb-4 text-sm text-foreground/90">
        <p>
          Between two mirrors a distance a apart, a field in one dimension can only vibrate in whole numbers of
          half-waves, and the n-th mode carries a zero-point energy n × πħc/2a. The total is πħc/2a times 1 + 2 + 3 + …,
          which diverges. No real mirror reflects arbitrarily high frequencies, so nature supplies a cutoff, and nobody
          needs to know its shape.
        </p>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="px-3 py-2 font-medium">
                  Cutoff
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  ∑ n·w(n/N) at N = {grouped(maxCutoffScale(1))}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Part proportional to N²
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Left over
                </th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {SMOOTH.map((id) => (
                <tr key={id} className="border-b last:border-b-0">
                  <th scope="row" className="px-3 py-1.5 font-sans font-normal">
                    {id === 'exponential' ? (
                      <>
                        e<sup>−x</sup>
                      </>
                    ) : id === 'gaussian' ? (
                      <>
                        e<sup>−x²</sup>
                      </>
                    ) : (
                      'smooth bump'
                    )}
                  </th>
                  <td className="px-3 py-1.5">{moneyOrPending(table[1]?.[id].sum)}</td>
                  <td className="px-3 py-1.5">{moneyOrPending(table[1]?.[id].main)}</td>
                  <td className="px-3 py-1.5">{fixedOrPending(table[1]?.[id].constant)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          The cutoff scale N is proportional to a, so the part proportional to N² is an energy proportional to a: the
          energy empty space of that length has with or without mirrors. Moving a mirror takes it from one side and
          gives it to the other, and it cancels. What is left is −1/12 × πħc/2a = −πħc/24a, an energy that falls as the
          mirrors approach, so they attract. For conducting plates in three dimensions the same argument meets 1 + 8 +
          27 + … and ζ(−3) = 1/120, and gives Hendrik Casimir’s prediction of 1948: an energy of −π²ħc/720a³ per unit
          area (720 is 6 × 120). Steve Lamoreaux’s measurement of 1997, with a sphere and a plate, agreed with the
          theory to about five per cent.
          See also:{' '}
          <ModuleLink href="/quantum-field-theory/the-vacuum" className="text-module underline underline-offset-2">
            Quantum Field Theory, The Vacuum Is Not Empty
          </ModuleLink>
          , which carries out the subtraction with four cutoffs.
        </p>
      </div>
    </DemoFrame>
  );
}
