'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { hardyZ, meanZeroSpacing } from '@/lib/rh/zeta';
import {
  MAX_CORRECTION,
  eulerMaclaurinTerms,
  goodGramPointAbove,
  gramBlock,
  jumpHeight,
  riemannSiegelParts,
  riemannSiegelTerms,
  riemannSiegelZ,
  type GramRecord,
} from '@/lib/rh/riemann-siegel';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, PanelHeading, grouped, height, powerOfTen } from './shared';
import { ZeroTimeline } from './ZeroTimeline';

/**
 * The Riemann–Siegel formula taken apart: the √(t/2π) terms of its main sum,
 * the corrections that repair it, its cost against Euler–Maclaurin summation,
 * zeros a million and a billion units up the line, and the history of such
 * computations.
 */

const T_MIN = 20;
const T_MAX = 1e6;
const SLIDER_STEPS = 1000;
/** Above this height an Euler–Maclaurin value is too slow to recompute on every slider move. */
const EM_AFFORDABLE = 1e5;
const ZEROS_WANTED = 20;
const CURVE_SAMPLES = 420;

const EM_COLOUR = SERIES[0];
const RS_COLOUR = INK.computed;
const MAIN_COLOUR = SERIES[1];

const LEVELS = [
  { value: -1, label: 'Main sum only' },
  { value: 0, label: '+ C_0' },
  { value: 1, label: '+ C_1' },
  { value: 2, label: '+ C_2' },
  { value: 3, label: '+ C_3' },
  { value: 4, label: '+ C_4' },
];
const ROWS = [-1, 0, 1, 2, 3, 4];

const HEIGHTS = [6, 7, 8, 9].map((exponent) => ({ value: exponent, label: powerOfTen(exponent) }));
/** Accuracy of the zeros found at each height: the tolerances the tests hold against published zeros. */
const ACCURACY: Record<number, string> = { 6: '10⁻⁷', 7: '10⁻⁷', 8: '2 × 10⁻⁷', 9: '2 × 10⁻⁶' };

const toT = (u: number) => T_MIN * Math.pow(T_MAX / T_MIN, u / SLIDER_STEPS);
const toU = (t: number) => (SLIDER_STEPS * Math.log(t / T_MIN)) / Math.log(T_MAX / T_MIN);

interface Hunt {
  exponent: number;
  phase: 'zeros' | 'curve' | 'done';
  record: GramRecord;
  from: number;
  to: number;
  zeros: number[];
  gramPoints: GramRecord[];
  evaluations: number;
  ms: number;
  curve: [number, number][];
}

