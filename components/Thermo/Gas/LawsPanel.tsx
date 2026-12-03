'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { advancePressureRun, createPressureRun, hardDiscPressure, idealPressure, type PressureRun } from '@/lib/thermo/kinetic';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { drawBox, drawDiscs, errorDot, fitFrame } from './shared';

/** Boyle's law, Gay-Lussac's and Avogadro's, each measured point by point by running the gas. */

type Law = 'boyle' | 'temperature' | 'number';

interface Setting {
  n: number;
  width: number;
  temperature: number;
}

interface Point extends Setting {
  p: number;
  error: number;
}

const BASE: Setting = { n: 100, width: 1, temperature: 1 };

const LAWS: Record<Law, { button: string; xLabel: string; values: number[]; max: number; set: (x: number) => Setting; x: (s: Setting) => number }> = {
  boyle: {
    button: 'Squeeze the box',
    xLabel: '1 ÷ width',
    values: [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2],
    max: 2.15,
    set: (x) => ({ ...BASE, width: 1 / x }),
    x: (s) => 1 / s.width,
  },
  temperature: {
    button: 'Heat the gas',
    xLabel: 'temperature, kT',
    values: [0.25, 0.5, 1, 1.5, 2, 2.5],
    max: 2.7,
    set: (x) => ({ ...BASE, temperature: x }),
    x: (s) => s.temperature,
  },
  number: {
    button: 'Add more discs',
    xLabel: 'number of discs, N',
    values: [20, 50, 80, 110, 140, 170, 200],
    max: 215,
    set: (x) => ({ ...BASE, n: x }),
    x: (s) => s.n,
  },
};
const ORDER: Law[] = ['boyle', 'temperature', 'number'];
const NONE: Record<Law, Point[]> = { boyle: [], temperature: [], number: [] };

type Size = 'fine' | 'fat';
const SIZES: { value: Size; label: string }[] = [
  { value: 'fine', label: 'Fine discs (radius 0.004)' },
  { value: 'fat', label: 'Fat discs (radius 0.02)' },
];
const RADIUS: Record<Size, number> = { fine: 0.004, fat: 0.02 };

const predicted = (s: Setting, radius: number) => hardDiscPressure(s.n, s.temperature, s.width, 1, radius);
const perfect = (s: Setting) => idealPressure(s.n, s.temperature, s.width, 1);

