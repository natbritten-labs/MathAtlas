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
} from '@/components/shared/DemoControls';
import { type Rng, mulberry32 } from '@/lib/rl/random';
import { BernoulliBandit, type BanditAgent, createAgent, makeArms, type MethodSpec } from '@/lib/rl/bandits';
import { FONT, INK, disc, label, pointerPos, prepareCanvas } from '../shared/canvas';
import { METHOD_STYLE, pct, withAlpha } from './methods';

/**
 * The reader plays a row of slot machines with hidden Bernoulli payout rates,
 * while a bandit algorithm plays an identical copy alongside. Regret is
 * computed from the true rates and stays hidden until "Reveal".
 */

type AgentChoice = 'epsilonGreedy' | 'ucb' | 'thompson';
type Level = 'easy' | 'hard';

const AGENT_SPECS: Record<AgentChoice, MethodSpec> = {
  epsilonGreedy: { kind: 'epsilonGreedy', epsilon: 0.1 },
  ucb: { kind: 'ucb', c: 1 },
  thompson: { kind: 'thompson' },
};

const SPIN_MS = 520;
const FLASH_MS = 420;
const AGENT_RATE = 40; // agent pulls per second for "Let it play 100"
const CELL_H = 226;
const MIN_CELL_W = 112;
const SYMBOLS = ['7', '★', '◆', '●', '♣', '♥'];

interface MachineAnim {
  /** When the reader's spin started (ms), or −1. */
  spinStart: number;
  /** The reader's pending result. */
  spinResult: number;
  /** Last settled result for the reader (−1 none). */
  lastResult: number;
  /** When the agent last pulled this machine, and what it got. */
  agentFlash: number;
  agentResult: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  colour: string;
}

interface Tally {
  pulls: number[];
  wins: number[];
}

function emptyTally(k: number): Tally {
  return { pulls: new Array(k).fill(0), wins: new Array(k).fill(0) };
}