export function RiemannsSecretFormula() {
  const [t, setT] = useState(2000);
  const [level, setLevel] = useState(-1);
  const [timing, setTiming] = useState<{ rs: number; em: number | null } | null>(null);

  const [exponent, setExponent] = useState(6);
  const [hunting, setHunting] = useState(false);
  const [, setTick] = useState(0);
  const hunt = useRef<Hunt | null>(null);

  const parts = useMemo(() => riemannSiegelParts(t), [t]);
  const exact = useMemo(() => (t <= EM_AFFORDABLE ? hardyZ(t) : null), [t]);
  const emTerms = eulerMaclaurinTerms(t);

  // Time one value by each method, a moment after the slider stops.
  useEffect(() => {
    const id = setTimeout(() => {
      const time = (f: () => number, repeats: number) => {
        const t0 = performance.now();
        for (let i = 0; i < repeats; i++) f();
        return ((performance.now() - t0) * 1000) / repeats;
      };
      const rs = time(() => riemannSiegelZ(t), Math.max(2, Math.floor(40000 / (parts.N + 40))));
      const em = t <= EM_AFFORDABLE ? time(() => hardyZ(t), Math.max(1, Math.floor(40000 / emTerms))) : null;
      setTiming({ rs, em });
    }, 250);
    return () => clearTimeout(id);
  }, [t, parts.N, emTerms]);

  // --- The terms of the main sum ----------------------------------------------------------

  const termsRef = useCanvas(
    (ctx, width, heightPx) => {
      const { N, terms } = parts;
      const plot = makePlot(width, heightPx, [0.4, N + 0.6], [-2.15, 2.15], { left: 40, right: 12, top: 22, bottom: 36 });
      const ticks = niceTicks(1, Math.max(2, N), width < 420 ? 4 : 7).filter((v) => Number.isInteger(v) && v >= 1 && v <= N);
      drawAxes(ctx, plot, ticks.length ? ticks : [1], [-2, -1, 0, 1, 2], { xLabel: 'n', fmtX: (v) => grouped(v), fmtY: (v) => fixed(v, 0) });
      // The envelope ±2/√n.
      const upper: [number, number][] = [];
      const lower: [number, number][] = [];
      for (let i = 0; i <= 200; i++) {
        const n = 1 + ((N - 1) * i) / 200;
        upper.push([n, 2 / Math.sqrt(n)]);
        lower.push([n, -2 / Math.sqrt(n)]);
      }
      drawCurve(ctx, plot, upper, INK.open, 1.2, [4, 4]);
      drawCurve(ctx, plot, lower, INK.open, 1.2, [4, 4]);
      const y0 = plot.y(0);
      const barWidth = Math.max(1, Math.min(26, (plot.width / (N + 0.2)) * 0.72));
      for (let n = 1; n <= N; n++) {
        const y = plot.y(terms[n - 1]);
        ctx.fillStyle = RS_COLOUR;
        ctx.fillRect(plot.x(n) - barWidth / 2, Math.min(y, y0), barWidth, Math.max(1, Math.abs(y - y0)));
      }
      drawCurve(ctx, plot, [[0.4, 0], [N + 0.6, 0]], INK.axis, 1);
      label(ctx, `the ${grouped(N)} ${N === 1 ? 'term' : 'terms'} 2 n^(−1/2) cos(θ(t) − t ln n)`, plot.left + 4, 10, INK.dim);
      if (N > 3) label(ctx, '±2/√n', plot.x(N) - 4, plot.y(2 / Math.sqrt(N)) - 10, INK.open, 'right');
    },
    [parts],
  );

  // --- The jump, and its repair --------------------------------------------------------------

  const jump = useMemo(() => {
    const M = Math.max(2, Math.round(parts.a));
    const centre = jumpHeight(M);
    const half = 2.5 * meanZeroSpacing(centre);
    const samples = 480;
    const main: [number, number][] = [];
    const corrected: [number, number][] = [];
    let peak = 1.5;
    let last = 0;
    for (let i = 0; i <= samples; i++) {
      const tau = centre - half + (2 * half * i) / samples;
      const p = riemannSiegelParts(tau);
      // Break the amber curve where the number of terms changes, so the jump is drawn as a jump.
      if (i > 0 && p.N !== last) main.push([NaN, NaN]);
      last = p.N;
      main.push([tau, p.mainSum]);
      corrected.push([tau, p.values[level + 1]]);
      peak = Math.max(peak, Math.abs(p.mainSum), Math.abs(p.values[MAX_CORRECTION + 1]));
    }
    const eps = centre * 1e-13 + 1e-9;
    const before = riemannSiegelParts(centre - eps);
    const after = riemannSiegelParts(centre + eps);
    return {
      M,
      centre,
      half,
      main,
      corrected,
      peak,
      mainGap: Math.abs(after.mainSum - before.mainSum),
      gap: Math.abs(after.values[level + 1] - before.values[level + 1]),
    };
  }, [parts.a, level]);

  const jumpRef = useCanvas(
    (ctx, width, heightPx) => {
      const { centre, half, main, corrected, peak, M } = jump;
      const top = peak * 1.12;
      const plot = makePlot(width, heightPx, [centre - half, centre + half], [-top, top], { left: 40, right: 12, top: 22, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(centre - half, centre + half, width < 420 ? 3 : 5), niceTicks(-top, top, 4), {
        xLabel: 't',
        fmtX: (v) => grouped(v),
        fmtY: (v) => fixed(v, 0),
      });
      drawCurve(ctx, plot, [[centre - half, 0], [centre + half, 0]], INK.axis, 1);
      drawCurve(ctx, plot, [[centre, -top], [centre, top]], INK.open, 1.2, [4, 4]);
      drawCurve(ctx, plot, main, MAIN_COLOUR, 1.6);
      drawCurve(ctx, plot, corrected, RS_COLOUR, 2);
      if (t >= centre - half && t <= centre + half) disc(ctx, plot.x(t), plot.y(parts.values[level + 1]), 4.5, INK.text);
      label(ctx, `t = 2π·${M}²: term ${M} switches on`, plot.x(centre) + 6, plot.top + plot.height - 10, INK.dim);
      label(ctx, 'main sum alone, and with the corrections chosen', plot.left + 4, 10, INK.dim);
    },
    [jump, t, parts, level],
  );

  // --- The cost race ---------------------------------------------------------------------------

  const costRef = useCanvas(
    (ctx, width, heightPx) => {
      const plot = makePlot(width, heightPx, [1, 9], [0, 9.3], { left: 46, right: 12, top: 22, bottom: 36 });
      drawAxes(ctx, plot, [1, 3, 5, 7, 9], [0, 3, 6, 9], {
        xLabel: 'height t',
        fmtX: (v) => (v === 1 ? '10' : powerOfTen(v)),
        fmtY: (v) => (v === 0 ? '1' : powerOfTen(v)),
      });
      const em: [number, number][] = [];
      const rs: [number, number][] = [];
      for (let i = 0; i <= 160; i++) {
        const x = 1 + (8 * i) / 160;
        const tau = 10 ** x;
        em.push([x, Math.log10(eulerMaclaurinTerms(tau))]);
        rs.push([x, Math.log10(Math.max(1, riemannSiegelTerms(tau)))]);
      }
      drawCurve(ctx, plot, em, EM_COLOUR, 2);
      drawCurve(ctx, plot, rs, RS_COLOUR, 2);
      const x = Math.log10(t);
      drawCurve(ctx, plot, [[x, 0], [x, 9.3]], INK.text, 1, [2, 3]);
      disc(ctx, plot.x(x), plot.y(Math.log10(emTerms)), 4.5, EM_COLOUR);
      disc(ctx, plot.x(x), plot.y(Math.log10(Math.max(1, parts.N))), 4.5, RS_COLOUR);
      label(ctx, 'Euler–Maclaurin: about t terms', plot.x(5.2), plot.y(5.2) - 14, EM_COLOUR, 'right');
      label(ctx, 'Riemann–Siegel: √(t/2π) terms', plot.x(8.9), plot.y(4.05) + 16, RS_COLOUR, 'right');
      label(ctx, 'terms added for one value of Z(t)', plot.left + 4, 10, INK.dim);
    },
    [t, emTerms, parts.N],
  );

  // --- Zeros far up the line ----------------------------------------------------------------------

  const startHunt = () => {
    const T = 10 ** exponent;
    const t0 = performance.now();
    const record = goodGramPointAbove(T, riemannSiegelZ);
    hunt.current = {
      exponent,
      phase: 'zeros',
      record,
      from: record.g,
      to: record.g,
      zeros: [],
      gramPoints: [record],
      evaluations: 1,
      ms: performance.now() - t0,
      curve: [],
    };
    setHunting(true);
  };

  useChunkedLoop(
    (budgetMs) => {
      const state = hunt.current;
      if (!state || state.phase === 'done') return false;
      const t0 = performance.now();
      while (performance.now() - t0 < budgetMs) {
        if (state.phase === 'zeros') {
          const block = gramBlock(state.record.n, riemannSiegelZ, state.record);
          state.zeros.push(...block.zeros);
          state.gramPoints.push(...block.points.slice(1));
          state.evaluations += block.evaluations;
          state.record = block.points[block.length];
          state.to = state.record.g;
          if (state.zeros.length >= ZEROS_WANTED) {
            state.ms += performance.now() - t0;
            state.phase = 'curve';
            setTick((n) => n + 1);
            return;
          }
        } else if (state.phase === 'curve') {
          const i = state.curve.length;
          const tau = state.from + ((state.to - state.from) * i) / CURVE_SAMPLES;
          state.curve.push([tau, riemannSiegelZ(tau)]);
          if (i >= CURVE_SAMPLES) {
            state.phase = 'done';
            setTick((n) => n + 1);
            return false;
          }
        }
      }
      if (state.phase === 'zeros') state.ms += performance.now() - t0;
      setTick((n) => n + 1);
    },
    hunting,
    { budgetMs: 6, onDone: () => setHunting(false) },
  );

  const state = hunt.current;
  const zerosFound = state ? state.zeros : [];

  const highRef = useCanvas(
    (ctx, width, heightPx) => {
      const s = hunt.current;
      if (!s || s.to <= s.from) {
        label(ctx, 'Choose a height and press the button: Z(t) there is drawn here.', width / 2, heightPx / 2, INK.dim, 'center');
        return;
      }
      const base = 10 ** s.exponent;
      let peak = 2;
      for (const [, z] of s.curve) peak = Math.max(peak, Math.abs(z));
      for (const g of s.gramPoints) peak = Math.max(peak, Math.abs(g.z));
      const top = peak * 1.1;
      const plot = makePlot(width, heightPx, [s.from - base, s.to - base], [-top, top], { left: 40, right: 12, top: 22, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(s.from - base, s.to - base, width < 420 ? 4 : 7), niceTicks(-top, top, 4), {
        xLabel: `t − ${powerOfTen(s.exponent)}`,
        fmtX: (v) => String(v),
        fmtY: (v) => fixed(v, 0),
      });
      drawCurve(ctx, plot, [[s.from - base, 0], [s.to - base, 0]], INK.axis, 1);
      for (const g of s.gramPoints) {
        const x = g.g - base;
        drawCurve(ctx, plot, [[x, -top], [x, top]], g.good ? INK.lineSoft : INK.error, g.good ? 1 : 1.5);
        disc(ctx, plot.x(x), plot.y(g.z), 3, g.good ? INK.line : INK.error);
      }
      drawCurve(ctx, plot, s.curve.map(([tau, z]) => [tau - base, z] as [number, number]), RS_COLOUR, 1.8);
      for (const zero of s.zeros) disc(ctx, plot.x(zero - base), plot.y(0), 3.5, INK.zero);
      label(ctx, `Z(t) near t = ${powerOfTen(s.exponent)}, by Riemann–Siegel`, plot.left + 4, 10, INK.dim);
    },
    [state?.phase, state?.zeros.length, state?.curve.length, state?.exponent],
  );

  const huntT = state ? 10 ** state.exponent : 10 ** exponent;
  const meanGap =
    zerosFound.length > 1 ? (zerosFound[zerosFound.length - 1] - zerosFound[0]) / (zerosFound.length - 1) : NaN;
  const error = exact === null ? null : Math.abs(parts.values[level + 1] - exact);

  return (
    <DemoFrame>
      <PanelHeading step="1" title="One value, taken apart">
        Slide the height. The bars are every term the formula adds; then add Riemann’s corrections one at a time.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={termsRef}
          className="h-[240px] w-full"
          role="img"
          aria-label={`Bar chart of the ${parts.N} terms of the Riemann–Siegel main sum at t = ${fixed(t, 1)}`}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Height t (logarithmic, 20 to 1,000,000)"
          value={toU(t)}
          displayValue={`t = ${height(t, t < 1000 ? 2 : 1)}`}
          min={0}
          max={SLIDER_STEPS}
          step={1}
          onValueChange={(u) => setT(toT(u))}
        />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={LEVELS} value={level} onValueChange={setLevel} aria-label="Corrections included" />
          <ActionButton primary onClick={() => setLevel((l) => Math.min(MAX_CORRECTION, l + 1))} disabled={level >= MAX_CORRECTION}>
            Add the next correction
          </ActionButton>
          <ActionButton onClick={() => setLevel(-1)} disabled={level < 0}>
            Reset
          </ActionButton>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-medium">Formula so far</th>
                <th className="py-1 pr-3 font-medium">This piece</th>
                <th className="py-1 pr-3 font-medium">Value of Z(t)</th>
                <th className="py-1 font-medium">Distance from the Euler–Maclaurin value</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {ROWS.map((k) => {
                const row = k + 1;
                const on = k <= level;
                const value = parts.values[row];
                const piece = row === 0 ? parts.mainSum : parts.corrections[row - 1];
                return (
                  <tr key={k} className={`border-t ${on ? 'text-foreground' : 'text-muted-foreground/40'} ${k === level ? 'bg-primary/10' : ''}`}>
                    <td className="py-1 pr-3 font-sans">
                      {k < 0 ? (
                        <>
                          Main sum, {grouped(parts.N)} {parts.N === 1 ? 'term' : 'terms'}
                        </>
                      ) : (
                        <>
                          + C<sub>{k}</sub> a<sup>−{2 * k + 1}/2</sup>
                        </>
                      )}
                    </td>
                    <td className="py-1 pr-3">{on ? (Math.abs(piece) < 1e-3 ? sig(piece, 3) : fixed(piece, 8)) : '·'}</td>
                    <td className="py-1 pr-3">{on ? fixed(value, 12) : '·'}</td>
                    <td className="py-1">{on ? (exact === null ? '—' : sig(Math.abs(value - exact), 2)) : '·'}</td>
                  </tr>
                );
              })}
              <tr className="border-t" style={{ color: EM_COLOUR }}>
                <td className="py-1 pr-3 font-sans">Euler–Maclaurin, {grouped(emTerms)} terms</td>
                <td className="py-1 pr-3" />
                <td className="py-1 pr-3">{exact === null ? 'not computed above t = 100,000' : fixed(exact, 12)}</td>
                <td className="py-1" />
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(parts.N)} label="terms in the main sum, N = ⌊√(t/2π)⌋" tone="emerald" />
          <DemoStat value={grouped(emTerms)} label="terms Euler–Maclaurin needs" tone="blue" />
          <DemoStat value={error === null ? '—' : sig(error, 2)} label="error with the corrections chosen" tone="rose" />
          <DemoStat
            value={timing ? `${sig(timing.rs, 2)} µs` : '…'}
            label={timing && timing.em !== null ? `one value here; Euler–Maclaurin takes ${sig(timing.em, 2)} µs` : 'time for one value, measured here'}
            tone="emerald"
          />
        </div>
      </DemoControls>

      <PanelHeading step="2" title="The jump, and its repair">
        Each time t passes 2πN² the sum gains a term and leaps. The corrections know: they leap the other way.
      </PanelHeading>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={jumpRef}
          className="h-[250px] w-full"
          role="img"
          aria-label={`The Riemann–Siegel main sum near t = ${fixed(jump.centre, 1)}, where it jumps by ${fixed(jump.mainGap, 3)}, and the same with corrections, where the jump is ${sig(jump.gap, 2)}`}
        />
        <canvas
          ref={costRef}
          className="h-[250px] w-full"
          role="img"
          aria-label={`Number of terms for one value of Z against height, on logarithmic axes: Euler–Maclaurin grows like t, Riemann–Siegel like the square root of t. At t = ${fixed(t, 0)}: ${emTerms} against ${parts.N}.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setT(Math.min(T_MAX, jump.centre * (1 + 1e-12)))}>
            Move t to the jump at 2π·{jump.M}² = {height(jump.centre, 2)}
          </ActionButton>
        </div>
        <DemoCallout tone={level < 0 ? 'amber' : 'emerald'}>
          {level < 0
            ? `At t = ${height(jump.centre, 2)} the main sum gains term number ${jump.M} and jumps by ${fixed(jump.mainGap, 4)}, close to 2cos(π/8)/√${jump.M} = ${fixed((2 * Math.cos(Math.PI / 8)) / Math.sqrt(jump.M), 4)}. Z itself is smooth, so the main sum alone is wrong by about half of that on each side.`
            : `With the corrections up to C_${level} the jump at t = ${height(jump.centre, 2)} shrinks from ${fixed(jump.mainGap, 4)} to ${sig(jump.gap, 2)}. The remainder changes sign as N goes up by one, and C_0 runs from cos(π/8) at one end of its range to cos(π/8) at the other, so the two leaps cancel.`}
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="3" title="Zeros a million units up, and beyond">
        Find twenty consecutive zeros starting at a height where one Euler–Maclaurin value would cost a million terms
        or more.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={highRef}
          className="h-[240px] w-full"
          role="img"
          aria-label={
            state
              ? `Z of t just above ten to the ${state.exponent}, with ${zerosFound.length} zeros and the Gram points between them`
              : 'Empty plot: press the button to compute zeros'
          }
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Height T:</span>
          <OptionGroup options={HEIGHTS} value={exponent} onValueChange={setExponent} aria-label="Height at which to find zeros" />
          <ActionButton primary onClick={startHunt} disabled={hunting}>
            {hunting ? 'Computing…' : `Compute ${ZEROS_WANTED} zeros above ${powerOfTen(exponent)}`}
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={state ? `${zerosFound.length}` : '—'} label={`zeros found (blocks are finished whole, so a few more than ${ZEROS_WANTED})`} />
          <DemoStat value={state ? `${fixed(state.ms, 0)} ms` : '—'} label={state ? `for ${grouped(state.evaluations)} values of Z` : 'time taken'} tone="emerald" />
          <DemoStat value={grouped(riemannSiegelTerms(huntT))} label={`terms per value; Euler–Maclaurin would need ${sig(huntT, 1)}`} tone="emerald" />
          <DemoStat
            value={Number.isFinite(meanGap) ? fixed(meanGap, 4) : '—'}
            label={`mean gap between them; 2π/ln(T/2π) = ${fixed(meanZeroSpacing(huntT), 4)}`}
            tone="blue"
          />
        </div>
        {zerosFound.length > 0 && state && (
          <div className="max-h-32 overflow-y-auto rounded border p-2">
            <div className="grid grid-cols-1 gap-x-4 gap-y-0.5 font-mono text-[11px] tabular-nums text-muted-foreground sm:grid-cols-3">
              {zerosFound.map((zero) => (
                <span key={zero}>½ + {height(zero, 6)}i</span>
              ))}
            </div>
          </div>
        )}
        <DemoNote>
          The search starts at the first good Gram point above T and works through Gram blocks, as in the second demo,
          refining the grid if a block holds fewer zeros than its length. The zeros at T = {powerOfTen(exponent)} are
          right to within {ACCURACY[exponent]}. That figure is measured: the tests compare this code with published
          zeros (from the LMFDB) at each of the four heights. The limit is double precision in the phases t ln n, not
          the formula, whose own error with five corrections is below 0.02 t<sup>−11/4</sup>.
        </DemoNote>
      </DemoControls>

      <PanelHeading step="4" title="A hundred and sixty years of zeros">
        Every record computation from Riemann’s notes onward. The vertical axis is logarithmic.
      </PanelHeading>
      <ZeroTimeline />

      <DemoControls>
        <Legend>
          <Key colour={RS_COLOUR}>Riemann–Siegel: terms, values, cost</Key>
          <Key colour={MAIN_COLOUR}>the main sum alone</Key>
          <Key colour={EM_COLOUR}>Euler–Maclaurin, the method of the first demo</Key>
          <Key colour={INK.zero}>zeros</Key>
          <Key colour={INK.line}>good Gram points</Key>
        </Legend>
        <DemoNote>
          Here a = √(t/2π), N is its whole part, and the corrections are C<sub>k</sub>(p) a<sup>−k−1/2</sup> with p the
          fractional part of a. The Euler–Maclaurin value is itself good to about eleven decimal places, so distances
          below 10<sup>−11</sup> in the table are that method’s rounding, not the formula’s error. Nothing here is a
          rigorous computation: a proof needs every rounding and every dropped term bounded, as described in the
          drawer below.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
