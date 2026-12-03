'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fastZ } from '@/lib/rh/riemann-siegel';
import { zeroCountSmooth, zeta } from '@/lib/rh/zeta';
import {
  TURING_BOUNDS,
  TURING_BOUND_FROM,
  startVerification,
  stepVerification,
  traceArgument,
  type StripMethod,
  type Verification,
} from '@/lib/rh/zero-counting';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, PanelHeading, grouped } from './shared';

/**
 * Verify the Riemann hypothesis up to a height: count the sign changes of Z on
 * the line (count A), count all the zeros in the strip a second way (count B),
 * and compare. Count B three ways: the argument principle, Backlund's signs,
 * and Turing's method from Gram points near the top alone.
 */

const T_MIN = 50;
const T_MAX = 5000;
/** Width in t of the stretch of Z(t) shown behind the scan. */
const TRAIL = 30;
/** Frames the scan is spread over, so that it can be watched. */
const FRAMES = 220;
const TWO_PI = 2 * Math.PI;

const METHODS: { value: StripMethod; label: string }[] = [
  { value: 'argument', label: 'Argument principle' },
  { value: 'backlund', label: 'Backlund’s signs' },
  { value: 'turing', label: 'Turing’s method' },
];

const METHOD_NAMES: Record<StripMethod, string> = {
  argument: 'the argument principle',
  backlund: 'Backlund’s method',
  turing: 'Turing’s method',
};

