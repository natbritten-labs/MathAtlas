'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import {
  CELL_COLS,
  CELL_ROWS,
  GRAIN,
  RECORD,
  type GasStart,
  type Snapshot,
  copyGas,
  createReversibleGas,
  expectedEntropy,
  middleDisc,
  nudge,
  positionEntropy,
  restoredCoordinates,
  reverseVelocities,
  snapshot,
  stepReversible,
  strays,
  totalEnergy,
} from '@/lib/thermo/reversal';
import { fitFrame, line, useVisible } from '../Gas/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useRedraw } from './shared';

/** Let a gas spread, reverse every velocity, and watch it gather itself up again. */

type Arithmetic = 'exact' | 'float' | 'bath';

const STARTS: { value: GasStart; label: string }[] = [
  { value: 'corner', label: 'A corner' },
  { value: 'ring', label: 'A ring' },
  { value: 'halves', label: 'Two colours' },
];
const COUNTS = [
  { value: 50, label: '50 discs' },
  { value: 200, label: '200' },
  { value: 400, label: '400' },
];
const RADII: Record<number, number> = { 50: 0.02, 200: 0.012, 400: 0.008 };
const NUDGES = [
  { value: -1, label: 'None' },
  { value: 0.1, label: '10⁻¹' },
  { value: 1e-3, label: '10⁻³' },
  { value: 1e-6, label: '10⁻⁶' },
  { value: 1e-9, label: '10⁻⁹' },
  { value: 0, label: 'The smallest there is' },
];
const ARITHMETIC: { value: Arithmetic; label: string }[] = [
  { value: 'exact', label: 'Whole numbers (exact)' },
  { value: 'float', label: 'Ordinary floating point' },
  { value: 'bath', label: 'Whole numbers, heat-bath walls' },
];
const RATES = [
  { value: 0.08, label: 'Slow' },
  { value: 0.3, label: 'Medium' },
  { value: 1, label: 'Fast' },
];
const TIMES = [
  { value: 0, label: 'By hand' },
  { value: 0.3, label: 't = 0.3' },
  { value: 1, label: 't = 1' },
  { value: 3, label: 't = 3' },
];
/** The outward trip stops here, so the record of it stays small. */
const LONGEST = 8;

type Phase = 'out' | 'back' | 'beyond';

function makeSim(n: number, start: GasStart, arithmetic: Arithmetic, seed: number) {
  const gas = createReversibleGas({ n, radius: RADII[n], start, seed, exact: arithmetic !== 'float', bath: arithmetic === 'bath' ? 1 : null });
  return {
    gas,
    first: copyGas(gas),
    energy: totalEnergy(gas),
    phase: 'out' as Phase,
    history: [snapshot(gas)] as Snapshot[],
    /** Entropy at each recorded moment on the way out, and since reversal. */
    out: [positionEntropy(gas)],
    back: [] as number[],
    /** The first recorded moment of the return at which any disc was astray. */
    wentAt: Infinity,
    reversedAt: 0,
    restored: -1,
    chosen: -1,
    nudged: -1,
    shift: 0,
    clock: 0,
  };
}
type Sim = ReturnType<typeof makeSim>;

/** One recorded slice. Returns whether the picture should stop (home again, or far enough). */
function advanceSim(s: Sim): boolean {
  const { gas } = s;
  stepReversible(gas, RECORD);
  if (s.phase === 'out') {
    s.history.push(snapshot(gas));
    s.out.push(positionEntropy(gas));
    return (s.out.length - 1) * RECORD * gas.dt >= LONGEST;
  }
  s.back.push(positionEntropy(gas));
  if (s.phase === 'back' && s.wentAt === Infinity && strays(gas, s.history[s.out.length - s.back.length]).some((d) => d > 1)) s.wentAt = s.back.length - 1;
  if (s.phase === 'back' && s.back.length === s.out.length) {
    s.restored = restoredCoordinates(gas, s.first);
    s.phase = 'beyond';
    return true;
  }
  return s.phase === 'beyond' && s.back.length >= 2 * s.out.length + 400;
}