function LawChart({ law, points, radius, size }: { law: Law; points: Point[]; radius: number; size: Size }) {
  const spec = LAWS[law];
  const ref = useCanvas(
    (ctx, w, h) => {
      const lo = law === 'number' ? 2 : 0.02;
      const top = 1.08 * Math.max(predicted(spec.set(spec.max), radius), perfect(spec.set(spec.max)));
      const plot = makePlot(w, h, [0, spec.max], [0, top], { left: 54, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(0, spec.max, 4), niceTicks(0, top, 4), { xLabel: spec.xLabel, yLabel: 'pressure', fmtX: (v) => sig(v, 3), fmtY: (v) => sig(v, 3) });
      const curve = (f: (s: Setting) => number): [number, number][] =>
        Array.from({ length: 80 }, (_, i) => {
          const x = lo + ((spec.max - lo) * i) / 79;
          return [x, f(spec.set(x))];
        });
      if (size === 'fat') drawCurve(ctx, plot, curve((s) => predicted(s, radius)), INK.exact, 1.5, [2, 3]);
      drawCurve(ctx, plot, curve(perfect), INK.exact, 2, [7, 4]);
      for (const point of points) errorDot(ctx, plot, spec.x(point), point.p, point.error, INK.pressure);
      if (points.length === 0) label(ctx, 'no measurements yet', plot.left + plot.width - 8, plot.top + plot.height - 14, INK.dim, 'right');
    },
    [law, points, radius, size],
  );
  return (
    <canvas
      ref={ref}
      className="h-[220px] w-full"
      role="img"
      aria-label={`Pressure against ${spec.xLabel}: ${points.length} measured points and a straight predicted line.`}
    />
  );
}

export function LawsPanel() {
  const [size, setSize] = useState<Size>('fine');
  const [points, setPoints] = useState(NONE);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const queue = useRef<{ law: Law; setting: Setting }[]>([]);
  const run = useRef<PressureRun | null>(null);
  const seed = useRef(100);
  const radius = RADIUS[size];

  const start = (laws: Law[]) => {
    queue.current = laws.flatMap((law) => LAWS[law].values.map((x) => ({ law, setting: LAWS[law].set(x) })));
    run.current = null;
    setBusy(true);
  };
  const stop = () => {
    queue.current = [];
    run.current = null;
    setBusy(false);
  };

  useChunkedLoop(
    (budgetMs) => {
      const deadline = performance.now() + budgetMs;
      while (performance.now() < deadline) {
        const job = queue.current[0];
        if (!job) return false;
        run.current ??= createPressureRun({ ...job.setting, radius, seed: seed.current++ });
        if (!advancePressureRun(run.current)) continue;
        const { mean, error } = run.current.gauge.all;
        const point: Point = { ...job.setting, p: mean, error };
        setPoints((all) => ({ ...all, [job.law]: [...all[job.law].slice(-27), point] }));
        run.current = null;
        queue.current.shift();
      }
      setTick((t) => (t + 1) % 1_000_000);
    },
    busy,
    { budgetMs: 9, onDone: () => setBusy(false) },
  );

  const job = busy ? queue.current[0] : undefined;
  const live = run.current;
  const boxRef = useCanvas(
    (ctx, w, h) => {
      if (!job || !live) {
        label(ctx, 'Press a button below and watch each point being measured', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const frame = fitFrame(2, 1, 12, 8, w - 24, h - 34);
      drawBox(ctx, frame, 0, live.gas.width, 1, INK.pressure);
      drawDiscs(ctx, live.gas, frame, Math.sqrt(1.5));
      const mean = live.gauge.all.mean;
      const setting = `N = ${job.setting.n}, width ${fixed(job.setting.width, 2)}, kT = ${fixed(job.setting.temperature, 2)}`;
      label(ctx, `${setting}: ${Number.isFinite(mean) ? `pressure ${sig(mean, 3)}` : 'settling'}`, w / 2, h - 12, INK.text, 'center');
    },
    [tick, busy],
  );

  const ratio = (law: Law) => {
    const list = points[law];
    if (list.length === 0) return null;
    const values = list.map((point) => point.p / perfect(point));
    return { low: Math.min(...values), high: Math.max(...values) };
  };
  const all = ORDER.map(ratio);

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas ref={boxRef} className="h-[190px] w-full" role="img" aria-label="The gas being measured, if a measurement is running." />
        <div className="grid sm:grid-cols-3">
          {ORDER.map((law) => (
            <LawChart key={law} law={law} points={points[law]} radius={radius} size={size} />
          ))}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => start(ORDER)} disabled={busy}>
            Run all three
          </ActionButton>
          {ORDER.map((law) => (
            <ActionButton key={law} onClick={() => start([law])} disabled={busy}>
              {LAWS[law].button}
            </ActionButton>
          ))}
          <ActionButton onClick={stop} disabled={!busy}>
            Stop
          </ActionButton>
          <ActionButton onClick={() => setPoints(NONE)} disabled={busy}>
            Clear the points
          </ActionButton>
        </div>
        <OptionGroup
          options={SIZES}
          value={size}
          onValueChange={(value) => {
            stop();
            setPoints(NONE);
            setSize(value);
          }}
          aria-label="Size of the discs"
        />
        <div className="grid grid-cols-3 gap-3">
          {ORDER.map((law, i) => {
            const value = all[i];
            return (
              <DemoStat
                key={law}
                value={value ? (value.high - value.low < 0.001 ? fixed(value.low, 3) : `${fixed(value.low, 2)} to ${fixed(value.high, 2)}`) : '—'}
                label={`PA/NkT, ${{ boyle: 'squeezing', temperature: 'heating', number: 'adding discs' }[law]} (1 for an ideal gas)`}
              />
            );
          })}
        </div>
        <DemoCallout>
          {size === 'fine' ? (
            <>
              Three straight lines through zero, so one law holds them all: P = NkT/A in this flat gas, and PV = NkT in a
              real one. Halve the room, double the temperature or double the number of molecules, and the pressure doubles.
            </>
          ) : (
            <>
              Discs this fat take up a good part of the box. They have less room than it seems, so the points climb above
              the straight line, and most where the gas is densest. Heating alone keeps a straight line, only a steeper one:
              hard discs do not get in each other’s way any less by moving faster.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pressure}>measured, ± one standard error</Key>
          <Key colour={INK.exact} dashed>
            ideal gas, NkT/A (long dashes) and hard discs (dots)
          </Key>
        </Legend>
        <DemoNote>
          Each point is a fresh gas with insulating walls (100 discs, width 1, kT = 1 unless varied), left to settle and then averaged
          over all four walls for about twenty crossings of the box; press a button again for independent repeats. Flat gas, k = 1. For
          real gases the first line is Boyle’s law (1662), the second is named after Amontons or Gay-Lussac, and the third is
          the hypothesis Avogadro put forward in 1811.
        </DemoNote>
      </DemoControls>
    </>
  );
}
