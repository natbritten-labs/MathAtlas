'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { RIEMANN_SERIES, climb, mixFor, steer } from '@/lib/real-analysis/rearrange';
import { Digits, INK, Key, Legend, MARGIN, PlayButtons, Stage, Stat, DemoCallout, axes, caption, clamp, count, disc, line, makeFrame, powerTick, sci, ticks, useSimLoop, useStill } from '../shared/kit';

const LAST = 100000;
const under: Record<string, (n: number) => string> = {
  harmonic: (n) => (n === 1 ? '1' : `1/${n}`),
  root: (n) => (n === 1 ? '1' : `1/√${n}`),
  log: (n) => `1/ln ${n + 1}`,
  square: (n) => (n === 1 ? '1' : `1/${n * n}`),
};
/** All the positive terms of Σ ±1/n² add up to π²/8, all the negative ones to −π²/24. */
const UP = Math.PI ** 2 / 8;
const DOWN = -(Math.PI ** 2) / 24;

/** The terms of one series in a new order, chosen so that the sums home in on the target. */
export function RearrangementMachine() {
  const [id, setId] = useState('harmonic');
  const [goal, setGoal] = useState(1.5);
  const [away, setAway] = useState(false);
  const still = useStill();
  const [t, setT] = useState(1.4);
  const [play, setPlay] = useState(!still);
  const ref = useRef<HTMLDivElement>(null);
  const series = RIEMANN_SERIES.find((s) => s.id === id)!;
  const run = useMemo(() => (away ? climb(series.term, LAST) : steer(series.term, () => goal, LAST)), [series, goal, away]);
  const plainRun = useMemo(() => {
    let s = 0;
    return Float64Array.from({ length: LAST }, (_, k) => (s += series.term(k + 1)));
  }, [series]);
  useSimLoop((dt) => {
    const next = t + dt * 0.55;
    if (next >= 5) setPlay(false);
    setT(Math.min(5, next));
  }, play, ref);
  const k = Math.min(LAST, Math.max(1, Math.round(10 ** t)));
  const now = run.sums[k - 1];
  let plus = 0;
  for (let i = 0; i < k; i++) if (run.order[i] % 2) plus++;
  const minus = k - plus;
  const top = away ? Math.max(3, run.sums[LAST - 1] + 0.4) : Math.max(2, goal + 0.7, id === 'log' ? goal + 1.6 : 0);
  const low = Math.min(-0.3, goal - 0.7);
  const stuck = id === 'square' && !away && (goal > UP || goal < DOWN);
  const last = run.sums[LAST - 1];
  return (
    <DemoFrame>
      <div ref={ref}>
        <Stage
          height={(w) => clamp(w * 0.52, 310, 430)}
          label={`Rearranged sums after ${k} terms: ${now.toFixed(4)}`}
          frame={(w, h) => makeFrame(w, h, [0, 5], [low, top], { ...MARGIN, right: 26, top: 26 })}
          deps={[run, k, goal, away]}
          handles={away ? [] : [{ id: 'goal', label: 'the total you want', axis: 'y', x: 5, y: goal, colour: INK.point, step: 0.01, set: (_, y) => setGoal(Math.round(clamp(y, -2, 3.5) * 1000) / 1000) }]}
          draw={(ctx, f) => {
            axes(ctx, f, [0, 1, 2, 3, 4, 5], ticks(low, top, 6), powerTick);
            if (!away) line(ctx, f.left, f.y(goal), f.left + f.width, f.y(goal), INK.point, 1.6, [6, 4]);
            // the usual order, for comparison
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (let i = 1; i <= k; i = i < 200 ? i + 1 : Math.ceil(i * 1.01)) ctx.lineTo(f.x(Math.log10(i)), f.y(plainRun[i - 1]));
            ctx.stroke();
            // climbs in emerald, drops in rose; far out they merge into a band
            const [up, down] = [new Path2D(), new Path2D()];
            let px = -1;
            for (let i = 1; i <= k; i++) {
              const x = f.x(Math.log10(i));
              if (i > 3000 && x - px < 0.25) continue;
              px = x;
              const path = run.order[i - 1] % 2 ? up : down;
              const x0 = i === 1 ? x : f.x(Math.log10(i - 1));
              path.moveTo(i > 3000 ? x : x0, f.y(i === 1 ? 0 : run.sums[i - 2]));
              path.lineTo(x, f.y(run.sums[i - 1]));
            }
            ctx.save();
            ctx.lineWidth = 2;
            ctx.shadowBlur = 8;
            ctx.strokeStyle = ctx.shadowColor = INK.curve;
            ctx.stroke(up);
            ctx.strokeStyle = ctx.shadowColor = INK.fail;
            ctx.stroke(down);
            ctx.restore();
            disc(ctx, f.x(Math.log10(k)), f.y(now), 5, INK.exact);
            caption(ctx, 'sum so far', 8, 11);
            caption(ctx, 'terms used', f.w - 12, 11, INK.dim, 'right');
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>a positive term</Key>
          <Key colour={INK.fail}>a negative term</Key>
          <Key colour="rgba(148, 163, 184, 0.7)">the usual order</Key>
          {!away && <Key colour={INK.point}>the total you want</Key>}
        </Legend>
        <OptionGroup aria-label="Series" options={RIEMANN_SERIES.map((s) => ({ value: s.id, label: s.name }))} value={id} onValueChange={setId} />
        <PlayButtons running={play} onToggle={() => (!play && t >= 5 && setT(0), setPlay(!play))}>
          <ActionButton primary={away} onClick={() => setAway(!away)}>{away ? 'Back to a finite target' : 'Send it to infinity'}</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Terms used" displayValue={count(k)} value={t} min={0} max={5} step={0.01} onValueChange={(v) => (setPlay(false), setT(v))} />
        <div className="rounded-lg bg-[#0a0a1a] p-3">
          <Digits>
            {Array.from(run.order.slice(0, Math.min(k, 16)), (n, i) => (
              <span key={i} className={n % 2 ? 'text-emerald-400' : 'text-rose-400'}>{n % 2 ? (i ? ' + ' : '') : ' − '}{under[id](n)}</span>
            ))}
            {k > 16 && <span className="text-slate-400"> …</span>}
          </Digits>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat value={now.toFixed(5).replace('-', '−')} label="sum so far" />
          <Stat value={away ? '+∞' : sci(Math.abs(now - goal))} label={away ? 'target' : 'distance from the target'} tone="amber" />
          <Stat value={minus ? (plus / minus).toPrecision(3) : '–'} label="positive terms used for each negative one" />
        </div>
        <DemoCallout><MathText>
          {id === 'square'
            ? away || stuck
              ? `The machine is starved. All the ${goal < DOWN && !away ? 'negative' : 'positive'} terms of this series together add up to only ${goal < DOWN && !away ? DOWN.toFixed(4).replace('-', '−') : UP.toFixed(4)}, so it uses nothing else and still falls short. The other terms are never reached.`
              : 'This target is within reach of a sum, but only by leaving terms out for ever. The sizes of these terms have a finite sum, and then every order that uses them all gives the same total, π^2/12 = 0.8225.'
            : away
              ? `The positive terms alone have an infinite sum. So climb to 1, let one negative term in, climb to 2, let one in, and so on. After ${count(LAST)} terms the sum is ${last.toFixed(2)}.`
              : id === 'harmonic'
                ? `Too low: take the next positive term. High enough: take the next negative one. For this target the mixture settles at about ${mixFor(goal).toPrecision(3)} positive terms for each negative one, which is e to the power 2(target − ln 2).`
                : 'Too low: take the next positive term. High enough: take the next negative one. The supply of both never runs out, and the overshoot is never more than the last term used, which shrinks to 0.'}
        </MathText></DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
