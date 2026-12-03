'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { forward, paramCount } from '@/lib/rl/nn';
import { mulberry32 } from '@/lib/rl/random';
import {
  CARTPOLE,
  actionForce,
  cartPoleFailed,
  cartPoleStep,
  normaliseObs,
  resetCartPole,
  type CartPoleState,
} from '@/lib/rl/cartpole';
import { CARTPOLE_DEFAULTS, CartPoleLearner, NORMAL_STEPS_PER_SECOND } from '@/lib/rl/policy-gradient';
import {
  ALGO_COLOURS,
  INK,
  SERIES,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  prepareCanvas,
  smooth,
  useAnimationLoop,
  useCanvas,
  useTrainingLoop,
  valueColor,
} from '../shared/canvas';
import { arrow, observeVisibility, withAlpha } from './helpers';

/**
 * CartPole trained live by REINFORCE with a learned value baseline. Training
 * runs in ~10 ms slices at a capped number of environment steps per second,
 * while the cart above always shows the latest policy balancing in real time.
 * The reader can nudge the pole, or take control and try it themselves.
 */

type Speed = 'slow' | 'normal' | 'fast';
type View = 'policy' | 'human';

const SPEED_STEPS: Record<Speed, number> = { slow: 500, normal: NORMAL_STEPS_PER_SECOND, fast: Infinity };
const LRS = [0.001, 0.003, 0.01, 0.03] as const;
const H_CART = 230;
const H_SMALL = 210;
const NUDGE = 0.6;
const COLOUR_BASE = SERIES[1];
const COLOUR_NONE = SERIES[0];

interface Sim {
  s: CartPoleState;
  t: number;
  /** Seconds of simulated time not yet stepped. */
  acc: number;
  force: number;
  pRight: number;
  /** Pause after an episode ends before the next starts (seconds). */
  rest: number;
  ended: 'fell' | 'capped' | null;
  started: boolean;
  nudgeFlash: number;
  nudgeDir: number;
}

interface GhostRun {
  lengths: number[];
  baseline: boolean;
  lr: number;
}

function freshSim(rng: () => number, started = true): Sim {
  return { s: resetCartPole(rng), t: 0, acc: 0, force: 0, pRight: 0.5, rest: 0, ended: null, started, nudgeFlash: 0, nudgeDir: 1 };
}

