'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import {
  type EinsteinResult,
  type EinsteinTrial,
  bathFriction,
  createEinsteinTrial,
  createThinBath,
  einsteinResult,
  runEinsteinTrial,
  stepThinBath,
} from '@/lib/thermo/brownian';
import { errorDot, useGasLoop, useVisible } from '../Gas/shared';
import { INK, arrow, disc, drawAxes, drawCurve, heatColour, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useRedraw } from '../SecondLaw/shared';
import { GRAIN } from './shared';

/** Pull a grain through a gas, and leave one alone: steady speed per force against spread, and their ratio. */

interface Setup {
  T: number;
  contact: number;
}
const DEFAULT: Setup = { T: 1, contact: 0.08 };
const MASS = 12;
const SMALL = 0.008;
const STRETCHES = 420;
/** Temperatures and sizes for the survey. */
const SURVEY: [number, number][] = [
  [0.5, 0.06],
  [0.5, 0.11],
  [1, 0.06],
  [1, 0.11],
  [1.5, 0.06],
  [1.5, 0.11],
  [2, 0.06],
  [2, 0.11],
];
const SIZES = [0.06, 0.11];
const SIZE_INK = [INK.cold, INK.energy];

function make({ T, contact }: Setup, seed: number) {
  const bath = createThinBath({ n: 240, side: 1, contact, M: MASS, T, seed });
  return { bath, seed, trail: [] as [number, number][], wait: 0, from: [0, 0, 0] as [number, number, number], counting: false, spins: 0 };
}

