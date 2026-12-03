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
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { mulberry32 } from '@/lib/rl/random';
import {
  type Difficulty,
  type MethodSpec,
  RegretExperiment,
  laiRobbinsBound,
  laiRobbinsConstant,
  makeArms,
} from '@/lib/rl/bandits';
import {
  INK,
  type Plot,
  drawAxes,
  drawCurve,
  disc,
  label,
  makePlot,
  pointerPos,
  superscript,
  useCanvas,
  useTrainingLoop,
} from '../shared/canvas';
import { METHOD_STYLE, observeVisibility, pct } from './methods';

/**
 * Average cumulative regret over many runs for greedy, ε-greedy (three
 * settings), UCB1 and Thompson sampling on one fixed set of Bernoulli arms,
 * with the Lai–Robbins asymptotic lower bound. Runs are computed in 10 ms
 * slices and the curves fill in as they arrive.
 */

type Key = 'greedy' | 'eps01' | 'eps1' | 'epsCustom' | 'ucb' | 'thompson';

interface Line {
  key: Key;
  name: string;
  colour: string;
  dash: number[];
  tone?: AccentColor;
}

const HORIZONS = [1000, 2000, 5000, 20000] as const;
const RUNS = [50, 200, 500] as const;
const ARMS = [3, 5, 10, 20] as const;
const MAIN_H = 340;
const SUB_H = 150;
const GAP = 14;
const MARGIN = { left: 56, right: 18, top: 14, bottom: 34 };
const SAMPLES = 240;

function sampleTimes(horizon: number, log: boolean): number[] {
  const ts: number[] = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const t = log ? Math.round(Math.exp((Math.log(horizon) * i) / SAMPLES)) : Math.max(1, Math.round((horizon * i) / SAMPLES));
    if (!ts.length || t > ts[ts.length - 1]) ts.push(t);
  }
  return ts;
}

function niceTicks(max: number, count = 5): number[] {
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = 0; v <= max + 1e-9; v += step) out.push(Math.round(v * 1000) / 1000);
  return out;
}

