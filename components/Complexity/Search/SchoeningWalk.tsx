'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { formatClause, formatLiteral, mulberry32, plantedKCnf, subscript } from '@/lib/complexity/cnf';
import { SchoeningWalk as Walk } from '@/lib/complexity/walk';
import { FONT, INK, disc, label, superscript, useAnimationLoop, useCanvas } from '../shared/canvas';

/**
 * Schöning’s random walk on a planted 3-SAT formula. The key picture is the
 * Hamming distance to the planted solution: every flip moves it one step,
 * towards 0 with probability at least 1/3. Restarts after 3n flips. Below,
 * a histogram of how many tries 100 independent runs needed, against the
 * worst-case (4/3)ⁿ.
 */

const WALK_HEIGHT = 400;
const HIST_HEIGHT = 190;
const ALPHA = 4.2;
const TRAIL = 300;
const TRIALS = 100;
const TRIAL_FLIP_CAP = 5_000_000;

interface Mark {
  d: number;
  restart: boolean;
}

interface LastFlip {
  clause: number;
  variable: number;
  closer: boolean;
}

interface TrialState {
  tries: number[];
  flips: number[];
  running: boolean;
  failed: number;
}

const EMPTY_TRIALS: TrialState = { tries: [], flips: [], running: false, failed: 0 };