export function PullPanel() {
  const [setup, setSetup] = useState(DEFAULT);
  /** Steady pull to the right, as a share of the largest. */
  const [pull, setPull] = useState(0.5);
  const [held, setHeld] = useState<[number, number] | null>(null);
  const [running, setRunning] = useState(true);
  const [surveying, setSurveying] = useState(true);
  const [visible, watch] = useVisible();
  const [surveyTick, surveyed] = useRedraw();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(DEFAULT, 3);
  const s = sim.current;
  const survey = useRef<{ results: { T: number; contact: number; r: EinsteinResult }[]; trial: EinsteinTrial | null; round: number }>({ results: [], trial: null, round: 0 });

  const friction = bathFriction(s.bath);
  const tau = MASS / friction;
  // The largest force would pull it along at a third of a disc's thermal speed.
  const full = 0.25 * Math.sqrt(setup.T) * friction;

  const restartAverage = () => {
    s.counting = false;
    s.wait = 5 * tau;
  };
  const step = (h: number) => {
    const { bath } = s;
    const fx = held ? (held[0] / 90) * full : pull * full;
    const fy = held ? (-held[1] / 90) * full : 0;
    if (fx !== bath.fx || fy !== bath.fy) {
      bath.fx = fx;
      bath.fy = fy;
      restartAverage();
    }
    stepThinBath(bath, h);
    s.trail.push([bath.X, bath.Y]);
    if (s.trail.length > 900) s.trail.shift();
    if (s.wait > 0) s.wait -= h;
    else if (!s.counting) {
      s.counting = true;
      s.from = [bath.t, bath.X, bath.Y];
    }
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, 0.6, 1 / 120);

  useChunkedLoop(
    (budget) => {
      const v = survey.current;
      const deadline = performance.now() + budget;
      while (performance.now() < deadline) {
        if (!v.trial) {
          if (v.results.length >= SURVEY.length) {
            surveyed();
            return false;
          }
          const [T, contact] = SURVEY[v.results.length];
          v.trial = createEinsteinTrial(T, contact, 900 * v.round + 31 * v.results.length + 7);
        }
        runEinsteinTrial(v.trial);
        if (v.trial.squares.length >= STRETCHES) {
          v.results.push({ T: v.trial.T, contact: v.trial.contact, r: einsteinResult(v.trial) });
          v.trial = null;
        }
      }
      surveyed();
      return true;
    },
    surveying && visible,
    { budgetMs: 5, onDone: () => setSurveying(false) },
  );
  const again = () => {
    survey.current = { results: [], trial: null, round: survey.current.round + 1 };
    setSurveying(true);
    surveyed();
  };

  const rebuild = (part: Partial<Setup>) => {
    const next = { ...setup, ...part };
    setSetup(next);
    sim.current = make(next, s.seed + 1);
    redraw();
  };

  const bathRef = useCanvas(
    (ctx, w, h) => {
      const { bath } = s;
      const scale = h / 0.9;
      const cx = w / 2;
      const cy = h / 2;
      // The camera rides with the grain; a fixed lattice of marks shows the motion.
      ctx.fillStyle = INK.grid;
      const gap = 0.25;
      for (let gx = Math.floor((bath.X - cx / scale) / gap); gx * gap < bath.X + cx / scale; gx++) {
        for (let gy = Math.floor((bath.Y - cy / scale) / gap); gy * gap < bath.Y + cy / scale; gy++) {
          ctx.fillRect(cx + (gx * gap - bath.X) * scale - 1.5, cy - (gy * gap - bath.Y) * scale - 1.5, 3, 3);
        }
      }
      const copies = Math.ceil(w / scale / 2 + 0.5);
      for (let i = 0; i < bath.n; i++) {
        let dx = bath.x[i] - bath.X;
        let dy = bath.y[i] - bath.Y;
        dx -= Math.round(dx);
        dy -= Math.round(dy);
        const colour = heatColour(Math.hypot(bath.vx[i], bath.vy[i]) / (2.5 * Math.sqrt(2 * setup.T)));
        for (let c = -copies; c <= copies; c++) {
          const px = cx + (dx + c) * scale;
          const py = cy - dy * scale;
          if (px < -8 || px > w + 8) continue;
          // Only the nearest copy can hit the grain; the others fade.
          ctx.globalAlpha = c === 0 ? 1 : 0.35;
          disc(ctx, px, py, Math.max(1.6, SMALL * scale), colour);
        }
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      s.trail.forEach(([x, y], i) => {
        const px = cx + (x - bath.X) * scale;
        const py = cy - (y - bath.Y) * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.strokeStyle = GRAIN;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, (bath.contact - SMALL) * scale, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      const [ax, ay] = held ?? [pull * 90, 0];
      if (Math.hypot(ax, ay) > 3) {
        arrow(ctx, cx, cy, ax, ay, INK.pressure, 3);
        label(ctx, 'pull', cx + ax, cy + ay - 12, INK.pressure, 'center');
      }
    },
    [tick, held, pull, setup],
  );
  const aimFrom = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const dx = x - e.currentTarget.clientWidth / 2;
    const dy = y - e.currentTarget.clientHeight / 2;
    const cap = Math.min(1, 90 / Math.max(1, Math.hypot(dx, dy)));
    setHeld([dx * cap, dy * cap]);
  };

  const { results, trial } = survey.current;
  const surveyRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 2.4], [0, 2.4], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2], [0, 0.5, 1, 1.5, 2], { xLabel: 'kT of the gas', yLabel: 'D/μ, measured' });
      drawCurve(ctx, plot, [[0, 0], [2.4, 2.4]], INK.exact, 2, [6, 4]);
      results.forEach(({ T, contact, r }) => {
        const k = SIZES.indexOf(contact);
        errorDot(ctx, plot, T + (k === 0 ? -0.03 : 0.03), r.ratio, r.rError, SIZE_INK[k], 4.5);
      });
      if (surveying) label(ctx, `measuring ${results.length + 1} of ${SURVEY.length}…`, plot.left + 10, plot.top + 14, INK.dim);
    },
    [surveyTick, surveying],
  );
  const tableRows = [...results];
  const current = trial ? einsteinResult(trial) : null;

  const { bath } = s;
  const elapsed = s.counting ? bath.t - s.from[0] : 0;
  const force = Math.hypot(bath.fx, bath.fy);
  const speed = elapsed > 0 && force > 0 ? ((bath.X - s.from[1]) * bath.fx + (bath.Y - s.from[2]) * bath.fy) / force / elapsed : NaN;
  const speedError = elapsed > 0 ? Math.sqrt((2 * setup.T) / friction / elapsed) : NaN;

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas
          ref={bathRef}
          className="h-[300px] w-full cursor-grab touch-none md:h-[360px]"
          role="img"
          aria-label="A grain in a gas of light discs, followed by the camera. Press and drag to pull it."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            aimFrom(e);
          }}
          onPointerMove={(e) => {
            if (held) aimFrom(e);
          }}
          onPointerUp={() => setHeld(null)}
          onPointerCancel={() => setHeld(null)}
        />
        <canvas ref={surveyRef} className="h-[260px] w-full md:h-[360px]" role="img" aria-label="Diffusion constant over mobility, measured, against temperature." />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.05)} onReset={() => rebuild({})}>
          <ActionButton onClick={() => setPull(0)}>Let go</ActionButton>
          <ActionButton onClick={again} disabled={surveying}>
            Measure them all again
          </ActionButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Steady pull" value={pull} displayValue={sig(pull * full, 2)} min={0} max={1} step={0.05} onValueChange={setPull} />
          <LabeledSlider label="Temperature" value={setup.T} displayValue={`kT = ${fixed(setup.T, 1)}`} min={0.3} max={2} step={0.1} onValueChange={(T) => rebuild({ T })} tone="rose" />
          <LabeledSlider label="Radius of the grain" value={setup.contact} displayValue={fixed(setup.contact - SMALL, 3)} min={0.05} max={0.12} step={0.01} onValueChange={(contact) => rebuild({ contact })} tone="amber" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(speed) && elapsed > 2 * tau ? `${sig(speed, 2)} ± ${sig(speedError, 1)}` : '—'} label={`average speed along the pull; force ÷ friction = ${sig(force / friction, 2)}`} />
          <DemoStat value={sig(friction, 3)} label="friction ζ = force ÷ speed (thin-gas theory)" tone="teal" />
          <DemoStat value={sig(setup.T / friction, 3)} label="diffusion constant predicted from it: kT/ζ" tone="teal" />
          <DemoStat value={current && Number.isFinite(current.rError) ? `${fixed(current.ratio, 2)} ± ${fixed(current.rError, 2)}` : results.length ? `${results.length} done` : '—'} label={trial ? `D/μ being measured, at kT = ${fixed(trial.T, 1)}` : 'points in the survey'} />
        </div>
        <DemoCallout>
          {held
            ? 'The harder the pull, the faster it goes, but it does not keep speeding up: ahead of it the discs hit harder than behind, and that is all the friction is.'
            : pull === 0
              ? 'Left alone it wanders, and how fast it spreads is D. Nothing in this picture knows about friction, and yet the discs that jostle it are the ones that would hold it back.'
              : 'The steady speed divided by the force is the mobility, μ. The survey measures it on one grain and D on an identical one left alone. Their ratio is kT, for every size.'}
        </DemoCallout>
        {tableRows.length > 0 && (
          <div className="relative overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-3 font-normal">kT</th>
                  <th className="py-1 pr-3 font-normal">grain radius</th>
                  <th className="py-1 pr-3 font-normal">D, left alone</th>
                  <th className="py-1 pr-3 font-normal">μ, pulled</th>
                  <th className="py-1 font-normal">D/μ</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {tableRows.map(({ T, contact, r }) => (
                  <tr key={`${T} ${contact}`} className="border-t">
                    <td className="py-1 pr-3">{fixed(T, 1)}</td>
                    <td className="py-1 pr-3">{fixed(contact - SMALL, 3)}</td>
                    <td className="whitespace-nowrap py-1 pr-3">
                      {fixed(r.D, 4)} ± {fixed(r.dError, 4)}
                    </td>
                    <td className="whitespace-nowrap py-1 pr-3">
                      {fixed(r.mobility, 4)} ± {fixed(r.mError, 4)}
                    </td>
                    <td className="whitespace-nowrap py-1">
                      {fixed(r.ratio, 2)} ± {fixed(r.rError, 2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Legend>
          <Key colour={GRAIN}>the grain, {MASS} discs’ mass</Key>
          <Key colour={INK.pressure}>the pull</Key>
          <Key colour={SIZE_INK[0]}>small grain</Key>
          <Key colour={SIZE_INK[1]}>large grain</Key>
          <Key colour={INK.exact} dashed>
            D/μ = kT
          </Key>
        </Legend>
        <DemoNote>
          Real collisions, k = 1, and no friction law put in. This gas is thin: its discs hit the grain and not one another, and those that wander off are replaced by fresh thermal ones, so the gas far away stays at rest and the grain
          meets no wall. The picture shows one square tile of gas, repeated. Drag on it to pull the grain any way you like. Each point of the survey averages {STRETCHES} stretches of motion of each of two grains; bars are one standard error, so one
          point in three should miss the line by more than its bar.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