export function VerifyTheHypothesis() {
  const [T, setT] = useState(1000);
  const [method, setMethod] = useState<StripMethod>('argument');
  const [dropOne, setDropOne] = useState(false);
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);
  const run = useRef<Verification | null>(null);
  const skip = useRef(false);

  const restart = () => {
    run.current = null;
    skip.current = false;
    setRunning(true);
    setTick((n) => n + 1);
  };

  useChunkedLoop(
    () => {
      if (!run.current) run.current = startVerification(T, { method, dropOne });
      const v = run.current;
      const perFrame = skip.current ? 1e9 : Math.max(3, Math.ceil((8 * zeroCountSmooth(T)) / FRAMES));
      const done = stepVerification(v, perFrame);
      setTick((n) => n + 1);
      if (done) return false;
    },
    running,
    { onDone: () => setRunning(false) },
  );

  const v = run.current;
  const report = v?.report ?? null;
  const reached = v ? v.reached : 1;
  const found = v ? v.crossings.length : 0;
  const done = !!report;

  /** ζ along the top edge, from 2 + iT to ½ + iT: the one stretch of the contour that needs computing. */
  const edge = useMemo(() => {
    if (!done) return null;
    return traceArgument(zeta, (u) => ({ re: 2 - 1.5 * u, im: T }), { initial: 64, maxStep: Math.PI / 24 });
    // T cannot change without `done` going false first.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, v]);

  // --- Count A: the scan ------------------------------------------------------------------------

  const scanRef = useCanvas(
    (ctx, w, h) => {
      const split = Math.round(h * 0.52);
      // Upper half: Z(t) on the stretch just behind the scan.
      const hi = Math.max(reached, TRAIL);
      const lo = hi - TRAIL;
      const curve: [number, number][] = [];
      let peak = 2;
      const upTo = Math.max(lo, Math.min(hi, reached));
      for (let i = 0; i <= 260; i++) {
        const t = lo + ((upTo - lo) * i) / 260;
        if (t < 1) continue;
        const z = fastZ(t);
        curve.push([t, z]);
        if (Math.abs(z) > peak) peak = Math.abs(z);
      }
      const top = peak * 1.15;
      const zPlot = makePlot(w, split, [lo, hi], [-top, top], { left: 46, right: 12, top: 22, bottom: 24 });
      drawAxes(ctx, zPlot, niceTicks(lo, hi, 5), niceTicks(-top, top, 3), { fmtX: (x) => grouped(x), fmtY: (y) => fixed(y, 0) });
      drawCurve(ctx, zPlot, [[lo, 0], [hi, 0]], INK.axis, 1.2);
      drawCurve(ctx, zPlot, curve, INK.computed, 1.8);
      if (v) {
        for (let i = v.crossings.length - 1; i >= 0 && v.crossings[i] >= lo; i--) {
          disc(ctx, zPlot.x(v.crossings[i]), zPlot.y(0), 3.5, INK.zero);
        }
        if (report && report.dropped !== null && report.dropped >= lo && report.dropped <= hi) {
          ctx.strokeStyle = INK.error;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(zPlot.x(report.dropped), zPlot.y(0), 7, 0, TWO_PI);
          ctx.stroke();
        }
      }
      label(ctx, 'Z(t) behind the scan: each crossing is a zero on the line', zPlot.left + 4, 10, INK.computed);

      // Lower half: the count so far against the smooth count, over the whole range.
      const total = zeroCountSmooth(T);
      const cPlot = makePlot(w, h - split, [0, T], [0, total * 1.08], { left: 46, right: 12, top: 12, bottom: 34 });
      ctx.save();
      ctx.translate(0, split);
      drawAxes(ctx, cPlot, niceTicks(0, T, 5), niceTicks(0, total * 1.08, 3), {
        xLabel: 'height t',
        fmtX: (x) => grouped(x),
        fmtY: (y) => grouped(y),
      });
      const smooth: [number, number][] = [];
      for (let i = 0; i <= 120; i++) {
        const t = Math.max(1, (T * i) / 120);
        smooth.push([t, zeroCountSmooth(t)]);
      }
      drawCurve(ctx, cPlot, smooth, INK.smooth, 4);
      if (v && v.crossings.length) {
        const stairs: [number, number][] = [[0, 0]];
        const every = Math.max(1, Math.floor(v.crossings.length / 400));
        for (let i = 0; i < v.crossings.length; i++) {
          if (every === 1) stairs.push([v.crossings[i], i]);
          if (i % every === 0 || i === v.crossings.length - 1) stairs.push([v.crossings[i], i + 1]);
        }
        stairs.push([reached, v.crossings.length]);
        drawCurve(ctx, cPlot, stairs, INK.computed, 1.8);
      }
      drawCurve(ctx, cPlot, [[reached, 0], [reached, total * 1.08]], INK.text, 1, [4, 3]);
      if (report && report.countB !== null) {
        disc(ctx, cPlot.x(T), cPlot.y(report.countB), 6, INK.zero);
        label(ctx, `count B = ${grouped(report.countB)}`, cPlot.x(T) - 10, cPlot.y(report.countB) + 14, INK.zero, 'right');
      }
      label(ctx, `count A so far: ${grouped(found)}`, cPlot.left + 6, cPlot.top + 10, INK.computed);
      ctx.restore();
    },
    [T, reached, found, report],
  );

  // --- Count B on the top edge ----------------------------------------------------------------------

  const edgeRef = useCanvas(
    (ctx, w, h) => {
      label(ctx, 'ζ(σ + iT) as σ runs from 2 to ½', 10, 12, INK.dim);
      if (!edge || !report) {
        label(ctx, 'waiting for the scan to finish', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      let extent = 1.6;
      for (const p of edge.w) extent = Math.max(extent, Math.abs(p.re), Math.abs(p.im));
      const scale = (Math.min(w, h - 20) / 2 - 16) / extent;
      const cx = w / 2;
      const cy = h / 2 + 8;
      const X = (re: number) => cx + scale * re;
      const Y = (im: number) => cy - scale * im;
      // The half-plane where Re ζ > 0: while the path stays in it, |arg ζ| < π/2.
      ctx.fillStyle = 'rgba(45, 212, 191, 0.07)';
      ctx.fillRect(cx, 22, w - cx, h - 22);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.moveTo(cx, 22);
      ctx.lineTo(cx, h);
      ctx.stroke();
      label(ctx, 'Re ζ > 0', w - 8, h - 12, INK.proved, 'right');
      label(ctx, 'Re ζ < 0', 8, h - 12, INK.dim);
      // Unit ticks.
      ctx.fillStyle = INK.dim;
      for (let k = -Math.floor(extent); k <= Math.floor(extent); k++) {
        if (k === 0) continue;
        ctx.fillRect(X(k) - 0.5, cy - 3, 1, 6);
        ctx.fillRect(cx - 3, Y(k) - 0.5, 6, 1);
      }
      label(ctx, '1', X(1), cy + 12, INK.dim, 'center');

      ctx.strokeStyle = INK.computed;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      edge.w.forEach((p, i) => (i === 0 ? ctx.moveTo(X(p.re), Y(p.im)) : ctx.lineTo(X(p.re), Y(p.im))));
      ctx.stroke();
      const first = edge.w[0];
      const last = edge.w[edge.w.length - 1];
      ctx.strokeStyle = INK.accentSoft;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(X(last.re), Y(last.im));
      ctx.stroke();
      for (const crossing of report.backlund.crossings) {
        const p = zeta({ re: crossing.sigma, im: T });
        disc(ctx, X(0), Y(p.im), 5, INK.prime);
      }
      disc(ctx, cx, cy, 4, INK.text);
      disc(ctx, X(first.re), Y(first.im), 4.5, INK.computed);
      label(ctx, 'σ = 2', X(first.re) + 8, Y(first.im) - 10, INK.computed);
      disc(ctx, X(last.re), Y(last.im), 5.5, INK.accent);
      label(ctx, 'σ = ½', X(last.re) + (last.re < 0 ? 8 : -8), Y(last.im) + (last.im < 0 ? 14 : -12), INK.accent, last.re < 0 ? 'left' : 'right');
      label(ctx, `arg = ${fixed(report.argument.s, 4)} π`, w - 8, 12, INK.accent, 'right');
    },
    [edge, report, T],
  );

  // --- Turing's method ----------------------------------------------------------------------------------

  const turingRef = useCanvas(
    (ctx, w, h) => {
      label(ctx, 'Z at Gram points near T, and what they allow', 10, 12, INK.dim);
      if (!report) {
        label(ctx, 'waiting for the scan to finish', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const turing = report.turing;
      const lineHeight = 74;
      const curve: [number, number][] = [];
      let peak = 2;
      for (let i = 0; i <= 240; i++) {
        const t = turing.t1 + ((turing.t2 - turing.t1) * i) / 240;
        const z = fastZ(t);
        curve.push([t, z]);
        if (Math.abs(z) > peak) peak = Math.abs(z);
      }
      const top = peak * 1.15;
      const plot = makePlot(w, h - lineHeight, [turing.t1, turing.t2], [-top, top], { left: 40, right: 12, top: 26, bottom: 24 });
      drawAxes(ctx, plot, niceTicks(turing.t1, turing.t2, 4), niceTicks(-top, top, 3), { fmtX: (x) => grouped(x), fmtY: (y) => fixed(y, 0) });
      for (const [from, to] of turing.changes) {
        ctx.fillStyle = INK.computedSoft;
        ctx.fillRect(plot.x(from), plot.top, plot.x(to) - plot.x(from), plot.height);
      }
      drawCurve(ctx, plot, [[turing.t1, 0], [turing.t2, 0]], INK.axis, 1.2);
      drawCurve(ctx, plot, curve, 'rgba(163, 230, 53, 0.45)', 1.4);
      drawCurve(ctx, plot, [[turing.T, -top], [turing.T, top]], INK.text, 1.2, [4, 3]);
      label(ctx, 'T', plot.x(turing.T) + 5, plot.top + 8, INK.text);
      for (const sample of turing.samples) {
        if (sample.fill) disc(ctx, plot.x(sample.t), plot.y(sample.z), 1.8, INK.computed);
        else if (sample.n === null) disc(ctx, plot.x(sample.t), plot.y(sample.z), 4, INK.text);
        else disc(ctx, plot.x(sample.t), plot.y(sample.z), 4, sample.h !== 0 ? INK.prime : INK.line);
      }

      // The number line: the whole numbers the bound leaves possible for N(T).
      const y = h - 34;
      const from = Math.floor(Math.min(turing.lower, report.countA)) - 1;
      const to = Math.ceil(Math.max(turing.upper, report.countA)) + 1;
      const X = (n: number) => 30 + ((n - from) / (to - from)) * (w - 60);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X(from), y);
      ctx.lineTo(X(to), y);
      ctx.stroke();
      const band = turing.withinTheorem ? INK.proved : INK.open;
      ctx.fillStyle = turing.withinTheorem ? INK.provedSoft : 'rgba(148, 163, 184, 0.2)';
      ctx.fillRect(X(turing.lower), y - 9, X(turing.upper) - X(turing.lower), 18);
      ctx.strokeStyle = band;
      ctx.lineWidth = 2;
      ctx.strokeRect(X(turing.lower), y - 9, X(turing.upper) - X(turing.lower), 18);
      for (let n = from; n <= to; n++) {
        const certified = n === turing.count;
        disc(ctx, X(n), y, certified ? 5.5 : 3, certified ? INK.zero : INK.dim);
        if (to - from <= 6 || certified || n === report.countA) {
          label(ctx, grouped(n), X(n), y + 20, certified ? INK.zero : INK.dim, 'center');
        }
      }
      const missed = report.countA !== turing.count;
      ctx.fillStyle = missed ? INK.error : INK.computed;
      ctx.beginPath();
      ctx.moveTo(X(report.countA), y - 12);
      ctx.lineTo(X(report.countA) - 6, y - 23);
      ctx.lineTo(X(report.countA) + 6, y - 23);
      ctx.closePath();
      ctx.fill();
      label(ctx, 'A', X(report.countA), y - 31, missed ? INK.error : INK.computed, 'center');
      label(ctx, 'N(T) must lie in the band', w - 10, y - 30, band, 'right');
    },
    [report],
  );

  // --- Words ---------------------------------------------------------------------------------------------

  const turing = report?.turing ?? null;
  const bound = TURING_BOUNDS.trudgian;
  const gramSamples = turing ? turing.samples.filter((s) => s.n !== null).length : 0;
  const fillSamples = turing ? turing.samples.filter((s) => s.fill).length : 0;
  const methodRows: { method: StripMethod; name: string; count: number | null; cost: string }[] = report
    ? [
        {
          method: 'argument',
          name: 'Count B by the argument principle',
          count: report.argument.count,
          cost: `${grouped(report.argument.evaluations)} values of ζ on the top edge`,
        },
        {
          method: 'backlund',
          name: 'Count B by Backlund’s signs',
          count: report.backlund.count,
          cost: `${grouped(report.backlund.evaluations)} values of ζ; Re ζ changes sign ${report.backlund.crossings.length === 1 ? 'once' : `${report.backlund.crossings.length} times`}`,
        },
        {
          method: 'turing',
          name: 'Count B by Turing’s method',
          count: report.turing.count,
          cost: `${grouped(report.turingEvaluations)} values of Z between t = ${fixed(report.turing.t1, 0)} and ${fixed(report.turing.t2, 0)}`,
        },
      ]
    : [];

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={scanRef}
          className="h-[340px] w-full"
          role="img"
          aria-label={`A scan of Hardy's function Z of t for sign changes, at height ${fixed(reached, 0)} of ${T}, with ${found} found so far, and the count plotted against the smooth count.`}
        />
      </div>

      <DemoControls>
        <LabeledSlider
          label="Verify up to height T"
          value={T}
          displayValue={`T = ${grouped(T)}`}
          min={T_MIN}
          max={T_MAX}
          step={10}
          onValueChange={(value) => {
            setT(value);
            restart();
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => (done ? restart() : setRunning((r) => !r))}>
            {done ? 'Run again' : running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              skip.current = true;
              setRunning(true);
            }}
            disabled={done}
          >
            Skip to the result
          </ActionButton>
          <span className="ml-1 text-xs text-muted-foreground">Count B by:</span>
          <OptionGroup
            options={METHODS}
            value={method}
            onValueChange={(value) => {
              setMethod(value);
              restart();
            }}
            aria-label="Method for count B"
          />
          <ToggleButton
            pressed={dropOne}
            onPressedChange={(on) => {
              setDropOne(on);
              restart();
            }}
            tone="rose"
          >
            Lose one sign change on purpose
          </ToggleButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(found)} label={`count A: sign changes of Z up to t = ${fixed(reached, 0)}`} tone="emerald" />
          <DemoStat value={report && report.countB !== null ? grouped(report.countB) : '…'} label={`count B: all zeros in the strip up to T, by ${METHOD_NAMES[method]}`} />
          <DemoStat value={report ? fixed(report.s, 4) : '…'} label={`S(T), with smooth count ${report ? fixed(report.smooth, 3) : '…'}`} tone="blue" />
          <DemoStat value={report ? `${fixed(report.elapsedMs, 1)} ms` : '…'} label={`of arithmetic; ${grouped(v ? v.zEvaluations : 0)} values of Z so far`} tone="emerald" />
        </div>

        {report &&
          (report.agree ? (
            <DemoCallout tone="emerald">
              <strong>A = B = {grouped(report.countA)}.</strong> The strip holds {grouped(report.countA)} zeros with
              imaginary part between 0 and {grouped(T)}, and {grouped(report.countA)} separate sign changes were found
              on the critical line. So, as far as this arithmetic goes, every one of them is on the line, and each is
              a simple zero: a double zero, or one off the line, would have left count A short.
            </DemoCallout>
          ) : report.countB === null ? (
            <DemoCallout tone="amber">Turing’s window did not settle on a single whole number at this height.</DemoCallout>
          ) : (
            <DemoCallout tone="rose">
              <strong>
                A = {grouped(report.countA)}, B = {grouped(report.countB)}.
              </strong>{' '}
              The record of sign changes is one short of the number of zeros in the strip
              {report.dropped !== null ? `, because the one near t = ${fixed(report.dropped, 2)} was struck out` : ''}.
              A real verification that reached this point would not announce a counterexample. It would search the
              line again on a finer grid, since two close zeros are easily stepped over, and only a mismatch that
              survived every refinement would have meant a zero off the line or a double zero. None ever did, and
              since November 2026 it is a theorem that there is no zero off the line to find.
            </DemoCallout>
          ))}

        <div className="max-h-28 overflow-y-auto rounded-md border bg-muted/40 p-2 font-mono text-[11px] leading-relaxed text-muted-foreground" aria-label="Log of the run" role="log">
          {(v ? v.log : ['Ready.']).map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </div>
      </DemoControls>

      <PanelHeading step="Count B" title="All the zeros in the strip, without finding any">
        Left: the one stretch of the contour that has to be computed. Its end point’s direction is π S(T); the amber
        dots are the sign changes of Re ζ that Backlund’s method reads. Right: Turing’s shortcut, from values of Z
        near T only.
      </PanelHeading>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={edgeRef}
          className="h-[280px] w-full"
          role="img"
          aria-label={report ? `The path of zeta along the top edge at height ${T}. It ends with argument ${fixed(report.argument.s, 3)} times pi, crossing the imaginary axis ${report.backlund.crossings.length} times.` : 'The path of zeta along the top edge, drawn when the scan finishes.'}
        />
        <canvas
          ref={turingRef}
          className="h-[280px] w-full"
          role="img"
          aria-label={turing ? `Hardy's function at Gram points between ${fixed(turing.t1, 0)} and ${fixed(turing.t2, 0)}. Turing's bound leaves N of T between ${fixed(turing.lower, 2)} and ${fixed(turing.upper, 2)}.` : 'Turing’s method, drawn when the scan finishes.'}
        />
      </div>

      <DemoControls>
        {report && turing && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-xs">
                <caption className="sr-only">Report of the verification up to height {T}</caption>
                <tbody className="[&_td]:border-t [&_td]:px-2 [&_td]:py-1.5 [&_td:nth-child(2)]:font-mono [&_td:nth-child(2)]:tabular-nums [&_td:nth-child(2)]:text-foreground">
                  <tr>
                    <td>Height T</td>
                    <td>{grouped(T)}</td>
                    <td className="text-muted-foreground">mean spacing of zeros there: {fixed(TWO_PI / Math.log(T / TWO_PI), 3)}</td>
                  </tr>
                  <tr>
                    <td>Count A: sign changes of Z on the line</td>
                    <td>{grouped(report.countA)}</td>
                    <td className="text-muted-foreground">
                      {grouped(report.zEvaluations)} values of Z, {report.resolution} per mean spacing
                      {report.scans > 1 ? `, after ${report.scans} scans` : ''}
                    </td>
                  </tr>
                  {methodRows.map((row) => (
                    <tr key={row.method} className={row.method === method ? 'bg-primary/10' : undefined}>
                      <td>
                        {row.name}
                        {row.method === method ? ' (the one compared)' : ''}
                      </td>
                      <td>{row.count === null ? 'undecided' : grouped(row.count)}</td>
                      <td className="text-muted-foreground">{row.cost}</td>
                    </tr>
                  ))}
                  <tr>
                    <td>Smooth count θ(T)/π + 1</td>
                    <td>{fixed(report.smooth, 4)}</td>
                    <td className="text-muted-foreground">so S(T) = {fixed(report.s, 4)}</td>
                  </tr>
                  <tr>
                    <td>Time spent on arithmetic</td>
                    <td>{fixed(report.elapsedMs, 1)} ms</td>
                    <td className="text-muted-foreground">the scan is slowed down on screen so that it can be watched</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <DemoCallout tone={report.countA === turing.count ? 'teal' : 'rose'}>
              <strong>Turing’s argument at this height.</strong> Between t = {fixed(turing.t1, 0)} and{' '}
              {fixed(turing.t2, 0)}, Z was computed at T and at {gramSamples} Gram points
              {turing.adjusted ? ` (${turing.adjusted} of them nudged sideways to a place where Z has the expected sign)` : ''}
              {fillSamples ? `, and, because Gram points alone left two candidates here, at ${fillSamples} points in between` : ''}
              , giving {turing.changes.length} sign changes. Suppose N(T) were one more than the true count. Then S
              would be too large by 1 all the way from T to {fixed(turing.t2, 0)}, adding {fixed(turing.t2 - turing.T, 0)}{' '}
              to its integral over that stretch. The theorem allows the integral no more than {bound.a} + {bound.b} ln{' '}
              {fixed(turing.t2, 0)} = {fixed(turing.boundAbove, 3)}. Working it through both above and below T leaves{' '}
              {fixed(turing.lower, 3)} ≤ N(T) ≤ {fixed(turing.upper, 3)}, and the only whole number in that range is{' '}
              {turing.count === null ? 'not determined' : grouped(turing.count)}.{' '}
              {report.countA === turing.count
                ? 'Count A lands on it.'
                : `Count A is ${grouped(report.countA)}, outside the band: the criterion has caught the missing zero without computing ζ anywhere off the line.`}
              {turing.withinTheorem
                ? ''
                : ` The bound is proved only for heights above 168π ≈ ${fixed(TURING_BOUND_FROM, 0)}; below that, as here, it is being used as a guide and the band is drawn in grey.`}
            </DemoCallout>
          </>
        )}

        <DemoCallout tone="amber">
          <strong>What this run is not.</strong> It is double-precision arithmetic with estimated, not proved, errors,
          so it is evidence and not a proof, even for the height you chose. A rigorous verification stores every
          number as an interval certain to contain it and uses proved bounds for every truncated formula. David Platt
          and Timothy Trudgian did exactly that up to height 3,000,175,332,800, the first 12,363,153,437,138 zeros
          (published 2021). And a verification to any height, theirs included, says nothing about the zeros above it:
          the proof of the hypothesis in November 2026 did not come from this kind of run.
        </DemoCallout>

        <Legend>
          <Key colour={INK.computed}>Z(t), count A, and the path of ζ: computed here</Key>
          <Key colour={INK.zero}>zero on the line; count B</Key>
          <Key colour={INK.smooth}>smooth count θ(t)/π + 1</Key>
          <Key colour={INK.line}>Gram point</Key>
          <Key colour={INK.prime}>adjusted Gram point; sign change of Re ζ on the edge</Key>
          <Key colour={INK.proved}>range allowed by the proved bound</Key>
        </Legend>
        <DemoNote>
          Count A scans Z(t) from t = 1 on a grid of 8 points per mean spacing of zeros (Euler–Maclaurin sums below
          t = 200, Riemann–Siegel above) and records each change of sign. Count B is N(T) = θ(T)/π + 1 + S(T): the
          argument principle follows arg ζ continuously from 2 + iT to ½ + iT; Backlund’s method only reads the signs
          of Re ζ and Im ζ on that edge; Turing’s method uses the bound |∫ S(t) dt| ≤ {bound.a} + {bound.b} ln t
          <sub>2</sub> over any stretch from t<sub>1</sub> to t<sub>2</sub> above 168π ({bound.source}, sharpening{' '}
          {TURING_BOUNDS.lehman.source}, who corrected {TURING_BOUNDS.turing.source}). The slider stops at T ={' '}
          {grouped(T_MAX)}, about 4,500 zeros and 36,000 values of Z: well under a second of arithmetic, spread over a
          few seconds on screen.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
