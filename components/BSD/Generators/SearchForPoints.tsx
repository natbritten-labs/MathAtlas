'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { searchPoints, searchPointsInRange, type SearchHit } from '@/lib/bsd/point-search';
import { torsionPoints } from '@/lib/bsd/torsion';
import { formatQ } from '@/lib/bsd/rational';
import type { RPoint } from '@/lib/bsd/curve';
import { INK, MONO, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { CURVES, dot, drawCurveWindow, inWindow, num } from './plot';

/**
 * Search for points: sweep the box of all x = u/v² with max(|u|, v²) ≤ H, H growing, and drop each
 * rational point found onto the real curve. The search is exact (each y is a perfect square root
 * or nothing) and complete for its box, and it cannot see beyond it.
 */

const CHOICES = ['11a1', '37a1', '389a1', '5077a1', 'congruent5'] as const;
type Choice = (typeof CHOICES)[number];

const OPTIONS = CHOICES.map((id) => ({
  value: id,
  label: id === 'congruent5' ? 'y² = x³ − 25x' : `${id} (rank ${CURVES[id].rank})`,
}));

/** Slider position t ↦ bound 10^t, from 10 to 2,000. */
const T_MIN = 1;
const T_MAX = Math.log10(2000);
const boundOf = (t: number) => Math.round(10 ** Math.min(T_MAX, Math.max(T_MIN, t)));

/** Seconds a full sweep takes when played. */
const SWEEP_SECONDS = 4;

/** The point at infinity, always the first entry of a search. */
const O_HIT: SearchHit = { point: null, u: 0, v: 1, H: 1 };

/** 2000 → “2,000”, the same on server and client. */
const grouped = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const key = (P: RPoint) => (P === null ? 'O' : `${P.x.num}/${P.x.den},${P.y.num}/${P.y.den}`);

interface SearchState {
  /** The box searched so far: every x with H ≤ reached. */
  reached: number;
  hits: SearchHit[];
  /** How many hits were in the list before the last step (to mark the newest). */
  before: number;
}

const full = (choice: Choice, bound: number): SearchState => {
  const hits = searchPoints(CURVES[choice].curve, bound);
  return { reached: bound, hits, before: hits.length };
};

export function SearchForPoints() {
  const [choice, setChoice] = useState<Choice>('37a1');
  const [t, setT] = useState(Math.log10(500));
  const bound = boundOf(t);
  const [state, setState] = useState<SearchState>(() => full('37a1', boundOf(Math.log10(500))));
  const [running, setRunning] = useState(false);
  const [timeMs, setTimeMs] = useState<number | null>(null);
  const lesson = CURVES[choice];
  const E = lesson.curve;

  const torsionOrder = useMemo(() => {
    const m = new Map<string, number>();
    for (const tp of torsionPoints(E)) m.set(key(tp.point), tp.order);
    return m;
  }, [E]);

  // Time the whole search for this box once, after paint (the time is a measurement, so never rendered on the server).
  useEffect(() => {
    const start = performance.now();
    searchPoints(E, bound);
    setTimeMs(performance.now() - start);
  }, [E, bound]);

  const restart = (next: Choice, nextBound: number) => {
    setRunning(false);
    setState(full(next, nextBound));
  };

  const advance = (to: number) => {
    setState((s) => {
      const target = Math.min(bound, Math.max(s.reached + 1, Math.floor(to)));
      if (target <= s.reached) return s;
      const found = searchPointsInRange(E, s.reached, target);
      return { reached: target, hits: [...s.hits, ...found], before: s.hits.length };
    });
  };

  useAnimationLoop((dt) => {
    if (state.reached >= bound) {
      setRunning(false);
      return;
    }
    // H grows geometrically, so each decade of height takes the same time.
    const rate = Math.log(bound) / SWEEP_SECONDS;
    advance(Math.max(1, state.reached) * Math.exp(rate * dt) + 0.5);
  }, running);

  const togglePlay = () => {
    if (running) {
      setRunning(false);
      return;
    }
    if (state.reached >= bound) setState({ reached: 0, hits: [O_HIT], before: 0 });
    setRunning(true);
  };
  const step = () => {
    if (state.reached >= bound) return;
    advance(Math.max(state.reached + 1, Math.max(1, state.reached) * Math.pow(bound, 1 / 12)));
  };
  const reset = () => {
    setRunning(false);
    setState({ reached: 0, hits: [O_HIT], before: 0 });
  };

  const finite = state.hits.filter((h) => h.point !== null);
  const torsionFound = state.hits.filter((h) => torsionOrder.has(key(h.point))).length;
  const offWindow = finite.filter((h) => !inWindow(h.point, lesson.window)).length;
  const reachedHeight = state.reached >= 1 ? Math.log(state.reached) : 0;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Curve" options={OPTIONS} value={choice} onValueChange={(c) => { setChoice(c); restart(c, bound); }} />
        <LabeledSlider
          label="Search up to height H (log scale)"
          value={t}
          min={T_MIN}
          max={T_MAX}
          step={0.01}
          displayValue={`H ≤ ${grouped(bound)}`}
          onValueChange={(v) => { setT(v); restart(choice, boundOf(v)); }}
        />
        <SimButtons running={running} onToggle={togglePlay} onStep={step} onReset={reset} resetLabel="Clear" />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <div className="space-y-3">
          <CurvePanel choice={choice} hits={state.hits} before={state.before} torsionOrder={torsionOrder} />
          <BoxPanel bound={bound} reached={state.reached} hits={state.hits} torsionOrder={torsionOrder} />
        </div>
        <div className="space-y-3">
          <div className="text-sm">
            <div className="font-semibold text-foreground">{lesson.equation}</div>
            <div className="text-xs text-muted-foreground">
              {lesson.id === 'congruent5' ? 'the congruent-number curve for 5, conductor 800' : `Cremona label ${lesson.label}, conductor ${lesson.conductor}`}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={state.hits.length} label="points found, O included" tone="blue" />
            <DemoStat value={torsionFound} label="of them of finite order" tone="violet" />
            <DemoStat value={`H ≤ ${grouped(state.reached)}`} label={`box searched (naive height ≤ ${num(reachedHeight, 2)})`} />
            <DemoStat value={timeMs === null ? '—' : `${timeMs < 1 ? '< 1' : Math.round(timeMs)} ms`} label="time for the whole box, here" />
          </div>
          <PointList hits={state.hits} torsionOrder={torsionOrder} />
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>the real curve</Key>
          <Key colour={INK.point}>rational point of infinite order</Key>
          <Key colour={INK.torsion}>point of finite order</Key>
          <Key colour={INK.sum}>found in the last step</Key>
        </Legend>
        <SearchCallout choice={choice} found={state.hits.length} finite={finite.length} complete={state.reached >= bound} offWindow={offWindow} />
        <DemoNote>
          Every x is written u/v² in lowest terms and H = max(|u|, v²), so the naive height is log H. The box for H is |u| ≤ H and
          1 ≤ v ≤ √H; for each x in it the two y-values come from a quadratic, and they are rational exactly when a whole number is a
          perfect square, checked exactly with BigInt arithmetic. The point at infinity O is always on the list.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SearchCallout({ choice, found, finite, complete, offWindow }: { choice: Choice; found: number; finite: number; complete: boolean; offWindow: number }) {
  const off = offWindow > 0 ? ` ${offWindow} of them lie outside the picture; the list has them all.` : '';
  if (choice === '11a1') {
    return (
      <DemoCallout tone="violet">
        {found === 5 ? 'Five points' : `${found} of five points so far`}: O and four points of order 5, and no new ones appear however far the
        search goes. The search finds points of
        small height and cannot show there are no others; that 11a1 has exactly these five is a theorem (rank 0, proved by a descent,
        see{' '}
        <Link href="/birch-swinnerton-dyer/the-missing-points" className="underline underline-offset-2">
          lesson 10
        </Link>
        , and also by Kolyvagin’s theorem, since L(E, 1) ≠ 0).
      </DemoCallout>
    );
  }
  if (choice === 'congruent5') {
    return (
      <DemoCallout tone="blue">
        {finite} points besides O. The three with y = 0 have order 2; any other point gives a right triangle of area 5 with rational
        sides: (−4, 6) gives sides 3/2, 20/3 and 41/6, and (1681/144, 62279/1728), further out, gives a larger triangle of the same
        area.{off}
      </DemoCallout>
    );
  }
  const rank = CURVES[choice].rank;
  return (
    <DemoCallout tone="blue">
      {finite} points besides O{complete ? '' : ' so far'}. {choice === '37a1'
        ? 'Every one of them is a multiple of (0, 0), as the next demo checks: the rank is 1.'
        : `This curve has rank ${rank}: ${rank} independent generators, so many more combinations have small height and the list grows faster as the box widens.`}
      {off}
    </DemoCallout>
  );
}

function CurvePanel({ choice, hits, before, torsionOrder }: { choice: Choice; hits: SearchHit[]; before: number; torsionOrder: Map<string, number> }) {
  const lesson = CURVES[choice];
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = drawCurveWindow(ctx, width, height, lesson.curve, lesson.window);
      hits.forEach((h, i) => {
        if (h.point === null) return;
        const isNew = i >= before;
        const colour = isNew ? INK.sum : torsionOrder.has(key(h.point)) ? INK.torsion : INK.point;
        dot(ctx, plot, h.point, colour, isNew ? 5 : 4, isNew);
      });
      label(ctx, `${hits.length - 1} finite points found`, plot.left + 8, plot.top + 14, INK.dim);
    },
    [choice, hits, before, torsionOrder],
  );
  return (
    <canvas
      ref={ref}
      className="h-[320px] w-full rounded-lg"
      aria-label={`The real points of ${lesson.equation}, with the ${hits.length - 1} rational points found so far marked on it.`}
    />
  );
}

