'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { energyAccount, openAccount, pistonForce, slowAdiabatTemperature, type DiscGas } from '@/lib/thermo/first-law';
import { createGas, stepGas, temperatureOf, type Gas } from '@/lib/thermo/gas';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { drawGas, inSlices, line, useRedraw } from './shared';

/** A gas let into an empty half of its box by pulling out a partition: no heat, no work, and no change of temperature. */

const RADIUS = 0.008;
const HALF = 0.8;
const WINDOW = 12; // simulated time across the strip chart
const COUNTS = [
  { value: 20, label: '20' },
  { value: 200, label: '200' },
  { value: 400, label: '400' },
];

interface Sample {
  t: number;
  left: number;
  right: number;
}

interface Sim {
  gas: Gas;
  start: number;
  pulledAt: number | null;
  samples: Sample[];
  last: { t: number; left: number; right: number };
  /** Average of both end walls' pressure before pulling, and since the gas settled. */
  before: { time: number; impulse: number };
  after: { time: number; impulse: number };
}

function newSim(n: number, seed: number): Sim {
  const gas = createGas({ n, width: 2 * HALF, height: 1, radius: RADIUS, temperature: 1, seed, within: [0, HALF] });
  gas.partition = { x: HALF, gapFrom: 0, gapTo: 0 };
  return {
    gas,
    start: openAccount(gas),
    pulledAt: null,
    samples: [],
    last: { t: 0, left: 0, right: 0 },
    before: { time: 0, impulse: 0 },
    after: { time: 0, impulse: 0 },
  };
}