function layoutFor(width: number, k: number) {
  const cols = Math.max(2, Math.min(k, Math.floor((width - 8) / MIN_CELL_W)));
  const rows = Math.ceil(k / cols);
  const cellW = (width - 8) / cols;
  return { cols, rows, cellW, height: rows * CELL_H + 12 };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function regretOf(tally: Tally, probs: number[]): number {
  const best = Math.max(...probs);
  let r = 0;
  for (let i = 0; i < probs.length; i++) r += tally.pulls[i] * (best - probs[i]);
  return r;
}

export function SlotMachines() {
  const [k, setK] = useState(6);
  const [level, setLevel] = useState<Level>('easy');
  const [agentChoice, setAgentChoice] = useState<AgentChoice>('thompson');
  const [seed, setSeed] = useState(1);
  const [revealed, setRevealed] = useState(false);
  const [, setTick] = useState(0);
  const [width, setWidth] = useState(640);

  const probs = useMemo(() => makeArms(k, level, mulberry32(seed * 7919 + k)), [k, level, seed]);
  const bandit = useMemo(() => new BernoulliBandit(probs), [probs]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const youRef = useRef<Tally>(emptyTally(k));
  // Built once: useRef(expr) would rebuild it on every render, i.e. every training frame.
  const [initialAgent] = useState(() => createAgent(AGENT_SPECS[agentChoice], k));
  const agentRef = useRef<BanditAgent>(initialAgent);
  const youRng = useRef<Rng>(mulberry32(1));
  const agentRng = useRef<Rng>(mulberry32(2));
  const animRef = useRef<MachineAnim[]>([]);
  const particles = useRef<Particle[]>([]);
  const queueRef = useRef(0);
  const queueClock = useRef(0);
  const hoverRef = useRef(-1);
  const rafRef = useRef(0);
  const [queued, setQueued] = useState(0);

  const rerender = useCallback(() => setTick((t) => t + 1), []);

  // Fresh machines: reset everything.
  useEffect(() => {
    youRef.current = emptyTally(k);
    animRef.current = Array.from({ length: k }, () => ({
      spinStart: -1,
      spinResult: 0,
      lastResult: -1,
      agentFlash: -1e9,
      agentResult: 0,
    }));
    particles.current = [];
    youRng.current = mulberry32(seed * 31 + 1);
    setRevealed(false);
    rerender();
  }, [k, level, seed, rerender]);

  // Fresh agent whenever the machines or the method change.
  useEffect(() => {
    agentRef.current = createAgent(AGENT_SPECS[agentChoice], k);
    agentRng.current = mulberry32(seed * 131 + 7);
    queueRef.current = 0;
    setQueued(0);
    rerender();
  }, [k, level, seed, agentChoice, rerender]);

  // Track width for the responsive layout.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth || 640));
    ro.observe(el);
    setWidth(el.clientWidth || 640);
    return () => ro.disconnect();
  }, []);

  const layout = layoutFor(width, k);

  const agentPull = useCallback(
    (now: number) => {
      const agent = agentRef.current;
      const arm = agent.select(agentRng.current);
      const r = bandit.pull(arm, agentRng.current);
      agent.update(arm, r);
      const a = animRef.current[arm];
      if (a) {
        a.agentFlash = now;
        a.agentResult = r;
      }
    },
    [bandit]
  );

  // ---- drawing -----------------------------------------------------------

  const draw = useCallback(
    (now: number): boolean => {
      const canvas = canvasRef.current;
      const prepared = canvas && prepareCanvas(canvas);
      if (!prepared) return false;
      const { ctx, width: W, height: H } = prepared;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, W, H);
      const { cols, cellW } = layoutFor(W, k);
      const you = youRef.current;
      const agent = agentRef.current;
      const agentColour = METHOD_STYLE[agentChoice].colour;
      const maxAgentPulls = Math.max(1, ...Array.from(agent.counts));
      let animating = false;

      for (let i = 0; i < k; i++) {
        const a = animRef.current[i];
        if (!a) continue;
        const cx0 = 4 + (i % cols) * cellW;
        const cy0 = 6 + Math.floor(i / cols) * CELL_H;
        const mw = Math.min(cellW - 14, 128);
        const mx = cx0 + (cellW - mw) / 2 - 5;
        const my = cy0 + 6;
        const mh = 118;
        const spinning = a.spinStart >= 0 && now - a.spinStart < SPIN_MS;
        const flashAge = now - a.agentFlash;
        const agentFlashing = flashAge < FLASH_MS;
        if (agentFlashing || (a.spinStart >= 0 && now - a.spinStart < SPIN_MS + 700)) animating = true;
        const hovered = hoverRef.current === i;
        const isBest = revealed && i === bandit.bestArm;

        // cabinet
        const grad = ctx.createLinearGradient(mx, my, mx, my + mh);
        grad.addColorStop(0, hovered ? '#3b3470' : '#2a2556');
        grad.addColorStop(1, '#16132f');
        ctx.fillStyle = grad;
        roundRect(ctx, mx, my + 14, mw, mh - 14, 10);
        ctx.fill();
        ctx.lineWidth = isBest ? 2.5 : 1.2;
        ctx.strokeStyle = isBest ? INK.reward : hovered ? withAlpha(METHOD_STYLE.human.colour, 0.8) : 'rgba(148,163,184,0.35)';
        ctx.stroke();

        // dome light: emerald on a win, rose on a loss, agent colour when the agent pulls
        let light = 'rgba(148,163,184,0.25)';
        if (agentFlashing) light = withAlpha(agentColour, 1 - flashAge / FLASH_MS / 1.4);
        if (spinning) light = withAlpha(METHOD_STYLE.human.colour, 0.6 + 0.4 * Math.sin(now / 40));
        else if (a.lastResult >= 0 && a.spinStart >= 0 && now - a.spinStart < SPIN_MS + 700)
          light = a.lastResult ? INK.reward : INK.penalty;
        ctx.save();
        ctx.shadowColor = light;
        ctx.shadowBlur = light.startsWith('rgba(148') ? 0 : 14;
        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.ellipse(mx + mw / 2, my + 14, mw * 0.22, 11, 0, Math.PI, 0);
        ctx.fill();
        ctx.restore();

        // marquee number
        label(ctx, String(i + 1), mx + mw / 2, my + 28, INK.text, 'center', 'bold 12px ui-sans-serif, system-ui, sans-serif');

        // reel window
        const wx = mx + 10;
        const wy = my + 40;
        const ww = mw - 20;
        const wh = 40;
        ctx.fillStyle = '#05050f';
        roundRect(ctx, wx, wy, ww, wh, 6);
        ctx.fill();
        ctx.save();
        roundRect(ctx, wx, wy, ww, wh, 6);
        ctx.clip();
        const reelW = ww / 3;
        ctx.font = 'bold 20px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let r = 0; r < 3; r++) {
          const rx = wx + reelW * (r + 0.5);
          if (spinning) {
            // reels stop one after another
            const stopAt = SPIN_MS * (0.55 + 0.15 * r);
            const t = now - a.spinStart;
            if (t < stopAt) {
              const off = ((t * 0.9 + r * 37) % 30) / 30;
              for (let s = -1; s <= 1; s++) {
                const sym = SYMBOLS[(Math.floor(t / 30) + r * 2 + s + 6) % SYMBOLS.length];
                ctx.fillStyle = 'rgba(226,232,240,0.55)';
                ctx.fillText(sym, rx, wy + wh / 2 + (s + off) * 30);
              }
              continue;
            }
            const sym = a.spinResult ? '7' : SYMBOLS[(i + r * 2 + 1) % SYMBOLS.length];
            ctx.fillStyle = a.spinResult ? INK.reward : INK.dim;
            ctx.fillText(sym, rx, wy + wh / 2);
          } else if (a.lastResult >= 0) {
            const sym = a.lastResult ? '7' : SYMBOLS[(i + r * 2 + 1) % SYMBOLS.length];
            ctx.fillStyle = a.lastResult ? INK.reward : 'rgba(226,232,240,0.4)';
            ctx.fillText(sym, rx, wy + wh / 2);
          } else {
            ctx.fillStyle = 'rgba(226,232,240,0.25)';
            ctx.fillText('?', rx, wy + wh / 2);
          }
        }
        ctx.restore();

        // agent pull badge
        if (agentFlashing) {
          const t = flashAge / FLASH_MS;
          disc(ctx, mx + mw - 12, my + 26 - t * 10, 5, withAlpha(a.agentResult ? INK.reward : agentColour, 1 - t));
        }

        // payout tray
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        roundRect(ctx, mx + 14, my + 90, mw - 28, 14, 4);
        ctx.fill();

        // lever
        const pullT = spinning ? Math.sin(Math.min(1, (now - a.spinStart) / (SPIN_MS * 0.4)) * Math.PI) : 0;
        const lx = mx + mw + 5;
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(mx + mw, my + 66);
        ctx.lineTo(lx, my + 66);
        ctx.lineTo(lx, my + 36 + pullT * 34);
        ctx.stroke();
        disc(ctx, lx, my + 34 + pullT * 34, 6, METHOD_STYLE.human.colour);

        // --- readouts under the machine
        const bx = cx0 + 10;
        const bw = cellW - 20;
        let y = my + mh + 14;
        // you: observed rate bar
        const yp = you.pulls[i];
        const yw = you.wins[i];
        ctx.font = FONT;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillStyle = METHOD_STYLE.human.colour;
        ctx.fillText('you', bx, y);
        ctx.textAlign = 'right';
        ctx.fillStyle = INK.dim;
        ctx.fillText(yp ? `${yw}/${yp}` : '—', bx + bw, y);
        y += 11;
        ctx.fillStyle = 'rgba(148,163,184,0.15)';
        ctx.fillRect(bx, y, bw, 8);
        if (yp) {
          ctx.fillStyle = METHOD_STYLE.human.colour;
          ctx.fillRect(bx, y, bw * (yw / yp), 8);
        }
        if (revealed) {
          ctx.fillStyle = INK.truth;
          ctx.fillRect(bx + bw * probs[i] - 1, y - 3, 2, 14);
        }
        y += 22;
        // agent: pull count bar and observed rate
        const ap = agent.counts[i];
        const aw = agent.sums[i];
        ctx.textAlign = 'left';
        ctx.fillStyle = agentColour;
        ctx.fillText('agent', bx, y);
        ctx.textAlign = 'right';
        ctx.fillStyle = INK.dim;
        ctx.fillText(ap ? `${ap} · ${pct(aw / ap)}` : '—', bx + bw, y);
        y += 11;
        ctx.fillStyle = 'rgba(148,163,184,0.15)';
        ctx.fillRect(bx, y, bw, 8);
        ctx.fillStyle = withAlpha(agentColour, agentFlashing ? 1 : 0.8);
        ctx.fillRect(bx, y, bw * (ap / maxAgentPulls), 8);
        y += 22;
        if (revealed) {
          label(ctx, `true rate ${pct(probs[i])}`, bx + bw / 2, y, isBest ? INK.reward : INK.truth, 'center');
        }
      }

      // particles (coin bursts)
      const ps = particles.current;
      for (let p = ps.length - 1; p >= 0; p--) {
        const q = ps[p];
        if (q.life <= 0) {
          ps.splice(p, 1);
          continue;
        }
        disc(ctx, q.x, q.y, 3.2, withAlpha(q.colour, Math.min(1, q.life * 1.5)));
      }
      if (ps.length) animating = true;
      return animating;
    },
    [k, agentChoice, revealed, probs, bandit]
  );

  // A frame loop that runs only while something moves.
  const lastFrame = useRef(0);
  const frame = useCallback(
    (now: number) => {
      rafRef.current = 0;
      const dt = Math.min(0.05, lastFrame.current ? (now - lastFrame.current) / 1000 : 0.016);
      lastFrame.current = now;
      let changed = false;

      // settle finished spins
      animRef.current.forEach((a, i) => {
        if (a.spinStart >= 0 && now - a.spinStart >= SPIN_MS && a.spinResult >= 0) {
          youRef.current.pulls[i] += 1;
          youRef.current.wins[i] += a.spinResult;
          a.lastResult = a.spinResult;
          a.spinResult = -1;
          changed = true;
          if (a.lastResult) {
            const canvas = canvasRef.current;
            const W = canvas?.clientWidth ?? 640;
            const { cols, cellW } = layoutFor(W, k);
            const x = 4 + (i % cols) * cellW + cellW / 2 - 5;
            const y = 6 + Math.floor(i / cols) * CELL_H + 6 + 60;
            for (let p = 0; p < 18; p++) {
              const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
              const sp = 90 + Math.random() * 140;
              particles.current.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 0.8 + Math.random() * 0.4, colour: INK.reward });
            }
          }
        }
      });

      // agent's queued pulls
      if (queueRef.current > 0) {
        queueClock.current += dt * AGENT_RATE;
        while (queueClock.current >= 1 && queueRef.current > 0) {
          queueClock.current -= 1;
          queueRef.current -= 1;
          agentPull(now);
        }
        changed = true;
        if (queueRef.current === 0) queueClock.current = 0;
      }

      // particles
      for (const q of particles.current) {
        q.vy += 380 * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.life -= dt;
      }

      const animating = draw(now) || queueRef.current > 0;
      if (changed) {
        setQueued(queueRef.current);
        rerender();
      }
      if (animating) rafRef.current = requestAnimationFrame(frame);
      else lastFrame.current = 0;
    },
    [draw, agentPull, k, rerender]
  );

  const kick = useCallback(() => {
    if (!rafRef.current) rafRef.current = requestAnimationFrame(frame);
  }, [frame]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  // Redraw whenever React state changes or the canvas resizes.
  useEffect(() => {
    draw(performance.now());
  });
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => draw(performance.now()));
    ro.observe(el);
    return () => ro.disconnect();
  }, [draw]);

  const pullMachine = (i: number) => {
    const a = animRef.current[i];
    if (!a) return;
    const now = performance.now();
    if (a.spinStart >= 0 && now - a.spinStart < SPIN_MS) return;
    a.spinStart = now;
    a.spinResult = bandit.pull(i, youRng.current);
    agentPull(now);
    rerender();
    kick();
  };

  const machineAt = (x: number, y: number): number => {
    const { cols, cellW } = layoutFor(canvasRef.current?.clientWidth ?? 640, k);
    const c = Math.floor((x - 4) / cellW);
    const r = Math.floor((y - 6) / CELL_H);
    if (c < 0 || c >= cols || r < 0) return -1;
    const i = r * cols + c;
    return i < k ? i : -1;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const i = machineAt(x, y);
    if (i >= 0) pullMachine(i);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType !== 'mouse') return;
    const [x, y] = pointerPos(e);
    const i = machineAt(x, y);
    if (i !== hoverRef.current) {
      hoverRef.current = i;
      draw(performance.now());
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const n = e.key === '0' ? 10 : parseInt(e.key, 10);
    if (n >= 1 && n <= k) {
      e.preventDefault();
      pullMachine(n - 1);
    }
  };

  const letItPlay = () => {
    queueRef.current += 100;
    setQueued(queueRef.current);
    kick();
  };

  // ---- readouts -------------------------------------------------------------

  const you = youRef.current;
  const agent = agentRef.current;
  const youPulls = you.pulls.reduce((s, x) => s + x, 0);
  const youWins = you.wins.reduce((s, x) => s + x, 0);
  const agentPulls = agent.t;
  const agentWins = Array.from(agent.sums).reduce((s, x) => s + x, 0);
  const agentTally: Tally = { pulls: Array.from(agent.counts), wins: Array.from(agent.sums) };
  const youRegret = you.pulls.length === k ? regretOf(you, probs) : 0;
  const agentRegret = regretOf(agentTally, probs);
  const agentName = METHOD_STYLE[agentChoice].name;
  const best = bandit.bestArm;
  const youOnBest = youPulls ? you.pulls[best] / youPulls : 0;
  const agentOnBest = agentPulls ? agent.counts[best] / agentPulls : 0;

  let callout: React.ReactNode;
  if (revealed) {
    callout = (
      <>
        The best machine was <strong>number {best + 1}</strong>, paying {pct(probs[best])} of the time.{' '}
        {youPulls > 0 && <>You put {pct(youOnBest)} of your pulls into it; </>}
        {agentPulls > 0 && (
          <>
            {agentName} put {pct(agentOnBest)} of its {agentPulls} pulls there.{' '}
          </>
        )}
        Regret counts the expected coins lost by every pull of a worse machine — it grows with each exploratory pull,
        and with every pull of a machine you wrongly believed was best.
      </>
    );
  } else if (youPulls === 0) {
    callout = (
      <>
        Tap a machine (or press its number key) to pull the lever. Each one pays a coin with its own hidden
        probability. Every time you pull, {agentName} pulls once on an identical copy of the row.
      </>
    );
  } else {
    callout = (
      <>
        Your best-looking machine so far is number{' '}
        {1 +
          you.pulls.reduce(
            (bi, n, i) => (n && you.wins[i] / n > (you.pulls[bi] ? you.wins[bi] / you.pulls[bi] : -1) ? i : bi),
            0
          )}
        . Is it really the best, or did it just get lucky early? Keep exploring, or cash in — then press Reveal to see
        what that choice cost.
      </>
    );
  }

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          tabIndex={0}
          className="block w-full cursor-pointer touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          style={{ height: layout.height }}
          aria-label={`${k} slot machines. Tap one, or press its number key, to pull its lever.`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerLeave={() => {
            hoverRef.current = -1;
            draw(performance.now());
          }}
          onKeyDown={onKeyDown}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={letItPlay} disabled={queued > 0}>
            {queued > 0 ? `Agent playing… ${queued}` : 'Let the agent play 100'}
          </ActionButton>
          <ActionButton onClick={() => setRevealed((r) => !r)}>{revealed ? 'Hide the rates' : 'Reveal'}</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New machines</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <OptionGroup<AgentChoice>
            aria-label="Agent"
            value={agentChoice}
            onValueChange={setAgentChoice}
            options={[
              { value: 'epsilonGreedy', label: 'ε-greedy (ε = 0.1)', tone: 'cyan' },
              { value: 'ucb', label: 'UCB1', tone: 'violet' },
              { value: 'thompson', label: 'Thompson', tone: 'amber' },
            ]}
          />
          <OptionGroup<Level>
            aria-label="Difficulty"
            value={level}
            onValueChange={setLevel}
            options={[
              { value: 'easy', label: 'Easy: rates far apart' },
              { value: 'hard', label: 'Hard: rates close' },
            ]}
          />
          <LabeledSlider label="Machines" value={k} min={3} max={10} onValueChange={setK} className="w-40" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${youWins} / ${youPulls}`} label="your coins / pulls" tone="orange" />
          <DemoStat value={`${agentWins} / ${agentPulls}`} label={`${agentName}’s coins / pulls`} tone={METHOD_STYLE[agentChoice].tone} />
          <DemoStat value={revealed ? youRegret.toFixed(1) : '?'} label="your regret (expected coins lost)" tone="orange" />
          <DemoStat
            value={revealed ? agentRegret.toFixed(1) : '?'}
            label={`${agentName}’s regret`}
            tone={METHOD_STYLE[agentChoice].tone}
          />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Under each machine, the orange bar is the share of your pulls that paid out, and the second bar is how often
          the agent has pulled it (with its observed rate). Reveal marks each true rate with a white tick. Regret after
          n pulls is n × (best rate) minus the sum of the true rates of the machines pulled: the expected cost of not
          knowing, independent of luck. The agent plays its own copy of the same machines with its own coin flips.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
