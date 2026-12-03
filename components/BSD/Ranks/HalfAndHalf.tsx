'use client';

import React, { useMemo, useRef, useState } from 'react';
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
import { MathText } from '@/components/shared/MathText';
import { equationString, getEntry } from '@/lib/bsd/catalogue';
import { createTwistFamily, tallyTwists, twistAt, twistEquation, type Twist, type TwistFamily } from '@/lib/bsd/rank-statistics';
import { INK, MONO, disc, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { RANK_COLOUR, fmt, grouped, sci, signed } from '../Experiment/shared';

/**
 * Quadratic twists of 11a1 or 37a1 by every fundamental discriminant |d| ≤ 200, computed live
 * (conductor and root number from the functional equation, analytic rank from the fast series),
 * drawn as dots on a number line in two rows by root number, with the running proportions.
 */

type Base = '11a1' | '37a1';
const BASES: Base[] = ['11a1', '37a1'];
const ROOT_NUMBER: Record<Base, 1 | -1> = { '11a1': 1, '37a1': -1 };
const D_LIMIT = 200;
/** Twists added per animation frame while playing. */
const PER_FRAME = 2;

const rankColour = (rank: number) => RANK_COLOUR[Math.min(2, rank)];
const showD = (d: number) => signed(d);

interface Progress {
  base: Base;
  family: TwistFamily;
  /** Discriminants in the order they are computed: by |d|, negative first. */
  order: number[];
  done: Twist[];
}

function createProgress(base: Base): Progress {
  const entry = getEntry(base);
  const family = createTwistFamily(entry.curve, entry.conductor, ROOT_NUMBER[base], D_LIMIT);
  const order = [...family.discriminants].sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
  return { base, family, order, done: [] };
}

export function HalfAndHalf() {
  const [base, setBase] = useState<Base>('37a1');
  const [dMax, setDMax] = useState(D_LIMIT);
  const [running, setRunning] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [, setTick] = useState(0);
  const progress = useRef<Progress | null>(null);
  if (progress.current === null || progress.current.base !== base) progress.current = createProgress(base);
  const prog = progress.current;

  const wanted = prog.order.filter((d) => Math.abs(d) <= dMax);

  const stepOnce = (count: number): boolean => {
    for (let i = 0; i < count; i++) {
      const next = prog.order[prog.done.length];
      if (next === undefined || Math.abs(next) > dMax) return false;
      prog.done.push(twistAt(prog.family, next));
    }
    return prog.done.length < prog.order.length && Math.abs(prog.order[prog.done.length]) <= dMax;
  };

  useChunkedLoop(
    () => {
      const more = stepOnce(PER_FRAME);
      setTick((t) => (t + 1) % 1_000_000);
      return more;
    },
    running,
    { budgetMs: 12, onDone: () => setRunning(false) },
  );

  const shown = prog.done.filter((t) => Math.abs(t.d) <= dMax);
  const tally = tallyTwists(shown);
  const allDone = shown.length === wanted.length;
  const chosen = shown.find((t) => t.d === selected) ?? shown[shown.length - 1] ?? null;
  const entry = getEntry(base);

  const changeBase = (b: Base) => {
    setBase(b);
    setSelected(null);
    setRunning(true);
  };

  const pickNeighbour = (step: 1 | -1) => {
    if (!shown.length) return;
    const sorted = [...shown].sort((a, b) => a.d - b.d);
    const at = chosen ? sorted.findIndex((t) => t.d === chosen.d) : -1;
    const next = sorted[Math.min(sorted.length - 1, Math.max(0, at + step))];
    setSelected(next.d);
  };

  return (
    <DemoFrame>
      <TwistCanvas twists={shown} dMax={dMax} selected={chosen?.d ?? null} total={wanted.length} onPick={setSelected} />
      <DemoControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <OptionGroup
            aria-label="Base curve"
            options={BASES.map((b) => ({ value: b, label: `Twists of ${b} (rank ${getEntry(b).rank})` }))}
            value={base}
            onValueChange={changeBase}
          />
          <SimButtons
            running={running}
            onToggle={() => setRunning((r) => !r)}
            onStep={() => {
              setRunning(false);
              stepOnce(1);
              setTick((t) => (t + 1) % 1_000_000);
            }}
            onReset={() => {
              progress.current = createProgress(base);
              setSelected(null);
              setRunning(false);
              setTick((t) => (t + 1) % 1_000_000);
            }}
          />
        </div>
        <LabeledSlider
          label="Twist by every fundamental discriminant d with |d| up to"
          value={dMax}
          min={10}
          max={D_LIMIT}
          step={10}
          displayValue={`${dMax} (${wanted.length} twists)`}
          onValueChange={(v) => {
            setDMax(v);
            if (v > dMax) setRunning(true);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={`${shown.length} / ${wanted.length}`} label={allDone ? 'twists computed' : 'twists computed (press Play to go on)'} tone="fuchsia" />
          <DemoStat value={String(tally.byRank[0])} label="analytic rank 0" tone="cyan" />
          <DemoStat value={String(tally.byRank[1])} label="analytic rank 1" tone="amber" />
          <DemoStat value={String(tally.byRank[2])} label="analytic rank 2 or more" tone="emerald" />
          <DemoStat
            value={tally.proportionMinusOne === null ? '—' : `${fmt(100 * tally.proportionMinusOne, 1)}%`}
            label="root number −1"
          />
        </div>
        {chosen && (
          <DemoCallout tone="fuchsia">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                {base} twisted by d = {showD(chosen.d)}
              </span>
              <span className="flex gap-2">
                <ActionButton onClick={() => pickNeighbour(-1)} aria-label="Previous twist">
                  ← d
                </ActionButton>
                <ActionButton onClick={() => pickNeighbour(1)} aria-label="Next twist">
                  d →
                </ActionButton>
              </span>
            </div>
            <TwistDetails twist={chosen} baseCurve={entry.curve} />
          </DemoCallout>
        )}
        <Legend>
          <Key colour={RANK_COLOUR[0]}>rank 0</Key>
          <Key colour={RANK_COLOUR[1]}>rank 1</Key>
          <Key colour={RANK_COLOUR[2]}>rank 2 or more</Key>
          <Key colour={INK.analytic}>share with root number −1</Key>
          <Key colour={INK.muted} dashed>
            one half
          </Key>
        </Legend>
        <DemoNote>
          Each twist’s conductor and root number w come from testing the functional equation of its L-series, built from point counts of {base}; its
          analytic rank is the order of vanishing of L(E<sub>d</sub>, s) at s = 1, found numerically (a value below 10⁻⁹ of the size of its terms counts as
          zero). Upper row: w = +1, so the rank should be even; lower row: w = −1, odd. Click a dot to inspect it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function TwistDetails({ twist, baseCurve }: { twist: Twist; baseCurve: ReturnType<typeof getEntry>['curve'] }) {
  const equation = useMemo(() => twistEquation(baseCurve, twist.d), [baseCurve, twist.d]);
  const valueName = twist.rootNumber === 1 ? 'L(E_d, 1)' : 'L′(E_d, 1)';
  const vanished = twist.rank >= 2;
  return (
    <div className="mt-2 space-y-1 text-xs">
      <div className="relative overflow-x-auto">
        <span className="break-all font-mono">{equation ? equationString(equation) : '— (coefficients too large to show exactly)'}</span>
      </div>
      <div>
        Conductor {grouped(twist.conductor)}, root number {twist.rootNumber === 1 ? '+1' : '−1'}: the functional equation holds to{' '}
        {sci(twist.residual)}, and the next best guess fails by {sci(twist.nextResidual)}.
        {twist.predictedRootNumber !== null && (
          <>
            {' '}
            The sign agrees with the rule <MathText>{'w(E_d) = w(E)·χ_d(−N)'}</MathText>.
          </>
        )}
      </div>
      <div>
        <MathText>{valueName}</MathText> = {vanished ? `${sci(Math.abs(twist.value))}, zero to rounding` : fmt(twist.value, 6)}, so the analytic rank is {twist.rank}
        {vanished
          ? ' (the next Taylor coefficient is the first that is not zero). For analytic rank 2 or more nothing is proved about the rank itself.'
          : `, and Gross–Zagier and Kolyvagin then prove that the rank is ${twist.rank}.`}
      </div>
    </div>
  );
}

function TwistCanvas({
  twists,
  dMax,
  selected,
  total,
  onPick,
}: {
  twists: Twist[];
  dMax: number;
  selected: number | null;
  total: number;
  onPick: (d: number) => void;
}) {
  const layout = (width: number) => {
    const left = 16;
    const right = width - 16;
    const x = (d: number) => left + ((d + dMax) / (2 * dMax)) * (right - left);
    return { left, right, x, rowPlus: 58, rowMinus: 118 };
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const L = layout(width);
      // The number line, one row per root number.
      for (const [row, text] of [
        [L.rowPlus, 'root number +1: even rank expected'],
        [L.rowMinus, 'root number −1: odd rank expected'],
      ] as const) {
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(L.left, row);
        ctx.lineTo(L.right, row);
        ctx.stroke();
        label(ctx, text, L.left, row - 22, INK.dim);
      }
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(L.x(0), L.rowPlus - 12);
      ctx.lineTo(L.x(0), L.rowMinus + 12);
      ctx.stroke();
      for (const t of [-dMax, 0, dMax]) label(ctx, t === 0 ? 'd = 0' : signed(t), L.x(t), L.rowMinus + 24, INK.dim, t < 0 ? 'left' : t > 0 ? 'right' : 'center', MONO);
      const radius = Math.max(2, Math.min(4, (L.right - L.left) / (2 * dMax) * 1.6));
      for (const t of twists) {
        const y = t.rootNumber === 1 ? L.rowPlus : L.rowMinus;
        const px = L.x(t.d);
        disc(ctx, px, y, t.rank >= 2 ? radius + 2 : radius, rankColour(t.rank));
        if (t.d === selected) {
          ctx.strokeStyle = INK.handle;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, y, radius + 5, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }

      // The stacked bar: even ranks (0, 2+) then odd ranks (1, 3+), as shares of the twists so far.
      const barTop = 168;
      const barH = 22;
      const n = twists.length;
      label(ctx, 'shares so far: even rank, then odd rank', L.left, barTop - 12, INK.dim);
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(L.left, barTop, L.right - L.left, barH);
      if (n > 0) {
        const groups = [
          twists.filter((t) => t.rank === 0).length,
          twists.filter((t) => t.rank >= 2 && t.rank % 2 === 0).length,
          twists.filter((t) => t.rank === 1).length,
          twists.filter((t) => t.rank >= 3 && t.rank % 2 === 1).length,
        ];
        const colours = [RANK_COLOUR[0], RANK_COLOUR[2], RANK_COLOUR[1], RANK_COLOUR[2]];
        let at = L.left;
        groups.forEach((g, i) => {
          const w = ((L.right - L.left) * g) / n;
          ctx.fillStyle = colours[i];
          ctx.globalAlpha = 0.85;
          ctx.fillRect(at, barTop + 1, w, barH - 2);
          ctx.globalAlpha = 1;
          at += w;
        });
        const evenEnd = L.left + ((L.right - L.left) * (groups[0] + groups[1])) / n;
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(evenEnd, barTop - 3);
        ctx.lineTo(evenEnd, barTop + barH + 3);
        ctx.stroke();
      }
      const mid = (L.left + L.right) / 2;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mid, barTop - 4);
      ctx.lineTo(mid, barTop + barH + 4);
      ctx.stroke();
      ctx.setLineDash([]);

      // The running share with root number −1.
      const plot = makePlot(width, height, [0, Math.max(10, total)], [0, 1], { left: 44, right: 16, top: 224, bottom: 34 });
      ctx.strokeStyle = INK.grid;
      for (const v of [0, 0.5, 1]) {
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(v));
        ctx.lineTo(plot.left + plot.width, plot.y(v));
        ctx.stroke();
        label(ctx, v === 0.5 ? '½' : String(v), plot.left - 8, plot.y(v), INK.dim, 'right', MONO);
      }
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = INK.muted;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0.5));
      ctx.lineTo(plot.left + plot.width, plot.y(0.5));
      ctx.stroke();
      ctx.setLineDash([]);
      if (n > 0) {
        ctx.strokeStyle = INK.analytic;
        ctx.lineWidth = 2;
        ctx.beginPath();
        let minus = 0;
        twists.forEach((t, i) => {
          if (t.rootNumber === -1) minus++;
          const px = plot.x(i + 1);
          const py = plot.y(minus / (i + 1));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }
      label(ctx, 'share with root number −1, by number of twists (smallest |d| first)', plot.left, plot.top + plot.height + 20, INK.dim);
    },
    [dMax, selected, total, twists],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const width = e.currentTarget.getBoundingClientRect().width;
    const L = layout(width);
    let best: Twist | null = null;
    let bestDist = 14;
    for (const t of twists) {
      const y = t.rootNumber === 1 ? L.rowPlus : L.rowMinus;
      const dist = Math.hypot(L.x(t.d) - px, y - py);
      if (dist < bestDist) {
        bestDist = dist;
        best = t;
      }
    }
    if (best) onPick(best.d);
  };

  return (
    <canvas
      ref={ref}
      onPointerDown={pick}
      className="h-[400px] w-full cursor-pointer"
      aria-label="Twists by d on a number line in two rows by root number, coloured by analytic rank, with the shares of each rank and the running share of root number −1"
    />
  );
}
