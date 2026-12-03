'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { ISING_TC, correlation, correlationLength, createLattice, powerLaw, wolffStep, yangMagnetisation } from '@/lib/thermo/ising';
import { CRITICAL_AMPLITUDE, exactCorrelation, lengthFromLines, lineCorrelation, torusCorrelation } from '@/lib/thermo/criticality';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { errorDot, useVisible } from '../Gas/shared';
import { SMALL, useDrag } from '../SecondLaw/shared';
import { clipped } from '../Boltzmann/shared';
import { UNITS, plusMinus } from '../Ising/shared';
import { decades, logAxes } from './shared';
import { ModelRun, useModelRuns } from './runs';

/** How alike two spins are, against the distance between them, and the length over which they forget. */

const L = 128;
const R_MAX = 48;
const SHOWN = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 19, 24, 30, 38, 48];
const T_LO = 2;
const T_HI = 3.4;
const LENGTH_TS = [2.34, 2.38, 2.44, 2.53, 2.68, 2.9, 3.3];
const TARGET = 2500;
const LENGTH_TARGET = 1200;
const MARGIN = { left: 56, right: 12, top: 14, bottom: 38 };
const XI_X: [number, number] = [-1.45, 0.15];
const XI_Y: [number, number] = [-0.1, 1.75];

function spins(T: number, seed: number, read: 'pairs' | 'lines'): ModelRun {
  const lat = createLattice(L, seed, T < ISING_TC ? 'up' : 'random');
  return new ModelRun({
    N: L * L,
    step: () => wolffStep(lat, T),
    read: () => (read === 'pairs' ? correlation(lat, R_MAX) : lineCorrelation(lat)),
    width: read === 'pairs' ? R_MAX + 1 : L / 2 + 1,
  });
}

/** The same fit to the exact lengths. */
const NEAR_TS = LENGTH_TS.filter((t) => t < 2.6);
const NU_HERE = -powerLaw(NEAR_TS.map((t) => t - ISING_TC), NEAR_TS.map((t) => ({ value: correlationLength(t), error: 0.01 * correlationLength(t) }))).exponent.value;

const makeLengths = (seed: number) => LENGTH_TS.map((T, i) => spins(T, seed + 31 * i, 'lines'));
const toLength = (g: Float64Array) => [lengthFromLines(g, L)];

