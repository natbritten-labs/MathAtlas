'use client';

import { useMemo, useState } from 'react';
import { coefficients, evaluate, reach, truth, type Second } from '@/lib/diff-equations/series';
import { Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, line, OptionGroup, Pair, Panel, sci, Stage, Stats, trace } from '../shared/kit';

const EQS: Record<'hidden' | 'legendre' | 'airy' | 'two', { name: string; law: string; e: Second }> = {
  hidden: { name: 'Nothing wrong on the line', law: '(1 + x²) y″ + 4y = 0', e: { A: [1, 0, 1], B: [0], C: [4], bad: [[0, 1], [0, -1]] } },
  two: { name: 'Danger off to one side', law: '(x² − 4x + 5) y″ + 6y = 0', e: { A: [5, -4, 1], B: [0], C: [6], bad: [[2, 1], [2, -1]] } },
  legendre: { name: 'Legendre’s equation', law: '(1 − x²) y″ − 2x y′ + 12y = 0', e: { A: [1, 0, -1], B: [0, -2], C: [12], bad: [[1, 0], [-1, 0]] } },
  airy: { name: 'Airy’s equation', law: 'y″ = x y', e: { A: [1], B: [0], C: [0, -1], bad: [] } },
};
const [LO, HI] = [-5, 5];
/** Partial sums of a power series creep along the solution, up to a wall that only the complex plane can explain. */
export function SeriesReachDemo() {
  const [id, setId] = useState<keyof typeof EQS>('hidden');
  const [terms, setTerms] = useState(15);
  const [x0, setX0] = useState(0);
  const { e, law } = EQS[id];
  const R = reach(e, x0);
  const atWall = e.bad.some(([a, b]) => b === 0 && Math.abs(a - x0) < 0.03);
  const c = useMemo(() => (atWall ? [] : coefficients(e, x0, 1, 0.5, terms)), [e, x0, terms, atWall]);
  const real = useMemo(() => (atWall ? [] : [...truth(e, x0, 1, 0.5, LO)].reverse().concat(truth(e, x0, 1, 0.5, HI))), [e, x0, atWall]);
  const sum = (x: number) => evaluate(c, x - x0);
  const good = useMemo(() => {
    // How far the partial sum stays within 0.05 of the solution, on the worse side.
    const near = (way: 1 | -1) => {
      let far = 0;
      for (const [x, y] of (way > 0 ? real : [...real].reverse())) {
        if ((x - x0) * way < 0) continue;
        if (Math.abs(evaluate(c, x - x0) - y) > 0.05) return far;
        far = Math.abs(x - x0);
      }
      return far;
    };
    return Math.min(near(1), near(-1));
  }, [real, c, x0]);
  const last = c.at(-1) ?? 0;
  return (
    <DemoFrame>
      <Pair>
        <Panel title={law}>
          <Stage
            label="The solution and the partial sum of its power series"
            height={(w) => clamp(w * 0.85, 290, 370)}
            draw={(ctx, w, h) => {
              const p = chart(ctx, w, h, { x: [LO, HI], y: [-4, 4], xTicks: [-4, -2, 0, 2, 4], yTicks: [-4, -2, 0, 2, 4], xName: 'x', yName: 'y', left: 28, bottom: 36 });
              p.inside(() => {
                ctx.fillStyle = 'rgba(74, 222, 128, 0.09)';
                const [a, b] = [Math.max(LO, x0 - R), Math.min(HI, x0 + R)];
                ctx.fillRect(p.X(a), p.top, p.X(b) - p.X(a), p.bottom - p.top);
              });
              if (Number.isFinite(R)) for (const s of [-1, 1]) p.upright(x0 + s * R, INK.good);
              p.curve(real, INK.exact, 2, [6, 5]);
              if (c.length) p.curve(trace(sum, LO, HI, 700).map(([x, y]) => [x, clamp(y, -60, 60)] as const), INK.path, 2.8);
              p.dot(x0, 1, INK.start, 6);
            }}
          />
        </Panel>
        <Panel title="The same x-axis, seen in the complex plane">
          <Stage
            label="Complex plane with the singular points and the circle of convergence"
            height={(w) => clamp(w * 0.85, 290, 370)}
            draw={(ctx, w, h) => {
              const tall = (5 * (h - 64)) / (w - 42);
              const p = chart(ctx, w, h, { x: [LO, HI], y: [-tall, tall], xTicks: [-4, -2, 0, 2, 4], yTicks: [-2, 0, 2].filter((v) => Math.abs(v) < tall), xName: 'real part', yName: 'imaginary part', left: 28, bottom: 36 });
              const u = (p.right - p.left) / (HI - LO);
              p.inside(() => {
                ctx.fillStyle = 'rgba(74, 222, 128, 0.12)';
                ctx.strokeStyle = INK.good;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(p.X(x0), p.Y(0), Math.min(R, 50) * u, 0, 2 * Math.PI);
                ctx.fill();
                ctx.stroke();
                line(ctx, p.left, p.Y(0), p.right, p.Y(0), INK.exact, 1.6);
                for (const [a, b] of e.bad) {
                  const [x, y] = [p.X(a), p.Y(b)];
                  line(ctx, p.X(x0), p.Y(0), x, y, 'rgba(251, 113, 133, 0.4)', 1, [4, 4]);
                  line(ctx, x - 7, y - 7, x + 7, y + 7, INK.warn, 3);
                  line(ctx, x - 7, y + 7, x + 7, y - 7, INK.warn, 3);
                }
              });
              p.dot(x0, 0, INK.start, 6);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>sum of the first terms</Key>
          <Key colour={INK.exact} dashed>solution</Key>
          <Key colour={INK.good}>sure to work in here</Key>
          <Key colour={INK.warn}>where the factor of y″ is zero</Key>
          <Key colour={INK.start} dot>start</Key>
        </Legend>
        <OptionGroup aria-label="Equation" options={(Object.keys(EQS) as (keyof typeof EQS)[]).map((k) => ({ value: k, label: EQS[k].name }))} value={id} onValueChange={(v) => { setId(v); setX0(0); }} />
        <LabeledSlider label="Terms" value={terms} min={2} max={80} step={1} onValueChange={setTerms} />
        <LabeledSlider label="Start of the series" value={x0} min={-4} max={4} step={0.1} displayValue={fmt(x0, 1)} onValueChange={setX0} />
        <Stats>
          <DemoStat value={Number.isFinite(R) ? fmt(R, 2) : 'no limit'} label="distance to the nearest bad point" />
          <DemoStat value={fmt(good, 2)} label="distance over which this sum is good to 0.05" />
          <DemoStat value={sci(last)} label="last coefficient used" />
        </Stats>
        <Callout>
          {atWall
            ? 'The factor of y″ is zero right here, so the equation does not say what y″ is. No ordinary power series starts at such a point.'
            : !Number.isFinite(R)
              ? `There is no bad point anywhere, so the series works for every x. Each further term lets the sum follow the solution a little longer, now to a distance of ${fmt(good, 1)}.`
              : e.bad.some(([, b]) => b !== 0)
                ? `On the line of real numbers nothing is wrong at all. And yet more terms never carry the sum far beyond a distance of ${fmt(R, 2)}. The reason sits off the line, at a complex number where the factor of y″ is zero. Move the start and watch the circle.`
                : `The equation breaks down at x = 1 and x = −1. From here the nearer one is ${fmt(R, 2)} away, and the series is sure to work up to there.`}
        </Callout>
        <DemoNote>All solutions here start with y = 1 and y′ = 1/2 at the amber point. The equation itself gives the coefficients one after the other. The dashed curve comes from an independent solver.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