export function FreeExpansionPanel() {
  const [n, setN] = useState(200);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const seed = useRef(5);
  const ref = useRef<Sim | null>(null);
  if (!ref.current) ref.current = newSim(n, 5);
  const s = ref.current;
  const gas = s.gas;

  const reset = (count = n) => {
    ref.current = newSim(count, ++seed.current);
    redraw();
  };

  const advance = (dt: number) => {
    const sim = ref.current;
    if (!sim) return;
    inSlices(dt, (h) => {
      const g = sim.gas;
      const l0 = g.impulse.left;
      const r0 = g.impulse.right;
      stepGas(g, h);
      if (sim.pulledAt === null) {
        sim.before.time += h;
        sim.before.impulse += g.impulse.left - l0;
      } else if (g.t > sim.pulledAt + 4) {
        sim.after.time += 2 * h;
        sim.after.impulse += g.impulse.left - l0 + g.impulse.right - r0;
      }
      if (g.t - sim.last.t >= 0.2) {
        const span = g.t - sim.last.t;
        sim.samples.push({ t: g.t, left: (g.impulse.left - sim.last.left) / span, right: (g.impulse.right - sim.last.right) / span });
        if (sim.samples.length > 90) sim.samples.shift();
        sim.last = { t: g.t, left: g.impulse.left, right: g.impulse.right };
      }
    });
    redraw();
  };
  useAnimationLoop(advance, running);

  const account = energyAccount(gas, s.start);
  let beyond = 0;
  for (let i = 0; i < gas.n; i++) if (gas.x[i] > HALF) beyond++;
  const spec: DiscGas = { n, radius: RADIUS, height: 1 };
  const mean = (p: { time: number; impulse: number }) => (p.time > 0.5 ? p.impulse / p.time : NaN);

  const boxRef = useCanvas(
    (ctx, width, height) => {
      const scale = Math.min((width - 40) / (2 * HALF), height - 60);
      const left = (width - 2 * HALF * scale) / 2;
      const bottom = height / 2 + scale / 2 + 4;
      const top = bottom - scale;
      ctx.fillStyle = INK.panel;
      ctx.fillRect(left, top, 2 * HALF * scale, scale);
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 8;
      ctx.strokeRect(left - 4, top - 4, 2 * HALF * scale + 8, scale + 8);
      if (gas.partition) line(ctx, left + HALF * scale, top, left + HALF * scale, bottom, INK.text, 4);
      drawGas(ctx, gas, left, bottom, scale);
      if (gas.partition) label(ctx, 'nothing at all', left + 1.5 * HALF * scale, (top + bottom) / 2, INK.dim, 'center');
      label(ctx, `${gas.n - beyond} discs`, left + 0.5 * HALF * scale, top - 18, INK.text, 'center');
      label(ctx, `${beyond} discs`, left + 1.5 * HALF * scale, top - 18, INK.text, 'center');
      label(ctx, 'insulated walls, nothing to push', width / 2, bottom + 19, INK.dim, 'center');
    },
    [tick],
  );

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const t1 = Math.max(WINDOW, gas.t);
      const t0 = t1 - WINDOW;
      const yMax = 2.1 * pistonForce(spec, HALF, 1);
      const plot = makePlot(width, height, [t0, t1], [0, yMax], { left: 56, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(t0, t1, 5), niceTicks(0, yMax, 4), {
        xLabel: 'time',
        yLabel: 'pressure',
        fmtX: (v) => fixed(v, 0),
        fmtY: (v) => fixed(v, 0),
      });
      const before = pistonForce(spec, HALF, 1);
      const after = pistonForce(spec, 2 * HALF, 1);
      drawCurve(ctx, plot, [[t0, before], [t1, before]], INK.exact, 1.25, [6, 4]);
      drawCurve(ctx, plot, [[t0, after], [t1, after]], INK.exact, 1.25, [6, 4]);
      drawCurve(ctx, plot, s.samples.map((q) => [q.t, q.left]), INK.pressure, 2);
      drawCurve(ctx, plot, s.samples.map((q) => [q.t, q.right]), INK.other, 2);
      if (s.pulledAt !== null && s.pulledAt > t0) line(ctx, plot.x(s.pulledAt), plot.top, plot.x(s.pulledAt), plot.top + plot.height, INK.text, 1, [3, 3]);
    },
    [tick, n],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const yMax = 1.25 * pistonForce(spec, HALF, 1);
      const plot = makePlot(width, height, [0, 2], [0, yMax], { left: 56, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2], niceTicks(0, yMax, 4), {
        xLabel: 'area of the gas',
        yLabel: 'pressure',
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => fixed(v, 0),
      });
      const slow: [number, number][] = [];
      for (let i = 0; i <= 60; i++) {
        const w = HALF * (1 + i / 60);
        slow.push([w, pistonForce(spec, w, slowAdiabatTemperature(spec, 1, HALF, w))]);
      }
      drawCurve(ctx, plot, slow, INK.muted, 1.5);
      const [xs, ys] = slow[60];
      label(ctx, 'if let out slowly: colder', plot.x(xs) - 4, plot.y(ys) + 14, INK.dim, 'center');
      const pa = mean(s.before);
      const pb = mean(s.after);
      ctx.strokeStyle = INK.exact;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      for (const w of [HALF, 2 * HALF]) {
        ctx.beginPath();
        ctx.arc(plot.x(w), plot.y(pistonForce(spec, w, 1)), 9, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      if (Number.isFinite(pa)) disc(ctx, plot.x(HALF), plot.y(Math.min(yMax, pa)), 5, INK.measured);
      if (Number.isFinite(pb)) disc(ctx, plot.x(2 * HALF), plot.y(Math.min(yMax, pb)), 5, INK.measured);
      label(ctx, 'before', plot.x(HALF) - 14, plot.y(pistonForce(spec, HALF, 1)), INK.text, 'right');
      label(ctx, 'after', plot.x(2 * HALF), plot.y(pistonForce(spec, 2 * HALF, 1)) - 18, INK.text, 'center');
      label(ctx, 'no path between', plot.x(1.25), plot.y(0.9 * yMax), INK.dim, 'center');
    },
    [tick, n],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className="h-[260px] w-full sm:h-[320px]"
          role="img"
          aria-label={`${gas.n} discs in an insulated box: ${gas.n - beyond} in the first half and ${beyond} in the second. The partition is ${gas.partition ? 'in place' : 'gone'}.`}
        />
        <div className="grid md:grid-cols-2">
          <canvas ref={stripRef} className="h-[220px] w-full" role="img" aria-label="Pressure on the two end walls against time" />
          <canvas ref={chartRef} className="h-[220px] w-full" role="img" aria-label="Pressure against area before and after: two points with no path between them" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            disabled={s.pulledAt !== null}
            onClick={() => {
              gas.partition = null;
              s.pulledAt = gas.t;
              setRunning(true);
              redraw();
            }}
          >
            Pull out the partition
          </ActionButton>
          <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(0.03)} onReset={() => reset()} resetLabel="Put it back" />
          <OptionGroup
            options={COUNTS}
            value={n}
            onValueChange={(count) => {
              setN(count);
              reset(count);
            }}
            aria-label="Number of discs"
          />
          <span className="text-xs text-muted-foreground">discs</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(temperatureOf(gas), 6)} label="temperature (began at 1)" />
          <DemoStat value={fixed(account.work, 1)} label="work done on the gas" tone="amber" />
          <DemoStat value={fixed(account.heat, 1)} label="heat into the gas" tone="rose" />
          <DemoStat value={fixed(account.change, 6)} label="energy gained" tone="orange" />
        </div>
        <DemoCallout>
          {s.pulledAt === null ? (
            <>The gas fills one half; the other half is empty. Pull out the partition and watch the temperature as the area doubles.</>
          ) : (
            <>
              The area has doubled, the pressure has halved, and the temperature has not moved. No molecule met a moving wall, so none lost any speed: the gas expanded,
              but it did no work. Expansion cools a gas only if the gas pushes something.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pressure}>pressure on the first end wall</Key>
          <Key colour={INK.other}>pressure on the far end wall</Key>
          <Key colour={INK.measured}>average before and after</Key>
          <Key colour={INK.exact} dashed>
            predicted at T = 1
          </Key>
          <Key colour={INK.muted}>a slow insulated expansion instead</Key>
        </Legend>
        <DemoNote>
          Units with k = 1, as before. Between the two dots the gas is streaming into a vacuum and has no single pressure, so there is no path to draw.
          The pressures scatter from moment to moment; the temperature does not, because these discs only store energy of motion. Real molecules
          attract one another a little, so a real gas usually cools very slightly in a free expansion.
        </DemoNote>
      </DemoControls>
    </>
  );
}
