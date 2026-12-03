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
import {
  bareCoupling,
  bindingEnergy,
  cotPhaseShift,
  cotPhaseShiftRenormalised,
  deltaBetaFunction,
  phaseFromCot,
} from '@/lib/qft/renormalisation';
import { INK, SERIES, drawAxes, drawCurve, disc, label, makePlot, useCanvas } from '../shared/canvas';
import { fixed, niceTicks, sig, verticalMarker } from '../Vacuum/plot';
import { integerTicks, log10, powerOfTen } from './shared';

/**
 * Renormalisation in a problem small enough to solve exactly: a particle in
 * two dimensions with the potential −g δ²(x), H = p² − g δ²(x), momenta cut
 * off at Λ. With g fixed every answer depends on Λ. With g chosen at each Λ
 * to hold the bound-state energy fixed, every other answer forgets Λ.
 */

type Mode = 'fixed' | 'tuned';

const CUTOFF_EXPONENTS = [1, 2, 3, 4, 6];
const CUTOFF_COLOURS = [SERIES[0], SERIES[1], SERIES[2], SERIES[5], SERIES[4]];
const LOG_E_MIN = -2;
const LOG_E_MAX = 1.5;
const LOG_CUT_MIN = 1;
const LOG_CUT_MAX = 6;
const G_MAX = 7;
const MARGIN = { left: 54, right: 14, top: 26, bottom: 40 };

const ENERGIES: number[] = [];
for (let x = LOG_E_MIN; x <= LOG_E_MAX + 1e-9; x += 0.035) ENERGIES.push(x);

const CUTOFFS: number[] = [];
for (let x = LOG_CUT_MIN; x <= LOG_CUT_MAX + 1e-9; x += 0.1) CUTOFFS.push(x);

const PI_TICKS = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI];
const PI_LABELS = ['0', 'π/4', 'π/2', '3π/4', 'π'];

