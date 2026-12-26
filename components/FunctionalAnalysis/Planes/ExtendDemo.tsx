'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { allowedAt, pNormOf, polygonNorm, type Vec } from '@/lib/functional-analysis/planes';
import { Callout, fmt, INK, Key, label, LabeledSlider, Legend, line, mapped, Pair, Panel, planeAxes, planeOf, region, SMALL, Stage, tags } from '../shared/kit';

/** At angles that the slider for the line can reach. */
const corner = (degrees: number, far: number): Vec => [far * Math.cos((degrees * Math.PI) / 180), far * Math.sin((degrees * Math.PI) / 180)];
const BALLS = {
  round: { name: 'Round', norm: pNormOf(2) },
  diamond: { name: 'Diamond', norm: pNormOf(1) },
  square: { name: 'Square', norm: pNormOf(Infinity) },
  six: { name: 'Six corners', norm: polygonNorm([corner(10, 1.02), corner(70, 1.01), corner(135, 1.03)])! },
} as const;
type Ball = keyof typeof BALLS;
export function ExtendDemo() {
  const [ball, setBall] = useState<Ball>('diamond');
  const [turn, setTurn] = useState(0);
  const [share, setShare] = useState(1);
  const [slide, setSlide] = useState(0.5);
  const { norm } = BALLS[ball];
  const { u, v, c, range } = useMemo(() => {
    const t = (turn * Math.PI) / 180;
    const d: Vec = [Math.cos(t), Math.sin(t)];
    const l = norm.size(d);
    const a: Vec = [d[0] / l, d[1] / l];
    const b: Vec = [-d[1], d[0]];
    return { u: a, v: b, c: share, range: allowedAt(norm, a, share, b) };
  }, [norm, turn, share]);
  const width = range.to - range.from;
  const value = range.from + slide * width;
  // The functional w with w·u = c and w·v = value.
  const det = u[0] * v[1] - u[1] * v[0];
  const w: Vec = [(c * v[1] - value * u[1]) / det, (value * u[0] - c * v[0]) / det];
  const size = norm.dual(w);
  const only = width < 0.06;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="A functional known on one line only" tone={INK.two}>
          <Stage
            label="The unit ball, the line, and the level lines of the extended functional"
            height={(q) => Math.min(q, 360)}
            draw={(ctx, W, H) => {
              const p = planeOf(W, H, 1.7);
              planeAxes(ctx, W, H, p);
              const l2 = w[0] ** 2 + w[1] ** 2;
              if (l2 > 1e-9)
                for (const k of [-1, -0.5, 0, 0.5, 1]) {
                  const foot: Vec = [(w[0] * k) / l2, (w[1] * k) / l2];
                  const d: Vec = [(-w[1] * 6) / Math.sqrt(l2), (w[0] * 6) / Math.sqrt(l2)];
                  line(ctx, p.X(foot[0] - d[0]), p.Y(foot[1] - d[1]), p.X(foot[0] + d[0]), p.Y(foot[1] + d[1]), INK.out, Math.abs(k) === 1 ? 2.4 : 1, Math.abs(k) === 1 ? [] : [4, 4]);
                }
              region(ctx, mapped(p, norm.edge), INK.crowdSoft, INK.crowd, 2.2);
              line(ctx, p.X(-5 * u[0]), p.Y(-5 * u[1]), p.X(5 * u[0]), p.Y(5 * u[1]), INK.two, 2.4);
              const say = tags(ctx, W);
              for (const k of [-1, 0, 1]) {
                ctx.fillStyle = INK.two;
                ctx.beginPath();
                ctx.arc(p.X(k * u[0]), p.Y(k * u[1]), 5, 0, 7);
                ctx.fill();
                say(fmt(k * c, 2), p.X(k * u[0]) + 9, p.Y(k * u[1]) + 14, INK.two);
              }
              if (l2 > 1e-9) say('value 1', p.X(w[0] / l2) + 8, p.Y(w[1] / l2) - 12, INK.out);
            }}
          />
        </Panel>
        <Panel title="All functionals: which of them agree on the line?" tone={INK.aid}>
          <Stage
            label="The dual ball, with the extensions as a segment"
            height={(q) => Math.min(q, 360)}
            draw={(ctx, W, H) => {
              const p = planeOf(W, H, 1.7);
              planeAxes(ctx, W, H, p);
              region(ctx, mapped(p, norm.dualEdge), INK.aidSoft, INK.aid, 2, [5, 4]);
              const at = (q: number): Vec => [(c * v[1] - q * u[1]) / det, (q * u[0] - c * v[0]) / det];
              line(ctx, ...mapped(p, [at(-8)])[0], ...mapped(p, [at(8)])[0], INK.two, 1.4, [5, 4]);
              line(ctx, ...mapped(p, [at(range.from)])[0], ...mapped(p, [at(range.to)])[0], INK.two, 6);
              const [x, y] = mapped(p, [w])[0];
              ctx.fillStyle = INK.out;
              ctx.beginPath();
              ctx.arc(x, y, 6.5, 0, 7);
              ctx.fill();
              label(ctx, 'each point is a functional', 8, 14, INK.dim, 'left', SMALL);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.two}>the line, and all functionals that agree on it</Key>
          <Key colour={INK.out}>the extension you chose, by its level lines</Key>
          <Key colour={INK.aid} dashed>functionals of norm at most 1</Key>
        </Legend>
        <OptionGroup aria-label="Unit ball" value={ball} onValueChange={setBall} options={(Object.keys(BALLS) as Ball[]).map((k) => ({ value: k, label: BALLS[k].name }))} />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Direction of the line" value={turn} min={0} max={180} step={5} onValueChange={setTurn} displayValue={`${turn}°`} />
          <LabeledSlider label="Its value at length 1 along the line" value={share} min={0} max={1} step={0.05} onValueChange={setShare} displayValue={fmt(share, 2)} />
          <LabeledSlider label="Which extension" value={slide} min={0} max={1} step={0.01} onValueChange={setSlide} disabled={only} displayValue={only ? 'only one' : fmt(slide, 2)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={only ? fmt((range.from + range.to) / 2, 2) : `${fmt(range.from, 2)} to ${fmt(range.to, 2)}`} label="values allowed straight across the line" />
          <DemoStat value={fmt(w[0], 2)} label="first weight of the functional" />
          <DemoStat value={fmt(Math.min(1, size), 2)} label="its norm" />
        </div>
        <Callout tone={only ? 'orange' : undefined}>
          {only
            ? <>Here the choice is forced: only one extension has norm 1. The line leaves the ball at a place where the ball has a single supporting line.</>
            : <>The interval is never empty: that is the heart of the Hahn–Banach theorem. {share === 1 ? 'The line leaves the ball at a corner, and any supporting line there will do, so there are many extensions.' : 'With a value below 1 along the line there is room to spare, so there are many extensions.'}</>}
        </Callout>
        <DemoNote>The solid teal lines are where the functional equals 1 and −1. Norm at most 1 means that they never cut into the ball. In a space with infinitely many dimensions the same step is repeated for one new direction after another, and for the general theorem Zorn’s lemma has to finish the job.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
