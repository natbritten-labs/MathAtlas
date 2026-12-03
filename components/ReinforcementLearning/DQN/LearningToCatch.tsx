'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { CATCH_SIZE, catchStep, resetCatch, type CatchState } from '@/lib/rl/catch';
import { DQNAgent, DQN_DEFAULTS, DQN_NORMAL_STEPS_PER_SECOND } from '@/lib/rl/dqn';
import { paramCount } from '@/lib/rl/nn';
import { argmax, mulberry32, randInt } from '@/lib/rl/random';
import {
  ALGO_COLOURS,
  INK,
  SERIES,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  prepareCanvas,
  useAnimationLoop,
  useCanvas,
  useTrainingLoop,
  valueColor,
} from '../shared/canvas';
import { observeVisibility, withAlpha } from '../PolicyGradient/helpers';
import { ACTION_GLYPHS, drawCatchFrame, drawQBars, niceAxis, rollingMean } from './draw';

/**
 * DQN learning Catch from pixels, live. Training runs in ~10 ms slices at a
 * capped number of environment steps per second; the board above shows the
 * current network playing greedily (or, on Slow, the training episodes
 * themselves, exploration and all). Side views: the Q-values behind each
 * move, the replay buffer with the latest minibatch, the learning curve and
 * the first-layer weights.
 */

type Speed = 'slow' | 'normal' | 'fast' | 'max';
type Mode = 'watch' | 'human';

const SPEED_STEPS: Record<Speed, number> = { slow: 5, normal: DQN_NORMAL_STEPS_PER_SECOND, fast: 1000, max: Infinity };
const DISPLAY_STEPS_PER_SECOND = 6;
const LAND_PAUSE = 0.55;
const H_GAME = 300;
const H_REPLAY = 118;
const H_SMALL = 220;
const WINDOW = 100;
const EPS_COLOUR = SERIES[2];
const NET_COLOUR = SERIES[0];

interface Board {
  s: CatchState;
  q: Float64Array | null;
  action: number;
  explored: boolean;
  /** Seconds until the next move. */
  wait: number;
  landed: { kind: 'catch' | 'miss'; t: number } | null;
  trail: [number, number][];
  started: boolean;
}

function freshBoard(rng: () => number, drift: boolean, started = true): Board {
  return { s: resetCatch(rng, drift), q: null, action: 1, explored: false, wait: 0.4, landed: null, trail: [], started };
}

let randomRateCache: Record<string, number> = {};
/** Catch rate of a player who presses buttons at random (measured once). */
function randomCatchRate(drift: boolean): number {
  const key = String(drift);
  if (randomRateCache[key] === undefined) {
    const rng = mulberry32(2024);
    let caught = 0;
    const n = 4000;
    for (let e = 0; e < n; e++) {
      let s = resetCatch(rng, drift);
      for (;;) {
        const r = catchStep(s, randInt(rng, 3));
        if (r.done) {
          caught += r.caught ? 1 : 0;
          break;
        }
        s = r.state;
      }
    }
    randomRateCache = { ...randomRateCache, [key]: caught / n };
  }
  return randomRateCache[key];
}

