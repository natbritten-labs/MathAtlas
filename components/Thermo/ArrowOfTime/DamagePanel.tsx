'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { type DamageRun, advanceDamage, createDamageRun, growthRate } from '@/lib/thermo/reversal';
import { line, useVisible } from '../Gas/shared';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { useRedraw } from './shared';

/** One disc is nudged at the moment of reversal: how the error grows from disc to disc on the way back. */

const POWERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/** Length of the way back for each number of discs: long enough for the smallest nudge to spoil it. */
const TRIPS: Record<number, number> = { 50: 4, 200: 1.5, 400: 1.5 };
const GASES = 3;
const COUNTS = [
  { value: 50, label: '50 discs' },
  { value: 200, label: '200' },
  { value: 400, label: '400' },
];
const RADII: Record<number, number> = { 50: 0.02, 200: 0.012, 400: 0.008 };

interface Job {
  gas: number;
  /** Power of ten of the nudge, or 0 for ordinary arithmetic. */
  power: number;
  run: DamageRun;
}

function makeScan(n: number, seed: number) {
  return { n, seed, jobs: [] as Job[], next: 0 };
}

const colourOf = (power: number) => (power === 0 ? INK.text : SERIES[Math.round(((POWERS.length - power) / (POWERS.length - 1)) * (SERIES.length - 1))]);

/** Straight line through points. */
function fitLine(points: [number, number][]): { slope: number; at: number } | null {
  if (points.length < 3) return null;
  const mx = points.reduce((s, p) => s + p[0], 0) / points.length;
  const my = points.reduce((s, p) => s + p[1], 0) / points.length;
  const sxx = points.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  if (sxx === 0) return null;
  const slope = points.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / sxx;
  return { slope, at: my - slope * mx };
}

/** When half the discs had strayed. */
const halfLost = (run: DamageRun): number => run.points.find((p) => 2 * p.lost >= run.out.n)?.t ?? NaN;