export function TuningTheBareCoupling() {
  const [mode, setMode] = useState<Mode>('fixed');
  const [g, setG] = useState(2);
  const [logEb, setLogEb] = useState(0);
  const [logCutoff, setLogCutoff] = useState(2);
  const [logProbe, setLogProbe] = useState(0.5);

  const tuned = mode === 'tuned';
  const Eb = 10 ** logEb;
  const cutoff = 10 ** logCutoff;
  const probe = 10 ** logProbe;

  /** The coupling in force at a given cutoff, in the current mode. */
  const couplingAt = (cut: number, m: Mode = mode) => (m === 'tuned' ? bareCoupling(Eb, cut) : g);
  const phaseAt = (cut: number, energy: number, m: Mode = mode) =>
    phaseFromCot(cotPhaseShift(couplingAt(cut, m), cut, energy));

  const gHere = couplingAt(cutoff);
  const bindingHere = tuned ? Eb : bindingEnergy(g, cutoff);
  const phaseHere = phaseAt(cutoff, probe);
  const phaseExact = phaseFromCot(cotPhaseShiftRenormalised(Eb, probe));

  /** Largest gap between the phase-shift curves at cutoffs Λ and 10Λ over the plotted energies. */
  const gaps = useMemo(() => {
    const gap = (m: Mode) =>
      CUTOFFS.map((x) => {
        let worst = 0;
        for (const e of ENERGIES) {
          const E = 10 ** e;
          const coupling = (cut: number) => (m === 'tuned' ? bareCoupling(Eb, cut) : g);
          const a = phaseFromCot(cotPhaseShift(coupling(10 ** x), 10 ** x, E));
          const b = phaseFromCot(cotPhaseShift(coupling(10 ** (x + 1)), 10 ** (x + 1), E));
          worst = Math.max(worst, Math.abs(a - b));
        }
        return [x, log10(worst)] as [number, number];
      });
    return { fixed: gap('fixed'), tuned: gap('tuned') };
  }, [g, Eb]);
  const gapHere = (m: Mode) => {
    const series = gaps[m];
    const i = Math.max(0, Math.min(series.length - 1, Math.round((logCutoff - LOG_CUT_MIN) / 0.1)));
    return 10 ** series[i][1];
  };

  // What runs: the bound-state energy at fixed g, or the coupling at fixed energy.
  const runRef = useCanvas(
    (ctx, width, height) => {
      if (tuned) {
        const pts = CUTOFFS.map((x) => [x, bareCoupling(Eb, 10 ** x)] as [number, number]);
        const top = Math.max(1, pts[0][1] * 1.15);
        const plot = makePlot(width, height, [LOG_CUT_MIN, LOG_CUT_MAX], [0, top], MARGIN);
        drawAxes(ctx, plot, integerTicks(LOG_CUT_MIN, LOG_CUT_MAX), niceTicks(0, top, 4), {
          xLabel: 'cutoff Λ',
          yLabel: 'bare coupling g(Λ)',
          fmtX: powerOfTen,
        });
        drawCurve(ctx, plot, pts, INK.vertex, 2.25);
        verticalMarker(ctx, plot, logCutoff, INK.uv);
        disc(ctx, plot.x(logCutoff), plot.y(gHere), 4.5, INK.uv);
        label(ctx, 'the coupling that keeps E_b fixed', plot.left + 2, plot.top - 13, INK.vertex);
        label(ctx, `g = ${fixed(gHere, 3)}`, plot.x(logCutoff) + 8, plot.y(gHere) - 10, INK.text);
        label(ctx, 'falls like 2π / ln(Λ/√E_b)', plot.left + plot.width - 6, plot.top + 12, INK.dim, 'right');
      } else {
        const pts = CUTOFFS.map((x) => [x, log10(bindingEnergy(g, 10 ** x))] as [number, number]);
        const lo = Math.floor(pts[0][1]);
        const hi = Math.ceil(pts[pts.length - 1][1]);
        const plot = makePlot(width, height, [LOG_CUT_MIN, LOG_CUT_MAX], [lo, hi], MARGIN);
        drawAxes(ctx, plot, integerTicks(LOG_CUT_MIN, LOG_CUT_MAX), integerTicks(lo, hi, 2), {
          xLabel: 'cutoff Λ',
          yLabel: 'bound-state energy E_b, log scale',
          fmtX: powerOfTen,
          fmtY: powerOfTen,
        });
        drawCurve(ctx, plot, pts, INK.vertex, 2.25);
        verticalMarker(ctx, plot, logCutoff, INK.uv);
        disc(ctx, plot.x(logCutoff), plot.y(log10(bindingHere)), 4.5, INK.uv);
        label(ctx, `binding energy at fixed g = ${g.toFixed(1)}`, plot.left + 2, plot.top - 13, INK.vertex);
        label(ctx, 'slope 2: E_b ∝ Λ^2', plot.left + plot.width - 6, plot.top + plot.height - 12, INK.dim, 'right');
      }
    },
    [tuned, g, Eb, logCutoff, gHere, bindingHere],
  );

  const phaseRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [LOG_E_MIN, LOG_E_MAX], [-0.08, Math.PI + 0.08], MARGIN);
      drawAxes(ctx, plot, [-2, -1, 0, 1], PI_TICKS, {
        xLabel: 'scattering energy E',
        yLabel: 'phase shift δ(E)',
        fmtX: powerOfTen,
        fmtY: (v) => PI_LABELS[PI_TICKS.indexOf(v)] ?? '',
      });
      if (tuned) {
        drawCurve(
          ctx,
          plot,
          ENERGIES.map((e) => [e, phaseFromCot(cotPhaseShiftRenormalised(Eb, 10 ** e))] as [number, number]),
          INK.exactSoft,
          7,
        );
        verticalMarker(ctx, plot, logEb, INK.exact, [2, 4]);
      }
      CUTOFF_EXPONENTS.forEach((exp, i) => {
        drawCurve(ctx, plot, ENERGIES.map((e) => [e, phaseAt(10 ** exp, 10 ** e)] as [number, number]), CUTOFF_COLOURS[i], 1.5);
      });
      drawCurve(ctx, plot, ENERGIES.map((e) => [e, phaseAt(cutoff, 10 ** e)] as [number, number]), INK.uv, 2, [6, 3]);
      verticalMarker(ctx, plot, logProbe, INK.accent);
      disc(ctx, plot.x(logProbe), plot.y(phaseHere), 4.5, INK.uv);
      // Legend.
      let x = plot.left + 4;
      ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      label(ctx, 'Λ =', x, plot.top - 13, INK.dim);
      x += 26;
      CUTOFF_EXPONENTS.forEach((exp, i) => {
        const text = exp === 1 ? '10' : `10^${exp}`;
        label(ctx, text, x, plot.top - 13, CUTOFF_COLOURS[i]);
        x += exp === 1 ? 24 : 30;
      });
      label(ctx, 'dashed: slider', x + 4, plot.top - 13, INK.uv);
      if (tuned) label(ctx, 'band: cot δ = ln(E/E_b)/π', plot.left + plot.width - 6, plot.top + 12, INK.exact, 'right');
    },
    [tuned, g, Eb, logEb, cutoff, logProbe, phaseHere],
  );

  const gapRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [LOG_CUT_MIN, LOG_CUT_MAX], [-13, 1], MARGIN);
      drawAxes(ctx, plot, integerTicks(LOG_CUT_MIN, LOG_CUT_MAX), [-12, -9, -6, -3, 0], {
        xLabel: 'cutoff Λ',
        yLabel: 'largest change in δ from Λ to 10Λ',
        fmtX: powerOfTen,
        fmtY: powerOfTen,
      });
      // Reference slope −2 through the tuned curve's first point.
      const first = gaps.tuned[0];
      drawCurve(
        ctx,
        plot,
        [LOG_CUT_MIN, LOG_CUT_MAX].map((x) => [x, first[1] - 2 * (x - LOG_CUT_MIN) - 0.6] as [number, number]),
        INK.dim,
        1.25,
        [2, 4],
      );
      drawCurve(ctx, plot, gaps.fixed, INK.vertex, tuned ? 1.5 : 2.5);
      drawCurve(ctx, plot, gaps.tuned, INK.exact, tuned ? 2.5 : 1.5);
      verticalMarker(ctx, plot, logCutoff, INK.uv);
      label(ctx, 'g fixed', plot.left + 2, plot.top - 13, INK.vertex);
      label(ctx, 'E_b fixed', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'dotted: slope −2', plot.left + 8, plot.top + plot.height - 12, INK.dim);
    },
    [gaps, tuned, logCutoff],
  );

  const betaRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, G_MAX], [-7, 0.6], MARGIN);
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5, 6, 7], [-6, -4, -2, 0], {
        xLabel: 'coupling g',
        yLabel: 'β(g) = Λ dg/dΛ',
        fmtY: (v) => String(v).replace('-', '−'),
      });
      const gs: number[] = [];
      for (let x = 0.02; x <= G_MAX; x += 0.05) gs.push(x);
      drawCurve(ctx, plot, gs.map((x) => [x, -(x * x) / (2 * Math.PI)] as [number, number]), INK.dim, 1.25, [5, 4]);
      drawCurve(ctx, plot, gs.map((x) => [x, deltaBetaFunction(x)] as [number, number]), INK.exact, 2);
      if (tuned) {
        // The slope of g(Λ), measured by finite differences at each plotted cutoff.
        CUTOFF_EXPONENTS.forEach((exp, i) => {
          const h = 1e-4;
          const cut = 10 ** exp;
          const slope = (bareCoupling(Eb, cut * Math.exp(h)) - bareCoupling(Eb, cut * Math.exp(-h))) / (2 * h);
          disc(ctx, plot.x(bareCoupling(Eb, cut)), plot.y(slope), 4, CUTOFF_COLOURS[i]);
        });
      }
      const px = plot.x(Math.min(G_MAX, gHere));
      const py = plot.y(deltaBetaFunction(gHere));
      ctx.strokeStyle = INK.uv;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, 2 * Math.PI);
      ctx.stroke();
      // Arrow: as Λ grows the coupling moves left.
      const ay = plot.y(0) - 12;
      ctx.strokeStyle = INK.uv;
      ctx.fillStyle = INK.uv;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plot.x(3.4), ay);
      ctx.lineTo(plot.x(0.6), ay);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(plot.x(0.45), ay);
      ctx.lineTo(plot.x(0.75), ay - 4);
      ctx.lineTo(plot.x(0.75), ay + 4);
      ctx.closePath();
      ctx.fill();
      label(ctx, 'Λ growing', plot.x(3.5), ay, INK.uv);
      label(ctx, 'exact beta function', plot.left + 2, plot.top - 13, INK.exact);
      label(ctx, 'dashed: −g^2/(2π)', plot.left + plot.width - 4, plot.top - 13, INK.dim, 'right');
      if (!tuned) label(ctx, 'g is held fixed: it is not allowed to run', plot.left + 8, plot.top + plot.height - 12, INK.vertex);
    },
    [tuned, Eb, gHere],
  );

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={runRef}
          className="h-[280px] w-full"
          role="img"
          aria-label={
            tuned
              ? `The bare coupling that keeps the bound-state energy at ${sig(Eb, 3)}, against the cutoff: it falls logarithmically, and is ${fixed(gHere, 3)} at cutoff ${sig(cutoff, 3)}.`
              : `The bound-state energy at fixed coupling ${g.toFixed(1)} against the cutoff on logarithmic axes: a straight line of slope two, reaching ${sig(bindingHere, 3)} at cutoff ${sig(cutoff, 3)}.`
          }
        />
        <canvas
          ref={phaseRef}
          className="h-[280px] w-full"
          role="img"
          aria-label={
            tuned
              ? 'Scattering phase shift against energy for five cutoffs with the bound-state energy held fixed: the curves lie on top of one another and on the closed form.'
              : 'Scattering phase shift against energy for five cutoffs at fixed coupling: the curves fan out and never settle.'
          }
        />
        <canvas
          ref={gapRef}
          className="h-[250px] w-full"
          role="img"
          aria-label="How much the phase-shift curve changes when the cutoff is multiplied by ten, against the cutoff: with the coupling fixed it barely falls, with the bound-state energy fixed it falls as one over the cutoff squared."
        />
        <canvas
          ref={betaRef}
          className="h-[250px] w-full"
          role="img"
          aria-label={`The beta function of the coupling, negative everywhere: the coupling weakens as the cutoff rises. At g = ${fixed(gHere, 3)} it is ${fixed(deltaBetaFunction(gHere), 3)}.`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">What is held fixed as the cutoff changes</span>
          <OptionGroup
            aria-label="What is held fixed as the cutoff changes"
            options={[
              { value: 'fixed' as Mode, label: 'The coupling g', tone: 'rose' as const },
              { value: 'tuned' as Mode, label: 'The bound-state energy', tone: 'emerald' as const },
            ]}
            value={mode}
            onValueChange={setMode}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {tuned ? (
            <LabeledSlider
              label="Measured bound-state energy E_b"
              value={logEb}
              displayValue={`E_b = ${sig(Eb, 3)}`}
              min={-1}
              max={1}
              step={0.02}
              onValueChange={setLogEb}
              tone="emerald"
            />
          ) : (
            <LabeledSlider
              label="Coupling g in the Hamiltonian"
              value={g}
              displayValue={`g = ${g.toFixed(1)}`}
              min={1}
              max={6}
              step={0.1}
              onValueChange={setG}
              tone="rose"
            />
          )}
          <LabeledSlider
            label="Cutoff Λ (dashed curve)"
            value={logCutoff}
            displayValue={`Λ = ${sig(cutoff, 3)}`}
            min={LOG_CUT_MIN}
            max={LOG_CUT_MAX}
            step={0.05}
            onValueChange={setLogCutoff}
            tone="fuchsia"
          />
          <LabeledSlider
            label="Energy E at which to read the phase shift"
            value={logProbe}
            displayValue={`E = ${sig(probe, 3)}`}
            min={LOG_E_MIN}
            max={LOG_E_MAX}
            step={0.05}
            onValueChange={setLogProbe}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(gHere, 4)} label={tuned ? 'bare coupling g(Λ) needed at this cutoff' : 'coupling g, the same at every cutoff'} tone="rose" />
          <DemoStat
            value={sig(bindingHere, 4)}
            label={tuned ? 'bound-state energy: the input' : 'bound-state energy at this cutoff'}
            tone={tuned ? 'emerald' : undefined}
            alarming={!tuned}
          />
          <DemoStat
            value={`${fixed(phaseHere, 5)} rad`}
            label={`phase shift at E = ${sig(probe, 3)} with this cutoff`}
            tone="fuchsia"
          />
          {tuned ? (
            <DemoStat value={`${fixed(phaseExact, 5)} rad`} label="closed form with no cutoff in it" tone="emerald" />
          ) : (
            <DemoStat value={`${fixed(gapHere('fixed'), 3)} rad`} label="largest change in δ if Λ is multiplied by 10" alarming />
          )}
        </div>

        {tuned ? (
          <DemoCallout tone="emerald">
            One measured number goes in, E<sub>b</sub> = {sig(Eb, 3)}, and g stops being a constant: at Λ ={' '}
            {sig(cutoff, 3)} it has to be {fixed(gHere, 4)}. In exchange the phase shift at every energy stops caring
            about the cutoff. Multiplying Λ by ten now moves the curve by at most {sig(gapHere('tuned'), 2)} rad, and
            the limit is cot δ = ln(E/E<sub>b</sub>)/π, with no Λ and no g in it. The Hamiltonian had no energy scale
            (g is a pure number); the answers have one. That is dimensional transmutation, and it is how QCD, whose
            coupling is also a pure number, comes to have a scale of roughly 200–300 MeV.
          </DemoCallout>
        ) : (
          <DemoCallout tone="rose">
            With g = {g.toFixed(1)} written into the Hamiltonian, the bound-state energy is {sig(bindingHere, 3)} at Λ
            = {sig(cutoff, 3)} and a hundred times that at ten times the cutoff: E<sub>b</sub> = Λ<sup>2</sup>/(e
            <sup>4π/g</sup> − 1). The phase-shift curves fan out, one per cutoff, and creep towards π for ever. There
            is no limit to take. Now choose to hold the bound-state energy fixed instead.
          </DemoCallout>
        )}

        <DemoNote>
          Units ħ = 1 and particle mass ½, so that E = k<sup>2</sup> and H = p<sup>2</sup> − g δ<sup>2</sup>(x); in
          two dimensions g is then a pure number, and energies and Λ<sup>2</sup> share one arbitrary unit. Nothing
          here is sampled: every curve is the exact solution of the cut-off problem, in the only partial wave the
          potential touches. Rose is the coupling, fuchsia the cutoff chosen by the slider, emerald what has a
          cutoff-free form; the five coloured curves and dots are the cutoffs Λ = 10 to 10<sup>6</sup>. The dots on the
          beta-function plot are slopes of g(Λ) taken by finite differences.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