export function CorrelationPanel() {
  const [T, setT] = useState(ISING_TC);
  const [axes, setAxes] = useState<'log' | 'semi'>('log');
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const critical = Math.abs(T - ISING_TC) < 5e-4;
  const here = useModelRuns((seed) => [spins(T, seed, 'pairs')], String(T), running && visible, TARGET, undefined, 7);
  const lengths = useModelRuns(makeLengths, 'lengths', running && visible && (here.done || here.samples > 150), LENGTH_TARGET, toLength, 5);
  const exact = useMemo(() => exactCorrelation(T, R_MAX), [T]);
  const G = here.results[0];

  const floor = T < ISING_TC + 0.03 ? -1 : -3;
  const ref = useCanvas(
    (ctx, w, h) => {
      const xOf = (r: number) => (axes === 'log' ? Math.log10(r) : r);
      const plot = makePlot(w, h, axes === 'log' ? [-0.08, 1.75] : [0, 50], [floor, 0.08], MARGIN);
      const yTicks = decades(floor, 0);
      if (axes === 'log') logAxes(ctx, plot, [0, 1], yTicks, 'distance between the two spins, r', 'how alike, ⟨s_0 s_r⟩');
      else drawAxes(ctx, plot, [0, 10, 20, 30, 40, 50], yTicks, { xLabel: 'distance between the two spins, r', yLabel: 'how alike, ⟨s_0 s_r⟩', fmtY: (v) => (v === 0 ? '1' : `10^{−${-v}}`) });
      const y = (v: number) => (v > 1e-6 ? Math.log10(v) : NaN);
      const line = (f: (r: number) => number): [number, number][] => Array.from({ length: 95 }, (_, i) => 1 + i / 2).map((r) => [xOf(r), y(f(r))]);
      drawCurve(ctx, plot, line((r) => CRITICAL_AMPLITUDE * r ** -0.25), INK.other, 1.5, [2, 4]);
      if (critical) drawCurve(ctx, plot, line((r) => torusCorrelation(r, L)), INK.work, 1.75);
      drawCurve(ctx, plot, Array.from({ length: R_MAX }, (_, i): [number, number] => [xOf(i + 1), y(exact[i + 1])]), INK.exact, 2, [6, 4]);
      const m2 = yangMagnetisation(T) ** 2;
      if (m2 > 0) {
        drawCurve(ctx, plot, [[plot.xInv(plot.left), y(m2)], [plot.xInv(plot.left + plot.width), y(m2)]], INK.muted, 1.25, [2, 3]);
        label(ctx, 'm²: they agree at any distance', plot.left + plot.width - 8, plot.y(y(m2)) + 12, INK.dim, 'right', SMALL);
      }
      if (G) {
        clipped(ctx, plot, () => {
          for (const r of SHOWN) {
            const g = G[r];
            if (!(g.value > 1e-3)) continue;
            errorDot(ctx, plot, xOf(r), y(g.value), g.error > 0 ? Math.min(1, g.error / g.value / Math.LN10) : NaN);
          }
        });
      }
      if (!G) label(ctx, 'settling', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
    },
    [here.tick, T, axes, G, critical],
  );

  const xiRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, XI_X, XI_Y, MARGIN);
      const xt = [0.05, 0.1, 0.2, 0.5, 1];
      const yt = [1, 2, 5, 10, 20, 50];
      drawAxes(ctx, plot, xt.map(Math.log10), yt.map(Math.log10), { xLabel: 'T − T_c, J/k (drag)', yLabel: 'correlation length ξ', fmtX: (v) => sig(10 ** v, 2), fmtY: (v) => sig(10 ** v, 2) });
      drawCurve(ctx, plot, Array.from({ length: 120 }, (_, i): [number, number] => {
        const x = XI_X[0] + ((XI_X[1] - XI_X[0]) * i) / 119;
        return [x, Math.log10(correlationLength(ISING_TC + 10 ** x))];
      }), INK.exact, 2, [6, 4]);
      // The limit next to T_c: 1/ξ = 4 (1/T_c − 1/T), about 4 (T − T_c)/T_c².
      const c = Math.log10((ISING_TC * ISING_TC) / 4);
      drawCurve(ctx, plot, [[XI_X[0], c - XI_X[0]], [XI_X[1], c - XI_X[1]]], INK.other, 1.5, [2, 4]);
      lengths.results.forEach((r, i) => {
        const v = r?.[0];
        if (v && v.value > 0) errorDot(ctx, plot, Math.log10(LENGTH_TS[i] - ISING_TC), Math.log10(v.value), v.error > 0 ? Math.min(1, v.error / v.value / Math.LN10) : NaN);
      });
      if (T > ISING_TC + 0.036) disc(ctx, plot.x(Math.log10(T - ISING_TC)), plot.y(Math.log10(correlationLength(T))), 5, INK.accent);
    },
    [lengths.tick, T],
  );
  const drag = useDrag((px) => {
    const el = xiRef.current;
    if (!el) return;
    const x = makePlot(el.clientWidth, el.clientHeight, XI_X, XI_Y, MARGIN).xInv(px);
    setT(clamp(Number((ISING_TC + 10 ** x).toFixed(3)), T_LO, T_HI));
  });

  // Distances that are many spacings but well short of half the lattice.
  const fitR = [2, 3, 4, 5, 6, 8];
  const naive = G && fitR.every((r) => G[r].error > 0) ? powerLaw(fitR, fitR.map((r) => G[r])).exponent : null;
  const corrected = naive && critical ? powerLaw(fitR, fitR.map((r) => ({ value: (G?.[r].value ?? 0) / (torusCorrelation(r, L) / (CRITICAL_AMPLITUDE * r ** -0.25)), error: G?.[r].error ?? 0 }))).exponent : null;
  const nu =
    lengths.results.slice(0, NEAR_TS.length).every((r) => r && r[0].error > 0)
      ? powerLaw(
          NEAR_TS.map((t) => t - ISING_TC),
          lengths.results.slice(0, NEAR_TS.length).map((r) => r?.[0] ?? { value: NaN, error: NaN }),
        ).exponent
      : null;
  const xi = correlationLength(T);

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[340px] w-full" role="img" aria-label="Correlation of two spins against their distance, measured and exact." />
        <canvas ref={xiRef} className="h-[300px] w-full cursor-ew-resize touch-pan-y md:h-[340px]" role="img" aria-label="Correlation length against distance above the critical temperature. Drag to set the temperature." {...drag} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setT(2.15)} primary={T === 2.15}>
            Below (2.15)
          </ActionButton>
          <ActionButton onClick={() => setT(ISING_TC)} primary={T === ISING_TC}>
            <span>
              At T<sub>c</sub>
            </span>
          </ActionButton>
          <ActionButton onClick={() => setT(2.4)} primary={T === 2.4}>
            Above (2.40)
          </ActionButton>
          <OptionGroup
            options={[
              { value: 'log', label: 'Both axes by factors' },
              { value: 'semi', label: 'Distance in equal steps' },
            ]}
            value={axes}
            onValueChange={setAxes}
            aria-label="Scale of the distance axis"
          />
          <ActionButton onClick={() => setRunning((v) => !v)}>{running ? 'Pause' : 'Go on measuring'}</ActionButton>
        </div>
        <LabeledSlider label="Temperature, J/k (critical: 2.269)" value={T} displayValue={fixed(T, 3)} min={T_LO} max={T_HI} step={0.01} onValueChange={setT} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={naive ? plusMinus(-naive.value, naive.error) : '—'} label={`power of 1/r fitted between r = 2 and 8${critical ? '' : ' (a fair fit only at the critical temperature)'}`} />
          <DemoStat value={critical ? (corrected ? plusMinus(-corrected.value, corrected.error) : '—') : 'at T_c only'} label="the same with the joined edges allowed for. Exact: 1/4" tone="teal" />
          <DemoStat value={Number.isFinite(xi) ? `${sig(xi, 3)} spins` : T < ISING_TC ? '—' : 'infinite'} label={T < ISING_TC ? 'correlation length (exact formula used above the critical temperature only)' : 'correlation length ξ here, exact'} tone="teal" />
          <DemoStat value={nu ? plusMinus(-nu.value, nu.error) : '—'} label={`ν: power of 1/(T − T_c) fitted to the four lengths nearest to T_c. The exact lengths at those temperatures give ${fixed(NU_HERE, 2)}; in the limit, 1`} />
        </div>
        <DemoCallout>
          {critical
            ? 'On axes marked by factors the points lie on a straight line: twice as far apart, always the same factor less alike, whatever the distance. There is no length in such a law. Spins at any distance still know of one another.'
            : T > ISING_TC
              ? 'Choose equal steps of distance and the points fall on a straight line instead: every few spins further on, the same factor is lost again. The length that takes, ξ, is the size of the patches. It grows without limit as the temperature comes down to critical.'
              : 'Below the critical temperature the curve levels off at m²: two spins agree however far apart they are, because the whole lattice leans one way.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>measured</Key>
          <Key colour={INK.exact} dashed>
            exact, endless lattice
          </Key>
          {critical && <Key colour={INK.work}>the same on {L} × {L} with its edges joined</Key>}
          <Key colour={INK.other} dashed>
            <span>
              pure powers: r<sup>−1/4</sup> and 1/(T − T<sub>c</sub>)
            </span>
          </Key>
        </Legend>
        <DemoNote>
          {UNITS} {L} × {L} spins with opposite edges joined, {here.samples.toLocaleString('en-US')} samples at this temperature and {lengths.samples.toLocaleString('en-US')} at each of the others (up to {TARGET.toLocaleString('en-US')} and{' '}
          {LENGTH_TARGET.toLocaleString('en-US')}), by Wolff’s clusters, with one standard error. Readings at neighbouring distances come from the same configurations and scatter together, so errors of fitted powers are too small. Lengths are read from whole rows and columns of spins, whose averages fall off as a plain exponential.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
