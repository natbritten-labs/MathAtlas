'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { ISING_TC, createLattice, fill, loopArea, magnetisation, sweep, yangMagnetisation } from '@/lib/thermo/ising';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { errorDot, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { grip } from '../Boltzmann/shared';
import { DOWN, UNITS, UP, markTc, squareIn, useTile } from './shared';

/** A field swept up and down, and the loop the magnetisation makes after it. */

const L = 96;
const H = 2;
const T_MAX = 5;
const PERIODS = [100, 200, 400, 800, 1600, 3200, 6400];
const MARGIN = { left: 44, right: 12, top: 12, bottom: 38 };
/** Temperatures tried by "every temperature". */
const SCAN = Array.from({ length: 22 }, (_, i) => 0.6 + 0.2 * i);

interface Loop {
  T: number;
  points: [number, number][];
}

function makeCycle(seed: number) {
  return { lat: createLattice(L, seed, 'down'), phase: 0, loop: [] as [number, number][], heat: 0, };
}

/** Start a cycle at the beginning, with everything down and the field holding it there. */
function settleCycle(c: ReturnType<typeof makeCycle>, T: number): void {
  fill(c.lat, 'down');
  for (let k = 0; k < 20; k++) sweep(c.lat, { T, h: -H });
  c.phase = 0;
  c.loop = [];
  c.heat = 0;
}

/** Advance a cycle by one sweep. Returns its area and the heat given out per spin when it closes. */
function stepCycle(c: ReturnType<typeof makeCycle>, T: number, period: number): { area: number; heat: number; points: [number, number][] } | null {
  const h = -H * Math.cos((2 * Math.PI * c.phase) / period);
  c.heat -= sweep(c.lat, { T, h });
  c.loop.push([h, magnetisation(c.lat)]);
  c.phase++;
  if (c.phase < period) return null;
  const done = { area: loopArea(c.loop), heat: c.heat / c.lat.N, points: c.loop };
  c.phase = 0;
  c.loop = [];
  c.heat = 0;
  return done;
}