export function CartPole() {
  const [lr, setLr] = useState<number>(CARTPOLE_DEFAULTS.lr);
  const [baseline, setBaseline] = useState<boolean>(CARTPOLE_DEFAULTS.baseline);
  const [seed, setSeed] = useState(1);
  const [speed, setSpeed] = useState<Speed>('normal');
  const [training, setTraining] = useState(false);
  const [view, setView] = useState<View>('policy');
  const viewRef = useRef<View>('policy');
  viewRef.current = view;
  const [slowMo, setSlowMo] = useState(0.4);
  const [visible, setVisible] = useState(true);
  const [tick, setTick] = useState(0);
  const [humanRuns, setHumanRuns] = useState<number[]>([]);
  const frameRef = useRef<HTMLDivElement>(null);
  const cartCanvas = useRef<HTMLCanvasElement>(null);

  // Lazily initialised refs (a plain useRef(new …) would rebuild them on every render).
  const learnerRef = useRef<CartPoleLearner>(null as unknown as CartPoleLearner);
  if (!learnerRef.current) learnerRef.current = new CartPoleLearner({ seed: 1 });
  const ghosts = useRef<GhostRun[]>([]);
  const displayRng = useRef<() => number>(null as unknown as () => number);
  if (!displayRng.current) displayRng.current = mulberry32(99);
  const sim = useRef<Sim>(null as unknown as Sim);
  if (!sim.current) sim.current = freshSim(displayRng.current);
  const allowance = useRef(0);
  const lastTrain = useRef(0);
  const lastPush = useRef(0);
  const held = useRef({ left: false, right: false });
  const lastDisplayLength = useRef<number | null>(null);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    return observeVisibility(el, setVisible);
  }, []);

  // A new learner whenever its settings change; keep the old curve as a ghost.
  const rebuild = useCallback(() => {
    const old = learnerRef.current;
    if (old.lengths.length >= 5) {
      ghosts.current = [{ lengths: old.lengths.slice(), baseline: old.opts.baseline, lr: old.opts.lr }, ...ghosts.current].slice(0, 2);
    }
    learnerRef.current = new CartPoleLearner({ seed, lr, baseline });
    allowance.current = 0;
    lastTrain.current = 0;
    lastDisplayLength.current = null;
    sim.current = freshSim(displayRng.current, viewRef.current === 'policy');
    setTraining(false);
    setTick((t) => t + 1);
  }, [seed, lr, baseline]);

  const firstBuild = useRef(true);
  useEffect(() => {
    if (firstBuild.current) {
      firstBuild.current = false;
      return;
    }
    rebuild();
  }, [rebuild]);

  // Training in slices, capped at the chosen environment steps per second.
  useTrainingLoop(
    (budget) => {
      const L = learnerRef.current;
      const now = performance.now();
      const dt = lastTrain.current ? Math.min(0.1, (now - lastTrain.current) / 1000) : 1 / 60;
      lastTrain.current = now;
      const cap = SPEED_STEPS[speed];
      allowance.current = Number.isFinite(cap) ? Math.min(allowance.current + cap * dt, cap * 0.2) : Infinity;
      const t0 = performance.now();
      while (performance.now() - t0 < budget && L.steps < 1e7) {
        if (Number.isFinite(allowance.current) && allowance.current <= 0) break;
        const ep = L.trainEpisode();
        if (Number.isFinite(allowance.current)) allowance.current -= ep.length;
      }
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

  const switchView = (v: View) => {
    setView(v);
    held.current = { left: false, right: false };
    sim.current = freshSim(displayRng.current, v === 'policy');
  };

  const nudge = (dir: number) => {
    const S = sim.current;
    if (view !== 'policy' || S.ended) return;
    S.s = [S.s[0], S.s[1], S.s[2], S.s[3] + dir * NUDGE];
    S.nudgeFlash = 0.35;
    S.nudgeDir = dir;
  };

  // Keyboard control in "take control" mode.
  useEffect(() => {
    if (view !== 'human' || !visible) return;
    const set = (e: KeyboardEvent, down: boolean) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      e.preventDefault();
      if (e.key === 'ArrowLeft') held.current.left = down;
      else held.current.right = down;
      if (down && !sim.current.started) sim.current.started = true;
    };
    const kd = (e: KeyboardEvent) => set(e, true);
    const ku = (e: KeyboardEvent) => set(e, false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, [view, visible]);

  const drawCart = () => {
    const canvas = cartCanvas.current;
    const prepared = canvas && prepareCanvas(canvas);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    const S = sim.current;
    const [x, , th] = S.s;
    const span = 2 * CARTPOLE.xLimit + 1.2;
    const m = Math.min(width / span, (height - 40) / 1.9);
    const cx = width / 2;
    const groundY = height - 46;
    const X = (v: number) => cx + v * m;

    // track and limits
    ctx.strokeStyle = INK.axis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X(-CARTPOLE.xLimit - 0.4), groundY);
    ctx.lineTo(X(CARTPOLE.xLimit + 0.4), groundY);
    ctx.stroke();
    for (const lim of [-CARTPOLE.xLimit, CARTPOLE.xLimit]) {
      ctx.fillStyle = INK.penaltySoft;
      ctx.fillRect(X(lim) - 2, groundY - 18, 4, 30);
    }
    for (let v = -2; v <= 2; v++) {
      ctx.fillStyle = INK.muted;
      ctx.fillRect(X(v) - 0.5, groundY + 2, 1, 5);
    }
    label(ctx, '−2.4 m', X(-CARTPOLE.xLimit), groundY + 20, INK.penalty, 'center');
    label(ctx, '+2.4 m', X(CARTPOLE.xLimit), groundY + 20, INK.penalty, 'center');

    // cart
    const cartW = 0.5 * m;
    const cartH = 0.26 * m;
    const cartX = X(x);
    const cartTop = groundY - cartH - 6;
    const hingeY = cartTop + 2;
    // 12° failure wedge
    const poleLen = 2 * CARTPOLE.halfLength * m;
    ctx.fillStyle = 'rgba(52, 211, 153, 0.07)';
    ctx.beginPath();
    ctx.moveTo(cartX, hingeY);
    ctx.arc(cartX, hingeY, poleLen * 1.05, -Math.PI / 2 - CARTPOLE.thetaLimit, -Math.PI / 2 + CARTPOLE.thetaLimit);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = INK.agent;
    ctx.beginPath();
    ctx.roundRect(cartX - cartW / 2, cartTop, cartW, cartH, 4);
    ctx.fill();
    disc(ctx, cartX - cartW * 0.3, groundY - 4, 4, INK.wall);
    disc(ctx, cartX + cartW * 0.3, groundY - 4, 4, INK.wall);

    // pole
    const tipX = cartX + Math.sin(th) * poleLen;
    const tipY = hingeY - Math.cos(th) * poleLen;
    const fallen = Math.abs(th) > CARTPOLE.thetaLimit;
    ctx.strokeStyle = fallen ? INK.penalty : '#f1f5f9';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cartX, hingeY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    disc(ctx, cartX, hingeY, 4, INK.background);

    // applied force
    if (S.force !== 0 && !S.ended) {
      const dir = Math.sign(S.force);
      const ax = cartX - dir * (cartW / 2 + 4);
      arrow(ctx, ax - dir * 38, cartTop + cartH / 2, ax, cartTop + cartH / 2, INK.policy, 3, 9);
    }
    if (S.nudgeFlash > 0) {
      const a = Math.min(1, S.nudgeFlash / 0.2);
      const mx = cartX + Math.sin(th) * poleLen * 0.7;
      const my = hingeY - Math.cos(th) * poleLen * 0.7;
      arrow(ctx, mx - S.nudgeDir * 46, my, mx - S.nudgeDir * 8, my, withAlpha('#fbbf24', a), 3, 10);
    }

    // P(push right) gauge
    if (view === 'policy') {
      const gw = Math.min(180, width * 0.36);
      const gx = width - gw - 14;
      const gy = 16;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.fillRect(gx, gy, gw, 8);
      ctx.fillStyle = withAlpha('#fb923c', 0.85);
      const px = gx + S.pRight * gw;
      ctx.fillRect(Math.min(px, gx + gw / 2), gy, Math.abs(px - (gx + gw / 2)), 8);
      ctx.fillStyle = INK.text;
      ctx.fillRect(gx + gw / 2 - 0.5, gy - 3, 1, 14);
      label(ctx, '←', gx - 10, gy + 4, INK.dim, 'center');
      label(ctx, '→', gx + gw + 8, gy + 4, INK.dim, 'center');
      label(ctx, `P(push right) = ${S.pRight.toFixed(2)}`, gx + gw / 2, gy + 22, INK.text, 'center');
    }

    const L = learnerRef.current;
    label(ctx, `step ${S.t} / ${CARTPOLE.maxSteps}`, 14, 18, INK.text);
    label(
      ctx,
      view === 'policy'
        ? `latest policy, after ${L.lengths.length} training episodes`
        : `you, at ${Math.round(slowMo * 100)}% speed`,
      14,
      36,
      INK.dim
    );
    if (view === 'human' && !S.started) {
      label(ctx, 'Hold ← or → (keys or buttons) to start', cx, 70, INK.text, 'center', '15px ui-sans-serif, system-ui, sans-serif');
    }
    if (S.ended) {
      const msg = S.ended === 'capped' ? `Balanced for all ${CARTPOLE.maxSteps} steps` : `Fell after ${S.t} steps`;
      label(ctx, msg, cx, 70, S.ended === 'capped' ? INK.reward : INK.penalty, 'center', '15px ui-sans-serif, system-ui, sans-serif');
    }
  };

  // The display: always the latest policy (or the reader) in real or slowed time.
  useAnimationLoop((dt) => {
    const S = sim.current;
    const L = learnerRef.current;
    S.nudgeFlash = Math.max(0, S.nudgeFlash - dt);
    if (S.ended) {
      S.rest -= dt;
      if (S.rest <= 0) {
        sim.current = freshSim(displayRng.current, view === 'policy');
      }
      drawCart();
      return;
    }
    if (!S.started) {
      S.pRight = L.pRight(S.s);
      drawCart();
      return;
    }
    const scale = view === 'human' ? slowMo : 1;
    S.acc += dt * scale;
    let n = 0;
    while (S.acc >= CARTPOLE.tau && n < 10) {
      S.acc -= CARTPOLE.tau;
      n++;
      if (view === 'policy') {
        const { action, pRight } = L.act(S.s, displayRng.current);
        S.pRight = pRight;
        S.force = actionForce(action);
      } else {
        const { left, right } = held.current;
        S.force = left === right ? 0 : right ? CARTPOLE.forceMag : -CARTPOLE.forceMag;
      }
      S.s = cartPoleStep(S.s, S.force);
      S.t++;
      if (cartPoleFailed(S.s) || S.t >= CARTPOLE.maxSteps) {
        S.ended = cartPoleFailed(S.s) ? 'fell' : 'capped';
        S.rest = view === 'human' ? 1.6 : 0.9;
        if (view === 'human') setHumanRuns((r) => [...r, S.t].slice(-30));
        else lastDisplayLength.current = S.t;
        break;
      }
    }
    drawCart();
  }, visible);

  useEffect(() => {
    const el = cartCanvas.current;
    if (!el) return;
    const ro = new ResizeObserver(() => drawCart());
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const L = learnerRef.current;
  const lengths = L.lengths;
  const humanBest = humanRuns.length ? Math.max(...humanRuns) : 0;

  const curveRef = useCanvas(
    (ctx, width, height) => {
      const maxEp = Math.max(60, lengths.length, ...ghosts.current.map((g) => g.lengths.length));
      const xMax = Math.ceil(maxEp / 50) * 50;
      const plot = makePlot(width, height, [0, xMax], [0, 520], { left: 46, right: 14, top: 14, bottom: 34 });
      const step = xMax <= 200 ? 50 : xMax <= 500 ? 100 : xMax <= 1000 ? 250 : 500;
      const xt: number[] = [];
      for (let v = 0; v <= xMax; v += step) xt.push(v);
      drawAxes(ctx, plot, xt, [0, 100, 200, 300, 400, 500], { xLabel: 'training episode', yLabel: 'steps balanced' });
      drawCurve(ctx, plot, [[0, 500], [xMax, 500]], INK.truth, 1.2, [5, 4]);
      label(ctx, '500-step cap', plot.left + 6, plot.y(500) - 8, INK.truth);
      ghosts.current.forEach((g, gi) => {
        const pts = smooth(g.lengths, 0.08).map((v, i) => [i + 1, v] as [number, number]);
        drawCurve(ctx, plot, pts, withAlpha(g.baseline ? COLOUR_BASE : COLOUR_NONE, gi === 0 ? 0.45 : 0.25), 1.5, [3, 3]);
      });
      const colour = L.opts.baseline ? COLOUR_BASE : COLOUR_NONE;
      ctx.save();
      for (let i = 0; i < lengths.length; i++) {
        disc(ctx, plot.x(i + 1), plot.y(lengths[i]), 1.4, withAlpha(colour, 0.35));
      }
      ctx.restore();
      const sm = smooth(lengths, 0.08).map((v, i) => [i + 1, v] as [number, number]);
      drawCurve(ctx, plot, sm, colour, 2.4);
      if (humanBest > 0) {
        drawCurve(ctx, plot, [[0, humanBest], [xMax, humanBest]], ALGO_COLOURS.human, 1.5, [2, 4]);
        label(ctx, `your best: ${humanBest}`, plot.left + plot.width - 4, plot.y(humanBest) - 8, ALGO_COLOURS.human, 'right');
      }
      if (!lengths.length) {
        label(ctx, 'Press Train', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center', '14px ui-sans-serif, system-ui, sans-serif');
      }
    },
    [tick, humanBest]
  );

  const netRef = useCanvas(
    (ctx, width, height) => {
      const net = L.policy;
      const H = net.sizes[1];
      const x0 = 46;
      const x1 = width / 2;
      const x2 = width - 40;
      const top = 18;
      const bottom = height - 18;
      const yIn = (i: number) => top + ((i + 0.5) / 4) * (bottom - top);
      const yHid = (j: number) => top + ((j + 0.5) / H) * (bottom - top);
      const yOut = (k: number) => top + ((k + 1) / 3) * (bottom - top);
      const obs = normaliseObs(sim.current.s);
      const { cache } = forward(net, obs);
      let maxW = 1e-6;
      for (const w of net.W) for (let i = 0; i < w.length; i++) maxW = Math.max(maxW, Math.abs(w[i]));
      const edge = (xa: number, ya: number, xb: number, yb: number, w: number) => {
        const a = Math.min(1, Math.abs(w) / maxW);
        if (a < 0.04) return;
        ctx.strokeStyle = withAlpha(w > 0 ? '#34d399' : '#fb7185', 0.12 + 0.6 * a);
        ctx.lineWidth = 0.4 + 1.8 * a;
        ctx.beginPath();
        ctx.moveTo(xa, ya);
        ctx.lineTo(xb, yb);
        ctx.stroke();
      };
      for (let j = 0; j < H; j++) for (let i = 0; i < 4; i++) edge(x0, yIn(i), x1, yHid(j), net.W[0][j * 4 + i]);
      for (let k = 0; k < 2; k++) for (let j = 0; j < H; j++) edge(x1, yHid(j), x2, yOut(k), net.W[1][k * H + j]);
      const names = ['x', 'ẋ', 'θ', 'θ̇'];
      for (let i = 0; i < 4; i++) {
        disc(ctx, x0, yIn(i), 7, valueColor(cache.a[0][i], 1));
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x0, yIn(i), 7, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, names[i], x0 - 14, yIn(i), INK.text, 'right');
      }
      for (let j = 0; j < H; j++) disc(ctx, x1, yHid(j), Math.max(2, Math.min(3.2, (bottom - top) / H / 2.2)), valueColor(cache.a[1][j], 1));
      const pR = 1 / (1 + Math.exp(cache.a[2][0] - cache.a[2][1]));
      [1 - pR, pR].forEach((p, k) => {
        disc(ctx, x2, yOut(k), 9, withAlpha('#fb923c', 0.2 + 0.8 * p));
        label(ctx, k === 0 ? '←' : '→', x2 + 16, yOut(k), INK.text, 'left');
      });
      label(ctx, `${paramCount(net)} parameters`, width / 2, height - 6, INK.dim, 'center');
    },
    [tick]
  );

  // Refresh the network view a few times a second while the cart moves.
  useEffect(() => {
    if (!visible) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 250);
    return () => window.clearInterval(id);
  }, [visible]);

  const recent = L.recentMean(20);
  const solved = lengths.length >= 20 && recent >= 400;
  const ghost = ghosts.current[0];

  const holdProps = (dir: 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      held.current[dir] = true;
      if (!sim.current.started) sim.current.started = true;
    },
    onPointerUp: () => (held.current[dir] = false),
    onPointerLeave: () => (held.current[dir] = false),
    onPointerCancel: () => (held.current[dir] = false),
  });

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={cartCanvas}
          className="block w-full"
          style={{ height: H_CART }}
          aria-label="A cart on a track balancing a pole, driven by the latest policy or by you"
        />
        <div className="grid border-t sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <canvas
            ref={curveRef}
            className="block w-full"
            style={{ height: H_SMALL }}
            aria-label="Learning curve: steps balanced in each training episode"
          />
          <canvas
            ref={netRef}
            className="block w-full border-t sm:border-l sm:border-t-0"
            style={{ height: H_SMALL }}
            aria-label="The policy network: inputs, 32 hidden units and the two action outputs, with weights as coloured edges"
          />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => setTraining((t) => !t)}>
            {training ? 'Pause training' : lengths.length ? 'Resume training' : 'Train'}
          </ActionButton>
          <ActionButton onClick={rebuild}>Reset</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New seed</ActionButton>
          <span className="text-xs text-muted-foreground">Speed:</span>
          <OptionGroup<Speed>
            aria-label="Training speed"
            value={speed}
            onValueChange={setSpeed}
            options={[
              { value: 'slow', label: 'Slow' },
              { value: 'normal', label: 'Normal' },
              { value: 'fast', label: 'Flat out' },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Learning rate:</span>
          <OptionGroup<number>
            aria-label="Learning rate"
            value={lr}
            onValueChange={setLr}
            options={LRS.map((v) => ({ value: v, label: String(v) }))}
          />
          <ToggleButton pressed={baseline} onPressedChange={setBaseline} tone={baseline ? 'violet' : 'cyan'}>
            Value baseline {baseline ? 'on' : 'off'}
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<View>
            aria-label="Who drives the cart"
            value={view}
            onValueChange={switchView}
            options={[
              { value: 'policy', label: 'Watch the policy' },
              { value: 'human', label: 'Take control', tone: 'orange' },
            ]}
          />
          {view === 'policy' ? (
            <>
              <ActionButton onClick={() => nudge(-1)}>Nudge pole ←</ActionButton>
              <ActionButton onClick={() => nudge(1)}>Nudge pole →</ActionButton>
            </>
          ) : (
            <>
              <button
                type="button"
                className="touch-none select-none rounded-md border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-medium active:bg-primary/30"
                aria-label="Push left (hold)"
                {...holdProps('left')}
              >
                ← Push left
              </button>
              <button
                type="button"
                className="touch-none select-none rounded-md border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-medium active:bg-primary/30"
                aria-label="Push right (hold)"
                {...holdProps('right')}
              >
                Push right →
              </button>
              <LabeledSlider
                className="min-w-[160px] flex-1"
                label="Slow motion"
                value={slowMo}
                min={0.2}
                max={1}
                step={0.05}
                displayValue={`${Math.round(slowMo * 100)}%`}
                onValueChange={setSlowMo}
              />
            </>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={lengths.length} label={`training episodes (${L.updates} updates)`} />
          <DemoStat value={L.steps.toLocaleString('en-US')} label="environment steps" />
          <DemoStat
            value={lengths.length ? recent.toFixed(0) : '—'}
            label="mean steps, last 20 episodes"
            tone={L.opts.baseline ? 'violet' : 'cyan'}
          />
          <DemoStat value={lastDisplayLength.current ?? '—'} label="last episode on screen" />
          <DemoStat
            value={humanRuns.length ? humanBest : '—'}
            label={humanRuns.length ? `your best of ${humanRuns.length} (last ${humanRuns[humanRuns.length - 1]})` : 'your best (Take control)'}
            tone="orange"
          />
        </div>
        <DemoCallout>
          {view === 'human' ? (
            <>
              Hold the buttons or arrow keys to push the cart; with neither held, no force is applied. Even slowed down,
              most people last a few seconds: by the time the pole visibly leans, it is nearly too late. The network sees
              the angular velocity directly and pushes 50 times a second.
            </>
          ) : !lengths.length ? (
            <>
              The untrained network pushes left or right at random, so the pole falls within a second or so. Press Train:
              every episode, actions followed by a long survival get more likely and actions just before a fall get less
              likely.
            </>
          ) : solved ? (
            <>
              Solved: the last 20 training episodes averaged {recent.toFixed(0)} steps after {lengths.length} episodes and{' '}
              {L.steps.toLocaleString('en-US')} steps of experience. Nudge the pole and watch it recover, then switch the
              baseline off and train again to compare the dashed curve.
            </>
          ) : (
            <>
              Each episode’s actions are nudged in proportion to the reward that followed them
              {L.opts.baseline ? ', minus what the value network expected from that state' : ''}. Long episodes reinforce
              what the policy did; short ones push it away.
              {ghost ? ` The dashed curve is the previous run (baseline ${ghost.baseline ? 'on' : 'off'}, learning rate ${ghost.lr}).` : ''}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Gym-standard CartPole: ±10 N pushes every 0.02 s, failure past ±2.4 m or 12°, capped at 500 steps. The policy
          network (4 → 32 → 2, tanh, softmax) is trained by REINFORCE with reward-to-go (γ = 0.99) and Adam, one update
          per 2 episodes; the optional baseline is a second network (4 → 32 → 1) that predicts the return from each state. Training runs
          at up to {SPEED_STEPS.normal.toLocaleString('en-US')} environment steps per second on Normal, while the cart above
          replays the current policy in real time. Purple curves use the baseline, blue curves do not; network edges are
          green for positive weights and rose for negative ones.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
