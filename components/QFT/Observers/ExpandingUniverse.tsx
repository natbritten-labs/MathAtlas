'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import {
  createdDensity,
  expansionQuanta,
  expansionQuantaExact,
  modeFrequencies,
  scaleFactorSquared,
  type Expansion,
} from '@/lib/qft/bogoliubov';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, niceTicks, sig } from '../Vacuum/plot';
import { Legend, PanelHeading } from './shared';

/**
 * Every mode k of a massive field in a universe whose scale factor grows from
 * one constant to another. The spectrum of created particles from integrating
 * each mode equation, against Bernard and Duncan's closed form.
 */

const K_MAX = 4;
const POINTS = 33;
const KS = Array.from({ length: POINTS }, (_, i) => -K_MAX + (2 * K_MAX * i) / (POINTS - 1));
/** Spectra smaller than this are drawn as zero: the integration cannot resolve them. */
const RESOLUTION = 1e-9;

export function ExpandingUniverse() {
  const [growth, setGrowth] = useState(3);
  const [rho, setRho] = useState(3);
  const [mass, setMass] = useState(1);
  const [selected, setSelected] = useState(1);

  const universe: Expansion = useMemo(() => ({ aIn: 1, aOut: growth, rho, mass }), [growth, rho, mass]);

  const run = useRef<{ universe: Expansion; values: number[] }>({ universe, values: [] });
  const [count, setCount] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    run.current = { universe, values: [] };
    setCount(0);
    setRunning(true);
  }, [universe]);
  useChunkedLoop(
    (budgetMs) => {
      const started = performance.now();
      const state = run.current;
      while (state.values.length < POINTS && performance.now() - started < budgetMs) {
        state.values.push(expansionQuanta(state.universe, KS[state.values.length]));
      }
      setCount(state.values.length);
      return state.values.length < POINTS;
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const peak = expansionQuantaExact(universe, 0);
  const density = useMemo(() => createdDensity(universe), [universe]);
  const empty = peak < RESOLUTION;
  const yMax = empty ? 0.1 : peak * 1.18;

  const worst = useMemo(() => {
    let w = 0;
    const values = run.current.values;
    for (let i = 0; i < Math.min(count, values.length); i++) {
      w = Math.max(w, Math.abs(values[i] - expansionQuantaExact(run.current.universe, KS[i])));
    }
    return w;
  }, [count]);

  const selectedExact = expansionQuantaExact(universe, selected);
  const selectedNumeric = useMemo(() => expansionQuanta(universe, selected), [universe, selected]);
  const { omegaIn, omegaOut } = modeFrequencies(universe, selected);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-K_MAX, K_MAX], [0, yMax], { left: 56, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [-4, -2, 0, 2, 4], niceTicks(0, yMax, 4), {
        xLabel: 'momentum k of the mode',
        fmtX: (v) => fixed(v, 0),
        fmtY: (v) => sig(v, 2),
      });
      const exact: [number, number][] = [];
      for (let i = 0; i <= 240; i++) {
        const k = -K_MAX + (2 * K_MAX * i) / 240;
        exact.push([k, expansionQuantaExact(universe, k)]);
      }
      drawCurve(ctx, plot, exact, INK.exact, 2);
      const values = run.current.values;
      for (let i = 0; i < Math.min(count, values.length); i++) {
        disc(ctx, plot.x(KS[i]), plot.y(Math.max(0, values[i])), 2.8, INK.sampled);
      }
      // The selected mode and its partner of opposite momentum.
      for (const k of [selected, -selected]) {
        const px = plot.x(k);
        const py = plot.y(Math.min(yMax, expansionQuantaExact(universe, k)));
        ctx.strokeStyle = INK.particle;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, plot.y(0));
        ctx.lineTo(px, py);
        ctx.stroke();
        disc(ctx, px, py, 4.5, INK.particle);
      }
      if (selected > 0.6) {
        label(ctx, '+k', plot.x(selected), plot.y(0) - 10, INK.particle, 'center');
        label(ctx, '−k', plot.x(-selected), plot.y(0) - 10, INK.particle, 'center');
      }
      label(ctx, 'particles created per mode |β_k|²', plot.left + 6, plot.top + 9, INK.dim);

      // Inset: the scale factor a(η).
      const w = Math.min(120, plot.width * 0.34);
      const h = 58;
      const x0 = plot.left + plot.width - w - 6;
      const y0 = plot.top + 6;
      ctx.fillStyle = INK.background;
      ctx.fillRect(x0, y0, w, h);
      ctx.strokeStyle = INK.grid;
      ctx.strokeRect(x0, y0, w, h);
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const eta = -4 + (8 * i) / 60;
        const a = Math.sqrt(scaleFactorSquared(universe, eta));
        const px = x0 + (w * i) / 60;
        const py = y0 + h - 6 - ((h - 22) * (a - 0.8)) / 4.4;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = INK.gauge;
      ctx.lineWidth = 1.75;
      ctx.stroke();
      label(ctx, 'scale factor a(η)', x0 + 5, y0 + 9, INK.gauge);
    },
    [universe, count, yMax, selected],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const [px] = pointerPos(e);
    const plotWidth = Math.max(1, canvas.clientWidth - 56 - 14);
    const k = -K_MAX + ((px - 56) / plotWidth) * 2 * K_MAX;
    setSelected(Math.min(K_MAX, Math.max(0, Math.round(Math.abs(k) * 10) / 10)));
  };

  return (
    <>
      <PanelHeading step="2" title="An expanding universe">
        Now every mode of a massive field at once, in a universe whose scale factor grows smoothly from 1 to a larger
        value. Stretching space lowers nothing and adds nothing, but it changes each mode’s frequency. Set the mass to
        zero and see what happens.
      </PanelHeading>
      <canvas
        ref={ref}
        className="block h-[300px] w-full cursor-crosshair"
        role="img"
        aria-label="Number of particles created in each mode against its momentum, with the scale factor inset"
        onPointerDown={pick}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse') pick(e);
        }}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <LabeledSlider
            label="Final scale factor (starts at 1)"
            value={growth}
            min={1}
            max={5}
            step={0.1}
            displayValue={`${fixed(growth, 1)}×`}
            onValueChange={setGrowth}
          />
          <LabeledSlider
            label="Rate of expansion ρ"
            value={rho}
            min={0.2}
            max={5}
            step={0.1}
            displayValue={fixed(rho, 1)}
            onValueChange={setRho}
          />
          <LabeledSlider
            label="Mass of the field m"
            value={mass}
            min={0}
            max={3}
            step={0.05}
            displayValue={fixed(mass, 2)}
            onValueChange={setMass}
          />
          <LabeledSlider
            label="Mode shown, |k|"
            value={selected}
            min={0}
            max={K_MAX}
            step={0.1}
            displayValue={fixed(selected, 1)}
            onValueChange={setSelected}
            tone="amber"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={empty && selectedNumeric < RESOLUTION ? '0' : sig(selectedNumeric, 3)}
            label={`integrated |β_k|² at k = ±${fixed(selected, 1)}`}
          />
          <DemoStat
            value={selectedExact < RESOLUTION ? '0' : sig(selectedExact, 3)}
            label="exact formula at the same k"
            tone="emerald"
          />
          <DemoStat value={density < RESOLUTION ? '0' : sig(density, 3)} label="particles per unit comoving length, all modes" tone="emerald" />
          <DemoStat
            value={running ? `${count} of ${POINTS}` : worst < 1e-12 ? '< 10⁻¹²' : sig(worst, 1)}
            label={running ? 'modes integrated' : 'largest gap between points and curve'}
          />
        </div>
        <DemoCallout tone={mass === 0 ? 'emerald' : 'amber'}>
          {mass === 0 ? (
            <>
              <strong>No mass, no particles.</strong> With m = 0 the frequency of every mode is just |k|, whatever the
              scale factor does, so nothing mixes and the spectrum is exactly zero. A massless field in this model
              cannot tell an expanding universe from a static one: its equation is conformally invariant.
            </>
          ) : growth === 1 ? (
            <>
              <strong>No expansion, no particles.</strong> The scale factor is constant, every frequency is constant,
              and the vacuum stays the vacuum.
            </>
          ) : (
            <>
              <strong>Pairs from the expansion.</strong> The mode with k = ±{fixed(selected, 1)} has its frequency
              raised from {fixed(omegaIn, 2)} to {fixed(omegaOut, 2)}. Particles appear in pairs of opposite momentum,
              +k with −k, so the spectrum is symmetric and the total momentum stays zero. Modes with wavelength short
              compared with the time the expansion takes follow it adiabatically and stay almost empty; a faster
              expansion reaches higher k.
            </>
          )}
        </DemoCallout>
        <Legend
          items={[
            { colour: INK.sampled, label: 'each mode equation integrated numerically' },
            { colour: INK.exact, label: 'Bernard–Duncan closed form' },
            { colour: INK.particle, label: 'a pair of modes, +k and −k' },
            { colour: INK.gauge, label: 'scale factor' },
          ]}
        />
        <DemoNote>
          One space dimension, conformal time η, units ħ = c = 1. The scale factor obeys a²(η) = A + B tanh(ρη), running
          from 1 to its final value, and mode k has ω² = k² + m²a²(η). Each lime point integrates one mode from η =
          −12/ρ to +12/ρ; there is no statistical error, and anything below 10⁻⁹ is shown as zero. This is a toy: the
          real universe has three space dimensions and no static beginning or end, which is exactly what makes “the
          number of particles” hard to define there.
        </DemoNote>
      </DemoControls>
    </>
  );
}
