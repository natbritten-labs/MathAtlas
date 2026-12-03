'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { fitNoise, johnsonReading, johnsonSquare } from '@/lib/thermo/brownian';
import { K_B } from '@/lib/thermo/constants';
import { makeRng } from '@/lib/mechanics/numerics';
import { line, useVisible } from '../Gas/shared';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { useRedraw } from '../SecondLaw/shared';
import { logDot, powerTick } from './shared';

/** The voltage that jiggles across any warm resistor, and Boltzmann's constant read off from it. */

interface Setup {
  logR: number;
  logBand: number;
  T: number;
  amp: number; // amplifier noise, nV/√Hz
}
const DEFAULT: Setup = { logR: 6, logBand: 4, T: 300, amp: 0 };
const AMPS = [
  { value: 0, label: 'perfect' },
  { value: 10, label: 'good, 10 nV/√Hz' },
  { value: 100, label: 'poor, 100 nV/√Hz' },
];
const DURATION = 0.2; // s
const TRACE = 260;
const X_RANGE: [number, number] = [4.5, 9.8]; // log of R × T

interface Reading {
  rt: number;
  /** ⟨V²⟩/4Δf, W. */
  value: number;
  error: number;
}

export function NoisePanel() {
  const [setup, setSetup] = useState(DEFAULT);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const rng = useRef(makeRng(12));
  const trace = useRef<Float64Array | null>(null);
  trace.current ??= new Float64Array(TRACE).map(() => rng.current.gaussian());

  const R = 10 ** setup.logR;
  const band = 10 ** setup.logBand;
  const ampSquare = (setup.amp * 1e-9) ** 2 * band;
  const thermal = johnsonSquare(R, setup.T, band);
  const rms = Math.sqrt(thermal + ampSquare);

  const advance = (count: number) => {
    const v = trace.current;
    if (!v) return;
    v.copyWithin(0, count);
    for (let i = TRACE - count; i < TRACE; i++) v[i] = rng.current.gaussian();
    redraw();
  };
  const owed = useRef(0);
  useAnimationLoop((dt) => {
    owed.current += dt * 90;
    const count = Math.min(TRACE, Math.floor(owed.current));
    owed.current -= count;
    if (count > 0) advance(count);
  }, running && visible);

  const read = (logR: number): Reading => {
    const r = 10 ** logR;
    const { square, error } = johnsonReading({ R: r, T: setup.T, band, duration: DURATION, amplifier: ampSquare }, rng.current);
    return { rt: r * setup.T, value: square / (4 * band), error: error / (4 * band) };
  };
  const add = (more: Reading[]) => setReadings((old) => [...old, ...more].slice(-80));
  const sweep = () => add([3, 3.7, 4.3, 5, 5.7, 6.3, 7].map(read));
  // One sweep to begin with, so that there is a line to look at.
  const begun = useRef(false);
  useEffect(() => {
    if (begun.current || !visible) return;
    begun.current = true;
    sweep();
  });
  const change = (part: Partial<Setup>) => setSetup({ ...setup, ...part });

  const fit = fitNoise(readings.map((r) => ({ x: r.rt, y: r.value, error: r.error })));
  const enough = new Set(readings.map((r) => r.rt)).size >= 2;

  const traceRef = useCanvas(
    (ctx, w, h) => {
      const full = 3.4 * rms;
      const plot = makePlot(w, h, [0, TRACE / (2 * band)], [-full, full], { left: 64, right: 14, top: 14, bottom: 38 });
      const unit = full > 2e-3 ? [1e-3, 'mV'] : full > 2e-6 ? [1e-6, 'µV'] : [1e-9, 'nV'];
      const [size, name] = unit as [number, string];
      const span = TRACE / (2 * band);
      const [tSize, tName] = (span > 0.5 ? [1, 's'] : span > 5e-4 ? [1e-3, 'ms'] : [1e-6, 'µs']) as [number, string];
      const tick1 = rms * 2;
      drawAxes(ctx, plot, [0, span / 4, span / 2, (3 * span) / 4, span], [-tick1, 0, tick1], {
        xLabel: `time, ${tName}`,
        yLabel: `voltage, ${name}`,
        fmtX: (t) => sig(t / tSize, 2),
        fmtY: (v) => sig(v / size, 2),
      });
      ctx.fillStyle = 'rgba(45, 212, 191, 0.12)';
      ctx.fillRect(plot.left, plot.y(rms), plot.width, plot.y(-rms) - plot.y(rms));
      if (trace.current) drawCurve(ctx, plot, Array.from(trace.current, (g, i) => [(i / TRACE) * span, g * rms]), INK.work, 1.3);
      label(ctx, 'band: ± one r.m.s.', plot.left + plot.width - 8, plot.y(rms) - 10, INK.exact, 'right');
    },
    [tick, setup],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const y0 = Math.log10(K_B) + X_RANGE[0] - 0.6;
      const y1 = Math.log10(K_B) + X_RANGE[1] + 0.6;
      const plot = makePlot(w, h, X_RANGE, [y0, y1], { left: 58, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [5, 6, 7, 8, 9], [-18, -16, -14], { xLabel: 'resistance × temperature, Ω·K', yLabel: '⟨V²⟩/4Δf, V²/Hz', fmtX: powerTick, fmtY: powerTick });
      const along = Array.from({ length: 70 }, (_, i) => X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * i) / 69);
      drawCurve(ctx, plot, along.map((e) => [e, Math.log10(K_B) + e]), INK.exact, 1.5, [6, 4]);
      if (Number.isFinite(fit.slope) && fit.slope > 0) {
        drawCurve(ctx, plot, along.map((e) => [e, Math.log10(Math.max(1e-30, fit.intercept + fit.slope * 10 ** e))]), INK.accent, 2);
      }
      for (const r of readings) logDot(ctx, plot, clamp(Math.log10(r.rt), ...X_RANGE), r.value, r.error);
      const x = plot.x(Math.log10(R * setup.T));
      line(ctx, x, plot.top, x, plot.top + plot.height, INK.accentSoft, 2);
      if (readings.length === 0) label(ctx, 'take some readings', plot.left + plot.width / 2, plot.top + 22, INK.dim, 'center');
    },
    [readings, setup],
  );

  const volts = (v: number) => (v >= 1e-3 ? `${sig(v * 1e3, 3)} mV` : v >= 1e-6 ? `${sig(v * 1e6, 3)} µV` : `${sig(v * 1e9, 3)} nV`);
  const hertz = band >= 999 ? `${sig(band / 1000, 2)} kHz` : `${sig(band, 2)} Hz`;

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={traceRef} className="h-[210px] w-full" role="img" aria-label={`Noise voltage against time, root mean square ${volts(rms)}.`} />
        <canvas ref={chartRef} className="h-[260px] w-full" role="img" aria-label="Mean square voltage per unit of bandwidth against resistance times temperature." />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(10)} onReset={() => setReadings([])} resetLabel="Clear the readings">
          <ActionButton primary onClick={() => add([read(setup.logR)])}>
            Take a reading
          </ActionButton>
          <ActionButton onClick={sweep}>Try seven resistors</ActionButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Resistance" value={setup.logR} displayValue={R >= 999_000 ? `${sig(R / 1e6, 2)} MΩ` : `${sig(R / 1e3, 2)} kΩ`} min={3} max={7} step={0.1} onValueChange={(logR) => change({ logR })} />
          <LabeledSlider label="Band of frequencies, Δf" value={setup.logBand} displayValue={hertz} min={2} max={6} step={0.1} onValueChange={(logBand) => change({ logBand })} />
          <LabeledSlider label="Temperature of the resistor" value={setup.T} displayValue={`${setup.T} K`} min={50} max={500} step={10} onValueChange={(T) => change({ T })} tone="rose" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Amplifier</span>
          <OptionGroup
            options={AMPS}
            value={setup.amp}
            onValueChange={(amp) => {
              setReadings([]);
              change({ amp });
            }}
            aria-label="Noise of the amplifier"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={volts(Math.sqrt(thermal))} label="r.m.s. noise of the resistor, √(4kTRΔf)" tone="teal" />
          <DemoStat value={volts(rms)} label="with the amplifier’s own" tone="amber" />
          <DemoStat
            value={enough && Number.isFinite(fit.slope) ? `(${fixed(fit.slope * 1e23, 2)} ± ${fixed(fit.error * 1e23, 2)}) × 10⁻²³` : 'needs two resistors'}
            label={`slope of the line: k, J/K, from ${readings.length} readings of ${DURATION} s`}
            tone="rose"
          />
          <DemoStat value="1.38 × 10⁻²³ J/K" label="Boltzmann’s constant (exact since 2019: 1.380649 × 10⁻²³)" tone="teal" />
        </div>
        <DemoCallout>
          {setup.amp > 0
            ? 'An amplifier adds a noise of its own, which is the same whatever resistor is plugged in: the readings level off at small resistance. The fitted slope is untouched by it, which is why one varies the resistor.'
            : 'The electrons in the resistor are jostled like the grain, and push a little charge to and fro. What the resistor is made of makes no difference; only its resistance does, the very number that says how much it drags on a current.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.work}>voltage across the resistor</Key>
          <Key colour={INK.measured}>readings</Key>
          <Key colour={INK.accent}>line fitted to them</Key>
          <Key colour={INK.exact} dashed>
            kTR
          </Key>
        </Legend>
        <DemoNote>
          SI units. Within a band Δf the voltage is taken to be white Gaussian noise of mean square 4kTRΔf with the true k, sampled 2Δf times a second; the trace is a slow-motion view of it, and a reading averages
          V² over {DURATION} s, so a narrow band gives few samples and a wide error. The formula holds while hf is far below kT, which at room temperature means up to some thousand gigahertz.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
