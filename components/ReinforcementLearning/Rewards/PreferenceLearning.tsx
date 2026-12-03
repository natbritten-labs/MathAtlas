'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  BT_DEFAULTS,
  COLS,
  FEATURES,
  NF,
  ROWS,
  TASTES,
  agreement,
  agreementCurve,
  btHessian,
  choosePair,
  cosine,
  featuresAt,
  gdStep,
  heldOutPairs,
  invert,
  leaveOneOutAccuracy,
  makePool,
  pairBelief,
  planPath,
  rewardMap,
  simulatedAnswer,
  stepSize,
  type Comparison,
  type Path,
  type TasteId,
  type Trajectory,
} from '@/lib/rl/preferences';
import { mulberry32, type Rng } from '@/lib/rl/random';
import {
  INK,
  SERIES,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  useAnimationLoop,
  useCanvas,
  useTrainingLoop,
  valueColor,
} from '../shared/canvas';
import { useInView } from '../Bellman/helpers';
import { withAlpha } from '../PolicyGradient/helpers';

/**
 * The reader is the human in RLHF. Two walks across a meadow are shown; the
 * reader (or a simulated human with a hidden taste) picks one. A Bradley–Terry
 * reward model over five features is refitted by gradient descent after every
 * answer, its reward map is drawn as a heatmap, and a planner draws the walk
 * that is best under the learned reward.
 */

const POOL_SIZE = 300;
const N_HELD_OUT = 400;
const COLOUR_A = SERIES[2];
const COLOUR_B = SERIES[1];
const REF_SEEDS = 8;
const REF_N = 30;
const GD_FRAMES = 36;
const GD_ITERS_PER_FRAME = 8;
const SIM_INTERVAL = 0.45;
const ARENA_H = 230;
const FEATURE_COLOURS = ['#f472b6', '#3b82f6', INK.penalty, '#94a3b8', '#c08a4a'];

let poolCache: { pool: Trajectory[]; pairs: [number, number][] } | null = null;
function getPool() {
  if (!poolCache) poolCache = { pool: makePool(POOL_SIZE, 1), pairs: heldOutPairs(POOL_SIZE, N_HELD_OUT) };
  return poolCache;
}

type Mode = 'you' | 'sim';

interface Arena {
  ox: number;
  oy: number;
  cw: number;
  ch: number;
  at: (c: number, r: number) => [number, number];
}

function arenaLayout(w: number, h: number, pad = 10, top = 22): Arena {
  const cell = Math.min((w - 2 * pad) / COLS, (h - top - pad) / ROWS);
  const cw = cell * COLS;
  const ch = cell * ROWS;
  const ox = (w - cw) / 2;
  const oy = top + (h - top - pad - ch) / 2;
  return { ox, oy, cw, ch, at: (c, r) => [ox + ((c + 0.5) / COLS) * cw, oy + ((r + 0.5) / ROWS) * ch] };
}

