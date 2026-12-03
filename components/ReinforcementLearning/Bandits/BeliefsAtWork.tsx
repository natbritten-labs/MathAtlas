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
import { BernoulliBandit, ThompsonAgent, UCBAgent, betaPdf, thompsonPickProbabilities } from '@/lib/rl/bandits';
import { FONT, INK, SERIES, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { observeVisibility, pct, withAlpha } from './methods';

/**
 * Thompson sampling and UCB1 deciding one pull at a time. Thompson: each arm's
 * Beta posterior, a sample drops out of each, the largest wins and its
 * posterior sharpens. UCB1: each arm's bar runs from its sample mean to its
 * upper confidence bound, and the tallest bar is pulled.
 */

type Mode = 'thompson' | 'ucb';

const DEFAULT_RATES: Record<number, number[]> = {
  3: [0.35, 0.6, 0.5],
  4: [0.3, 0.5, 0.65, 0.45],
  5: [0.3, 0.5, 0.65, 0.45, 0.2],
};
const ROW_H = 82;
const TOP = 8;
const SIDE = 18;
const AXIS_H = 26;
const STRIP_H = 46;
const HISTORY = 90;
const GRID = 160;
const PICK_SAMPLES = 2000;
/** Above this many steps per second, steps happen without the drop animation. */
const ANIMATE_BELOW = 12;

interface Pending {
  arm: number;
  reward: number;
  samples: number[];
  start: number;
  dur: number;
  applied: boolean;
}

export function BeliefsAtWork() {
  const [mode, setMode] = useState<Mode>('thompson');
  const [nArms, setNArms] = useState(4);
  const [rates, setRates] = useState<number[]>(DEFAULT_RATES[4]);
  const [speed, setSpeed] = useState(5);
  const [running, setRunning] = useState(false);
  const [visible, setVisible] = useState(true);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);

  const bandit = useMemo(() => new BernoulliBandit(rates), [rates]);
  const thompson = useRef(new ThompsonAgent(4));
  const ucb = useRef(new UCBAgent(4, 1));
  const rng = useRef<Rng>(mulberry32(1));
  const pickRng = useRef<Rng>(mulberry32(99));
  const pending = useRef<Pending | null>(null);
  const history = useRef<{ arm: number; reward: number }[]>([]);
  const lastSamples = useRef<number[] | null>(null);
  const flash = useRef<{ arm: number; reward: number; at: number } | null>(null);
  const clock = useRef(0);
  const drag = useRef<number | null>(null);
  const totals = useRef({ reward: 0, regret: 0 });

  const rerender = useCallback(() => setTick((t) => t + 1), []);

  // Reset beliefs whenever the arms, the rates, the mode or the seed change.
  useEffect(() => {
    thompson.current = new ThompsonAgent(nArms);
    ucb.current = new UCBAgent(nArms, 1);
    rng.current = mulberry32(seed * 7 + nArms);
    pending.current = null;
    history.current = [];
    lastSamples.current = null;
    flash.current = null;
    totals.current = { reward: 0, regret: 0 };
    rerender();
  }, [nArms, rates, mode, seed, rerender]);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    return observeVisibility(el, setVisible);
  }, []);

  const agent = mode === 'thompson' ? thompson.current : ucb.current;

  const apply = (p: Pending, now: number) => {
    if (p.applied) return;
    p.applied = true;
    agent.update(p.arm, p.reward);
    totals.current.reward += p.reward;
    totals.current.regret += bandit.gap(p.arm);
    history.current.push({ arm: p.arm, reward: p.reward });
    if (history.current.length > HISTORY) history.current.shift();
    flash.current = { arm: p.arm, reward: p.reward, at: now };
  };

  /** Begin one decision; with dur = 0 it is applied at once. */
  const beginStep = (now: number, dur: number) => {
    if (pending.current && !pending.current.applied) apply(pending.current, now);
    const arm = agent.select(rng.current);
    const samples = mode === 'thompson' ? Array.from(thompson.current.lastSamples) : [];
    const reward = bandit.pull(arm, rng.current);
    const p: Pending = { arm, reward, samples, start: now, dur, applied: false };
    pending.current = p;
    if (mode === 'thompson') lastSamples.current = samples;
    if (dur === 0) apply(p, now);
  };

  const stepDuration = () => (speed >= ANIMATE_BELOW ? 0 : Math.min(1100, 900 / speed));

  const animating = () => {
    const p = pending.current;
    const now = performance.now();
    return (p !== null && now - p.start < p.dur * 1.2) || (flash.current !== null && now - flash.current.at < 700);
  };

  const [animTick, setAnimTick] = useState(0);
  useAnimationLoop(
    (dt) => {
      const now = performance.now();
      const p = pending.current;
      if (p && !p.applied && now - p.start >= p.dur * 0.7) apply(p, now);
      if (running && visible) {
        clock.current += dt * speed;
        let n = 0;
        while (clock.current >= 1 && n < 50) {
          clock.current -= 1;
          beginStep(now, stepDuration());
          n++;
        }
      }
      setAnimTick((t) => t + 1);
    },
    (running && visible) || animating() || drag.current !== null
  );

  const stepOnce = () => {
    const now = performance.now();
    beginStep(now, Math.min(1100, 900 / Math.min(speed, 2)));
    rerender();
  };

  // ---- drawing ---------------------------------------------------------------

  const height = TOP + nArms * ROW_H + AXIS_H + STRIP_H;
  const xOf = (v: number, W: number) => SIDE + v * (W - 2 * SIDE);

  const canvasRef = useCanvas(
    (ctx, W) => {
      const now = performance.now();
      const p = pending.current;
      const tAgent = thompson.current;
      const uAgent = ucb.current;
      const indices = mode === 'ucb' ? uAgent.indices() : [];
      const bestIdx = mode === 'ucb' ? indices.indexOf(Math.max(...indices)) : -1;
      const phase = p && p.dur > 0 ? (now - p.start) / p.dur : 2;

      for (let i = 0; i < nArms; i++) {
        const top = TOP + i * ROW_H;
        const base = top + ROW_H - 10;
        const curveH = ROW_H - 34;
        const colour = SERIES[i % SERIES.length];
        const chosen = p && p.arm === i && phase >= 0.45 && phase < 1.25;

        // row background
        ctx.fillStyle = chosen ? withAlpha(colour, 0.12) : 'rgba(30, 27, 75, 0.25)';
        ctx.fillRect(SIDE - 8, top + 2, W - 2 * SIDE + 16, ROW_H - 6);
        if (chosen) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(SIDE - 8, top + 2, W - 2 * SIDE + 16, ROW_H - 6);
        }

        // header text
        const n = agent.counts[i];
        const wins = agent.sums[i];
        let info = `Arm ${i + 1} · ${n} pulls · ${wins} wins`;
        if (mode === 'thompson') info += ` · Beta(${tAgent.alpha(i)}, ${tAgent.beta(i)})`;
        else if (n > 0) info += ` · mean ${(wins / n).toFixed(2)} + bonus ${uAgent.bonus(i).toFixed(2)}`;
        label(ctx, info, SIDE, top + 13, colour, 'left', FONT);

        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(SIDE, base);
        ctx.lineTo(W - SIDE, base);
        ctx.stroke();

        if (mode === 'thompson') {
          // posterior density, scaled so the flat prior fills a third of the row
          const a = tAgent.alpha(i);
          const b = tAgent.beta(i);
          const ys: number[] = [];
          let peak = 0;
          for (let g = 0; g <= GRID; g++) {
            const d = betaPdf(Math.min(1 - 1e-6, Math.max(1e-6, g / GRID)), a, b);
            ys.push(d);
            if (d > peak) peak = d;
          }
          const scale = curveH / Math.max(peak, 3);
          ctx.beginPath();
          ctx.moveTo(xOf(0, W), base);
          for (let g = 0; g <= GRID; g++) ctx.lineTo(xOf(g / GRID, W), base - ys[g] * scale);
          ctx.lineTo(xOf(1, W), base);
          ctx.closePath();
          ctx.fillStyle = withAlpha(colour, 0.28);
          ctx.fill();
          ctx.strokeStyle = colour;
          ctx.lineWidth = 1.8;
          ctx.stroke();

          // the sample: dropping out of the curve, then resting on the axis
          const samples = p && p.samples.length ? p.samples : lastSamples.current;
          if (samples && samples[i] !== undefined) {
            const s = samples[i];
            const isMax = samples.indexOf(Math.max(...samples)) === i;
            let y = base;
            if (p && p.dur > 0 && phase < 0.45) {
              const curveY = base - betaPdf(Math.min(1 - 1e-6, Math.max(1e-6, s)), a, b) * scale;
              const t = Math.max(0, phase / 0.45);
              y = curveY + (base - curveY) * t * t;
            }
            if (isMax && phase >= 0.45) {
              ctx.strokeStyle = INK.policy;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(xOf(s, W), base, 8, 0, 2 * Math.PI);
              ctx.stroke();
            }
            disc(ctx, xOf(s, W), y, 4.5, isMax && phase >= 0.45 ? INK.policy : colour);
          }
        } else {
          // UCB: a bar from the sample mean to the upper confidence bound
          const m = n > 0 ? wins / n : 0;
          const idx = indices[i];
          const x0 = xOf(m, W);
          const x1 = xOf(Math.min(1, idx), W);
          const barY = base - curveH / 2;
          const isBest = i === bestIdx;
          ctx.fillStyle = withAlpha(colour, isBest ? 0.55 : 0.3);
          if (n > 0) ctx.fillRect(x0, barY - 9, Math.max(2, x1 - x0), 18);
          else ctx.fillRect(xOf(0, W), barY - 9, xOf(1, W) - xOf(0, W), 18);
          if (isBest) {
            ctx.strokeStyle = INK.policy;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(n > 0 ? x0 : xOf(0, W), barY - 9, n > 0 ? Math.max(2, x1 - x0) : xOf(1, W) - xOf(0, W), 18);
          }
          if (n > 0) disc(ctx, x0, barY, 5, colour);
          if (idx > 1 || n === 0) {
            // the index is off the chart: an arrow with its value
            const ax = xOf(1, W);
            ctx.fillStyle = colour;
            ctx.beginPath();
            ctx.moveTo(ax + 10, barY);
            ctx.lineTo(ax + 1, barY - 7);
            ctx.lineTo(ax + 1, barY + 7);
            ctx.closePath();
            ctx.fill();
            label(ctx, n === 0 ? 'index ∞ (untried)' : `index ${idx.toFixed(2)}`, ax - 4, barY - 17, colour, 'right');
          } else {
            label(ctx, `index ${idx.toFixed(2)}`, x1 + 6, barY - 17, colour, idx > 0.8 ? 'right' : 'left');
          }
        }

        // the true rate: a dashed tick with a drag handle
        const tx = xOf(rates[i], W);
        ctx.save();
        ctx.strokeStyle = INK.truth;
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tx, top + 22);
        ctx.lineTo(tx, base + 4);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = drag.current === i ? INK.agent : INK.truth;
        ctx.beginPath();
        ctx.moveTo(tx - 6, top + 20);
        ctx.lineTo(tx + 6, top + 20);
        ctx.lineTo(tx, top + 28);
        ctx.closePath();
        ctx.fill();

        // pull result flash
        const f = flash.current;
        if (f && f.arm === i && now - f.at < 700) {
          const t = (now - f.at) / 700;
          label(
            ctx,
            f.reward ? '+1 win' : '0 loss',
            W - SIDE,
            top + 13 - t * 6,
            withAlpha(f.reward ? INK.reward : INK.penalty, 1 - t),
            'right',
            'bold 12px ui-sans-serif, system-ui, sans-serif'
          );
        }
      }

      // x axis
      const axisY = TOP + nArms * ROW_H + 4;
      ctx.font = FONT;
      ctx.fillStyle = INK.dim;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (const v of [0, 0.25, 0.5, 0.75, 1]) ctx.fillText(String(v), xOf(v, W), axisY);
      label(ctx, 'payout rate', W / 2, axisY + 18, INK.dim, 'center');

      // history strip: which arm, and whether it paid
      const sy = axisY + AXIS_H + 6;
      label(ctx, 'recent pulls →', SIDE, sy + 6, INK.dim);
      const hs = history.current;
      const cell = Math.max(3, Math.min(9, (W - 2 * SIDE) / HISTORY));
      const startX = W - SIDE - hs.length * cell;
      hs.forEach((h, j) => {
        const x = startX + j * cell;
        ctx.fillStyle = SERIES[h.arm % SERIES.length];
        ctx.fillRect(x, sy + 16, cell - 1, 12);
        ctx.fillStyle = h.reward ? INK.reward : withAlpha(INK.penalty, 0.6);
        ctx.fillRect(x, sy + 30, cell - 1, 3);
      });
    },
    [animTick, mode, nArms, rates, agent]
  );

  // ---- dragging the true rates -------------------------------------------------

  const rowAt = (y: number) => {
    const i = Math.floor((y - TOP) / ROW_H);
    return i >= 0 && i < nArms ? i : -1;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const i = rowAt(y);
    if (i < 0) return;
    const W = e.currentTarget.clientWidth;
    if (Math.abs(x - xOf(rates[i], W)) > 18) return;
    drag.current = i;
    e.currentTarget.setPointerCapture(e.pointerId);
    setRunning(false);
    rerender();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const i = drag.current;
    if (i === null) return;
    const [x] = pointerPos(e);
    const W = e.currentTarget.clientWidth;
    const v = Math.round(Math.min(0.98, Math.max(0.02, (x - SIDE) / (W - 2 * SIDE))) * 100) / 100;
    setRates((r) => r.map((old, j) => (j === i ? v : old)));
  };

  const endDrag = () => {
    if (drag.current !== null) {
      drag.current = null;
      rerender();
    }
  };

  // ---- readouts ----------------------------------------------------------------

  const total = agent.t;
  const pickProbs = useMemo(
    () => (mode === 'thompson' ? thompsonPickProbabilities(thompson.current.posteriors(), PICK_SAMPLES, pickRng.current) : null),
    // recomputed whenever the beliefs change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, total, nArms, rates]
  );
  const onBest = total ? agent.counts[bandit.bestArm] / total : 0;
  const changeArms = (n: number) => {
    setNArms(n);
    setRates(DEFAULT_RATES[n]);
  };
  const randomRates = () => {
    const r = mulberry32(seed * 977 + 13);
    setSeed((s) => s + 1);
    setRates(Array.from({ length: nArms }, () => Math.round((0.1 + 0.8 * r()) * 100) / 100));
  };

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full touch-none"
          style={{ height }}
          aria-label={
            mode === 'thompson'
              ? 'Beta posterior for each arm, with Thompson samples and the true rates'
              : 'Upper confidence bounds for each arm, with the true rates'
          }
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Mode>
            aria-label="Method"
            value={mode}
            onValueChange={(m) => {
              setMode(m);
              setRunning(false);
            }}
            options={[
              { value: 'thompson', label: 'Thompson sampling', tone: 'amber' },
              { value: 'ucb', label: 'UCB1', tone: 'violet' },
            ]}
          />
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={stepOnce} disabled={running}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Reset beliefs</ActionButton>
        </div>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <LabeledSlider
            label="Speed"
            value={speed}
            min={1}
            max={60}
            displayValue={`${speed} pulls/s`}
            onValueChange={setSpeed}
            className="w-48"
          />
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Arms</div>
            <OptionGroup<number>
              aria-label="Number of arms"
              value={nArms}
              onValueChange={changeArms}
              options={[3, 4, 5].map((n) => ({ value: n, label: String(n) }))}
            />
          </div>
          <ActionButton onClick={randomRates}>Random rates</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={total} label="pulls" />
          <DemoStat value={totals.current.reward} label="wins" tone="emerald" />
          <DemoStat value={totals.current.regret.toFixed(1)} label="regret so far" />
          <DemoStat value={pct(onBest)} label={`pulls on the best arm (arm ${bandit.bestArm + 1})`} tone={mode === 'thompson' ? 'amber' : 'violet'} />
        </div>
        <DemoCallout tone={mode === 'thompson' ? 'amber' : 'violet'}>
          {mode === 'thompson' && pickProbs ? (
            <>
              Chance Thompson picks each arm next (from {PICK_SAMPLES.toLocaleString('en-US')} posterior draws):{' '}
              {pickProbs.map((q, i) => (
                <span key={i}>
                  {i > 0 && ', '}
                  <span style={{ color: SERIES[i] }}>arm {i + 1}</span> {pct(q)}
                </span>
              ))}
              . That is the posterior probability that each arm is the best — wide curves still get picked sometimes,
              narrow low curves almost never.
            </>
          ) : (
            <>
              UCB1 is deterministic: it always pulls the arm whose bar reaches furthest right (outlined). A rarely pulled
              arm keeps a long bar, so it is eventually tried again; each pull shortens its bar, and the slow growth of
              ln t stretches every bar a little over time.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Drag the white triangles to set each arm’s true payout rate (this resets the beliefs). Thompson: each curve is
          the Beta posterior for that arm’s rate, starting flat at Beta(1, 1); each step draws one sample per arm (the
          dots), pulls the arm with the largest sample (ringed), and adds the win or loss to its counts. UCB1: the dot is
          the sample mean and the bar extends by the bonus √(2 ln t / n) to the index. The strip at the bottom shows the
          most recent pulls coloured by arm, with green or red ticks for wins and losses.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
