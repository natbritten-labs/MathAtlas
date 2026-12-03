'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { mulberry32, type Rng } from '@/lib/rl/random';
import {
  RW_LABELS,
  RW_START,
  RW_STATES,
  RW_TRUE,
  RmsAverager,
  monteCarloUpdate,
  randomWalkInitialV,
  randomWalkRms,
  randomWalkStep,
  tdZeroUpdate,
  type PredictionMethod,
} from '@/lib/rl/td';
import {
  ALGO_COLOURS,
  FONT,
  INK,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  useAnimationLoop,
  useCanvas,
  useTrainingLoop,
} from '../shared/canvas';
import { useInView } from '../Bellman/helpers';

/**
 * The Random Walk (Sutton & Barto, Example 6.2). One token walks the chain;
 * TD(0) and constant-α Monte Carlo learn from the very same episodes. TD nudges
 * each state toward its neighbour's estimate as it leaves; MC waits for the
 * outcome and moves every visited state toward it. Below, RMS error curves
 * averaged over 100 runs for Sutton & Barto's step sizes and the chosen ones.
 */

const TD = ALGO_COLOURS.td;
const MC = ALGO_COLOURS.monteCarlo;
const EPISODES = 100;
const RUNS = 100;
const TD_FAMILY = [0.05, 0.1, 0.15];
const MC_FAMILY = [0.01, 0.02, 0.03, 0.04];
const TD_FADE = 900;
const MC_FADE = 1500;

interface Flash {
  kind: PredictionMethod;
  from: number;
  to: number;
  born: number;
}

interface Live {
  td: Float64Array;
  mc: Float64Array;
  rng: Rng;
  s: number;
  prev: number;
  states: number[];
  rewards: number[];
  /** The last step ended an episode; the next tick starts a fresh one at C. */
  ended: boolean;
  episodes: number;
  rmsTd: number[];
  rmsMc: number[];
  flashes: Flash[];
  lastDelta: number;
  event: string;
}

function freshLive(seed: number): Live {
  const td = randomWalkInitialV();
  const mc = randomWalkInitialV();
  return {
    td,
    mc,
    rng: mulberry32(seed),
    s: RW_START,
    prev: RW_START,
    states: [RW_START],
    rewards: [],
    ended: false,
    episodes: 0,
    rmsTd: [randomWalkRms(td)],
    rmsMc: [randomWalkRms(mc)],
    flashes: [],
    lastDelta: NaN,
    event: 'The token starts at C. Press Step or Play.',
  };
}

const key = (m: PredictionMethod, a: number) => `${m}:${a.toFixed(3)}`;