/** The meadow’s features, painted once into an offscreen canvas and scaled. */
let terrainCache: HTMLCanvasElement | null = null;
function terrain(): HTMLCanvasElement {
  if (terrainCache) return terrainCache;
  const W = COLS * 8;
  const H = ROWS * 8;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const base = [19, 26, 46];
  const tints: [number, number, number, number][] = [
    [244, 114, 182, 0.6], // flowers
    [37, 99, 235, 0.75], // river
    [251, 113, 133, 0.55], // cliff edge
    [148, 163, 184, 0.6], // rocks
    [192, 138, 74, 0.7], // road
  ];
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const f = featuresAt((i + 0.5) / W, (j + 0.5) / H);
      let [r, g, b] = base;
      for (let k = 0; k < NF; k++) {
        const a = Math.min(1, f[k]) * tints[k][3];
        r += (tints[k][0] - r) * a;
        g += (tints[k][1] - g) * a;
        b += (tints[k][2] - b) * a;
      }
      const o = (j * W + i) * 4;
      img.data[o] = r;
      img.data[o + 1] = g;
      img.data[o + 2] = b;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // flower dots
  const rng = mulberry32(5);
  for (let k = 0; k < 500; k++) {
    const x = rng();
    const y = rng();
    if (featuresAt(x, y)[0] > 0.45) {
      ctx.fillStyle = k % 3 ? '#fde68a' : '#fbcfe8';
      ctx.beginPath();
      ctx.arc(x * W, y * H, 0.9, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  terrainCache = cv;
  return cv;
}

function drawPath(ctx: CanvasRenderingContext2D, A: Arena, path: Path, colour: string, width: number, dash: number[] = []) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  const pts = path.map((r, c) => A.at(c, r));
  ctx.moveTo(pts[0][0] - (A.cw / COLS) * 0.5, pts[0][1]);
  ctx.lineTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last[0] + (A.cw / COLS) * 0.5, last[1]);
  ctx.stroke();
  ctx.restore();
}

function pct(v: number): string {
  return Number.isFinite(v) ? `${Math.round(v * 100)}%` : '—';
}

export function PreferenceLearning() {
  const { pool, pairs } = getPool();
  const [mode, setMode] = useState<Mode>('you');
  const [tasteId, setTasteId] = useState<TasteId['id']>('flowers');
  const [active, setActive] = useState(true);
  const [showTrue, setShowTrue] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);
  const [frameRef, inView] = useInView<HTMLDivElement>();

  const taste = TASTES.find((t) => t.id === tasteId)!;
  const rngRef = useRef<Rng>(mulberry32(1));
  const dataRef = useRef<Comparison[]>([]);
  const wRef = useRef<number[]>(new Array(NF).fill(0));
  const covRef = useRef<number[][]>(invert(btHessian(wRef.current, pool, [], BT_DEFAULTS.l2)));
  const pairRef = useRef<[number, number]>(choosePair(pool, wRef.current, covRef.current, false, rngRef.current));
  const gdRef = useRef(0);
  const curveRef = useRef<number[]>([]);
  const looRef = useRef<number[]>([]);
  const simClockRef = useRef(0);
  const refCurves = useRef<{ taste: string; random: number[][]; active: number[][] }>({ taste: '', random: [], active: [] });

  const bump = () => setTick((t) => t + 1);

  const resetAll = useCallback(
    (s: number) => {
      rngRef.current = mulberry32(s);
      dataRef.current = [];
      wRef.current = new Array(NF).fill(0);
      covRef.current = invert(btHessian(wRef.current, pool, [], BT_DEFAULTS.l2));
      pairRef.current = choosePair(pool, wRef.current, covRef.current, false, rngRef.current);
      gdRef.current = 0;
      curveRef.current = [];
      looRef.current = [];
      simClockRef.current = 0;
      setTick((t) => t + 1);
    },
    [pool]
  );

  const nextPair = () => {
    covRef.current = invert(btHessian(wRef.current, pool, dataRef.current, BT_DEFAULTS.l2));
    pairRef.current = choosePair(pool, wRef.current, covRef.current, active, rngRef.current);
  };

  /** Record an answer, start the animated refit and pick the next pair. */
  const answer = (y: number) => {
    const [a, b] = pairRef.current;
    dataRef.current.push({ a, b, y });
    gdRef.current = GD_FRAMES;
    bump();
  };

  const finishFit = () => {
    const w = wRef.current;
    curveRef.current.push(agreement(w, taste.w, pool, pairs));
    if (mode === 'you') looRef.current.push(leaveOneOutAccuracy(pool, dataRef.current, w));
    nextPair();
  };

  // Animated gradient descent after each answer, and the simulated human’s clock.
  useAnimationLoop(
    (dt) => {
      if (gdRef.current > 0) {
        const lr = stepSize(pool, dataRef.current, BT_DEFAULTS.l2);
        for (let i = 0; i < GD_ITERS_PER_FRAME; i++) gdStep(wRef.current, pool, dataRef.current, lr, BT_DEFAULTS.l2);
        gdRef.current--;
        if (gdRef.current === 0) finishFit();
        bump();
        return;
      }
      if (mode === 'sim' && playing) {
        simClockRef.current += dt;
        if (simClockRef.current >= SIM_INTERVAL) {
          simClockRef.current = 0;
          const [a, b] = pairRef.current;
          answer(simulatedAnswer(taste.w, pool[a].phi, pool[b].phi, rngRef.current));
          if (dataRef.current.length >= 60) setPlaying(false);
        }
      }
    },
    inView && (gdRef.current > 0 || (mode === 'sim' && playing))
  );

  // Reference curves (average of simulated runs) for active and random querying, computed in slices.
  useTrainingLoop(
    (budget) => {
      const R = refCurves.current;
      if (R.taste !== taste.id) {
        R.taste = taste.id;
        R.random = [];
        R.active = [];
      }
      const t0 = performance.now();
      while (performance.now() - t0 < budget) {
        if (R.random.length < REF_SEEDS) R.random.push(agreementCurve(pool, taste.w, pairs, REF_N, false, 100 + R.random.length));
        else if (R.active.length < REF_SEEDS) R.active.push(agreementCurve(pool, taste.w, pairs, REF_N, true, 100 + R.active.length));
        else {
          bump();
          return false;
        }
      }
      return true;
    },
    mode === 'sim' && inView && refCurves.current.taste !== taste.id + ':done',
    { budgetMs: 6, onDone: () => (refCurves.current.taste = taste.id + ':done') }
  );

  const w = wRef.current;
  const data = dataRef.current;
  const [ia, ib] = pairRef.current;
  const fitting = gdRef.current > 0;
  const plan = planPath(w);
  const truePlan = useMemo(() => planPath(taste.w), [taste]);
  const R = rewardMap(showTrue && mode === 'sim' ? taste.w : w);
  let rScale = 0;
  for (const col of R) for (const v of col) rScale = Math.max(rScale, Math.abs(v));
  const agree = agreement(w, taste.w, pool, pairs);
  let unsureCount = 0;
  for (let i = 0; i < 120; i++) {
    const [a, b] = pairs[i];
    const { p } = pairBelief(w, covRef.current, pool[a].phi, pool[b].phi);
    if (p > 0.3 && p < 0.7) unsureCount++;
  }
  const unsure = unsureCount / 120;
  const belief = pairBelief(w, covRef.current, pool[ia].phi, pool[ib].phi);
  const loo = looRef.current.length ? looRef.current[looRef.current.length - 1] : NaN;

  // ---- left: the two walks on the meadow
  const pairCanvas = useCanvas(
    (ctx, cw, ch) => {
      const A = arenaLayout(cw, ch);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(terrain(), A.ox, A.oy, A.cw, A.ch);
      ctx.strokeStyle = INK.grid;
      ctx.strokeRect(A.ox, A.oy, A.cw, A.ch);
      label(ctx, 'cliff edge', A.ox + A.cw - 4, A.oy + 8, INK.penalty, 'right');
      label(ctx, 'Which walk do you prefer?', A.ox, 11, INK.text);
      drawPath(ctx, A, pool[ib].path, withAlpha(INK.background, 0.7), 6);
      drawPath(ctx, A, pool[ib].path, COLOUR_B, 3);
      drawPath(ctx, A, pool[ia].path, withAlpha(INK.background, 0.7), 6);
      drawPath(ctx, A, pool[ia].path, COLOUR_A, 3);
      const [sx, sy] = A.at(0, pool[ia].path[0]);
      disc(ctx, sx - A.cw / COLS / 2, sy, 4, INK.truth);
      const ea = A.at(COLS - 1, pool[ia].path[COLS - 1]);
      const eb = A.at(COLS - 1, pool[ib].path[COLS - 1]);
      const sep = Math.abs(ea[1] - eb[1]) < 14 ? 8 : 0;
      label(ctx, 'A', ea[0] + 2, ea[1] - (ea[1] <= eb[1] ? sep : -sep), COLOUR_A, 'right', 'bold 13px ui-sans-serif, system-ui, sans-serif');
      label(ctx, 'B', eb[0] + 2, eb[1] + (ea[1] <= eb[1] ? sep : -sep), COLOUR_B, 'right', 'bold 13px ui-sans-serif, system-ui, sans-serif');
      // legend
      let x = A.ox;
      const y = A.oy + A.ch + 2;
      if (y < ch - 4) {
        FEATURES.forEach((f, k) => {
          disc(ctx, x + 4, y + 2, 3.5, FEATURE_COLOURS[k]);
          label(ctx, f, x + 10, y + 2, INK.dim);
          x += 18 + ctx.measureText(f).width;
        });
      }
    },
    [ia, ib]
  );

  // ---- right: learned (or true) reward heatmap and the planned walk
  const rewardCanvas = useCanvas(
    (ctx, cw, ch) => {
      const A = arenaLayout(cw, ch);
      const cellW = A.cw / COLS;
      const cellH = A.ch / ROWS;
      for (let c = 0; c < COLS; c++)
        for (let r = 0; r < ROWS; r++) {
          ctx.fillStyle = valueColor(R[c][r], rScale || 1);
          ctx.fillRect(A.ox + c * cellW, A.oy + r * cellH, cellW + 0.5, cellH + 0.5);
        }
      ctx.globalAlpha = 0.18;
      ctx.drawImage(terrain(), A.ox, A.oy, A.cw, A.ch);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = INK.grid;
      ctx.strokeRect(A.ox, A.oy, A.cw, A.ch);
      const truth = showTrue && mode === 'sim';
      label(ctx, truth ? 'Hidden true reward and its best walk' : 'Learned reward and the walk it plans', A.ox, 11, INK.text);
      if (mode === 'sim') drawPath(ctx, A, truePlan, INK.truth, 2, [5, 4]);
      if (!truth) {
        drawPath(ctx, A, plan, withAlpha(INK.background, 0.7), 7);
        drawPath(ctx, A, plan, INK.agent, 3.5);
      }
      if (!data.length && !truth) label(ctx, 'no comparisons yet: every walk looks equally good', A.ox + A.cw / 2, A.oy + A.ch / 2, INK.text, 'center');
    },
    [R, plan, truePlan, showTrue, mode, data.length]
  );

  // ---- weights: what the model thinks matters
  const weightCanvas = useCanvas(
    (ctx, cw, ch) => {
      const top = 22;
      const rowH = (ch - top - 6) / NF;
      const mid = Math.min(cw * 0.6, 120 + (cw - 120) / 2);
      const half = Math.min(cw - mid - 10, mid - 92);
      let wmax = 1;
      for (const v of w) wmax = Math.max(wmax, Math.abs(v));
      const tmax = Math.max(...taste.w.map(Math.abs));
      label(ctx, 'What the model thinks matters (learned weight w)', 8, 11, INK.text);
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(mid, top - 2);
      ctx.lineTo(mid, ch - 4);
      ctx.stroke();
      FEATURES.forEach((f, k) => {
        const y = top + k * rowH + rowH / 2;
        disc(ctx, 14, y, 4, FEATURE_COLOURS[k]);
        label(ctx, f, 24, y, INK.dim);
        const len = (w[k] / wmax) * half;
        ctx.fillStyle = w[k] >= 0 ? INK.reward : INK.penalty;
        ctx.fillRect(Math.min(mid, mid + len), y - rowH * 0.28, Math.abs(len), rowH * 0.56);
        if (mode === 'sim') {
          const tl = (taste.w[k] / tmax) * half;
          ctx.strokeStyle = INK.truth;
          ctx.setLineDash([3, 3]);
          ctx.strokeRect(Math.min(mid, mid + tl), y - rowH * 0.36, Math.abs(tl), rowH * 0.72);
          ctx.setLineDash([]);
        }
        label(ctx, (w[k] < 0 ? '−' : '') + Math.abs(w[k]).toFixed(1), mid + (len >= 0 ? len + 6 : len - 6), y, INK.text, len >= 0 ? 'left' : 'right');
      });
    },
    [w[0], w[1], w[2], w[3], w[4], mode, taste]
  );

  // ---- agreement with the hidden reward against comparisons (simulated mode)
  const chartCanvas = useCanvas(
    (ctx, cw, ch) => {
      const nMax = Math.max(REF_N, curveRef.current.length);
      const plot = makePlot(cw, ch, [0, nMax], [0.4, 1], { left: 48, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [0, 10, 20, 30, 40, 50, 60].filter((x) => x <= nMax), [0.5, 0.6, 0.7, 0.8, 0.9, 1], {
        xLabel: 'comparisons',
        yLabel: 'agreement',
        fmtY: (v) => `${Math.round(v * 100)}%`,
      });
      const RC = refCurves.current;
      const avg = (cs: number[][]) =>
        cs.length ? cs[0].map((_, i) => [i, cs.reduce((s, c) => s + c[i], 0) / cs.length] as [number, number]) : [];
      const done = RC.taste === `${taste.id}:done`;
      if (done) drawCurve(ctx, plot, avg(RC.random), SERIES[0], 1.5, [5, 4]);
      if (done) drawCurve(ctx, plot, avg(RC.active), SERIES[5], 1.5, [5, 4]);
      const pts: [number, number][] = [[0, 0.5], ...curveRef.current.map((v, i) => [i + 1, v] as [number, number])];
      drawCurve(ctx, plot, pts, INK.agent, 2.4);
      label(ctx, 'this run', plot.left + 8, plot.top + plot.height - 46, INK.agent);
      label(ctx, `random pairs (average of ${REF_SEEDS} runs)`, plot.left + 8, plot.top + plot.height - 30, SERIES[0]);
      label(ctx, `active queries (average of ${REF_SEEDS} runs)`, plot.left + 8, plot.top + plot.height - 14, SERIES[5]);
      if (!done)
        label(ctx, 'computing reference runs…', plot.left + plot.width - 6, plot.top + 10, INK.dim, 'right');
    },
    [data.length, fitting, taste, refCurves.current.active.length, refCurves.current.taste]
  );

  const decisive = data.filter((d) => d.y !== 0.5).length;

  return (
    <DemoFrame>
      <div ref={frameRef} className="bg-[#0a0a1a]">
        <div className="grid sm:grid-cols-2">
          <canvas ref={pairCanvas} className="block w-full" style={{ height: ARENA_H }} role="img" aria-label="Two candidate walks, A and B, across the meadow" />
          <canvas ref={rewardCanvas} className="block w-full" style={{ height: ARENA_H }} role="img" aria-label="The learned reward as a heatmap and the walk planned against it" />
        </div>
        <div className={mode === 'sim' ? 'grid sm:grid-cols-2' : ''}>
          <canvas ref={weightCanvas} className="block w-full" style={{ height: 150 }} role="img" aria-label="Learned feature weights" />
          {mode === 'sim' && (
            <canvas ref={chartCanvas} className="block w-full" style={{ height: 190 }} role="img" aria-label="Agreement with the hidden reward against number of comparisons" />
          )}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary tone="amber" onClick={() => answer(1)} disabled={fitting || mode === 'sim'}>
            A is better
          </ActionButton>
          <ActionButton primary tone="violet" onClick={() => answer(0)} disabled={fitting || mode === 'sim'}>
            B is better
          </ActionButton>
          <ActionButton onClick={() => answer(0.5)} disabled={fitting || mode === 'sim'}>
            Can’t tell
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            model’s guess: P(A ≻ B) = {belief.p.toFixed(2)}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={data.length} label={`comparisons so far${data.length - decisive ? ` (${data.length - decisive} can’t tell)` : ''}`} />
          {mode === 'sim' ? (
            <DemoStat value={pct(agree)} label={`agreement with the hidden reward on ${N_HELD_OUT} held-out pairs`} tone="emerald" />
          ) : (
            <DemoStat value={pct(loo)} label="held-out accuracy on your own choices (leave one out)" tone="emerald" />
          )}
          <DemoStat value={pct(unsure)} label="held-out pairs the model is unsure about (P between 0.3 and 0.7)" />
          {mode === 'sim' ? (
            <DemoStat value={cosine(w, taste.w).toFixed(2)} label="cosine between learned and hidden weights" />
          ) : (
            <DemoStat value={active ? 'active' : 'random'} label="how the next pair is chosen" />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Who answers"
            value={mode}
            onValueChange={(m) => {
              setMode(m);
              setPlaying(false);
              setShowTrue(false);
              resetAll(seed);
            }}
            options={[
              { value: 'you', label: 'You choose' },
              { value: 'sim', label: 'Simulated human' },
            ]}
          />
          <ToggleButton pressed={active} onPressedChange={setActive} tone="teal">
            Active queries
          </ToggleButton>
          <ActionButton onClick={() => resetAll(seed)}>Reset</ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              resetAll(seed + 1);
            }}
          >
            New seed
          </ActionButton>
        </div>
        {mode === 'sim' && (
          <div className="space-y-2">
            <OptionGroup
              aria-label="Hidden taste"
              value={tasteId}
              onValueChange={(id) => {
                setTasteId(id);
                setPlaying(false);
                resetAll(seed);
              }}
              options={TASTES.map((t) => ({ value: t.id, label: t.label }))}
            />
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton primary onClick={() => setPlaying((p) => !p)}>
                {playing ? 'Pause' : 'Play'}
              </ActionButton>
              <ActionButton
                disabled={fitting}
                onClick={() => {
                  setPlaying(false);
                  const [a, b] = pairRef.current;
                  answer(simulatedAnswer(taste.w, pool[a].phi, pool[b].phi, rngRef.current));
                }}
              >
                One answer
              </ActionButton>
              <ToggleButton pressed={showTrue} onPressedChange={setShowTrue}>
                Show hidden true reward
              </ToggleButton>
            </div>
          </div>
        )}
        <DemoCallout>
          {mode === 'you' ? (
            data.length === 0 ? (
              <>
                Pick any taste you like — say, “through the flowers, never near the river” — and answer consistently. The
                orange walk on the right is what an agent would do if it optimised the reward learned so far.
              </>
            ) : data.length < 8 ? (
              <>
                {data.length} answer{data.length > 1 ? 's' : ''} so far. Watch the heatmap and the weights shift after each
                one; the planned walk changes when the model’s picture of your taste does.
              </>
            ) : (
              <>
                After {data.length} answers the model predicts {pct(loo)} of your decisive choices it was not trained on.
                Does the orange walk do what you wanted? If not, the features may not be able to express your taste.
              </>
            )
          ) : (
            <>
              The simulated human secretly wants to {taste.description}. After {data.length} comparisons the learned reward
              agrees with theirs on {pct(agree)} of held-out pairs; the dashed white walk is their true favourite.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each walk moves one column right per step and at most one row up or down. The reward is linear in five features,
          r(s) = wᵀφ(s), and the model is Bradley–Terry: P(A ≻ B) = σ(R(A) − R(B)) with R summed along the walk. After each
          answer the weights take {GD_FRAMES * GD_ITERS_PER_FRAME} gradient-descent steps on the logistic loss over every
          comparison so far (“can’t tell” counts as ½). Active queries ask, out of 150 random pairs, the one the model is
          least sure about because it does not yet know w. The heatmap is rose for negative reward and green for positive.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
