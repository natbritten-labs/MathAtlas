'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import {
  type Method,
  FORCE_EVALUATIONS,
  METHODS,
  advance,
  advanceMeasuring,
  levelCurves,
  perihelionTurn,
  place,
  planetOrbit,
  polygonArea,
  problemEnergy,
  shadowEnergy,
  stepVolumeRatio,
} from '@/lib/mechanics/hamiltonian';
import { GM_SUN } from '@/lib/mechanics/orbits';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { drawSun } from '../Orbits/shared';
import { Key, Legend, line, useRedraw } from '../Oscillations/shared';
import { DEG, TWO_PI, clipped, strokeCurves } from './shared';
import { ECCENTRICITY, METHOD_INK, METHOD_NAME, MILESTONES, RIGS, type Rig, type RigId, lost } from './rigs';

/**
 * Four integrators on one Hamiltonian, from one start, with one step size:
 * their phase-space trails, their energies, the area of a small blob carried
 * along, and what is left after a million periods.
 */

const TRAIL = 700;
const CHART = 6000;
const BLOB = 240;
/** The pendulum shears its blob until a polygon cannot describe it; give up after this many periods. */
const BLOB_PERIODS = 12;

interface Run {
  y: Float64Array;
  trail: number[];
  /** (E − E₀)/|E₀| after each step, parallel to `times`. */
  error: number[];
  lost: boolean;
  blobs: Float64Array[];
}

interface Live {
  runs: Record<Method, Run>;
  /** Steps taken since the start (or since the last skip), and periods skipped. */
  steps: number;
  skipped: number;
  times: number[];
  blobOn: boolean;
}

function newRun(rig: Rig): Run {
  const r = 0.16;
  return {
    y: Float64Array.from(rig.start),
    trail: [],
    error: [],
    lost: false,
    blobs:
      rig.problem.dof === 1
        ? Array.from({ length: BLOB }, (_, i) => {
            const a = (TWO_PI * i) / BLOB;
            return Float64Array.from([rig.start[0] + r * rig.scale[0] * Math.cos(a), rig.start[1] + r * rig.scale[1] * Math.sin(a)]);
          })
        : [],
  };
}

function newLive(rig: Rig): Live {
  return {
    runs: { euler: newRun(rig), rk4: newRun(rig), symplectic: newRun(rig), leapfrog: newRun(rig) },
    steps: 0,
    skipped: 0,
    times: [],
    blobOn: rig.problem.dof === 1,
  };
}

/** Area of a carried blob; a run of vertices [q, p]. */
function blobArea(blobs: Float64Array[]): number {
  return polygonArea(blobs.map((v) => v[0]), blobs.map((v) => v[1]));
}

/** "1 − 1.4 × 10⁻⁸", or "1" when the difference is below what the differencing can see. */
function nearOne(value: number, floor: number): string {
  const d = value - 1;
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(d) < floor) return '1';
  if (Math.abs(d) > 1e-3) return fixed(value, 4);
  return `1 ${d < 0 ? '−' : '+'} ${sig(Math.abs(d), 2)}`;
}

const percent = (v: number) => {
  const a = Math.abs(v) * 100;
  const s = v < 0 ? '−' : '+';
  if (a > 1e6) return `${s}${sig(a, 2)}%`;
  if (a >= 10) return `${s}${Math.round(a).toLocaleString('en-US')}%`;
  if (a >= 0.01) return `${s}${fixed(a, 2)}%`;
  return a < 1e-8 ? '0%' : `${s}${sig(a, 2)}%`;
};

type Table = Record<Method, (number | null)[]>;
const emptyTable = (): Table => ({
  euler: [null, null, null, null],
  rk4: [null, null, null, null],
  symplectic: [null, null, null, null],
  leapfrog: [null, null, null, null],
});

interface Job {
  kind: 'table' | 'skip';
  /** Work still to do, in order. */
  tasks: { method: Method; milestone: number; steps: number }[];
  y: Record<Method, Float64Array>;
  dead: Record<Method, boolean>;
  total: number;
  done: number;
}

