'use client';

import { useMemo, useState } from 'react';
import { gap, picard } from '@/lib/diff-equations/one';
import { CurvePad, sample } from '@/components/PartialDifferentialEquations/shared/CurvePad';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, Row, sci, Stage, Stats, tens, type Points } from '../shared/kit';

const N = 201;
const MOST = 14;
const LAWS = {
  growth: { name: 'y′ = y', y0: 1, T: 2, top: 8, low: -2, f: (_t: number, y: number) => y, exact: (t: number) => Math.exp(t) },
  swing: { name: 'y′ = y cos t', y0: 1, T: 6, top: 5, low: -2, f: (t: number, y: number) => y * Math.cos(t), exact: (t: number) => Math.exp(Math.sin(t)) },
  root: { name: 'y′ = 2√|y|', y0: 0, T: 2, top: 5, low: -2, f: (_t: number, y: number) => 2 * Math.sqrt(Math.abs(y)), exact: (t: number) => t * t },
  square: { name: 'y′ = y²', y0: 1, T: 1.5, top: 12, low: -3, f: (_t: number, y: number) => y * y, exact: (t: number) => (t < 1 ? 1 / (1 - t) : NaN) },
} as const;
type Name = keyof typeof LAWS;
const FIRST: Record<Name, (x: number) => number> = {
  growth: (x) => 1 + 3 * Math.sin(5 * x),
  swing: (x) => 1 + 2.4 * Math.sin(9 * x) - x,
  root: (x) => 1.6 * Math.sin(4 * x),
  square: () => 1,
};
/** Picard's recipe, fed with a first guess drawn by the reader. */
export function PicardDemo() {
  const [name, setName] = useState<Name>('growth');
  const [guess, setGuess] = useState(() => sample(FIRST.growth, N));
  const [rounds, setRounds] = useState(3);
  const { f, y0, T, top, low, exact } = LAWS[name];
  const all = useMemo(() => {
    const out: Float64Array[] = [guess];
    for (let k = 0; k < MOST; k++) out.push(picard(f, y0, out[k], T, 1e9));
    return out;
  }, [guess, f, y0, T]);
  const gaps = all.slice(1).map((c, i) => gap(c, all[i]));
  const points = (c: ArrayLike<number>): Points => Array.from(c, (v, i) => [(i * T) / (N - 1), clamp(v, -1e4, 1e4)] as const);
  const known = points(Float64Array.from({ length: N }, (_, i) => exact((i * T) / (N - 1))));
  const still = all[rounds].every((v) => Math.abs(v) < 1e-9);
  const close = gap(all[rounds], Float64Array.from({ length: N }, (_, i) => exact((i * T) / (N - 1))));
  // How far the latest round agrees with the exact solution, counted from the start.
  const wrong = known.findIndex(([, v], i) => !(Math.abs(v - all[rounds][i]) < 0.05));
  const good = (Math.max(0, (wrong < 0 ? N : wrong) - 1) * T) / (N - 1);
  const ticks = name === 'swing' ? [0, 1, 2, 3, 4, 5, 6] : name === 'square' ? [0, 0.5, 1, 1.5] : [0, 0.5, 1, 1.5, 2];
  const pick = (v: Name) => {
    setName(v);
    setGuess(sample(FIRST[v], N));
    setRounds(v === 'root' ? 7 : v === 'square' ? 5 : 3);
  };
  const floor = 1e-10;
  return (
    <DemoFrame>
      <CurvePad
        label="Your first guess, and the curves made from it"
        values={guess}
        onChange={setGuess}
        axes={{ x: [0, T], y: [low, top], xTicks: ticks, yTicks: [low, 0, Math.round(top / 2), top], xName: 'time t', yName: 'draw any first guess', left: 32 }}
        height={(w) => clamp(w * 0.56, 290, 410)}
        extra={(c) => {
          c.curve(known, INK.exact, 1.8, [7, 5]);
          for (let k = 1; k < rounds; k++) c.curve(points(all[k]), `rgba(192, 132, 252, ${0.25 + (0.6 * k) / rounds})`, 1.5);
          if (rounds) c.curve(points(all[rounds]), INK.path, 3);
          if (name === 'square') c.upright(1, INK.warn);
          c.dot(0, y0, INK.exact, 4);
        }}
      />
      <Stage
        label="How far each round moves the curve, on a scale of powers of ten"
        height={() => 150}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, MOST + 1], y: [floor, 1e4], logY: true, xTicks: [1, 3, 5, 7, 9, 11, 13], yTicks: [1e-8, 1e-4, 1, 1e4], yText: tens, xName: 'round', yName: 'largest move in this round', bottom: 36 });
          gaps.forEach((g, i) => c.bar(i + 0.7, i + 1.35, clamp(g, floor, 1e4), i + 1 === rounds ? INK.path : 'rgba(192, 132, 252, 0.6)'));
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>your guess</Key>
          <Key colour={INK.other}>rounds so far</Key>
          <Key colour={INK.path}>latest round</Key>
          <Key colour={INK.exact} dashed>{name === 'root' ? 'one of the solutions, t²' : 'exact solution'}</Key>
        </Legend>
        <OptionGroup aria-label="Law" options={(Object.keys(LAWS) as Name[]).map((k) => ({ value: k, label: LAWS[k].name }))} value={name} onValueChange={pick} />
        <LabeledSlider label="Rounds of the recipe" value={rounds} min={0} max={MOST} step={1} onValueChange={setRounds} />
        <Row>
          <ActionButton primary disabled={rounds >= MOST} onClick={() => setRounds(rounds + 1)}>One more round</ActionButton>
          <ActionButton onClick={() => setGuess(sample(() => 0, N))}>Guess: always 0</ActionButton>
          <ActionButton onClick={() => setGuess(sample((x) => 0.6 * top * Math.sin(40 * x), N))}>A silly guess</ActionButton>
        </Row>
        <Stats>
          <DemoStat value={rounds ? sci(gaps[rounds - 1], 2) : '—'} label="largest move in the last round" />
          <DemoStat value={name === 'square' || name === 'root' ? '—' : sci(close, 2)} label="distance from the exact solution" />
        </Stats>
        <Callout>
          {name === 'root'
            ? still
              ? 'The recipe is stuck at zero, and rightly: y = 0 obeys y′ = 2√|y| from start to end. Yet y = t² starts at 0 as well and obeys it too. Two solutions, one start. Draw any other guess and see where it goes.'
              : 'This law has a sharp point at y = 0, and there the guarantee fails. From most guesses the rounds creep towards t². From the guess 0 they never leave 0. Both are true solutions with the same start.'
            : name === 'square'
              ? `${good > 0.02 ? `Up to t = ${fmt(good, 2)} the latest round lies within 0.05 of the solution 1/(1 − t).` : 'The latest round leaves the solution 1/(1 − t) almost at once.'} The recipe promises to settle only on some short stretch after the start, and a wild guess can run away beyond it. No guess can carry it to t = 1, because there the solution itself has run off to infinity.`
              : rounds === 0
                ? 'Amber is your guess, wrong nearly everywhere. The recipe: put it into the right side of the law, add up the slopes from the start, and take the result as the next guess.'
                : close < 0.02
                  ? 'The curve now lies on the exact solution as far as the eye can see. Whatever you draw at first, the rounds end up here. That is how the theorem builds a solution, and why there is only one.'
                  : `After ${rounds} ${rounds === 1 ? 'round' : 'rounds'} the beginning is right and the end is still off. The good part grows from the start outwards, because each round corrects the slopes using the last one.`}
        </Callout>
        <DemoNote>Next guess = y(0) + the integral of f(t, last guess) from 0 to t. The bars are measured between neighbouring rounds.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