function fmt(v: number, d = 3): string {
  if (!Number.isFinite(v)) return '—';
  return (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
}

export function RandomWalk() {
  const [alphaTd, setAlphaTd] = useState(0.1);
  const [alphaMc, setAlphaMc] = useState(0.02);
  const [speed, setSpeed] = useState(6);
  const [running, setRunning] = useState(false);
  const [seed, setSeed] = useState(1);
  const [tick, setTick] = useState(0);
  const [frameRef, inView] = useInView<HTMLDivElement>();

  const liveRef = useRef<Live>(freshLive(1));
  const accRef = useRef(0);
  const alphasRef = useRef({ td: alphaTd, mc: alphaMc });
  alphasRef.current = { td: alphaTd, mc: alphaMc };

  const reset = useCallback((s: number) => {
    liveRef.current = freshLive(s);
    accRef.current = 0;
    setRunning(false);
    setTick((t) => t + 1);
  }, []);

  /** One transition of the walk, with both learners updating. */
  const advance = useCallback((animate: boolean) => {
    const L = liveRef.current;
    const { td: aTd, mc: aMc } = alphasRef.current;
    if (L.ended) {
      L.ended = false;
      L.s = L.prev = RW_START;
      L.states = [RW_START];
      L.rewards = [];
      L.event = `Episode ${L.episodes + 1} begins at C.`;
      return;
    }
    const s = L.s;
    const { next, reward, done } = randomWalkStep(s, L.rng);
    const before = L.td[s];
    L.lastDelta = tdZeroUpdate(L.td, s, reward, next, done, aTd);
    L.states.push(next);
    L.rewards.push(reward);
    L.prev = s;
    L.s = next;
    const now = performance.now();
    if (animate) L.flashes.push({ kind: 'td', from: next, to: s, born: now });
    if (!done) {
      L.event = `TD moved V(${RW_LABELS[s]}) from ${before.toFixed(3)} toward V(${RW_LABELS[next]}) = ${L.td[next].toFixed(3)}: δ = ${fmt(L.lastDelta)}. Monte Carlo is still waiting for the outcome.`;
      return;
    }
    monteCarloUpdate(L.mc, { states: L.states, rewards: L.rewards }, aMc);
    const visited = L.states.length - 1;
    if (animate) {
      const distinct = new Set(L.states.slice(0, -1));
      for (const v of distinct) L.flashes.push({ kind: 'mc', from: next, to: v, born: now });
    }
    L.episodes++;
    if (L.episodes <= EPISODES) {
      L.rmsTd.push(randomWalkRms(L.td));
      L.rmsMc.push(randomWalkRms(L.mc));
    }
    L.ended = true;
    const right = next === RW_STATES + 1;
    L.event = `Episode ${L.episodes} left on the ${right ? 'right, paying +1' : 'left, paying 0'} after ${visited} steps. Monte Carlo now moves all ${visited} visits toward G = ${right ? 1 : 0}; TD had already made its ${visited} small updates along the way.`;
  }, []);

  useAnimationLoop(
    (dt) => {
      accRef.current += dt * speed;
      while (accRef.current >= 1) {
        accRef.current -= 1;
        advance(true);
      }
      const now = performance.now();
      const L = liveRef.current;
      L.flashes = L.flashes.filter((f) => now - f.born < (f.kind === 'td' ? TD_FADE : MC_FADE));
      setTick((t) => t + 1);
    },
    running && inView
  );

  const fastForward = () => {
    setRunning(false);
    const L = liveRef.current;
    const target = L.episodes + 100;
    let guard = 0;
    while ((L.episodes < target || !L.ended) && guard++ < 1e6) advance(false);
    L.flashes = [];
    accRef.current = 0;
    setTick((t) => t + 1);
  };

  // ---- RMS curves averaged over 100 runs, computed a few runs per frame
  const curvesRef = useRef(new Map<string, RmsAverager>());
  const wanted = useMemo(() => {
    const list: [PredictionMethod, number][] = [
      ['td', alphaTd],
      ['mc', alphaMc],
      ...TD_FAMILY.map((a) => ['td', a] as [PredictionMethod, number]),
      ...MC_FAMILY.map((a) => ['mc', a] as [PredictionMethod, number]),
    ];
    for (const [m, a] of list) {
      const k = key(m, a);
      if (!curvesRef.current.has(k)) curvesRef.current.set(k, new RmsAverager(m, a, EPISODES, RUNS, 2024));
    }
    return list;
  }, [alphaTd, alphaMc]);
  const pending = wanted.some(([m, a]) => !curvesRef.current.get(key(m, a))!.done);

  useTrainingLoop(
    (budget) => {
      const t0 = performance.now();
      for (const [m, a] of wanted) {
        const avg = curvesRef.current.get(key(m, a))!;
        while (!avg.done && performance.now() - t0 < budget) avg.advance(5);
      }
      setTick((t) => t + 1);
      return wanted.some(([m, a]) => !curvesRef.current.get(key(m, a))!.done);
    },
    pending && inView,
    { budgetMs: 8 }
  );

  const L = liveRef.current;

  // ---- chain and estimates
  const chainRef = useCanvas(
    (ctx, w, h) => {
      const now = performance.now();
      const left = 46;
      const right = 30;
      const xAt = (i: number) => left + (i * (w - left - right)) / (RW_STATES + 1);
      const chainY = 40;
      const barTop = 104;
      const barBottom = h - 30;
      const yAt = (v: number) => barBottom - v * (barBottom - barTop);
      const spacing = (w - left - right) / (RW_STATES + 1);
      const bw = Math.max(8, Math.min(22, spacing * 0.24));
      const barX = (kind: PredictionMethod, i: number) => xAt(i) + (kind === 'td' ? -bw - 2 : 2);
      const tops = (kind: PredictionMethod, i: number): [number, number] => {
        if (i === 0 || i === RW_STATES + 1) return [xAt(i), chainY + 16];
        const V = kind === 'td' ? L.td : L.mc;
        return [barX(kind, i) + bw / 2, yAt(V[i]) - 3];
      };

      // links
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xAt(0), chainY);
      ctx.lineTo(xAt(RW_STATES + 1), chainY);
      ctx.stroke();
      // exits
      for (const i of [0, RW_STATES + 1]) {
        const good = i > 0;
        ctx.fillStyle = good ? INK.rewardSoft : 'rgba(148, 163, 184, 0.12)';
        ctx.strokeStyle = good ? INK.reward : INK.muted;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(xAt(i) - 18, chainY - 14, 36, 28, 6);
        ctx.fill();
        ctx.stroke();
        label(ctx, good ? '+1' : '0', xAt(i), chainY, good ? INK.reward : INK.dim, 'center');
      }
      // states and visit dots for this episode
      const visits = new Array<number>(RW_STATES + 2).fill(0);
      for (const v of L.states.slice(0, L.ended ? -1 : undefined)) visits[v]++;
      for (let i = 1; i <= RW_STATES; i++) {
        disc(ctx, xAt(i), chainY, 15, INK.floor);
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(xAt(i), chainY, 15, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, RW_LABELS[i], xAt(i), chainY, INK.text, 'center');
        const n = Math.min(visits[i], 10);
        for (let k = 0; k < n; k++) disc(ctx, xAt(i) - ((n - 1) * 5) / 2 + k * 5, chainY + 23, 1.8, INK.agent);
      }
      // token
      const t = running ? Math.min(1, accRef.current * 1.6) : 1;
      const e = t * t * (3 - 2 * t);
      const tx = xAt(L.prev) + (xAt(L.s) - xAt(L.prev)) * e;
      const ty = chainY - Math.sin(Math.PI * e) * (L.prev === L.s ? 0 : 16);
      disc(ctx, tx, ty, 11, INK.agentSoft);
      disc(ctx, tx, ty, 7, INK.agent);

      // value axis
      ctx.font = FONT;
      for (const v of [0, 0.5, 1]) {
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left - 8, yAt(v));
        ctx.lineTo(w - right + 8, yAt(v));
        ctx.stroke();
        label(ctx, String(v), left - 14, yAt(v), INK.dim, 'right');
      }
      // bars
      const fresh = new Set(L.flashes.map((f) => `${f.kind}${f.to}`));
      for (let i = 1; i <= RW_STATES; i++) {
        for (const kind of ['td', 'mc'] as const) {
          const V = kind === 'td' ? L.td : L.mc;
          const x = barX(kind, i);
          const y = yAt(V[i]);
          ctx.fillStyle = kind === 'td' ? TD : MC;
          ctx.globalAlpha = fresh.has(`${kind}${i}`) ? 1 : 0.72;
          ctx.fillRect(x, y, bw, barBottom - y);
          ctx.globalAlpha = 1;
        }
        // truth tick
        const ty2 = yAt(RW_TRUE[i]);
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(xAt(i) - bw - 7, ty2);
        ctx.lineTo(xAt(i) + bw + 7, ty2);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, spacing >= 64 ? `${RW_LABELS[i]}  (${i}/6)` : RW_LABELS[i], xAt(i), barBottom + 14, INK.dim, 'center');
      }
      // update arrows
      for (const f of L.flashes) {
        const age = (now - f.born) / (f.kind === 'td' ? TD_FADE : MC_FADE);
        const alpha = running ? Math.max(0, 1 - age) : 1;
        if (alpha <= 0) continue;
        const [x0, y0] = tops(f.kind, f.from);
        const [x1, y1] = tops(f.kind, f.to);
        const lift = f.kind === 'td' ? 26 : 18;
        const cx = (x0 + x1) / 2;
        const cy = Math.min(y0, y1) - lift;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = f.kind === 'td' ? TD : MC;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cx, cy, x1, y1);
        ctx.stroke();
        // arrowhead along the end tangent
        const ang = Math.atan2(y1 - cy, x1 - cx);
        ctx.fillStyle = f.kind === 'td' ? TD : MC;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - 8 * Math.cos(ang - 0.4), y1 - 8 * Math.sin(ang - 0.4));
        ctx.lineTo(x1 - 8 * Math.cos(ang + 0.4), y1 - 8 * Math.sin(ang + 0.4));
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      // legend
      const lx = w - right - 4;
      label(ctx, 'TD(0)', lx - 150, 84, TD, 'left');
      label(ctx, 'Monte Carlo', lx - 104, 84, MC, 'left');
      label(ctx, '- - true', lx - 26, 84, INK.truth, 'left');
    },
    [tick, running]
  );

  // ---- RMS error chart
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, EPISODES], [0, 0.25], { left: 52, right: 74, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [0, 25, 50, 75, 100], [0, 0.05, 0.1, 0.15, 0.2, 0.25], {
        xLabel: 'episodes',
        yLabel: 'RMS error',
        fmtY: (v) => v.toFixed(2),
      });
      const draw = (m: PredictionMethod, a: number, bold: boolean) => {
        const avg = curvesRef.current.get(key(m, a));
        if (!avg || avg.runs === 0) return;
        const c = avg.mean();
        const pts: [number, number][] = Array.from(c, (v, i) => [i, v]);
        ctx.globalAlpha = bold ? 1 : 0.35;
        drawCurve(ctx, plot, pts, m === 'td' ? TD : MC, bold ? 2.5 : 1.2);
        ctx.globalAlpha = 1;
        if (!bold) {
          const yEnd = plot.y(c[EPISODES]);
          ctx.globalAlpha = 0.6;
          label(ctx, `α=${a}`, plot.left + plot.width + 6, yEnd, m === 'td' ? TD : MC, 'left');
          ctx.globalAlpha = 1;
        }
      };
      for (const a of TD_FAMILY) draw('td', a, false);
      for (const a of MC_FAMILY) draw('mc', a, false);
      draw('td', alphaTd, true);
      draw('mc', alphaMc, true);
      // the live run
      drawCurve(ctx, plot, L.rmsTd.map((v, i) => [i, v]), TD, 1.2, [2, 3]);
      drawCurve(ctx, plot, L.rmsMc.map((v, i) => [i, v]), MC, 1.2, [2, 3]);
      const avgTd = curvesRef.current.get(key('td', alphaTd));
      const runs = avgTd ? avgTd.runs : 0;
      label(ctx, `bold: your α’s, mean of ${runs} runs`, plot.left + 8, plot.top + 10, INK.dim);
      label(ctx, 'faint: Sutton & Barto’s α’s · dotted: this run', plot.left + 8, plot.top + 26, INK.dim);
    },
    [tick, alphaTd, alphaMc, pending]
  );

  const td100 = curvesRef.current.get(key('td', alphaTd));
  const mc100 = curvesRef.current.get(key('mc', alphaMc));
  const tdEnd = td100?.done ? td100.mean()[EPISODES] : NaN;
  const mcEnd = mc100?.done ? mc100.mean()[EPISODES] : NaN;

  return (
    <DemoFrame>
      <div ref={frameRef} className="bg-[#0a0a1a]">
        <canvas ref={chainRef} className="block w-full" style={{ height: 300 }} role="img" aria-label="The random walk and the current estimates" />
        <canvas ref={chartRef} className="block w-full" style={{ height: 230 }} role="img" aria-label="RMS error against episodes" />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={L.episodes} label="episodes in this run" />
          <DemoStat value={randomWalkRms(L.td).toFixed(3)} label="TD(0) RMS error now" tone="cyan" />
          <DemoStat value={randomWalkRms(L.mc).toFixed(3)} label="Monte Carlo RMS error now" tone="rose" />
          <DemoStat value={fmt(L.lastDelta)} label="last TD error δ" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              liveRef.current.flashes = [];
              advance(true);
              setTick((t) => t + 1);
            }}
          >
            Step
          </ActionButton>
          <ActionButton onClick={fastForward}>+100 episodes</ActionButton>
          <ActionButton onClick={() => reset(seed)}>Reset estimates</ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              reset(seed + 1);
            }}
          >
            New seed
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="TD step size α"
            value={alphaTd}
            min={0.01}
            max={0.3}
            step={0.01}
            tone="cyan"
            onValueChange={setAlphaTd}
          />
          <LabeledSlider
            label="Monte Carlo step size α"
            value={alphaMc}
            min={0.005}
            max={0.1}
            step={0.005}
            tone="rose"
            onValueChange={setAlphaMc}
          />
          <LabeledSlider
            label="Speed (steps per second)"
            value={speed}
            min={1}
            max={40}
            step={1}
            onValueChange={setSpeed}
          />
        </div>
        <DemoCallout>{L.event}</DemoCallout>
        {Number.isFinite(tdEnd) && Number.isFinite(mcEnd) && (
          <DemoNote>
            After 100 episodes, averaged over {RUNS} runs: TD(0) with α = {alphaTd} reaches an RMS error of{' '}
            {tdEnd.toFixed(3)}, Monte Carlo with α = {alphaMc} reaches {mcEnd.toFixed(3)}
            {tdEnd < mcEnd ? ' — TD is ahead.' : ' — this time Monte Carlo is ahead.'}
          </DemoNote>
        )}
        <DemoNote>
          Both learners see exactly the same episodes and start every estimate at 0.5; dashed ticks mark the true values
          1/6 … 5/6 (the chance of leaving on the right). Blue arrows are TD updates, made as the token leaves a state and
          aimed at the next state’s estimate; pink arrows are Monte Carlo updates, made only when the episode ends and
          aimed at the outcome. Orange dots count this episode’s visits. Large α learns fast but stays noisy; small α is
          smoother but slow.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