/**
 * The search box itself: u across on a signed square-root scale and v up, so the box for H, |u| ≤ H
 * and v ≤ √H, is a rectangle that grows evenly in both directions.
 */
function BoxPanel({ bound, reached, hits, torsionOrder }: { bound: number; reached: number; hits: SearchHit[]; torsionOrder: Map<string, number> }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 30;
      const right = 12;
      const top = 18;
      const bottom = 22;
      const w = Math.max(1, width - left - right);
      const h = Math.max(1, height - top - bottom);
      const S = Math.sqrt(bound);
      const vMax = Math.max(1, Math.floor(S));
      const sx = (u: number) => left + ((Math.sign(u) * Math.sqrt(Math.abs(u)) + S) / (2 * S)) * w;
      const sy = (v: number) => top + h - (v / (vMax + 0.5)) * h;
      // The whole box for the chosen bound, dashed.
      ctx.save();
      ctx.strokeStyle = INK.muted;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(sx(-bound), sy(vMax + 0.5), sx(bound) - sx(-bound), sy(0) - sy(vMax + 0.5));
      ctx.restore();
      // The part searched so far, shaded.
      if (reached >= 1) {
        const vr = Math.min(vMax, Math.floor(Math.sqrt(reached)));
        ctx.fillStyle = INK.accentSoft;
        ctx.fillRect(sx(-reached), sy(vr + 0.5), sx(reached) - sx(-reached), sy(0.5) - sy(vr + 0.5));
      }
      // Rows v = 1, 2, …: faint guide lines when there are few of them.
      if (vMax <= 16) {
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        for (let v = 1; v <= vMax; v++) {
          ctx.beginPath();
          ctx.moveTo(sx(-bound), sy(v));
          ctx.lineTo(sx(bound), sy(v));
          ctx.stroke();
        }
      }
      // u = 0.
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(sx(0), sy(0.5));
      ctx.lineTo(sx(0), sy(vMax + 0.5));
      ctx.stroke();
      for (const hit of hits) {
        if (hit.point === null) continue;
        const colour = torsionOrder.has(key(hit.point)) ? INK.torsion : INK.point;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(sx(hit.u), sy(hit.v), 3, 0, 2 * Math.PI);
        ctx.fill();
      }
      label(ctx, `u = −${grouped(bound)}`, sx(-bound), height - 6, INK.dim, 'left', MONO);
      label(ctx, `u = ${grouped(bound)}`, sx(bound), height - 6, INK.dim, 'right', MONO);
      label(ctx, 'u = 0', sx(0), height - 6, INK.dim, 'center', MONO);
      label(ctx, `v = ${vMax}`, 4, sy(vMax) + 4, INK.dim, 'left', MONO);
      label(ctx, 'v = 1', 4, sy(1) + 4, INK.dim, 'left', MONO);
      label(ctx, 'the box of x = u/v² (u on a square-root scale)', left, 12, INK.dim);
    },
    [bound, reached, hits, torsionOrder],
  );
  return (
    <canvas
      ref={ref}
      className="h-[170px] w-full rounded-lg"
      aria-label={`The search box: every x = u over v squared with u up to ${bound} in size and v up to the square root of ${bound}; the part searched so far is shaded, and each point found is a dot.`}
    />
  );
}

