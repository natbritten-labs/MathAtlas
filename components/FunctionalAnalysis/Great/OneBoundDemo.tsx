'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { sample, shape, type Curve } from '@/lib/functional-analysis/curves';
import { dirichlet, fejer, lebesgueConstant, look } from '@/lib/functional-analysis/theorems';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, SketchPad, Stage, trace } from '../shared/kit';

const MOST = 24;
export function OneBoundDemo() {
  const [f, setF] = useState<Curve>(() => shape('tent'));
  const [n, setN] = useState(6);
  const [kind, setKind] = useState<'dirichlet' | 'fejer'>('dirichlet');
  const K = kind === 'dirichlet' ? dirichlet : fejer;
  const seen = useMemo(() => Array.from({ length: MOST + 1 }, (_, m) => look(f, (x) => K(m, x))), [f, K]);
  const roof = useMemo(() => Array.from({ length: MOST + 1 }, (_, m) => (kind === 'fejer' ? 1 : lebesgueConstant(m, 1500))), [kind]);
  const worst = () => setF(sample((t) => (K(n, -Math.PI + 2 * Math.PI * t) >= 0 ? 1 : -1)));
  const height = f.reduce((s, v) => Math.max(s, Math.abs(v)), 0);
  return (
    <DemoFrame>
      <SketchPad
        f={f}
        onDraw={(g) => setF((q) => g(q).map((v) => clamp(v, -1, 1)))}
        name="A function between minus one and one, on one full turn"
        axes={{ x: [-1, 1], xTicks: [-1, 0, 1], xText: (v) => (v < 0 ? '−π' : v > 0 ? 'π' : '0') }}
        under={(_, c) => c.curve(trace((x) => K(n, Math.PI * x) / (kind === 'dirichlet' ? 2 * n + 1 : n + 1), -1, 1, 600), INK.aid, 1.5)}
      />
      <Stage<number>
        label="The answer of each question, and the largest it could be"
        height={(w) => clamp(w * 0.4, 200, 270)}
        pointer={{ start: (px, _y, w) => { setN(clamp(Math.round(((px - 40) / (w - 54)) * (MOST + 1) - 0.5), 0, MOST)); return 0; }, move: (px, _y, _s, w) => setN(clamp(Math.round(((px - 40) / (w - 54)) * (MOST + 1) - 0.5), 0, MOST)) }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, MOST + 1], y: [-2.9, 2.9], yTicks: [-2, -1, 0, 1, 2], yName: 'estimate of f(0) by question n', xName: 'n' });
          c.curve(roof.map((v, m): [number, number] => [m + 0.5, v]), INK.gap, 2.2);
          c.curve(roof.map((v, m): [number, number] => [m + 0.5, -v]), INK.gap, 2.2);
          c.level(0, INK.axis, []);
          seen.forEach((v, m) => {
            c.dot(m + 0.5, v, m === n ? INK.aid : INK.one, m === n ? 5.5 : 3.8);
          });
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>f: draw it, and the answers for it</Key>
          <Key colour={INK.aid}>how question {n} looks at f</Key>
          <Key colour={INK.gap}>norm of the question: no answer can leave this range</Key>
        </Legend>
        <OptionGroup aria-label="Questions" value={kind} onValueChange={setKind} options={[{ value: 'dirichlet', label: 'Partial sums (Dirichlet)' }, { value: 'fejer', label: 'Averages of them (Fejér)' }]} />
        <LabeledSlider label="n" value={n} min={0} max={MOST} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={worst}>The worst function for question {n}</ActionButton>
          <ActionButton onClick={() => setF(shape('tent'))}>A tent</ActionButton>
          <ActionButton onClick={() => setF(shape('wave').map((v) => clamp(v, -1, 1)))}>A wave</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(seen[n], 3)} label={`answer ${n} for your f`} />
          <DemoStat value={fmt(roof[n], 3)} label={`norm of question ${n}`} />
          <DemoStat value={fmt(height, 2)} label="greatest height of f" />
        </div>
        <Callout tone={kind === 'fejer' ? 'teal' : 'orange'}>
          {kind === 'fejer'
            ? <>Fejér’s averages have a weight that is never negative, so every one of these questions has norm exactly 1. One bound serves them all, and the answers settle on f(0) for every continuous f.</>
            : <>For any one smooth f the answers settle down. But the norms climb without end, like 0.41 times the logarithm of n. The theorem draws the conclusion: since no single bound serves all the questions, there must be a continuous f for which the answers themselves are unbounded.</>}
        </Callout>
        <DemoNote>Question n takes the n-th partial sum of the Fourier series of f at 0. The worst function jumps between 1 and −1; a continuous one comes as close as you like. The function here is made of 128 level pieces, and the tent is not smooth at its tip, but tame enough.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