export function RegretRace() {
  const [k, setK] = useState<number>(5);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [horizon, setHorizon] = useState<number>(5000);
  const [runs, setRuns] = useState<number>(200);
  const [epsCustom, setEpsCustom] = useState(0.05);
  const [ucbC, setUcbC] = useState(1);
  const [seed, setSeed] = useState(1);
  const [logAxis, setLogAxis] = useState(false);
  const [shown, setShown] = useState<Record<Key, boolean>>({
    greedy: true,
    eps01: true,
    eps1: true,
    epsCustom: false,
    ucb: true,
    thompson: true,
  });
  const [showBound, setShowBound] = useState(true);
  const [running, setRunning] = useState(false);
  const [visible, setVisible] = useState(true);
  const [hoverT, setHoverT] = useState<number | null>(null);
  const [version, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const lastPush = useRef(0);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    return observeVisibility(el, setVisible);
  }, []);

  const lines: Line[] = useMemo(
    () => [
      { key: 'greedy', name: 'Greedy', colour: METHOD_STYLE.greedy.colour, dash: [] },
      { key: 'eps01', name: 'ε-greedy ε = 0.01', colour: METHOD_STYLE.epsilonGreedy.colour, dash: [7, 4], tone: 'cyan' },
      { key: 'eps1', name: 'ε-greedy ε = 0.1', colour: METHOD_STYLE.epsilonGreedy.colour, dash: [], tone: 'cyan' },
      { key: 'epsCustom', name: `ε-greedy ε = ${epsCustom.toFixed(2)}`, colour: METHOD_STYLE.epsilonGreedy.colour, dash: [2, 3], tone: 'cyan' },
      { key: 'ucb', name: ucbC === 1 ? 'UCB1' : `UCB1 c = ${ucbC.toFixed(2)}`, colour: METHOD_STYLE.ucb.colour, dash: [], tone: 'violet' },
      { key: 'thompson', name: 'Thompson', colour: METHOD_STYLE.thompson.colour, dash: [], tone: 'amber' },
    ],
    [epsCustom, ucbC]
  );

  const probs = useMemo(() => makeArms(k, difficulty, mulberry32(seed * 104729 + k)), [k, difficulty, seed]);

  // The experiment holds every method (so toggling a line is free); it is
  // rebuilt only when something that changes the numbers changes.
  const experiment = useMemo(() => {
    const methods: MethodSpec[] = [
      { kind: 'greedy' },
      { kind: 'epsilonGreedy', epsilon: 0.01 },
      { kind: 'epsilonGreedy', epsilon: 0.1 },
      { kind: 'epsilonGreedy', epsilon: epsCustom },
      { kind: 'ucb', c: ucbC },
      { kind: 'thompson' },
    ];
    return new RegretExperiment({ probs, horizon, runs, methods, seed });
  }, [probs, horizon, runs, epsCustom, ucbC, seed]);

  useEffect(() => setHoverT(null), [experiment]);

  useTrainingLoop(
    (budget) => {
      const more = experiment.step(budget);
      const now = performance.now();
      if (!more || now - lastPush.current > 120) {
        lastPush.current = now;
        setVersion((v) => v + 1);
      }
      return more;
    },
    running && visible && !experiment.finished,
    { budgetMs: 10, onDone: () => setRunning(false) }
  );

  const lrConst = useMemo(() => laiRobbinsConstant(probs), [probs]);
  const done = experiment.runsDone;
  const best = experiment.bandit.bestArm;

  const xOf = (t: number) => (logAxis ? Math.log10(t) : t);
  const xRange: [number, number] = logAxis ? [0, Math.log10(horizon)] : [0, horizon];

  // y range from the visible curves (and the bound)
  let yMax = 10;
  if (done) {
    lines.forEach((l, m) => {
      if (shown[l.key]) yMax = Math.max(yMax, experiment.meanRegret(m, horizon));
    });
  }
  if (showBound) yMax = Math.max(yMax, Math.min(laiRobbinsBound(probs, horizon), yMax * 1.6));
  yMax *= 1.08;

  const plots = (width: number): { main: Plot; sub: Plot } => {
    const main = makePlot(width, MAIN_H, xRange, [0, yMax], MARGIN);
    const raw = makePlot(width, SUB_H, xRange, [0, 1], { ...MARGIN, top: 8 });
    const shift = MAIN_H + GAP;
    const sub: Plot = { ...raw, top: raw.top + shift, y: (v) => raw.y(v) + shift };
    return { main, sub };
  };

  const canvasRef = useCanvas(
    (ctx, width) => {
      const { main, sub } = plots(width);
      const xTicks = logAxis
        ? Array.from({ length: Math.floor(Math.log10(horizon)) + 1 }, (_, i) => i)
        : niceTicks(horizon, width < 480 ? 4 : 5);
      const fmtX = (v: number) => (logAxis ? (v === 0 ? '1' : v === 1 ? '10' : `10${superscript(v)}`) : v.toLocaleString('en-US'));
      drawAxes(ctx, main, xTicks, niceTicks(yMax / 1.08, 5), {
        yLabel: 'average regret',
        fmtX: () => '',
      });
      drawAxes(ctx, sub, xTicks, [0, 0.5, 1], { fmtX, fmtY: (v) => pct(v) });
      ctx.save();
      ctx.translate(14, sub.top + sub.height / 2);
      ctx.rotate(-Math.PI / 2);
      label(ctx, 'on best arm', 0, 0, INK.text, 'center');
      ctx.restore();
      label(ctx, logAxis ? 'pulls t (log scale)' : 'pulls t', sub.left + sub.width / 2, sub.top + sub.height + 26, INK.text, 'center');

      const ts = sampleTimes(horizon, logAxis);

      if (showBound) {
        const pts = ts.filter((t) => t >= 2).map((t) => [xOf(t), laiRobbinsBound(probs, t)] as [number, number]);
        drawCurve(ctx, main, pts, INK.truth, 1.5, [6, 5]);
        const lt = logAxis ? horizon : horizon * 0.62;
        const ly = laiRobbinsBound(probs, lt);
        if (ly < yMax) label(ctx, 'Lai–Robbins bound', main.x(xOf(lt)) - 4, main.y(ly) - 10, INK.truth, 'right');
      }

      if (!done) {
        label(
          ctx,
          running ? 'Running the first batch…' : 'Press Run the race',
          main.left + main.width / 2,
          main.top + main.height / 2,
          INK.dim,
          'center',
          '14px ui-sans-serif, system-ui, sans-serif'
        );
        return;
      }

      lines.forEach((l, m) => {
        if (!shown[l.key]) return;
        const reg = ts.map((t) => [xOf(t), experiment.meanRegret(m, t)] as [number, number]);
        drawCurve(ctx, main, reg, l.colour, 2.2, l.dash);
        // percentage on the best arm: smooth with a small window so single pulls do not flicker
        const bestPts = ts.map((t) => {
          const w = Math.max(1, Math.round(t * 0.02));
          let s = 0;
          let n = 0;
          for (let u = Math.max(1, t - w); u <= Math.min(horizon, t + w); u++) {
            s += experiment.bestFraction(m, u);
            n++;
          }
          return [xOf(t), s / n] as [number, number];
        });
        drawCurve(ctx, sub, bestPts, l.colour, 1.8, l.dash);
        const end = experiment.meanRegret(m, horizon);
        if (end < yMax) label(ctx, l.name, main.left + main.width - 4, main.y(end) - 9, l.colour, 'right');
      });

      if (hoverT !== null) {
        const px = main.x(xOf(hoverT));
        drawCurve(ctx, main, [[xOf(hoverT), 0], [xOf(hoverT), yMax]], 'rgba(226,232,240,0.45)', 1);
        drawCurve(ctx, sub, [[xOf(hoverT), 0], [xOf(hoverT), 1]], 'rgba(226,232,240,0.45)', 1);
        lines.forEach((l, m) => {
          if (!shown[l.key]) return;
          const v = experiment.meanRegret(m, hoverT);
          if (v <= yMax) disc(ctx, px, main.y(v), 4, l.colour);
          disc(ctx, px, sub.y(experiment.bestFraction(m, hoverT)), 3, l.colour);
        });
        label(ctx, `t = ${hoverT.toLocaleString('en-US')}`, px + 6, main.top + 10, INK.text);
      }
    },
    [version, experiment, logAxis, shown, showBound, hoverT, yMax, lines, running]
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!done) return;
    const [px] = pointerPos(e);
    const { main } = plots(e.currentTarget.clientWidth);
    const v = main.xInv(px);
    const t = logAxis ? Math.round(10 ** v) : Math.round(v);
    setHoverT(Math.max(1, Math.min(horizon, t)));
  };

  const toggle = (key: Key) => setShown((s) => ({ ...s, [key]: !s[key] }));
  const finished = experiment.finished;

  const readT = hoverT ?? horizon;
  const ranked = done
    ? lines
        .map((l, m) => ({ l, v: experiment.meanRegret(m, readT), b: experiment.bestFraction(m, readT) }))
        .filter((x) => shown[x.l.key])
        .sort((a, b) => a.v - b.v)
    : [];

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full cursor-crosshair touch-none"
          style={{ height: MAIN_H + GAP + SUB_H }}
          aria-label="Average cumulative regret against pulls for each bandit method, and the share of runs pulling the best arm"
          onPointerDown={onPointer}
          onPointerMove={onPointer}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setHoverT(null)}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={finished}>
            {finished ? 'Finished' : running ? 'Pause' : done ? 'Resume' : 'Run the race'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setRunning(true);
            }}
          >
            New arms
          </ActionButton>
          <ToggleButton pressed={logAxis} onPressedChange={setLogAxis}>
            Log time axis
          </ToggleButton>
          <ToggleButton pressed={showBound} onPressedChange={setShowBound}>
            Lai–Robbins bound
          </ToggleButton>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Methods shown">
          {lines.map((l) => (
            <ToggleButton key={l.key} pressed={shown[l.key]} onPressedChange={() => toggle(l.key)} tone={l.tone}>
              <span className="inline-block h-0.5 w-4" style={{ background: l.colour, opacity: l.dash.length ? 0.7 : 1 }} />
              {l.name}
            </ToggleButton>
          ))}
        </div>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">Arms</div>
            <OptionGroup<number> aria-label="Number of arms" value={k} onValueChange={setK} options={ARMS.map((a) => ({ value: a, label: String(a) }))} />
            <div className="text-xs text-muted-foreground">Gaps between rates</div>
            <OptionGroup<Difficulty>
              aria-label="Gap difficulty"
              value={difficulty}
              onValueChange={setDifficulty}
              options={[
                { value: 'easy', label: 'Wide' },
                { value: 'medium', label: 'Medium' },
                { value: 'hard', label: 'Narrow' },
              ]}
            />
          </div>
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">Horizon (pulls per run)</div>
            <OptionGroup<number>
              aria-label="Horizon"
              value={horizon}
              onValueChange={setHorizon}
              options={HORIZONS.map((h) => ({ value: h, label: h.toLocaleString('en-US') }))}
            />
            <div className="text-xs text-muted-foreground">Runs averaged</div>
            <OptionGroup<number> aria-label="Runs" value={runs} onValueChange={setRuns} options={RUNS.map((r) => ({ value: r, label: String(r) }))} />
          </div>
          <LabeledSlider
            label="Custom ε (dotted line)"
            value={epsCustom}
            min={0.01}
            max={0.5}
            step={0.01}
            displayValue={epsCustom.toFixed(2)}
            onValueChange={(v) => {
              setEpsCustom(v);
              setShown((s) => ({ ...s, epsCustom: true }));
            }}
            tone="cyan"
          />
          <LabeledSlider
            label="UCB exploration constant c"
            value={ucbC}
            min={0.1}
            max={2}
            step={0.05}
            displayValue={ucbC.toFixed(2)}
            onValueChange={setUcbC}
            tone="violet"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${done} / ${runs}`} label={finished ? 'runs complete' : running ? 'runs so far' : 'runs (paused)'} />
          {ranked.slice(0, 3).map((x, i) => (
            <DemoStat
              key={x.l.key}
              value={x.v.toFixed(1)}
              label={`${i === 0 ? 'lowest' : i === 1 ? 'second' : 'third'}: ${x.l.name} at t = ${readT.toLocaleString('en-US')}`}
              tone={x.l.tone}
            />
          ))}
        </div>
        <DemoCallout>
          {hoverT !== null && done ? (
            <>
              After {hoverT.toLocaleString('en-US')} pulls (averaged over {done} runs):{' '}
              {ranked.map((x, i) => (
                <span key={x.l.key}>
                  {i > 0 && '; '}
                  <span style={{ color: x.l.colour }}>{x.l.name}</span> regret {x.v.toFixed(1)}, best arm {pct(x.b)}
                </span>
              ))}
              . The Lai–Robbins bound here is {laiRobbinsBound(probs, hoverT).toFixed(1)}.
            </>
          ) : logAxis ? (
            <>
              On a log time axis, regret that grows like log t is a straight line. Thompson and UCB1 straighten out (their
              slopes are what the theory limits), while every fixed-ε line bends upward: a constant share of random pulls
              costs a constant amount per pull, forever. Greedy is flat where it found the best arm and steep where it
              locked onto a worse one.
            </>
          ) : (
            <>
              Every fixed-ε method keeps exploring forever, so its regret climbs in a straight line. Greedy sometimes locks
              onto the wrong arm and never leaves. The smart methods bend over. Switch on the log time axis to see the
              difference in shape, and hover or tap to read off values.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Every run plays the same {k} arms with fresh random seeds; this set’s payout rates are{' '}
          {probs.map((p, i) => (
            <span key={i} className={i === best ? 'font-semibold text-foreground' : undefined}>
              {i > 0 && ', '}
              {p.toFixed(2)}
            </span>
          ))}{' '}
          (best in bold). Regret is the expected reward lost to worse arms, computed from the true rates. The dashed white
          curve is the Lai–Robbins bound C · ln t with C = Σ Δᵢ / KL(pᵢ ‖ p*) = {lrConst.toFixed(1)}: an asymptotic limit
          on the slope against ln t, so good methods can sit below it at these horizons. The lower panel shows the share
          of runs pulling the best arm at each moment (lightly smoothed).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
