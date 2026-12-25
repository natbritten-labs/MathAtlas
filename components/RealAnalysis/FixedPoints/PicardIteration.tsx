'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { gap, picard, solution } from '@/lib/real-analysis/fixed-points';
import { family, tryFamily } from '@/lib/real-analysis/formula';
import { lerp } from '@/lib/real-analysis/approximate';
import { INK, Key, Legend, Stage, Stat, TypeBox, DemoCallout, axes, caption, clamp, disc, line, makeFrame, plain, sci, spanOf, ticks, trace } from '../shared/kit';

const PRESETS: Record<string, { y0: number; reach: number }> = {
  'y': { y0: 1, reach: 2.5 },
  't - y': { y0: 1.5, reach: 2.5 },
  'sin(3t) + y cos(t)': { y0: 0.5, reach: 3 },
  '-2 t y': { y0: 1.5, reach: 2 },
  'y^2': { y0: 0.8, reach: 2 },
  'sqrt(abs(y))': { y0: 0, reach: 3 },
};
const SPLIT = 'sqrt(abs(y))';
const ROUNDS = 24;
const GUESS = 121;

/** Solve y′ = f(t, y) by guessing a whole curve and improving it with one integral at a time. */
export function PicardIteration() {
  const [source, setSource] = useState('sin(3t) + y cos(t)');
  const [y0, setY0] = useState(0.5);
  const [reach, setReach] = useState(3);
  const [k, setK] = useState(3);
  const [guess, setGuess] = useState<number[] | null>(null);
  const last = useRef<[number, number] | null>(null);
  const f = useMemo(() => family(source, 't', 'y').f, [source]);
  const run = useMemo(() => picard(f, 0, y0, reach, ROUNDS, guess ? (t) => lerp(guess, (t + reach) / (2 * reach)) : undefined), [f, y0, reach, guess]);
  const truth = useMemo(() => solution(f, 0, y0, reach), [f, y0, reach]);
  const moves = useMemo(() => run.curves.slice(1).map((c, i) => gap(c, run.curves[i]).sup), [run]);
  const whole = truth.every(Number.isFinite);
  // near the start, does f change with y at a rate that keeps growing? Then the theorem's condition fails
  const split = useMemo(() => {
    const at = f(0, y0);
    const rate = (h: number) => Math.max(...[h, -h].map((d) => Math.abs(f(0, y0 + d) - at) / h).filter(Number.isFinite), 0);
    return rate(1e-10) > 20 * rate(1e-6) && rate(1e-10) > 100;
  }, [f, y0]);
  const span = useMemo(() => {
    const [lo, hi] = spanOf([...truth].filter(Number.isFinite), 0.35, 6);
    return [Math.min(lo, -1.5), Math.max(hi, 1.5)] as [number, number];
  }, [truth]);
  const pts = (c: Float64Array) => Array.from(run.t, (t, i): [number, number] => [t, c[i]]);
  const d = gap(run.curves[k], truth);
  const missed = whole && gap(run.curves[ROUNDS], truth).sup > 0.02 * (span[1] - span[0]);
  const broken = !Number.isFinite(f(0, y0));
  const pen = (t: number, y: number) => {
    const i = Math.round(clamp((t + reach) / (2 * reach), 0, 1) * (GUESS - 1));
    const h = clamp(y, span[0], span[1]);
    const [j, g] = last.current ?? [i, h];
    last.current = [i, h];
    setGuess((old) => (old ?? new Array<number>(GUESS).fill(y0)).map((was, q) => (q < Math.min(i, j) || q > Math.max(i, j) ? was : i === j ? h : g + ((h - g) * (q - j)) / (i - j))));
  };
  const load = (s: string) => {
    setSource(s);
    const p = PRESETS[s];
    if (p) {
      setY0(p.y0);
      setReach(p.reach);
    }
    setGuess(null);
  };
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-[minmax(0,1fr)_210px]">
        <Stage
          height={(w) => (w > 480 ? 400 : 320)}
          label={`Guess number ${k} for the solution of y' = ${source} with y(0) = ${plain(y0)}`}
          frame={(w, h) => makeFrame(w, h, [-reach, reach], span, { left: 40, right: 12, top: 26, bottom: 28 })}
          deps={[run, truth, k]}
          scrub={(t, y, phase) => {
            if (phase === 'start') last.current = null;
            if (phase === 'end' || phase === 'cancel') last.current = null;
            else pen(t, y);
          }}
          handles={[{ id: 'y0', label: 'starting value y(0)', axis: 'y', x: 0, y: y0, colour: INK.point, step: 0.05, set: (_, y) => setY0(clamp(Math.round(y * 20) / 20, -3, 3)) }]}
          draw={(ctx, q) => {
            axes(ctx, q, ticks(-reach, reach, 6), ticks(span[0], span[1], 5));
            // the slope that the equation asks for at each place
            for (let x = q.left + 14; x < q.left + q.width; x += 28) for (let y = q.top + 12; y < q.top + q.height; y += 28) {
              const m = -f(q.xInv(x), q.yInv(y)) * ((q.y(0) - q.y(1)) / (q.x(1) - q.x(0)));
              if (!Number.isFinite(m)) continue;
              const r = 8 / Math.hypot(1, m);
              line(ctx, x - r, y - m * r, x + r, y + m * r, 'rgba(148, 163, 184, 0.30)', 1.3);
            }
            if (!split) trace(ctx, q, pts(truth), INK.exact, 2, [7, 5]);
            for (let i = 0; i < k; i++) trace(ctx, q, pts(run.curves[i]), i === 0 ? INK.epsilon : `rgba(56, 189, 248, ${0.25 + (0.5 * i) / Math.max(1, k)})`, i === 0 ? 2 : 1.6);
            trace(ctx, q, pts(run.curves[k]), INK.curve, 3, [], 8);
            disc(ctx, q.x(0), q.y(y0), 4, INK.point);
            caption(ctx, 'y: draw a first guess of your own', 8, 11);
          }}
        />
        <Stage
          height={(w) => (w > 260 ? 200 : 400)}
          className="border-t border-white/10 sm:border-l sm:border-t-0"
          label="How far each round moved the curve"
          frame={(w, h) => makeFrame(w, h, [0, ROUNDS + 1], [-10, 3], { left: 42, right: 10, top: 26, bottom: 28 })}
          deps={[moves, k]}
          draw={(ctx, q) => {
            axes(ctx, q, [1, 8, 16, 24], [-9, -6, -3, 0, 3], undefined, (v) => (v ? `10^${v}` : '1'));
            moves.forEach((m, i) => {
              const y = clamp(Math.log10(Math.max(1e-12, m)), -10, 3);
              line(ctx, q.x(i + 1), q.y(-10), q.x(i + 1), q.y(y), i + 1 === k ? INK.curve : INK.other, i + 1 === k ? 5 : 3);
            });
            caption(ctx, 'move in each round', 8, 11);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.epsilon}>first guess</Key>
          <Key colour={INK.curve}>after {k} round{k === 1 ? '' : 's'}</Key>
          {!split && <Key colour={INK.exact}>solution, by small steps</Key>}
          <Key colour="#94a3b8">slopes the equation asks for</Key>
        </Legend>
        <TypeBox label={<>y′ =</>} aria-label="right-hand side in t and y" value={source} check={(s) => tryFamily(s, 't', 'y').error} onChange={load} presets={Object.keys(PRESETS)} />
        <LabeledSlider label="Rounds" value={k} min={0} max={ROUNDS} onValueChange={setK} />
        <LabeledSlider label="Starting value y(0)" displayValue={plain(y0)} value={y0} min={-3} max={3} step={0.05} onValueChange={(v) => setY0(Math.round(v * 20) / 20)} tone="amber" />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setGuess(null)}>Guess: constant</ActionButton>
          <ActionButton onClick={() => setGuess(Array.from({ length: GUESS }, (_, i) => y0 + Math.sin(i / 4) * 1.2))}>Guess: a silly wave</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={k ? sci(moves[k - 1]) : 'none'} label="largest move in the last round" tone="blue" />
          <Stat value={split || broken ? 'none' : sci(d.sup)} label={split ? 'there may be no single solution to compare with' : whole ? 'largest distance from the solution' : 'distance, where both could be computed'} />
        </div>
        <DemoCallout>
          {broken
            ? 'The right-hand side has no value at the starting point.'
            : split
              ? source === SPLIT
                ? 'Near y = 0 this slope changes without any bound on its rate, and the theorem does not apply. There are many solutions. The constant guess stays at 0. A guess that leaves 0 climbs to another solution, which looks like t^2/4.'
                : 'Near the starting point the slope seems to change with y without any bound on its rate. Then the theorem does not apply, and there may be more than one solution. Try different first guesses.'
              : !whole
                ? 'The solution runs off to infinity, or could not be followed, before the edge of the picture. Picard’s theorem promises a solution only on some short interval around 0.'
                : missed
                  ? `Even after ${ROUNDS} rounds the curve is not close to the solution everywhere in the picture. It may need more rounds, or the slope may change too abruptly with y for the theorem to apply.`
                : 'Put a guess into the right-hand side, integrate, and you get a better guess. Whatever curve you begin with, the rounds lead to the same solution, first near t = 0 and then farther out.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