export function HysteresisPanel() {
  const [T, setT] = useState(1.5);
  const [periodIndex, setPeriodIndex] = useState(2);
  const [byHand, setByHand] = useState(0);
  const [hand, setHand] = useState(0);
  const [running, setRunning] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const tile = useTile();
  const period = PERIODS[periodIndex];
  const sim = useRef<ReturnType<typeof makeCycle> | null>(null);
  sim.current ??= makeCycle(4);
  const s = sim.current;
  const data = useRef({ old: [] as Loop[], areas: [] as { T: number; area: number; period: number }[], last: null as { area: number; heat: number; T: number } | null, path: [] as [number, number][] });
  const d = data.current;
  const scan = useRef<{ i: number; cycle: ReturnType<typeof makeCycle>; areas: number[] } | null>(null);

  const finish = (done: NonNullable<ReturnType<typeof stepCycle>>) => {
    d.last = { area: done.area, heat: done.heat, T };
    d.old = [...d.old.slice(-2), { T, points: done.points }];
    d.areas = [...d.areas.slice(-120), { T, area: done.area, period }];
  };
  const advance = (sweeps: number) => {
    const deadline = performance.now() + 9;
    for (let k = 0; k < sweeps && performance.now() < deadline; k++) {
      if (byHand) {
        sweep(s.lat, { T, h: hand });
        if (k % 4 === 0) d.path.push([hand, magnetisation(s.lat)]);
      } else {
        const done = stepCycle(s, T, period);
        if (done) finish(done);
      }
    }
    if (d.path.length > 900) d.path.splice(0, d.path.length - 900);
    redraw();
  };
  // About two and a half seconds to a cycle, however many sweeps it has.
  const pace = byHand ? 4 : Math.max(1, Math.round(period / 150));
  useAnimationLoop(() => advance(pace), running && visible && !scanning);
  useAnimationLoop(() => {
    const job = scan.current;
    if (!job) return;
    const deadline = performance.now() + 10;
    while (performance.now() < deadline) {
      const at = SCAN[job.i];
      const done = stepCycle(job.cycle, at, period);
      if (!done) continue;
      job.areas.push(done.area);
      if (job.areas.length < 3) continue;
      d.areas = [...d.areas.slice(-200), ...job.areas.map((area) => ({ T: at, area, period }))];
      job.i++;
      if (job.i === SCAN.length) {
        scan.current = null;
        setScanning(false);
        break;
      }
      job.cycle = makeCycle(50 + job.i);
      settleCycle(job.cycle, SCAN[job.i]);
      job.areas = [];
    }
    redraw();
  }, scanning && visible);

  const clearLoop = (t = T) => {
    settleCycle(s, t);
    d.old = [];
    d.last = null;
    d.path = [];
  };
  const m = magnetisation(s.lat);
  const h = byHand ? hand : -H * Math.cos((2 * Math.PI * s.phase) / period);

  const latticeRef = useCanvas(
    (ctx, w, hh) => {
      const f = squareIn(w, hh, 8);
      tile.current.draw(ctx, s.lat.s, L, L, f.x, f.y, f.side, f.side);
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(f.x, f.y, f.side, f.side);
    },
    [tick],
  );
  const loopRef = useCanvas(
    (ctx, w, hh) => {
      const plot = makePlot(w, hh, [-H * 1.05, H * 1.05], [-1.08, 1.08], MARGIN);
      drawAxes(ctx, plot, [-2, -1, 0, 1, 2], [-1, 0, 1], { xLabel: byHand ? 'field h, J (drag)' : 'field h, J', yLabel: 'magnetisation m', fmtX: (v) => fixed(v, 0), fmtY: (v) => fixed(v, 0) });
      const last = d.old[d.old.length - 1];
      if (last && !byHand) {
        ctx.save();
        ctx.beginPath();
        last.points.forEach(([a, b], i) => (i === 0 ? ctx.moveTo(plot.x(a), plot.y(b)) : ctx.lineTo(plot.x(a), plot.y(b))));
        ctx.closePath();
        ctx.fillStyle = INK.workSoft;
        ctx.fill();
        ctx.restore();
      }
      if (!byHand) d.old.forEach((loop, i) => drawCurve(ctx, plot, loop.points, i === d.old.length - 1 ? INK.work : INK.muted, i === d.old.length - 1 ? 1.75 : 1));
      drawCurve(ctx, plot, byHand ? d.path : s.loop, INK.accent, 2.5);
      const m0 = yangMagnetisation(T);
      for (const v of m0 > 0 ? [m0, -m0] : [0]) disc(ctx, plot.x(0), plot.y(v), 4, INK.exact);
      if (byHand) grip(ctx, plot.x(hand), plot.y(m), INK.accent);
      else disc(ctx, plot.x(h), plot.y(m), 5, INK.accent);
    },
    [tick, byHand, hand, T],
  );
  const dragField = useDrag((px) => {
    const el = loopRef.current;
    if (!el || !byHand) return;
    setHand(clamp(Number(makePlot(el.clientWidth, el.clientHeight, [-H * 1.05, H * 1.05], [-1, 1], MARGIN).xInv(px).toFixed(2)), -H, H));
  });
  const areaRef = useCanvas(
    (ctx, w, hh) => {
      const mine = d.areas.filter((a) => a.period === period);
      const top = Math.max(2, ...d.areas.map((a) => a.area)) * 1.15;
      const plot = makePlot(w, hh, [0, T_MAX], [0, top], MARGIN);
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5], niceTicks(0, top, 4), { xLabel: 'temperature (drag)', yLabel: 'area of the loop, J per spin' });
      markTc(ctx, plot);
      for (const a of d.areas) if (a.period !== period) errorDot(ctx, plot, a.T, a.area, NaN, INK.muted, 2);
      for (const a of mine) errorDot(ctx, plot, a.T, a.area, NaN, INK.work, 3);
      if (d.last) disc(ctx, plot.x(d.last.T), plot.y(Math.max(0, d.last.area)), 6, INK.accent);
      label(ctx, scanning && scan.current ? `measuring at T = ${fixed(SCAN[scan.current.i], 1)}` : `${mine.length} loop${mine.length === 1 ? '' : 's'} at this pace`, plot.left + plot.width - 6, plot.top + 26, INK.dim, 'right', SMALL);
    },
    [tick, period, scanning],
  );
  const changeT = (next: number) => {
    const t = clamp(Number(next.toFixed(2)), 0.2, T_MAX);
    setT(t);
    clearLoop(t);
  };
  const dragT = useDrag((px) => {
    const el = areaRef.current;
    if (el) changeT(makePlot(el.clientWidth, el.clientHeight, [0, T_MAX], [0, 1], MARGIN).xInv(px));
  });

  return (
    <div ref={watch}>
      <div className="grid sm:grid-cols-2 md:grid-cols-3" style={{ background: INK.background }}>
        <canvas ref={latticeRef} className="h-[260px] w-full" role="img" aria-label={`The lattice, with magnetisation ${fixed(m, 2)}.`} />
        <canvas ref={loopRef} className={`h-[260px] w-full ${byHand ? 'cursor-ew-resize touch-pan-y' : ''}`} role="img" aria-label="Magnetisation against field, making a loop." {...dragField} />
        <canvas ref={areaRef} className="h-[260px] w-full cursor-ew-resize touch-pan-y sm:col-span-2 md:col-span-1" role="img" aria-label="Area of the loop against temperature. Drag to set the temperature." {...dragT} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={[
              { value: 0, label: 'Sweep the field' },
              { value: 1, label: 'Move it by hand' },
            ]}
            value={byHand}
            onValueChange={(v) => {
              setByHand(v);
              setHand(0);
              clearLoop();
            }}
            aria-label="How the field changes"
          />
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => advance(pace)}
            onReset={() => {
              sim.current = makeCycle(4);
              clearLoop();
              d.areas = [];
              scan.current = null;
              setScanning(false);
              redraw();
            }}
          />
          <ActionButton
            disabled={scanning}
            onClick={() => {
              const cycle = makeCycle(50);
              settleCycle(cycle, SCAN[0]);
              scan.current = { i: 0, cycle, areas: [] };
              setScanning(true);
            }}
          >
            Measure at every temperature
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature, J/k (critical: 2.269)" value={T} displayValue={fixed(T, 2)} min={0.2} max={T_MAX} step={0.02} onValueChange={changeT} tone="rose" />
          {byHand ? (
            <LabeledSlider label="Field h" value={hand} displayValue={`${hand > 0 ? '+' : ''}${fixed(hand, 2)} J`} min={-H} max={H} step={0.02} onValueChange={setHand} tone="fuchsia" />
          ) : (
            <LabeledSlider
              label="Sweeps in one cycle of the field: more is slower"
              value={periodIndex}
              displayValue={period.toLocaleString('en-US')}
              min={0}
              max={PERIODS.length - 1}
              onValueChange={(v) => {
                setPeriodIndex(v);
                clearLoop();
              }}
              tone="fuchsia"
            />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${h > 0 ? '+' : ''}${fixed(h, 2)} J`} label="field now" tone="fuchsia" />
          <DemoStat value={fixed(m, 3)} label="magnetisation now" />
          <DemoStat value={d.last ? `${sig(d.last.area, 3)} J` : '—'} label="area of the last loop, per spin: work done by the field" tone="amber" />
          <DemoStat value={d.last ? `${sig(d.last.heat, 3)} J` : '—'} label="heat given to the surroundings in that cycle, per spin, counted flip by flip" tone="rose" />
        </div>
        <DemoCallout>
          {byHand
            ? T < ISING_TC
              ? 'Push the field the other way, slowly. The lattice goes on pointing the old way, past zero, until a patch big enough to grow appears; then it goes all at once. Back at no field it can have either sign: the lattice remembers.'
              : 'Above the critical temperature there is nothing to remember. Take the field away and the magnetisation goes too.'
            : T < ISING_TC
              ? 'The magnetisation follows late, because turning over means waiting for a patch that can grow. The field does work that it does not get back, and all of it comes out as heat: the two figures agree to a per cent or two, and would do so exactly if the field here moved smoothly instead of in small jumps. This is what warms the iron core of a transformer.'
              : 'Above the critical temperature there is no order to turn over, and what loop is left comes only from the sweep being quick. Slow it down and the loop closes.'}
        </DemoCallout>
        <Legend>
          <Key colour={UP}>up</Key>
          <Key colour={DOWN}>down</Key>
          <Key colour={INK.work}>the last whole loop, and areas at this pace</Key>
          <Key colour={INK.exact}>exact magnetisation at no field (Yang)</Key>
        </Legend>
        <DemoNote>
          {UNITS} {L} × {L} spins, Metropolis’s rule, field −{H} J cos(2πt/period). After each change the lattice is set down and held there first. Grey dots are loops at other paces. A slower sweep always makes a thinner loop, because the lattice has longer to
          find a way; below the critical temperature it thins extremely slowly. So the bend in the areas at T<sub>c</sub> sharpens only as the pace slackens.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