export function SchoeningWalk() {
  const [n, setN] = useState(20);
  const [seed, setSeed] = useState(1);
  const [walkSeed, setWalkSeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(20);
  const [, setTick] = useState(0);
  const [trials, setTrials] = useState<TrialState>(EMPTY_TRIALS);

  const { formula, planted } = useMemo(
    () => plantedKCnf(n, Math.round(ALPHA * n), 3, mulberry32(seed * 104729 + n)),
    [n, seed]
  );

  // The walk lives in a ref; `tick` forces a redraw after it moves.
  const walkRef = useRef<Walk | null>(null);
  const trailRef = useRef<Mark[]>([]);
  const lastRef = useRef<LastFlip | null>(null);
  const statsRef = useRef({ closer: 0, flips: 0 });
  const progress = useRef(0);
  const jobRef = useRef({ id: 0 });

  const freshWalk = () => {
    const w = new Walk(formula, { rng: mulberry32(walkSeed * 31 + 7), reference: planted });
    walkRef.current = w;
    trailRef.current = [{ d: w.distance!, restart: true }];
    lastRef.current = null;
    statsRef.current = { closer: 0, flips: 0 };
    progress.current = 0;
  };
  if (!walkRef.current || walkRef.current.formula !== formula) freshWalk();
  const walk = walkRef.current!;

  // a new formula cancels any trial batch
  useEffect(() => {
    const jobs = jobRef.current;
    jobs.id++;
    setTrials(EMPTY_TRIALS);
    return () => {
      jobs.id++;
    };
  }, [formula]);

  const advance = (k: number) => {
    for (let i = 0; i < k && !walk.solved; i++) {
      const e = walk.step();
      if (e.kind === 'flip') {
        const closer = e.distanceAfter! < e.distanceBefore!;
        lastRef.current = { clause: e.clause, variable: e.variable, closer };
        statsRef.current.flips++;
        if (closer) statsRef.current.closer++;
        trailRef.current.push({ d: e.distanceAfter!, restart: false });
      } else if (e.kind === 'restart') {
        lastRef.current = null;
        trailRef.current.push({ d: e.distanceAfter!, restart: true });
      }
    }
    if (trailRef.current.length > TRAIL) trailRef.current.splice(0, trailRef.current.length - TRAIL);
    if (walk.solved) setPlaying(false);
    setTick((t) => t + 1);
  };

  useAnimationLoop((dt) => {
    progress.current += dt * speed;
    const k = Math.floor(progress.current);
    if (k <= 0) return;
    progress.current -= k;
    advance(k);
  }, playing);

  const newWalk = () => {
    setPlaying(false);
    setWalkSeed((s) => s + 1);
    walkRef.current = null; // rebuilt with the new seed on the next render
    setTick((t) => t + 1);
  };

  const runTrials = () => {
    const job = ++jobRef.current.id;
    const tries: number[] = [];
    const flips: number[] = [];
    let failed = 0;
    let t = 0;
    let current: Walk | null = null;
    setTrials({ tries: [], flips: [], running: true, failed: 0 });
    const slice = () => {
      if (job !== jobRef.current.id) return;
      const start = performance.now();
      while (t < TRIALS && performance.now() - start < 10) {
        if (!current) current = new Walk(formula, { rng: mulberry32(1_000_003 * (walkSeed + 1) + t * 7919) });
        current.run(Math.min(TRIAL_FLIP_CAP, current.totalFlips + 4000));
        if (current.solved || current.totalFlips >= TRIAL_FLIP_CAP) {
          if (current.solved) {
            tries.push(current.tries);
            flips.push(current.totalFlips);
          } else failed++;
          current = null;
          t++;
        }
      }
      setTrials({ tries: tries.slice(), flips: flips.slice(), running: t < TRIALS, failed });
      if (t < TRIALS) setTimeout(slice, 0);
    };
    setTimeout(slice, 0);
  };

  const theory = (4 / 3) ** n;
  const last = lastRef.current;
  const trail = trailRef.current;
  const d = walk.distance!;
  const stats = statsRef.current;

  const walkCanvas = useCanvas(
    (ctx, width) => {
      const pad = 20;
      // --- bits ---
      const cell = Math.min(26, (width - 2 * pad) / n);
      const bx = (width - cell * n) / 2;
      const by = 40;
      const clauseVars = last ? formula.clauses[last.clause].map(Math.abs) : [];
      if (last) {
        const c = formula.clauses[last.clause];
        label(ctx, `Repair clause ${last.clause + 1}: ${formatClause(c)} — flip ${formatLiteral(last.variable)}`, width / 2, 14, INK.text, 'center');
      } else
        label(
          ctx,
          walk.solved ? 'Every clause satisfied.' : `Try ${walk.tries}: a fresh random assignment`,
          width / 2,
          14,
          walk.solved ? INK.yes : INK.dim,
          'center'
        );
      for (let v = 1; v <= n; v++) {
        const x = bx + (v - 1) * cell;
        const on = walk.assignment[v];
        ctx.fillStyle = on ? INK.yesSoft : INK.noSoft;
        ctx.fillRect(x + 1, by, cell - 2, cell);
        ctx.strokeStyle = on ? INK.yes : INK.no;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 1.5, by + 0.5, cell - 3, cell - 1);
        if (cell >= 14) label(ctx, on ? '1' : '0', x + cell / 2, by + cell / 2, on ? INK.yes : INK.no, 'center');
        if (clauseVars.includes(v)) {
          ctx.strokeStyle = INK.accentSoft;
          ctx.lineWidth = 3;
          ctx.strokeRect(x, by - 2, cell, cell + 4);
        }
        if (last && last.variable === v) {
          ctx.fillStyle = 'rgba(232, 121, 249, 0.45)';
          ctx.fillRect(x + 1, by, cell - 2, cell);
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x, by - 2, cell, cell + 4);
        }
        // disagreement with the planted solution
        if (on !== planted[v]) disc(ctx, x + cell / 2, by + cell + 7, 2.5, INK.warm);
      }
      label(ctx, 'x₁', bx, by + cell + 18, INK.dim, 'left');
      label(ctx, `x${subscript(n)}`, bx + n * cell, by + cell + 18, INK.dim, 'right');

      // --- distance number line ---
      const lineY = by + cell + 52;
      const lx0 = pad + 10;
      const lx1 = width - pad - 10;
      const xd = (dist: number) => lx0 + (dist / n) * (lx1 - lx0);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx0, lineY);
      ctx.lineTo(lx1, lineY);
      ctx.stroke();
      ctx.font = FONT;
      const tickStep = n <= 20 ? 2 : 5;
      for (let k = 0; k <= n; k += 1) {
        const major = k % tickStep === 0;
        ctx.beginPath();
        ctx.moveTo(xd(k), lineY - (major ? 5 : 3));
        ctx.lineTo(xd(k), lineY + (major ? 5 : 3));
        ctx.stroke();
        if (major) label(ctx, String(k), xd(k), lineY - 13, INK.dim, 'center');
      }
      label(ctx, '← planted solution', xd(0) - 4, lineY + 16, INK.yes, 'left');
      label(ctx, 'distance to the planted solution →', lx1, lineY + 16, INK.dim, 'right');
      // n/2 guide: where a random start lands on average
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.beginPath();
      ctx.moveTo(xd(n / 2), lineY + 6);
      ctx.lineTo(xd(n / 2), WALK_HEIGHT - 8);
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, xd(0), lineY, 5, INK.yes);
      disc(ctx, xd(d), lineY, 8, walk.solved ? INK.yes : INK.accent);

      // --- the trail: time runs downwards, newest at the top ---
      const ty0 = lineY + 40;
      const ty1 = WALK_HEIGHT - 10;
      const rowH = (ty1 - ty0) / TRAIL;
      const restarts: number[] = [];
      ctx.beginPath();
      for (let i = trail.length - 1, row = 0; i >= 0; i--, row++) {
        const m = trail[i];
        const y = ty0 + row * rowH;
        const newer = trail[i + 1];
        // a restart jumps to a fresh random start: do not join it to the previous try
        if (row === 0 || newer?.restart) ctx.moveTo(xd(m.d), y);
        else ctx.lineTo(xd(m.d), y);
        if (m.restart) restarts.push(y);
      }
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.setLineDash([2, 3]);
      ctx.lineWidth = 1;
      for (const y of restarts) {
        ctx.beginPath();
        ctx.moveTo(lx0, y);
        ctx.lineTo(lx1, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      label(ctx, `last ${TRAIL} moves, newest at the top · dashed lines: restarts`, lx0, ty0 - 12, INK.dim, 'left');
      if (walk.solved && d > 0) label(ctx, `solved at distance ${d}: a different solution`, xd(d) + 12, lineY - 1, INK.yes, 'left');
    },
    [walk, walk.totalFlips, walk.tries, n, d, last, trail.length, formula, planted]
  );

  const histCanvas = useCanvas(
    (ctx, width, height) => {
      const left = 44;
      const right = 16;
      const top = 18;
      const bottom = 34;
      const theoryBin = Math.log2(theory);
      const maxTry = trials.tries.length ? Math.max(...trials.tries) : 1;
      const bins = Math.max(Math.ceil(theoryBin) + 1, Math.floor(Math.log2(maxTry)) + 1, 4);
      const counts = new Array(bins).fill(0);
      for (const t of trials.tries) counts[Math.floor(Math.log2(t))]++;
      const maxCount = Math.max(1, ...counts);
      const w = (width - left - right) / bins;
      const h = height - top - bottom;
      const xb = (b: number) => left + b * w;
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(left, top, width - left - right, h);
      for (let b = 0; b < bins; b++) {
        const bh = (counts[b] / maxCount) * h;
        ctx.fillStyle = INK.accentSoft;
        ctx.fillRect(xb(b) + 1, top + h - bh, w - 2, bh);
        ctx.fillStyle = INK.accent;
        ctx.fillRect(xb(b) + 1, top + h - bh, w - 2, Math.min(2, bh));
        if (counts[b] && w > 14) label(ctx, String(counts[b]), xb(b) + w / 2, top + h - bh - 8, INK.text, 'center');
        const every = w < 22 ? 2 : 1;
        if (b % every === 0) label(ctx, b < 10 ? String(2 ** b) : `2${superscript(b)}`, xb(b), top + h + 10, INK.dim, 'center');
      }
      label(ctx, 'tries needed (restarts + 1), doubling bins', left + (width - left - right) / 2, height - 8, INK.dim, 'center');
      label(ctx, String(maxCount), left - 6, top + 4, INK.dim, 'right');
      label(ctx, '0', left - 6, top + h, INK.dim, 'right');
      // the worst-case bound
      const tx = xb(theoryBin);
      ctx.strokeStyle = INK.warm;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(tx, top);
      ctx.lineTo(tx, top + h);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `(4/3)ⁿ ≈ ${Math.round(theory).toLocaleString('en-US')}`, tx - 6, top + 10, INK.warm, 'right');
      if (trials.tries.length) {
        const mean = trials.tries.reduce((a, b) => a + b, 0) / trials.tries.length;
        const mx = xb(Math.log2(mean));
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(mx, top);
        ctx.lineTo(mx, top + h);
        ctx.stroke();
        label(ctx, `mean ${mean.toFixed(1)}`, mx + 6, top + 26, INK.text, 'left');
      } else label(ctx, 'Run 100 trials to fill the histogram', left + 12, top + h / 2, INK.dim, 'left');
    },
    [trials, theory]
  );

  const meanTries = trials.tries.length ? trials.tries.reduce((a, b) => a + b, 0) / trials.tries.length : null;
  const closerPct = stats.flips ? Math.round((100 * stats.closer) / stats.flips) : null;

  return (
    <DemoFrame>
      <canvas
        ref={walkCanvas}
        className="block w-full"
        style={{ height: WALK_HEIGHT }}
        aria-label="Schöning’s walk: the assignment and its distance to the planted solution"
      />
      <canvas
        ref={histCanvas}
        className="block w-full border-t"
        style={{ height: HIST_HEIGHT }}
        aria-label="Histogram of tries needed across 100 runs"
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => advance(1)} disabled={walk.solved}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setPlaying((p) => !p)} disabled={walk.solved}>
            {playing ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={newWalk}>New walk</ActionButton>
          <ActionButton onClick={runTrials} disabled={trials.running}>
            {trials.running ? `Running… ${trials.tries.length + trials.failed}/${TRIALS}` : `Run ${TRIALS} trials`}
          </ActionButton>
          <LabeledSlider
            className="min-w-[160px] flex-1"
            label="Speed"
            value={speed}
            displayValue={`${speed} flips/s`}
            min={1}
            max={300}
            onValueChange={setSpeed}
          />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider
            className="min-w-[180px] flex-1"
            label="Variables n"
            value={n}
            displayValue={`n = ${n}, ${Math.round(ALPHA * n)} clauses, ${3 * n} flips per try`}
            min={8}
            max={40}
            onValueChange={(v) => {
              setPlaying(false);
              setN(v);
            }}
          />
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setSeed((s) => s + 1);
            }}
          >
            New formula
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={`${walk.flipsThisTry} / ${3 * n}`} label="flips this try" />
          <DemoStat value={walk.tries - 1} label="restarts" />
          <DemoStat value={walk.totalFlips.toLocaleString('en-US')} label="total flips" />
          <DemoStat value={closerPct === null ? '—' : `${closerPct}%`} label="flips that moved closer (≥ 33% expected)" tone="emerald" />
          <DemoStat value={Math.round(theory).toLocaleString('en-US')} label="(4/3)ⁿ: worst-case tries" tone="amber" />
        </div>
        <DemoCallout>
          {walk.solved ? (
            d === 0 ? (
              <>
                Solved after {walk.tries} {walk.tries === 1 ? 'try' : 'tries'} and {walk.totalFlips} flips — the walk
                reached the planted solution itself.
              </>
            ) : (
              <>
                Solved after {walk.tries} {walk.tries === 1 ? 'try' : 'tries'} and {walk.totalFlips} flips, still{' '}
                {d} {d === 1 ? 'bit' : 'bits'} away from the planted solution: the walk found a different satisfying
                assignment. The distance picture only gives a guarantee; success can come early.
              </>
            )
          ) : last ? (
            <>
              Clause {last.clause + 1} is false, but the planted solution satisfies it — so at least one of its three
              variables disagrees with the solution. Flipping one of the three at random moves closer with probability
              at least 1/3. This flip of {formatLiteral(last.variable)} moved {last.closer ? 'closer' : 'farther away'}{' '}
              (distance now {d}).
            </>
          ) : (
            <>
              A random start sits about n/2 = {n / 2} bits from the planted solution (here {d}). Step to start
              repairing unsatisfied clauses.
            </>
          )}
          {meanTries !== null && (
            <>
              {' '}
              Across {trials.tries.length} runs the mean was {meanTries.toFixed(1)} tries, far below the worst-case{' '}
              {Math.round(theory).toLocaleString('en-US')}: random planted formulas are much kinder than the formulas
              the bound has to cover.
              {trials.failed > 0 && ` ${trials.failed} runs hit the flip cap.`}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Top: the current assignment (green 1, red 0); the three variables of the clause being repaired are outlined
          and the flipped one glows fuchsia; an amber dot marks each bit that differs from the planted solution.
          Middle: the fuchsia marker is the walk’s distance to the planted solution, with its recent history trailing
          below. Bottom: tries needed by {TRIALS} independent runs on this formula (each from its own random seed), with
          the worst-case (4/3)ⁿ marked. Formulas have {ALPHA}·n random clauses chosen to agree with a hidden
          assignment, so a solution always exists.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