export function LearningToCatch() {
  const [seed, setSeed] = useState(1);
  const [drift, setDrift] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const [training, setTraining] = useState(false);
  const [mode, setMode] = useState<Mode>('watch');
  const [humanSpeed, setHumanSpeed] = useState(3);
  const [showReplay, setShowReplay] = useState(true);
  const [showFeatures, setShowFeatures] = useState(true);
  const [visible, setVisible] = useState(true);
  const [tick, setTick] = useState(0);
  const [human, setHuman] = useState<number[]>([]);
  const frameRef = useRef<HTMLDivElement>(null);
  const gameCanvas = useRef<HTMLCanvasElement>(null);

  const agentRef = useRef<DQNAgent>(null as unknown as DQNAgent);
  if (!agentRef.current) agentRef.current = new DQNAgent({ seed: 1 });
  const displayRng = useRef<() => number>(null as unknown as () => number);
  if (!displayRng.current) displayRng.current = mulberry32(99);
  const board = useRef<Board>(null as unknown as Board);
  if (!board.current) board.current = freshBoard(displayRng.current, false);
  const allowance = useRef(0);
  const lastTrain = useRef(0);
  const lastPush = useRef(0);
  const slowRest = useRef(0);
  const pendingLanding = useRef<{ s: CatchState; kind: 'catch' | 'miss' } | null>(null);
  /** Recent minibatches as buffer positions (0 = oldest … size − 1 = newest), newest last. */
  const batchFlashes = useRef<{ pos: number[]; size: number }[]>([]);
  const held = useRef<{ dir: number; pending: number | null }>({ dir: 0, pending: null });
  const modeRef = useRef<Mode>('watch');
  modeRef.current = mode;

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    return observeVisibility(el, setVisible);
  }, []);

  const rebuild = useCallback(() => {
    agentRef.current = new DQNAgent({ seed, drift });
    allowance.current = 0;
    lastTrain.current = 0;
    slowRest.current = 0;
    pendingLanding.current = null;
    batchFlashes.current = [];
    board.current = freshBoard(displayRng.current, drift, modeRef.current === 'watch');
    setTraining(false);
    setTick((t) => t + 1);
  }, [seed, drift]);

  const firstBuild = useRef(true);
  useEffect(() => {
    if (firstBuild.current) {
      firstBuild.current = false;
      return;
    }
    rebuild();
  }, [rebuild]);

  const mirror = training && speed === 'slow' && mode === 'watch';

  const recordBatch = () => {
    const A = agentRef.current;
    const size = A.buffer.size;
    const newest = A.buffer.newest;
    const cap = A.buffer.capacity;
    const pos = A.lastBatch.map((slot) => size - 1 - ((newest - slot + cap) % cap));
    batchFlashes.current = [...batchFlashes.current, { pos, size }].slice(-4);
  };

  // Training in slices, capped at the chosen environment steps per second.
  useTrainingLoop(
    (budget) => {
      const A = agentRef.current;
      const now = performance.now();
      const dt = lastTrain.current ? Math.min(0.1, (now - lastTrain.current) / 1000) : 1 / 60;
      lastTrain.current = now;
      const cap = SPEED_STEPS[speed];
      if (speed === 'slow' && modeRef.current === 'watch') {
        // One visible step at a time; pause briefly when a ball lands.
        if (slowRest.current > 0) {
          slowRest.current -= dt;
        } else {
          allowance.current = Math.min(allowance.current + cap * dt, 1);
          if (allowance.current >= 1) {
            allowance.current -= 1;
            const B = board.current;
            const landing = pendingLanding.current;
            if (landing) {
              // Show where the ball landed before the next episode starts.
              pendingLanding.current = null;
              B.trail = [...B.trail, [B.s.ballX, B.s.ballY] as [number, number]].slice(-4);
              B.s = landing.s;
              B.landed = { kind: landing.kind, t: LAND_PAUSE };
              slowRest.current = LAND_PAUSE;
            } else {
              const res = A.step();
              recordBatch();
              const shown = res.transition.state;
              B.trail = shown.ballY === 0 ? [] : [...B.trail, [B.s.ballX, B.s.ballY] as [number, number]].slice(-4);
              B.s = shown;
              B.landed = null;
              B.q = res.q;
              B.action = res.transition.action;
              B.explored = res.explored;
              if (res.done) pendingLanding.current = { s: res.next, kind: res.caught ? 'catch' : 'miss' };
            }
            setTick((t) => t + 1);
          }
        }
        return;
      }
      allowance.current = Number.isFinite(cap) ? Math.min(allowance.current + cap * dt, cap * 0.2) : Infinity;
      const t0 = performance.now();
      let n = 0;
      while (performance.now() - t0 < budget) {
        if (allowance.current < 1) break;
        A.step();
        n++;
        if (Number.isFinite(allowance.current)) allowance.current -= 1;
      }
      if (n) recordBatch();
      if (now - lastPush.current > 150) {
        lastPush.current = now;
        setTick((t) => t + 1);
      }
    },
    training && visible
  );

  useEffect(() => {
    if (!training) lastTrain.current = 0;
  }, [training]);

  // Leaving Slow mode hands the board back to the greedy display.
  useEffect(() => {
    if (!mirror) {
      const B = board.current;
      if (B.landed === null && B.s.ballY >= CATCH_SIZE - 1) board.current = freshBoard(displayRng.current, drift, mode === 'watch');
    }
  }, [mirror, drift, mode]);

  const switchMode = (m: Mode) => {
    setMode(m);
    held.current = { dir: 0, pending: null };
    board.current = freshBoard(displayRng.current, drift, m === 'watch');
  };

  // Keyboard control in "Play it yourself".
  useEffect(() => {
    if (mode !== 'human' || !visible) return;
    const handler = (e: KeyboardEvent, down: boolean) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      e.preventDefault();
      const dir = e.key === 'ArrowLeft' ? -1 : 1;
      if (down) {
        held.current.dir = dir;
        held.current.pending = dir;
        board.current.started = true;
      } else if (held.current.dir === dir) held.current.dir = 0;
    };
    const kd = (e: KeyboardEvent) => handler(e, true);
    const ku = (e: KeyboardEvent) => handler(e, false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, [mode, visible]);

  const drawGame = () => {
    const canvas = gameCanvas.current;
    const prepared = canvas && prepareCanvas(canvas);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    const A = agentRef.current;
    const B = board.current;
    const narrow = width < 520;
    const size = Math.min(height - 28, narrow ? width * 0.56 : width * 0.5);
    const gx = narrow ? 10 : Math.max(14, width * 0.04);
    const gy = 20;
    const flash = B.landed ? { kind: B.landed.kind, strength: Math.min(1, B.landed.t / 0.3) } : null;
    drawCatchFrame(ctx, gx, gy, size, B.s, {
      grid: true,
      glow: true,
      flash,
      trail: B.trail,
      paddleColour: mode === 'human' ? ALGO_COLOURS.human : INK.agent,
    });
    const caption = mode === 'human' ? 'you' : mirror ? `training episode ${A.outcomes.length + 1} (ε = ${A.epsilon.toFixed(2)})` : 'current network, greedy';
    label(ctx, caption, gx, 10, INK.dim);
    if (B.landed) {
      const text = B.landed.kind === 'catch' ? 'Caught  +1' : 'Missed  −1';
      label(ctx, text, gx + size / 2, gy + size / 2, B.landed.kind === 'catch' ? INK.reward : INK.penalty, 'center', 'bold 18px ui-sans-serif, system-ui, sans-serif');
    } else if (mode === 'human' && !B.started) {
      label(ctx, 'Press ← or → to start', gx + size / 2, gy + size / 2, INK.text, 'center', '15px ui-sans-serif, system-ui, sans-serif');
    }

    // Right-hand panel: what the network sees, and its Q-values.
    const px = gx + size + (narrow ? 12 : 28);
    const pw = width - px - 12;
    if (pw < 90) return;
    const inset = Math.min(70, pw * 0.4, size * 0.3);
    label(ctx, 'network input', px, 10, INK.dim);
    drawCatchFrame(ctx, px, gy, inset, B.s, { paddleColour: '#f1f5f9' });
    label(ctx, '100 pixels', px + inset + 8, gy + inset / 2 - 8, INK.muted);
    label(ctx, `${A.net.sizes[1]} ReLU units`, px + inset + 8, gy + inset / 2 + 8, INK.muted);
    const qy = gy + inset + 34;
    const qh = Math.min(120, size - inset - 54);
    const q = B.q ?? A.greedy(B.s).q;
    const chosen = mirror || mode === 'watch' ? B.action : argmax(q);
    label(ctx, mode === 'human' ? 'the network would choose' : mirror ? 'Q-values behind this move' : 'Q-values for this frame', px, qy - 22, INK.text);
    drawQBars(ctx, px, qy, pw, Math.max(60, qh), q, chosen, { explored: mirror && B.explored });
  };

  // The board: greedy play by the current network, or the reader.
  useAnimationLoop((dt) => {
    const B = board.current;
    if (B.landed) {
      B.landed.t -= dt;
      if (B.landed.t <= 0 && !mirror) {
        // The reader has already started, so the next ball drops straight away.
        board.current = freshBoard(displayRng.current, agentRef.current.opts.drift, true);
      }
      drawGame();
      return;
    }
    if (mirror) {
      drawGame();
      return;
    }
    const A = agentRef.current;
    if (mode === 'watch') {
      const g = A.greedy(B.s);
      B.q = g.q;
      B.action = argmax(g.q);
    } else {
      B.q = A.greedy(B.s).q;
    }
    if (!B.started) {
      drawGame();
      return;
    }
    B.wait -= dt;
    if (B.wait <= 0) {
      B.wait = 1 / (mode === 'human' ? humanSpeed : DISPLAY_STEPS_PER_SECOND);
      let action = B.action;
      if (mode === 'human') {
        const h = held.current;
        action = h.pending !== null ? h.pending + 1 : h.dir + 1;
        h.pending = null;
      }
      B.trail = [...B.trail, [B.s.ballX, B.s.ballY] as [number, number]].slice(-4);
      const r = catchStep(B.s, action);
      B.s = r.state;
      if (r.done) {
        B.landed = { kind: r.caught ? 'catch' : 'miss', t: LAND_PAUSE + (mode === 'human' ? 0.3 : 0) };
        if (mode === 'human') setHuman((hs) => [...hs, r.caught ? 1 : 0].slice(-200));
      }
    }
    drawGame();
  }, visible);

  useEffect(() => {
    const el = gameCanvas.current;
    if (!el) return;
    const ro = new ResizeObserver(() => drawGame());
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const A = agentRef.current;
  const outcomes = A.outcomes;
  const recent = A.recentCatchRate(WINDOW);
  const humanRate = human.length ? human.reduce((s, v) => s + v, 0) / human.length : null;
  const randomRate = useMemo(() => randomCatchRate(drift), [drift]);

  const curveRef = useCanvas(
    (ctx, width, height) => {
      const { max: xMax, step } = niceAxis(outcomes.length, 200);
      const plot = makePlot(width, height, [0, xMax], [0, 1], { left: 46, right: 14, top: 14, bottom: 36 });
      const xt: number[] = [];
      for (let v = 0; v <= xMax + 1e-9; v += step) xt.push(v);
      drawAxes(ctx, plot, xt, [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'training episode (one ball each)',
        yLabel: 'catch rate',
        fmtY: (v) => `${Math.round(v * 100)}%`,
        fmtX: (v) => (v >= 1000 ? `${v / 1000}k` : String(v)),
      });
      drawCurve(ctx, plot, [[0, randomRate], [xMax, randomRate]], INK.muted, 1.2, [4, 4]);
      label(ctx, `random play ${Math.round(randomRate * 100)}%`, plot.left + plot.width - 4, plot.y(randomRate) + 10, INK.muted, 'right');
      if (humanRate !== null) {
        drawCurve(ctx, plot, [[0, humanRate], [xMax, humanRate]], ALGO_COLOURS.human, 1.5, [2, 4]);
        label(ctx, `you ${Math.round(humanRate * 100)}%`, plot.left + 6, plot.y(humanRate) - 9, ALGO_COLOURS.human);
      }
      if (A.epsilons.length) {
        const eps = A.epsilons.map((e, i) => [i + 1, e] as [number, number]);
        drawCurve(ctx, plot, eps, withAlpha(EPS_COLOUR, 0.8), 1.4, [5, 3]);
        const last = A.epsilons[A.epsilons.length - 1];
        label(ctx, `ε = ${last.toFixed(2)}`, plot.x(Math.min(outcomes.length, xMax)) - 4, plot.y(last) - 9, EPS_COLOUR, 'right');
      }
      if (outcomes.length) {
        const rm = rollingMean(outcomes, WINDOW).map((v, i) => [i + 1, v] as [number, number]);
        drawCurve(ctx, plot, rm, NET_COLOUR, 2.4);
      } else {
        label(ctx, 'Press Train', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center', '14px ui-sans-serif, system-ui, sans-serif');
      }
    },
    [tick, humanRate, randomRate]
  );

  const replayRef = useCanvas(
    (ctx, width, height) => {
      const buf = A.buffer;
      const cap = buf.capacity;
      const bx = 12;
      const bw = width - 24;
      const by = 26;
      label(ctx, `replay buffer: ${buf.size.toLocaleString('en-US')} of ${cap.toLocaleString('en-US')} transitions (oldest ← → newest)`, bx, 11, INK.dim);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.fillRect(bx, by, bw, 10);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(bx, by, (bw * buf.size) / cap, 10);
      const flashes = batchFlashes.current;
      flashes.forEach((f, k) => {
        const alpha = (k + 1) / flashes.length;
        ctx.fillStyle = withAlpha('#fb923c', 0.25 + 0.75 * alpha * alpha);
        for (const p of f.pos) ctx.fillRect(bx + ((p + 0.5) / cap) * bw - 1, by - 3, 2, 16);
      });
      const latest = flashes[flashes.length - 1];
      if (!latest || !buf.size || !A.lastBatch.length) {
        const msg = buf.size
          ? `Filling the buffer: learning starts after ${A.opts.learnStart} transitions.`
          : 'Empty until training starts. Each update learns from 32 frames drawn at random from here.';
        label(ctx, msg, bx, by + 40, INK.muted);
        return;
      }
      // The latest minibatch as thumbnails.
      const n = A.lastBatch.length;
      const perRow = width < 560 ? 16 : 32;
      const rows = Math.ceil(n / perRow);
      const thumb = Math.max(10, Math.min(26, (bw - (perRow - 1) * 3) / perRow, (height - by - 34) / rows - 12));
      const ty = by + 22;
      A.lastBatch.forEach((slot, i) => {
        const tr = buf.get(slot);
        if (!tr) return;
        const col = i % perRow;
        const row = Math.floor(i / perRow);
        const x = bx + col * (thumb + 3);
        const y = ty + row * (thumb + 12);
        drawCatchFrame(ctx, x, y, thumb, tr.state, { paddleColour: INK.agent });
        if (tr.reward !== 0) {
          ctx.strokeStyle = tr.reward > 0 ? INK.reward : INK.penalty;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x - 1, y - 1, thumb + 2, thumb + 2);
        }
        ctx.save();
        ctx.font = '9px ui-sans-serif, system-ui, sans-serif';
        ctx.fillStyle = INK.dim;
        ctx.textAlign = 'center';
        ctx.fillText(ACTION_GLYPHS[tr.action], x + thumb / 2, y + thumb + 8);
        ctx.restore();
      });
    },
    [tick, showReplay]
  );

  const featureRef = useCanvas(
    (ctx, width, height) => {
      const net = A.net;
      const H = net.sizes[1];
      const W0 = net.W[0];
      const W1 = net.W[1];
      // Rank hidden units by the size of their outgoing weights.
      const strength: [number, number][] = [];
      for (let j = 0; j < H; j++) {
        let s = 0;
        for (let k = 0; k < 3; k++) s += Math.abs(W1[k * H + j]);
        strength.push([s, j]);
      }
      strength.sort((a, b) => b[0] - a[0]);
      const cols = width < 420 ? 4 : 6;
      const rows = 3;
      const shown = strength.slice(0, cols * rows).map(([, j]) => j);
      const top = 22;
      const cell = Math.min((width - 16 - (cols - 1) * 8) / cols, (height - top - 8 - (rows - 1) * 16) / rows);
      label(ctx, `first-layer weights of the ${shown.length} most influential units (green +, rose −)`, 10, 10, INK.dim);
      shown.forEach((j, idx) => {
        const cx = 8 + (idx % cols) * (cell + 8);
        const cy = top + Math.floor(idx / cols) * (cell + 16);
        let m = 1e-6;
        for (let i = 0; i < 100; i++) m = Math.max(m, Math.abs(W0[j * 100 + i]));
        const p = cell / CATCH_SIZE;
        for (let y = 0; y < CATCH_SIZE; y++) {
          for (let x = 0; x < CATCH_SIZE; x++) {
            ctx.fillStyle = valueColor(W0[j * 100 + y * CATCH_SIZE + x], m);
            ctx.fillRect(cx + x * p, cy + y * p, Math.ceil(p), Math.ceil(p));
          }
        }
        // Which action this unit pushes up most.
        let best = 0;
        for (let k = 1; k < 3; k++) if (W1[k * H + j] > W1[best * H + j]) best = k;
        ctx.save();
        ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
        ctx.fillStyle = INK.muted;
        ctx.textAlign = 'center';
        ctx.fillText(`→ ${ACTION_GLYPHS[best]}`, cx + cell / 2, cy + cell + 10);
        ctx.restore();
      });
    },
    [tick, showFeatures]
  );

  const solved = outcomes.length >= WINDOW && recent >= 0.9;
  const hold = (dir: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      held.current.dir = dir;
      held.current.pending = dir;
      board.current.started = true;
    },
    onPointerUp: () => {
      if (held.current.dir === dir) held.current.dir = 0;
    },
    onPointerLeave: () => {
      if (held.current.dir === dir) held.current.dir = 0;
    },
    onPointerCancel: () => {
      if (held.current.dir === dir) held.current.dir = 0;
    },
  });

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={gameCanvas}
          className="block w-full"
          style={{ height: H_GAME }}
          aria-label="The Catch game: a ball falls down a 10 by 10 pixel screen and an orange paddle tries to catch it; beside it, the network's input and its three Q-values"
        />
        {showReplay && (
          <canvas
            ref={replayRef}
            className="block w-full border-t"
            style={{ height: H_REPLAY }}
            aria-label="The replay buffer, with the positions and frames of the latest random minibatch"
          />
        )}
        <div className={`grid border-t ${showFeatures ? 'sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : ''}`}>
          <canvas ref={curveRef} className="block w-full" style={{ height: H_SMALL }} aria-label="Learning curve: catch rate over the last 100 training episodes, and the exploration rate ε" />
          {showFeatures && (
            <canvas
              ref={featureRef}
              className="block w-full border-t sm:border-l sm:border-t-0"
              style={{ height: H_SMALL }}
              aria-label="First-layer weights of the most influential hidden units, drawn as 10 by 10 images"
            />
          )}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => setTraining((t) => !t)}>
            {training ? 'Pause training' : outcomes.length ? 'Resume training' : 'Train'}
          </ActionButton>
          <ActionButton onClick={rebuild}>Reset</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New seed</ActionButton>
          <span className="text-xs text-muted-foreground">Speed:</span>
          <OptionGroup<Speed>
            aria-label="Training speed"
            value={speed}
            onValueChange={setSpeed}
            options={[
              { value: 'slow', label: 'Step by step' },
              { value: 'normal', label: 'Normal' },
              { value: 'fast', label: 'Fast' },
              { value: 'max', label: 'Flat out' },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Mode>
            aria-label="Who moves the paddle"
            value={mode}
            onValueChange={switchMode}
            options={[
              { value: 'watch', label: 'Watch the network' },
              { value: 'human', label: 'Play it yourself', tone: 'orange' },
            ]}
          />
          {mode === 'human' && (
            <>
              <button
                type="button"
                className="touch-none select-none rounded-md border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-medium active:bg-primary/30"
                aria-label="Move left (hold)"
                {...hold(-1)}
              >
                ← Left
              </button>
              <button
                type="button"
                className="touch-none select-none rounded-md border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-medium active:bg-primary/30"
                aria-label="Move right (hold)"
                {...hold(1)}
              >
                Right →
              </button>
              <LabeledSlider
                className="min-w-[150px] flex-1"
                label="Ball speed"
                value={humanSpeed}
                min={2}
                max={10}
                step={1}
                displayValue={`${humanSpeed} rows/s`}
                onValueChange={setHumanSpeed}
              />
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton pressed={drift} onPressedChange={setDrift}>
            Drifting ball {drift ? 'on' : 'off'}
          </ToggleButton>
          <ToggleButton pressed={showReplay} onPressedChange={setShowReplay}>
            Show replay buffer
          </ToggleButton>
          <ToggleButton pressed={showFeatures} onPressedChange={setShowFeatures}>
            Show learned weights
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={outcomes.length.toLocaleString('en-US')} label={`episodes (${A.steps.toLocaleString('en-US')} steps)`} />
          <DemoStat value={A.updates.toLocaleString('en-US')} label="gradient updates (32 frames each)" />
          <DemoStat value={outcomes.length ? `${Math.round(recent * 100)}%` : '—'} label={`catch rate, last ${WINDOW} episodes`} tone="cyan" />
          <DemoStat value={A.epsilon.toFixed(2)} label="ε (chance of a random move)" tone="amber" />
          <DemoStat
            value={humanRate !== null ? `${Math.round(humanRate * 100)}%` : '—'}
            label={humanRate !== null ? `your catch rate (${human.length} balls)` : 'your catch rate (Play it yourself)'}
            tone="orange"
          />
        </div>
        <DemoCallout>
          {mode === 'human' ? (
            <>
              You move one pixel per row the ball falls, exactly as the network does. Most people catch nearly everything
              at slow speeds — the point is not that the game is hard, but that the network learns it from nothing except
              pixels and a ±1 at the end of each drop.
            </>
          ) : !outcomes.length ? (
            <>
              The untrained network’s Q-values are near zero and its moves are arbitrary. Press Train: the agent starts by
              moving at random (ε = 1), stores every transition in the replay buffer, and after each step takes one
              gradient step on 32 frames drawn from it.
            </>
          ) : mirror ? (
            <>
              Step by step: each move is a real training step. Amber “random action” marks an ε-greedy exploration move;
              otherwise the agent takes the largest Q-value. After every step the orange ticks show which stored frames were
              replayed — scattered across the whole buffer, not the last few.
            </>
          ) : solved ? (
            <>
              Over {Math.round(recent * 100)}% after {outcomes.length.toLocaleString('en-US')} balls and{' '}
              {A.steps.toLocaleString('en-US')} steps. Watch the Q-bars: as the ball falls, the move that keeps the paddle
              under it climbs towards +1 and the others drop. Try the drifting ball, which takes several times longer.
            </>
          ) : (
            <>
              Every reward is a single ±1 when the ball lands; the network has to pass that credit back up the screen through
              its own predictions, Q(s, a) ← r + γ maxₐ′ Q̂(s′, a′). The catch rate first rises once ε has fallen enough for
              the network’s own choices to matter.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Network: {CATCH_SIZE * CATCH_SIZE} → {DQN_DEFAULTS.hidden} ReLU → 3 ({paramCount(A.net).toLocaleString('en-US')} parameters), Adam
          (learning rate {DQN_DEFAULTS.lr}), Huber loss, γ = {DQN_DEFAULTS.gamma}; ε falls from 1 to {DQN_DEFAULTS.epsEnd} over{' '}
          {DQN_DEFAULTS.epsDecaySteps.toLocaleString('en-US')} steps; replay buffer of {DQN_DEFAULTS.bufferSize.toLocaleString('en-US')}, minibatch{' '}
          {DQN_DEFAULTS.batch}, target network refreshed every {DQN_DEFAULTS.targetSync} updates. Normal trains{' '}
          {DQN_NORMAL_STEPS_PER_SECOND} steps a second while the board replays the current network at a watchable pace. In
          the bars, orange is the chosen move; in the weight images, a green pixel excites that unit and a rose one inhibits
          it, and the arrow underneath is the move the unit most favours.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