export function ReversePanel() {
  const [n, setN] = useState(200);
  const [start, setStart] = useState<GasStart>('corner');
  const [arithmetic, setArithmetic] = useState<Arithmetic>('exact');
  const [nudgeBy, setNudgeBy] = useState(-1);
  const [auto, setAuto] = useState(0);
  const [rate, setRate] = useState(0.3);
  const [running, setRunning] = useState(true);
  const [grid, setGrid] = useState(false);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const seed = useRef(3);
  const ref = useRef<Sim | null>(null);
  ref.current ??= makeSim(n, start, arithmetic, seed.current);
  const s = ref.current;
  const { gas } = s;
  const slice = RECORD * gas.dt;

  const rebuild = (over: Partial<{ n: number; start: GasStart; arithmetic: Arithmetic }> = {}, fresh = false) => {
    const next = { n, start, arithmetic, ...over };
    if (fresh) seed.current++;
    ref.current = makeSim(next.n, next.start, next.arithmetic, seed.current);
    setRunning(true);
    redraw();
  };

  const reverse = () => {
    const sim = ref.current;
    if (!sim || sim.phase !== 'out' || sim.out.length < 2) return;
    reverseVelocities(sim.gas);
    sim.back = [sim.out[sim.out.length - 1]];
    sim.reversedAt = (sim.out.length - 1) * RECORD * sim.gas.dt;
    sim.phase = 'back';
    if (nudgeBy >= 0) {
      sim.nudged = sim.chosen >= 0 ? sim.chosen : middleDisc(sim.gas);
      sim.shift = nudge(sim.gas, sim.nudged, nudgeBy);
    }
    setRunning(true);
    redraw();
  };

  const advance = (dt: number) => {
    const sim = ref.current;
    if (!sim) return;
    sim.clock += dt * rate;
    const deadline = performance.now() + 9;
    while (sim.clock >= slice && performance.now() < deadline) {
      sim.clock -= slice;
      if (advanceSim(sim)) {
        sim.clock = 0;
        setRunning(false);
        break;
      }
      if (auto > 0 && sim.phase === 'out' && (sim.out.length - 1) * slice >= auto - 1e-9) {
        reverse();
        break;
      }
    }
    sim.clock = Math.min(sim.clock, slice);
    redraw();
  };
  useAnimationLoop(advance, running && visible);

  const groups = start === 'halves' ? [gas.kind.reduce((a, k) => a + 1 - k, 0), gas.kind.reduce((a, k) => a + k, 0)] : [n];
  const plateau = expectedEntropy(groups);
  const now = s.phase === 'out' ? s.out[s.out.length - 1] : s.back[s.back.length - 1];
  const trueReturn = s.phase === 'out' ? null : s.history[s.out.length - s.back.length];
  const distance = trueReturn ? strays(gas, trueReturn) : null;
  let astray = 0;
  if (distance) for (const d of distance) if (d > 1) astray++;
  const drift = totalEnergy(gas) / s.energy - 1;
  const t = s.phase === 'out' ? (s.out.length - 1) * slice : s.reversedAt + (s.back.length - 1) * slice;

  const frameOf = (w: number, h: number) => fitFrame(gas.width, gas.height, 8, 8, w - 16, h - 16);
  const boxRef = useCanvas(
    (ctx, w, h) => {
      const f = frameOf(w, h);
      const px = (v: number) => f.x + v * GRAIN * f.scale;
      const py = (v: number) => f.y - v * GRAIN * f.scale;
      if (grid) {
        for (let c = 1; c < CELL_COLS; c++) {
          const x = f.x + (c / CELL_COLS) * gas.width * f.scale;
          line(ctx, x, f.y, x, f.y - gas.height * f.scale, INK.entropySoft, 1);
        }
        for (let r = 1; r < CELL_ROWS; r++) {
          const y = f.y - (r / CELL_ROWS) * gas.height * f.scale;
          line(ctx, f.x, y, f.x + gas.width * f.scale, y, INK.entropySoft, 1);
        }
      }
      ctx.strokeStyle = gas.bath === null ? INK.axis : INK.hot;
      ctx.lineWidth = gas.bath === null ? 1.5 : 3;
      ctx.strokeRect(f.x, f.y - gas.height * f.scale, gas.width * f.scale, gas.height * f.scale);
      const r = Math.max(1.8, gas.radius * f.scale);
      if (trueReturn && distance) {
        ctx.strokeStyle = INK.exact;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1;
        for (let i = 0; i < gas.n; i++) {
          if (distance[i] <= 1) continue;
          ctx.beginPath();
          ctx.arc(px(trueReturn.x[i]), py(trueReturn.y[i]), r, 0, 2 * Math.PI);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      for (let i = 0; i < gas.n; i++) {
        const colour = distance && distance[i] > 1 ? INK.accent : gas.kind[i] ? INK.other : INK.measured;
        disc(ctx, px(gas.x[i]), py(gas.y[i]), r, colour);
      }
      const marked = s.nudged >= 0 ? s.nudged : s.chosen;
      if (marked >= 0) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px(gas.x[marked]), py(gas.y[marked]), r + 4, 0, 2 * Math.PI);
        ctx.stroke();
      }
      if (s.phase !== 'out') label(ctx, s.phase === 'back' ? '◀ every velocity reversed' : s.back.length === s.out.length ? 'where the film began' : '◀ going on, past the start', f.x + 10, f.y - gas.height * f.scale + 14, INK.text);
    },
    [tick, n, start, arithmetic, grid],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const end = s.phase === 'out' ? Math.max(1, t * 1.08) : Math.max(1, 2 * s.reversedAt, t * 1.02);
      const low = Math.min(...s.out.slice(0, 1), plateau - 60);
      const lo = low - 0.06 * (plateau - low);
      const hi = plateau + 0.12 * (plateau - low);
      const plot = makePlot(w, h, [0, end], [lo, hi], { left: 54, right: 12, top: 16, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, end, 5), niceTicks(lo, hi, 4), { xLabel: 'time', yLabel: 'entropy of positions, k', fmtX: (v) => fixed(v, end < 6 ? 1 : 0), fmtY: (v) => fixed(v, 0) });
      line(ctx, plot.left, plot.y(plateau), plot.left + plot.width, plot.y(plateau), INK.muted, 1.5, [3, 4]);
      label(ctx, 'evenly spread', plot.left + plot.width - 6, plot.y(plateau) - 10, INK.dim, 'right');
      if (s.phase !== 'out') {
        drawCurve(ctx, plot, s.out.map((v, k) => [2 * s.reversedAt - k * slice, v]), INK.exact, 2, [6, 4]);
        line(ctx, plot.x(s.reversedAt), plot.top, plot.x(s.reversedAt), plot.top + plot.height, INK.text, 1, [3, 3]);
      }
      drawCurve(ctx, plot, s.out.map((v, k) => [k * slice, v]), INK.entropy, 2);
      if (s.phase !== 'out') {
        const course = s.back.map((v, k) => [s.reversedAt + k * slice, v] as [number, number]);
        drawCurve(ctx, plot, course.slice(0, s.wentAt === Infinity ? undefined : s.wentAt + 1), INK.entropy, 2);
        if (s.wentAt < Infinity) drawCurve(ctx, plot, course.slice(s.wentAt), INK.accent, 2);
      }
      if (s.phase !== 'out') label(ctx, 'reversed', plot.x(s.reversedAt), plot.top + plot.height - 10, INK.text, 'center');
      disc(ctx, plot.x(t), plot.y(now), 4, INK.text);
    },
    [tick, n, start, arithmetic],
  );

  const home = s.restored === 4 * n;
  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className="h-[250px] w-full cursor-pointer sm:h-[340px]"
          role="img"
          aria-label={`${n} discs in a box, ${s.phase === 'out' ? 'spreading' : 'with every velocity reversed'}. Tap a disc to choose which one to nudge.`}
          onClick={(e) => {
            if (s.phase !== 'out') return;
            const [x, y] = pointerPos(e);
            const f = frameOf(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
            const gx = (x - f.x) / f.scale / GRAIN;
            const gy = (f.y - y) / f.scale / GRAIN;
            let best = 0;
            for (let i = 1; i < gas.n; i++) if (Math.hypot(gas.x[i] - gx, gas.y[i] - gy) < Math.hypot(gas.x[best] - gx, gas.y[best] - gy)) best = i;
            s.chosen = best;
            if (nudgeBy < 0) setNudgeBy(1e-6);
            redraw();
          }}
        />
        <canvas ref={chartRef} className="h-[220px] w-full" role="img" aria-label={`Coarse-grained entropy of the positions against time, now ${fixed(now, 0)} k; evenly spread it would be ${fixed(plateau, 0)} k.`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={reverse} disabled={s.phase !== 'out' || s.out.length < 2}>
            Reverse all velocities
          </ActionButton>
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => advance((2.001 * slice) / rate)}
            onReset={() => rebuild()}
            resetLabel="Start again"
          />
          <ActionButton onClick={() => rebuild({}, true)}>Another gas</ActionButton>
          <OptionGroup options={RATES} value={rate} onValueChange={setRate} aria-label="Speed of the simulation" />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Start from</span>
          <OptionGroup
            options={STARTS}
            value={start}
            onValueChange={(value) => {
              setStart(value);
              rebuild({ start: value });
            }}
            aria-label="Where the discs start"
          />
          <OptionGroup
            options={COUNTS}
            value={n}
            onValueChange={(value) => {
              setN(value);
              rebuild({ n: value });
            }}
            aria-label="Number of discs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Reverse</span>
          <OptionGroup options={TIMES} value={auto} onValueChange={setAuto} aria-label="When to reverse the velocities" />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>On reversing, shift one disc by this much of its radius (tap a disc to choose it)</span>
          <OptionGroup
            options={NUDGES}
            value={nudgeBy}
            onValueChange={setNudgeBy}
            aria-label="Size of the nudge given to one disc"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Arithmetic</span>
          <OptionGroup
            options={ARITHMETIC}
            value={arithmetic}
            onValueChange={(value) => {
              setArithmetic(value);
              rebuild({ arithmetic: value });
            }}
            aria-label="Arithmetic and walls"
          />
          <ToggleButton pressed={grid} onPressedChange={setGrid} tone="purple">
            Show the counting cells
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(now, 0)} k`} label={`entropy of positions (evenly spread: ${fixed(plateau, 0)} k)`} tone="purple" />
          <DemoStat value={s.phase === 'out' ? '—' : trueReturn ? `${astray} of ${n}` : '—'} label="discs more than a radius off the true way back" tone="rose" />
          <DemoStat value={s.restored < 0 ? '—' : `${s.restored} of ${4 * n}`} label="coordinates and velocities restored, to the last digit" tone="teal" alarming={s.restored >= 0 && !home} />
          <DemoStat value={`${fixed(100 * drift, 3)}%`} label={gas.bath === null ? 'energy change since the start' : 'energy change (the walls give and take)'} tone="orange" />
        </div>
        <DemoCallout tone={home ? 'teal' : undefined}>
          {s.phase === 'out' &&
            (s.out.length < 60
              ? 'The gas is spreading. When it looks thoroughly mixed, reverse every velocity.'
              : t >= LONGEST
                ? 'Spread, and stopped. Nothing in the picture remembers where it came from; or does it? Reverse every velocity.'
                : 'Still spreading, or spread already. Nothing in the picture seems to remember where it came from. Reverse every velocity, and see.')}
          {s.phase === 'back' &&
            (gas.bath !== null
              ? 'The walls are shaken by atoms of their own, whose motion was not reversed. Every disc that has touched a wall goes wrong, and takes its neighbours with it.'
              : astray === 0
                ? 'On the way back, every collision is happening in reverse. All are perfectly legal, and the entropy follows its own mirror image down.'
                : `${astray} discs have left the true way back (hollow rings mark where they should be). Each one that strays misses a collision, and spoils another.`)}
          {s.phase === 'beyond' &&
            (s.back.length > s.out.length
              ? home
                ? 'Past the start, and spreading again: run backwards from the special moment, entropy grows just the same. Nothing in the laws chose the other direction.'
                : 'Still running. Waiting longer will not bring the gas home.'
              : home
                ? `Every coordinate restored, all ${4 * n} of them, to the last digit. The entropy went down by itself and no law was broken. Press Play to carry on past the start.`
                : astray === 0
                  ? `The gas is home to the eye, though not to the last digit: ${s.restored} of ${4 * n} numbers match. There was not enough time for the error to grow.`
                  : `${now < (plateau + 2 * s.out[0]) / 3 ? `The crowd is roughly where it began, but ${astray} of its ${n} discs are out of place, and another moment of delay would have lost them all.` : 'The gas has not come home.'} ${arithmetic === 'float' ? 'Rounding in the sixteenth digit was enough.' : arithmetic === 'bath' ? 'Its walls would have to be reversed too, and whatever they touch.' : `One disc was out of place by ${sig(s.shift / gas.radius, 2)} of a radius.`} Motions that unmix are legal, and surrounded on every side by motions that do not.`)}
        </DemoCallout>
        <Legend>
          <Key colour={INK.entropy}>entropy of positions, counted in cells</Key>
          <Key colour={INK.exact} dashed>
            mirror image of the way out
          </Key>
          <Key colour={INK.accent}>astray by more than a radius, and the entropy once any disc is</Key>
          <Key colour={INK.measured}>discs</Key>
        </Legend>
        <DemoNote>
          Flat gas, k = 1, temperature 1, box 1.5 by 1; soft discs that push when closer than 2.5 radii, moved by the velocity Verlet rule. Its energy wobbles by about
          a part in a thousand. Positions are whole multiples of 2<sup>−50</sup> of the box height, so adding a step and taking it away
          again loses nothing. The entropy is k times the logarithm of the number of ways to deal the labelled discs into {CELL_COLS * CELL_ROWS} cells as they are now; it ignores
          velocities, and that is where the memory of the start is kept. The hollow circles are known only because the outward trip was recorded.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