const SKIP = 100_000;

const ZOOMS = [
  { value: 2, label: '± 200%' },
  { value: 0.2, label: '± 20%' },
  { value: 0.02, label: '± 2%' },
  { value: 0.0002, label: '± 0.02%' },
];

export function HonestSimulations() {
  const [rigId, setRigId] = useState<RigId>('spring');
  const [x, setX] = useState(RIGS.spring.x.start);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(0.5);
  const [zoom, setZoom] = useState(0.2);
  const [showShadow, setShowShadow] = useState(true);
  const [showBlob, setShowBlob] = useState(true);
  const [working, setWorking] = useState(false);
  const [table, setTable] = useState<Table>(emptyTable);
  const [tick, redraw] = useRedraw();

  const rig = RIGS[rigId];
  const h = x / rig.omega;
  const perPeriod = TWO_PI / x;
  const live = useRef<Live>(newLive(rig));
  const job = useRef<Job | null>(null);
  const carry = useRef(0);

  const reset = (next: Rig) => {
    live.current = newLive(next);
    job.current = null;
    carry.current = 0;
    setWorking(false);
    setTable(emptyTable());
    redraw();
  };

  const step = (n: number) => {
    const l = live.current;
    for (let k = 0; k < n; k++) {
      l.steps++;
      if (rig.id === 'pendulum' && l.steps > BLOB_PERIODS * perPeriod) l.blobOn = false;
      l.times.push(l.skipped + l.steps / perPeriod);
      for (const method of METHODS) {
        const run = l.runs[method];
        if (!run.lost) {
          advance(rig.problem, method, run.y, h, 1);
          run.lost = lost(rig, run.y);
          if (l.blobOn) for (const v of run.blobs) advance(rig.problem, method, v, h, 1);
        }
        run.error.push(run.lost ? NaN : (problemEnergy(rig.problem, run.y) - rig.e0) / Math.abs(rig.e0));
        run.trail.push(rig.system ? place(rig.system, run.y[0]) : run.y[0], run.y[1]);
        if (run.trail.length > 2 * TRAIL) run.trail.splice(0, run.trail.length - 2 * TRAIL);
      }
    }
    if (l.times.length > CHART) {
      const drop = l.times.length - CHART + 1000;
      l.times.splice(0, drop);
      for (const method of METHODS) l.runs[method].error.splice(0, drop);
    }
    redraw();
  };
  useAnimationLoop((dt) => {
    carry.current += dt * speed * perPeriod;
    const n = Math.min(120, Math.floor(carry.current));
    carry.current = Math.min(carry.current - n, 1);
    if (n > 0) step(n);
  }, running && !working);

  const startJob = (kind: Job['kind']) => {
    const l = live.current;
    const y = {} as Job['y'];
    const dead = {} as Job['dead'];
    for (const m of METHODS) {
      y[m] = kind === 'skip' ? l.runs[m].y : Float64Array.from(rig.start);
      dead[m] = kind === 'skip' ? l.runs[m].lost : false;
    }
    const tasks: Job['tasks'] = [];
    const round = (periods: number) => Math.round(periods * perPeriod);
    if (kind === 'skip') for (const method of METHODS) tasks.push({ method, milestone: -1, steps: round(SKIP) });
    else {
      // Each milestone is judged over the last whole period before it.
      MILESTONES.forEach((m, k) => {
        const before = k ? round(MILESTONES[k - 1]) : 0;
        for (const method of METHODS) tasks.push({ method, milestone: k, steps: round(m) - before - round(1) });
      });
    }
    job.current = { kind, tasks, y, dead, total: tasks.reduce((s, t) => s + t.steps * FORCE_EVALUATIONS[t.method], 0), done: 0 };
    if (kind === 'table') setTable(emptyTable());
    setWorking(true);
  };

  useChunkedLoop(
    (budgetMs) => {
      const j = job.current;
      if (!j) return false;
      const from = performance.now();
      while (j.tasks.length && performance.now() - from < budgetMs) {
        const task = j.tasks[0];
        const y = j.y[task.method];
        const cost = FORCE_EVALUATIONS[task.method];
        if (j.dead[task.method]) {
          j.done += task.steps * cost;
          task.steps = 0;
        } else if (task.steps > 0) {
          const n = Math.min(4000, task.steps);
          advance(rig.problem, task.method, y, h, n);
          task.steps -= n;
          j.done += n * cost;
          if (lost(rig, y)) j.dead[task.method] = true;
        }
        if (task.steps > 0) continue;
        if (task.milestone >= 0) {
          const { method, milestone } = task;
          const worst = j.dead[method] ? Infinity : advanceMeasuring(rig.problem, method, y, h, Math.round(perPeriod), rig.e0);
          setTable((old) => ({ ...old, [method]: old[method].map((v, i) => (i === milestone ? worst : v)) }));
        }
        j.tasks.shift();
      }
      redraw();
      return j.tasks.length > 0;
    },
    working,
    {
      budgetMs: 12,
      onDone: () => {
        const j = job.current;
        if (j && j.kind === 'skip') {
          const l = live.current;
          l.skipped += SKIP + l.steps / perPeriod;
          l.steps = 0;
          l.times = [];
          l.blobOn = false;
          for (const m of METHODS) {
            const run = l.runs[m];
            run.lost = j.dead[m] || lost(rig, run.y);
            run.trail = [];
            run.error = [];
          }
        }
        job.current = null;
        setWorking(false);
        redraw();
      },
    },
  );

  const trueCurve = useMemo(
    () => (rig.H ? levelCurves(rig.H, [-rig.q, rig.q], [-rig.p, rig.p], 140, 140, [rig.e0])[0] : []),
    [rig],
  );
  const shadows = useMemo(() => {
    if (!rig.system) return null;
    const { system } = rig;
    const exact = rig.id === 'spring';
    const curve = (method: 'symplectic' | 'leapfrog') => {
      const f = (q: number, p: number) => shadowEnergy(system, method, h, q, p, exact);
      return levelCurves(f, [-rig.q, rig.q], [-rig.p, rig.p], 140, 140, [f(rig.start[0], rig.start[1])])[0];
    };
    return { symplectic: curve('symplectic'), leapfrog: curve('leapfrog') };
  }, [rig, h]);
  const ratios = useMemo(() => {
    const out = {} as Record<Method, number>;
    for (const m of METHODS) out[m] = stepVolumeRatio(rig.problem, m, rig.start, h, rig.scale);
    return out;
  }, [rig, h]);
  const turns = useMemo(() => {
    if (rig.id !== 'planet') return null;
    const out = {} as Record<Method, number>;
    for (const m of METHODS) out[m] = m === 'euler' ? NaN : perihelionTurn(GM_SUN, m, rig.start, h, 1, 5) / DEG;
    return out;
  }, [rig, h]);

  const l = live.current;
  const now = l.skipped + l.steps / perPeriod;

  const panelsRef = useCanvas(
    (ctx, width, height) => {
      const cols = width >= 720 ? 4 : 2;
      const rows = 4 / cols;
      const w = width / cols;
      const ht = height / rows;
      METHODS.forEach((method, k) => {
        const left = (k % cols) * w;
        const top = Math.floor(k / cols) * ht;
        const run = l.runs[method];
        const colour = METHOD_INK[method];
        ctx.save();
        ctx.translate(left, top);
        // Equal scales for the planet's orbit and for the spring's circle.
        const inner = Math.min(w - 16, ht - 62);
        const side = { left: (w - inner) / 2, right: (w - inner) / 2, top: 28, bottom: ht - 28 - inner };
        const plot = makePlot(w, ht, [-rig.q, rig.q], [-rig.p, rig.p], side);
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);
        line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.grid);
        line(ctx, plot.x(0), plot.top, plot.x(0), plot.top + plot.height, INK.grid);
        label(ctx, METHOD_NAME[method], w / 2, 13, colour, 'center');
        if (rig.id === 'planet') {
          const a = 1;
          const b = Math.sqrt(1 - ECCENTRICITY * ECCENTRICITY);
          const ellipse: [number, number][] = Array.from({ length: 121 }, (_, i) => {
            const u = (TWO_PI * i) / 120;
            return [a * (Math.cos(u) - ECCENTRICITY), b * Math.sin(u)];
          });
          drawCurve(ctx, plot, ellipse, INK.exact, 1.5, [5, 4]);
          drawSun(ctx, plot.x(0), plot.y(0), 4);
        } else {
          strokeCurves(ctx, plot, trueCurve, INK.exact, 1.5, [5, 4]);
          if (showShadow && shadows && (method === 'symplectic' || method === 'leapfrog')) {
            strokeCurves(ctx, plot, shadows[method], INK.text, 1.25);
          }
        }
        clipped(ctx, plot, () => {
          ctx.strokeStyle = colour;
          ctx.lineWidth = rig.id === 'planet' ? 1 : 1.25;
          ctx.globalAlpha = 0.75;
          ctx.beginPath();
          let last = NaN;
          for (let i = 0; i < run.trail.length; i += 2) {
            const q = run.trail[i];
            const jump = rig.system?.periodic && Math.abs(q - last) > Math.PI;
            if (i === 0 || jump || !Number.isFinite(q)) ctx.moveTo(plot.x(q), plot.y(run.trail[i + 1]));
            else ctx.lineTo(plot.x(q), plot.y(run.trail[i + 1]));
            last = q;
          }
          ctx.stroke();
          ctx.globalAlpha = 1;
          if (perPeriod < 140) {
            const from = Math.max(0, run.trail.length - 2 * Math.round(perPeriod));
            for (let i = from; i < run.trail.length; i += 2) disc(ctx, plot.x(run.trail[i]), plot.y(run.trail[i + 1]), 1.6, colour);
          }
          if (showBlob && l.blobOn && !run.lost) {
            // The blob is drawn about the place its middle has wrapped to.
            const shift = rig.system ? place(rig.system, run.y[0]) - run.y[0] : 0;
            ctx.beginPath();
            run.blobs.forEach((v, i) => {
              if (i) ctx.lineTo(plot.x(v[0] + shift), plot.y(v[1]));
              else ctx.moveTo(plot.x(v[0] + shift), plot.y(v[1]));
            });
            ctx.closePath();
            ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
            ctx.fill();
            ctx.strokeStyle = INK.text;
            ctx.stroke();
          }
          if (!run.lost) {
            const q = rig.system ? place(rig.system, run.y[0]) : run.y[0];
            disc(ctx, plot.x(q), plot.y(run.y[1]), 5, colour);
          }
          if (rig.id === 'planet' && !run.lost) {
            const el = planetOrbit(GM_SUN, run.y);
            if (el.bound) {
              const length = Math.min(0.9, el.a * (1 - el.eccentricity));
              const dx = plot.x(length * Math.cos(el.argument)) - plot.x(0);
              const dy = plot.y(length * Math.sin(el.argument)) - plot.y(0);
              arrow(ctx, plot.x(0), plot.y(0), dx, dy, INK.text, 1.5);
            }
          }
        });
        if (rig.id !== 'planet') {
          label(ctx, rig.id === 'pendulum' ? 'θ' : 'q', plot.left + plot.width - 8, plot.y(0) - 9, INK.dim, 'center');
          label(ctx, 'p', plot.x(0) + 9, plot.top + 9, INK.dim, 'center');
        }
        const e = (problemEnergy(rig.problem, run.y) - rig.e0) / Math.abs(rig.e0);
        const below = plot.top + plot.height + 13;
        const gone = run.lost ? (rig.id === 'planet' ? 'escaped' : 'lost: energy × 10¹² or more') : `energy ${percent(e)}`;
        label(ctx, gone, w / 2, below, run.lost ? INK.heat : INK.conserved, 'center');
        if (l.blobOn && !run.lost) label(ctx, `blob area ${percent(blobArea(run.blobs) / blobArea(newRun(rig).blobs) - 1)}`, w / 2, below + 15, INK.text, 'center');
        else if (rig.id === 'planet' && !run.lost) {
          const el = planetOrbit(GM_SUN, run.y);
          label(ctx, el.bound ? `size a = ${fixed(el.a, 3)} AU` : 'no longer bound', w / 2, below + 15, INK.text, 'center');
        }
        ctx.restore();
      });
    },
    [tick, rigId, x, showBlob, showShadow],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const span = 12;
      const end = Math.max(l.skipped + span, now);
      const plot = makePlot(width, height, [end - span, end], [-zoom, zoom], { left: 62, right: 30, top: 12, bottom: 38 });
      const ticks: number[] = [];
      for (let t = Math.ceil((end - span) / 2) * 2; t <= end; t += 2) ticks.push(t);
      drawAxes(ctx, plot, ticks, [-zoom, -zoom / 2, 0, zoom / 2, zoom], {
        xLabel: rig.id === 'planet' ? 'years (orbits)' : rig.id === 'pendulum' ? 'periods of a small swing' : 'periods',
        yLabel: 'energy error',
        fmtX: (v) => Math.round(v).toLocaleString('en-US'),
        fmtY: (v) => (v === 0 ? '0' : `${v < 0 ? '−' : '+'}${sig(Math.abs(v) * 100, 2)}%`),
      });
      for (const method of METHODS) {
        const error = l.runs[method].error;
        const pts: [number, number][] = [];
        for (let i = Math.max(0, l.times.length - Math.ceil(span * perPeriod) - 2); i < l.times.length; i++) pts.push([l.times[i], error[i]]);
        drawCurve(ctx, plot, pts, METHOD_INK[method], 1.75);
      }
    },
    [tick, rigId, x, zoom],
  );

  const hasTable = METHODS.some((m) => table[m].some((v) => v !== null));
  const longRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-0.2, 6.2], [-10, 1.5], { left: 62, right: 14, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [0, 2, 4, 6], [-10, -8, -6, -4, -2, 0], {
        xLabel: 'periods simulated',
        yLabel: 'energy error',
        fmtX: (v) => (v ? `10^${v}` : '1'),
        fmtY: (v) => (v ? `10^{${v < 0 ? '−' : ''}${Math.abs(v)}}` : '1'),
      });
      for (const method of METHODS) {
        const pts: [number, number][] = [];
        table[method].forEach((v, k) => {
          if (v !== null && v > 0) pts.push([2 * k, Math.max(-10, Math.min(1.5, Number.isFinite(v) ? Math.log10(v) : 9))]);
        });
        drawCurve(ctx, plot, pts, METHOD_INK[method], 1.75);
        for (const [a, b] of pts) disc(ctx, plot.x(a), plot.y(b), 4, METHOD_INK[method]);
      }
    },
    [table, hasTable],
  );

  const progress = job.current ? job.current.done / Math.max(1, job.current.total) : 0;
  const measure = rig.problem.dof === 1 ? 'area' : 'volume';
  const floor = rig.id === 'planet' ? 1e-8 : 1e-9;
  const cell = (v: number | null) => (v === null ? '·' : !Number.isFinite(v) ? (rig.id === 'planet' ? 'escaped' : 'lost') : sig(v, 2));

  let story: React.ReactNode;
  if (rig.id === 'planet')
    story = hasTable
      ? 'Euler’s planet spirals out and is lost. Runge–Kutta’s orbit slowly shrinks, and at coarse steps it ends by falling in and being flung out. Leapfrog’s keeps its size and shape, wobbling within a band, but its closest point turns: an error in timing, not in energy.'
      : 'All four start on the same ellipse. Watch Euler’s planet spiral outwards at once, and watch the arrow to the closest point turn slowly in the leapfrog panel while the orbit keeps its size and shape.';
  else if (x > 0.6)
    story = `Only ${fixed(perPeriod, 0)} steps in each cycle, far too few for accuracy. Euler explodes and Runge–Kutta sinks towards the centre, while the symplectic pair trace the wrong curve but stay close to it.`;
  else
    story =
      rig.id === 'spring'
        ? `Each Euler step multiplies the energy by 1 + x² = ${fixed(1 + x * x, 4)}, so it grows without limit however small the step. Each Runge–Kutta step loses about x⁶/72 = ${sig(x ** 6 / 72, 2)} of it: tiny, but always a loss. The symplectic pair wobble within a band and never drift.`
        : 'Euler’s swing grows until it goes over the top. Runge–Kutta loses energy too slowly to see here, but it always loses. The symplectic pair wobble within a band and never drift; their trails follow the white curves, the level curves of a slightly different energy.';

  return (
    <DemoFrame>
      <canvas
        ref={panelsRef}
        className="h-[500px] w-full md:h-[300px] lg:h-[320px]"
        role="img"
        aria-label={`Four integrators on the same ${rig.label.toLowerCase()}, side by side, after ${fixed(now, 0)} periods with ${fixed(perPeriod, 0)} steps in each.`}
      />
      <canvas
        ref={chartRef}
        className="h-[220px] w-full border-t border-white/10"
        role="img"
        aria-label="Energy error of the four integrators against time"
      />
      <DemoControls>
        <OptionGroup
          options={(Object.keys(RIGS) as RigId[]).map((id) => ({ value: id, label: RIGS[id].label }))}
          value={rigId}
          onValueChange={(id) => {
            setRigId(id);
            setX(RIGS[id].x.start);
            reset(RIGS[id]);
            setRunning(true);
          }}
          aria-label="System"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Step size x = ωΔt"
            value={x}
            displayValue={`${fixed(x, 2)}: ${fixed(perPeriod, 0)} steps a cycle, Δt = ${
              rig.id === 'planet' ? `${fixed(h * 365.25, 2)} days` : `${fixed(h, 3)} s`
            }`}
            min={rig.x.min}
            max={rig.x.max}
            step={rig.x.step}
            onValueChange={(value) => {
              setX(value);
              reset(rig);
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Periods per second</span>
            <OptionGroup
              options={[
                { value: 0.15, label: '0.15' },
                { value: 0.5, label: '0.5' },
                { value: 3, label: '3' },
                { value: 15, label: '15' },
              ]}
              value={speed}
              onValueChange={setSpeed}
              aria-label="Periods per second"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setRunning((r) => !r)} disabled={working} primary={!running}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => step(1)} disabled={running || working}>
            One step
          </ActionButton>
          <ActionButton onClick={() => reset(rig)}>Reset</ActionButton>
          {rig.problem.dof === 1 && (
            <>
              <ToggleButton pressed={showBlob} onPressedChange={setShowBlob}>
                Carry a blob
              </ToggleButton>
              <ToggleButton pressed={showShadow} onPressedChange={setShowShadow}>
                Shadow curves
              </ToggleButton>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Energy chart</span>
          <OptionGroup options={ZOOMS} value={zoom} onValueChange={setZoom} aria-label="Range of the energy chart" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => startJob('skip')} disabled={working} primary>
            Skip ahead 10⁵ periods
          </ActionButton>
          <ActionButton onClick={() => startJob('table')} disabled={working} primary>
            Fill the table to 10⁶ periods
          </ActionButton>
          {working && (
            <>
              <ActionButton
                onClick={() => {
                  // A half-finished skip leaves the four runs at different times.
                  const skipping = job.current?.kind === 'skip';
                  job.current = null;
                  setWorking(false);
                  if (skipping) reset(rig);
                }}
              >
                Stop
              </ActionButton>
              <span className="text-xs text-muted-foreground">{fixed(progress * 100, 0)}% done</span>
            </>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={now < 1000 ? fixed(now, 1) : Math.round(now).toLocaleString('en-US')} label="periods simulated" />
          <DemoStat value={nearOne(ratios.euler, floor)} label={`Euler: ${measure} factor of one step`} tone="orange" />
          <DemoStat value={nearOne(ratios.leapfrog, floor)} label={`leapfrog: ${measure} factor of one step`} tone="emerald" />
          <DemoStat
            value={rig.id === 'spring' ? `1 + x^2 = ${fixed(1 + x * x, 4)}` : '1'}
            label={rig.id === 'spring' ? 'formula for Euler on a spring' : 'what Liouville’s theorem requires'}
            tone="teal"
          />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs tabular-nums">
            <caption className="sr-only">Cost, area factor and energy error of each method</caption>
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-medium">Method</th>
                <th className="py-1 pr-3 font-medium">Forces per step</th>
                <th className="py-1 pr-3 font-medium">{rig.problem.dof === 1 ? 'Area' : 'Volume'} factor of one step</th>
                {turns && <th className="py-1 pr-3 font-medium">Closest point turns, per orbit</th>}
                <th className="py-1 pr-3 font-medium">Energy error after 1 period</th>
                <th className="py-1 pr-3 font-medium">10² periods</th>
                <th className="py-1 pr-3 font-medium">10⁴ periods</th>
                <th className="py-1 pr-3 font-medium">10⁶ periods</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {METHODS.map((m) => (
                <tr key={m} className="border-t">
                  <td className="py-1.5 pr-3 font-sans" style={{ color: METHOD_INK[m] }}>
                    {METHOD_NAME[m]}
                  </td>
                  <td className="py-1.5 pr-3">{FORCE_EVALUATIONS[m]}</td>
                  <td className="py-1.5 pr-3">{nearOne(ratios[m], floor)}</td>
                  {turns && <td className="py-1.5 pr-3">{Number.isFinite(turns[m]) ? `${fixed(turns[m], 3)}°` : '—'}</td>}
                  {table[m].map((v, k) => (
                    <td key={MILESTONES[k]} className="py-1.5 pr-3">
                      {cell(v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {hasTable && (
          <canvas
            ref={longRef}
            className="h-[220px] w-full rounded-lg"
            role="img"
            aria-label="Energy error of each method after 1, 100, 10,000 and 1,000,000 periods, on logarithmic scales"
          />
        )}
        <DemoCallout>{story}</DemoCallout>
        <Legend>
          {METHODS.map((m) => (
            <Key key={m} colour={METHOD_INK[m]}>
              {METHOD_NAME[m]}
            </Key>
          ))}
          <Key colour={INK.exact} dashed>
            {rig.id === 'planet' ? 'true orbit' : 'true level curve of H'}
          </Key>
          {rig.id !== 'planet' && <Key colour={INK.text}>shadow curve, and the blob</Key>}
          {rig.id === 'planet' && <Key colour={INK.text}>direction of the closest point</Key>}
        </Legend>
        <DemoNote>
          {rig.id === 'spring' && 'A 1 kg mass on a 1 N/m spring, pulled 1 m: the cycle takes 6.28 s. '}
          {rig.id === 'pendulum' &&
            'A 1 kg mass on a massless 2 m rod, let go at 100°. The step is measured against a small swing, which takes 2.84 s; this one takes about a quarter longer. '}
          {rig.id === 'planet' && 'An orbit with semi-major axis 1 AU and eccentricity 0.4, a year long; the picture is the orbit, not phase space, which has four dimensions here. '}
          Each dot is one step. An entry in the table is the largest relative energy error during the last period before that time. “1” in the
          {measure} column means 1 to {rig.id === 'planet' ? 'eight' : 'nine'} digits, measured by differencing; for the symplectic pair it can be
          proved to be exactly 1.{' '}
          {rig.id === 'spring'
            ? 'The shadow curves are exact for a spring.'
            : rig.id === 'pendulum'
              ? 'The shadow curves are calculated to second order in the step, so at coarse steps they are only approximate. The area factor is measured at the starting state; Euler’s varies from place to place, below 1 beyond 90° and above 1 within it. The carried blob is a polygon of 240 points, dropped after 12 periods, when it is too stretched for that to be accurate. '
              : 'With the coarsest steps even the symplectic guarantee weakens: it holds well only while a step is short compared with the fastest part of the motion.'}{' '}
          Elsewhere in this module, motion without friction that runs for a long time (springs, pendulums, orbits) uses leapfrog, and anything with
          friction, drag, driving or a tumbling body uses Runge–Kutta with a small step.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