function PointList({ hits, torsionOrder }: { hits: SearchHit[]; torsionOrder: Map<string, number> }) {
  const shown = hits.slice(0, 200);
  return (
    <div className="relative max-h-[340px] overflow-auto rounded-lg border">
      <table className="w-full text-left font-mono text-xs tabular-nums">
        <caption className="px-2 pt-2 text-left font-sans text-xs text-muted-foreground">
          Points found, by naive height h = log H{hits.length > shown.length ? ` (first ${shown.length} of ${hits.length})` : ''}
        </caption>
        <thead className="sticky top-0 bg-card">
          <tr className="text-muted-foreground">
            <th className="px-2 py-1 font-sans font-normal">point</th>
            <th className="px-2 py-1 text-right font-sans font-normal">h</th>
            <th className="px-2 py-1 font-sans font-normal">order</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((h) => {
            const order = torsionOrder.get(key(h.point));
            return (
              <tr key={key(h.point)} className="border-t border-border/50">
                <td className="break-all px-2 py-1" style={{ color: order ? INK.torsion : INK.point }}>
                  {h.point === null ? 'O (at infinity)' : `(${formatQ(h.point.x)}, ${formatQ(h.point.y)})`}
                </td>
                <td className="px-2 py-1 text-right">{h.point === null ? '0' : num(Math.log(h.H), 3)}</td>
                <td className="px-2 py-1">{order ?? '∞'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
