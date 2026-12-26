'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { inner, N, shape, size, type Curve } from '@/lib/functional-analysis/curves';
import { QUESTIONS, slopeDot, slopeRepresenter, weightOf, type QuestionId } from '@/lib/functional-analysis/functionals';
import { between, Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, pointsOf, Shapes, SketchPad, SMALL, Stage } from '../shared/kit';

const IDS = Object.keys(QUESTIONS) as QuestionId[];
export function RepresenterDemo() {
  const [f, setF] = useState<Curve>(() => shape('mixed'));
  const [id, setId] = useState<QuestionId>('window');
  const [c, setC] = useState(0.35);
  const [w10, setW] = useState(3);
  // From a third of the interval down to a single sample.
  const width = w10 === 6 ? 0 : 0.32 / 2 ** w10;
  const k = useMemo(() => weightOf(id, c, width), [id, c, width]);
  const g = useMemo(() => slopeRepresenter(k), [k]);
  const answer = inner(f, k);
  const [lk, lg] = [size(k, 'two'), Math.sqrt(slopeDot(g, g))];
  const point = id === 'window' && width === 0;
  const picture = (q: Curve, colour: string, name: string, small: boolean) => (
    <Stage
      label={name}
      height={() => 190}
      draw={(ctx, w, h) => {
        const top = Math.max(small ? 1.6 : 2.4, 1.12 * size(q, 'sup'));
        const low = Math.min(0, ...q) < -1e-3 ? -top : 0;
        const p = chart(ctx, w, h, { x: [0, 1], y: [low, top], xTicks: [0, 0.5, 1], yTicks: top > 20 ? [0, Math.round(top / 1.12)] : top > 5 ? [0, 5, 10, 15].filter((v) => v < top) : [-2, -1, 0, 1, 2].filter((v) => v >= low && v < top), left: 34, bottom: 30 });
        line(ctx, p.left, p.Y(0), p.right, p.Y(0), INK.axis);
        between(ctx, p, q, 0, colour === INK.aid ? INK.aidSoft : INK.twoSoft);
        p.curve(pointsOf(q), colour, 2.4);
        if (point && !small) label(ctx, `${N} high here; taller on a finer grid`, w / 2, 16, INK.gap, 'center', SMALL);
      }}
    />
  );
  return (
    <DemoFrame>
      <SketchPad f={f} onDraw={setF} name="The function being asked about" height={(w) => clamp(w * 0.4, 180, 260)} under={(ctx, p) => { if (id === 'window') { ctx.fillStyle = INK.aidSoft; const half = Math.max(width, 1 / N) / 2; ctx.fillRect(p.X(Math.max(0, c - half)), p.top, Math.max(2, p.X(Math.min(1, c + half)) - p.X(Math.max(0, c - half))), p.bottom - p.top); } }} />
      <Pair>
        <Panel title="Its answer as a function, where length counts heights only" tone={INK.aid}>{picture(k, INK.aid, 'The function that represents the question among square-integrable functions', false)}</Panel>
        <Panel title="The same question, where length counts slopes too" tone={INK.two}>{picture(g, INK.two, 'The function that represents it when slopes count', true)}</Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>f: draw it</Key>
          <Key colour={INK.aid}>k, with answer = ∫ f k</Key>
          <Key colour={INK.two}>g, with answer = ∫ (f g + f′ g′)</Key>
        </Legend>
        <OptionGroup aria-label="Question" value={id} onValueChange={setId} options={IDS.map((q) => ({ value: q, label: QUESTIONS[q] }))} />
        {id === 'window' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <LabeledSlider label="Place" value={c} min={0.05} max={0.95} step={0.01} onValueChange={setC} displayValue={fmt(c, 2)} />
            <LabeledSlider label="Width of the window, down to one point" value={w10} min={0} max={6} onValueChange={setW} displayValue={point ? 'one point' : fmt(width, 3)} />
          </div>
        ) : null}
        <Shapes onPick={(q) => setF(q)} only={['mixed', 'hill', 'step', 'saw']} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(answer, 3)} label="the answer for your f" />
          <DemoStat value={point ? 'no limit' : fmt(lk, 2)} label="length of k: how strongly the question can respond" alarming={point} />
          <DemoStat value={fmt(lg, 2)} label="length of g" />
        </div>
        <Callout tone={point ? 'orange' : undefined}>
          {point
            ? <>“What is f at this very point?” The first picture has turned into a spike that would have to be infinitely tall: among functions compared by heights alone, one point counts for nothing, and the question has no answer there. Where slopes count, it is an ordinary question, with the tent-like curve as its answer.</>
            : <>The question takes a whole function and gives one number, and it does so linearly. Each such question that is bounded is an inner product with one fixed function: the space holds the answers to all the questions about it.</>}
        </Callout>
        <DemoNote>The second curve solves g − g″ = k with level ends. Both pictures give the same number for every f, checked here to rounding error. The first theorem of this kind was found in 1907, by Frigyes Riesz and by Maurice Fréchet.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