export function DamagePanel() {
  const [n, setN] = useState(200);
  const [power, setPower] = useState(6);
  const [trip, setTrip] = useState(0.6);
  const [busy, setBusy] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const ref = useRef(makeScan(200, 7));
  const longest = TRIPS[n];
  const s = ref.current;
  const tasks = useMemo(() => Array.from({ length: GASES }, (_, g) => [0, ...POWERS].map((p) => [g, p] as const)).flat(), []);

  const step = (budget: number) => {
    const scan = ref.current;
    const deadline = performance.now() + budget;
    while (performance.now() < deadline) {
      let job = scan.jobs[scan.next];
      if (!job) {
        if (scan.next >= tasks.length) return false;
        const [gas, p] = tasks[scan.next];
        job = { gas, power: p, run: createDamageRun({ n: scan.n, radius: RADII[scan.n], start: 'corner', seed: scan.seed + gas }, TRIPS[scan.n], p === 0 ? 'float' : 10 ** -p) };
        scan.jobs.push(job);
      }
      for (let k = 0; k < 4; k++) advanceDamage(job.run);
      if (job.run.done) {
        // The outward record has done its work.
        job.run.history = [];
        scan.next++;
      }
    }
    redraw();
    return true;
  };
  useChunkedLoop(step, busy && visible, {
    budgetMs: 9,
    onDone: () => {
      setBusy(false);
      redraw();
    },
  });

  const restart = (count = n, fresh = false) => {
    ref.current = makeScan(count, s.seed + (fresh ? GASES : 0));
    setBusy(true);
    redraw();
  };

  const done = s.jobs.filter((j) => j.run.done);
  const first = done.filter((j) => j.gas === 0);
  const chosen = first.find((j) => j.power === power);
  const at = chosen?.run.points.find((p) => p.t >= trip - 1e-9) ?? chosen?.run.points[chosen.run.points.length - 1];
  const rates = done.filter((j) => j.power >= 5).map((j) => growthRate(j.run.points)).filter(Number.isFinite);
  const rate = rates.length > 0 ? rates.reduce((a, b) => a + b, 0) / rates.length : NaN;
  const halves: [number, number][] = done.filter((j) => j.power >= 1).map((j) => [j.power, halfLost(j.run)] as [number, number]).filter((p) => Number.isFinite(p[1]));
  const fit = fitLine(halves.filter(([p]) => p >= 4));
  const floats = done.filter((j) => j.power === 0).map((j) => halfLost(j.run)).filter(Number.isFinite);
  const float = floats.length > 0 ? floats.reduce((a, b) => a + b, 0) / floats.length : NaN;

  const margin = { left: 54, right: 12, top: 16, bottom: 38 };
  const growthRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, longest], [-18, 3], { ...margin, left: 66 });
      drawAxes(ctx, plot, niceTicks(0, longest, 4), [-15, -10, -5, 0], { xLabel: 'time since reversal', yLabel: 'error, radii', fmtX: (v) => fixed(v, 1), fmtY: (v) => (v === 0 ? '1' : `10^{${fixed(v, 0)}}`) });
      for (const j of first) {
        const pts = j.run.points.map((p) => [p.t, Math.log10(Math.max(1e-18, p.rms))] as [number, number]);
        drawCurve(ctx, plot, pts, colourOf(j.power), j.power === power ? 3.5 : 1.25, j.power === 0 ? [5, 4] : []);
      }
      line(ctx, plot.x(trip), plot.top, plot.x(trip), plot.top + plot.height, INK.text, 1, [3, 3]);
      if (at) disc(ctx, plot.x(at.t), plot.y(Math.log10(Math.max(1e-18, at.rms))), 5, INK.text);
      if (first.length === 0) label(ctx, 'computing…', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
    },
    [tick, power, trip, n],
  );
  const lostRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, longest], [0, n * 1.05], margin);
      drawAxes(ctx, plot, niceTicks(0, longest, 4), niceTicks(0, n, 4), { xLabel: 'time since reversal', yLabel: 'discs astray', fmtX: (v) => fixed(v, 1) });
      for (const j of first) drawCurve(ctx, plot, j.run.points.map((p) => [p.t, p.lost]), colourOf(j.power), j.power === power ? 3.5 : 1.25, j.power === 0 ? [5, 4] : []);
      line(ctx, plot.x(trip), plot.top, plot.x(trip), plot.top + plot.height, INK.text, 1, [3, 3]);
      if (at) disc(ctx, plot.x(at.t), plot.y(at.lost), 5, INK.text);
    },
    [tick, power, trip, n],
  );
  const careRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0.5, 10.5], [0, longest], margin);
      drawAxes(ctx, plot, [2, 4, 6, 8, 10], niceTicks(0, longest, 4), { xLabel: 'size of the nudge, radii', yLabel: 'time to lose half', fmtX: (v) => `10^{−${v}}`, fmtY: (v) => fixed(v, 1) });
      if (fit) drawCurve(ctx, plot, [[0.5, fit.at + 0.5 * fit.slope], [10.5, fit.at + 10.5 * fit.slope]], INK.exact, 2, [6, 4]);
      for (const [p, t] of halves) disc(ctx, plot.x(p), plot.y(t), p === power ? 5 : 3, colourOf(p));
    },
    [tick, power, n],
  );

  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const plot = makePlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight, [0, longest], [0, 1], margin);
    setTrip(Math.round(Math.min(longest, Math.max(0.05, plot.xInv(pointerPos(e)[0]))) * 100) / 100);
  };

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <div className="grid md:grid-cols-2">
          <canvas ref={growthRef} onPointerDown={drag} onPointerMove={drag} className="h-[250px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label="Error against time since reversal, on a logarithmic scale, for ten sizes of nudge. Drag to choose a time." />
          <canvas ref={lostRef} onPointerDown={drag} onPointerMove={drag} className="h-[250px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label="Number of discs astray against time since reversal. Drag to choose a time." />
        </div>
        <canvas ref={careRef} className="h-[210px] w-full" role="img" aria-label="Time until half the discs are astray, against the size of the nudge." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={COUNTS}
            value={n}
            onValueChange={(value) => {
              setN(value);
              setTrip(0.4 * TRIPS[value]);
              restart(value);
            }}
            aria-label="Number of discs"
          />
          <ActionButton onClick={() => restart(n, true)}>Three other gases</ActionButton>
          {busy && (
            <span className="text-xs text-muted-foreground">
              {done.length} of {tasks.length} trips run
            </span>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Nudge, as a fraction of a radius" value={power} displayValue={`10^{−${power}}`} min={1} max={10} onValueChange={setPower} />
          <LabeledSlider label="Time since reversal" value={trip} displayValue={fixed(trip, 2)} min={0.05} max={longest} step={0.05} onValueChange={setTrip} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={at ? `${at.lost} of ${n}` : '—'} label="discs astray by then" tone="rose" />
          <DemoStat value={Number.isFinite(rate) ? fixed(Math.LN2 / rate, 3) : '—'} label="time for a small error to double" />
          <DemoStat value={fit ? fixed(3 * fit.slope, 2) : '—'} label={`extra time bought by a thousand times more care (from the doubling time: ${Number.isFinite(rate) ? fixed(Math.log(1000) / rate, 2) : '—'})`} tone="teal" />
          <DemoStat value={Number.isFinite(float) ? fixed(float, 2) : '—'} label="time ordinary arithmetic lasts, with no nudge" />
        </div>
        <DemoCallout>
          {at && at.lost === 0
            ? 'By this time nothing visible has gone wrong. Reverse soon enough after the start and the gas still gets home.'
            : 'On the logarithmic chart the errors climb in parallel lines: each collision multiplies whatever error it is handed. A thousand times more care buys only one more short slice of time.'}
        </DemoCallout>
        <Legend>
          <Key colour={colourOf(1)}>large nudge</Key>
          <Key colour={colourOf(10)}>small nudge</Key>
          <Key colour={INK.text} dashed>
            no nudge, ordinary arithmetic
          </Key>
          <Key colour={INK.exact} dashed>
            straight line through the nudges of 10⁻⁴ and smaller
          </Key>
        </Legend>
        <DemoNote>
          Each gas spreads from a corner for {fixed(longest, 1)} time units, is reversed, and has one disc near the middle shifted; the error is the root-mean-square distance over all discs
          from the recorded way out. The curves are for one gas, the dots for three. A nudge of 10<sup>−10</sup> of a radius in air would be far smaller than an atomic nucleus.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
