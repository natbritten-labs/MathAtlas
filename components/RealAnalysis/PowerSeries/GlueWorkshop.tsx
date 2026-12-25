'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { glueJet, smoothSwitch } from '@/lib/real-analysis/taylor';
import { INK, Key, Legend, Stage, Stat, TypeBox, DemoCallout, axes, caption, clamp, makeFrame, plain, sci, spanOf, ticks, trace, box, graphOf } from '../shared/kit';

const [LO, HI] = [-3, 3];
const POINTS = 600;
const FACT = [1, 1, 2, 6, 24, 120, 720];
const PAIRS: [string, string][] = [['0', '1'], ['sin(3x)', '0'], ['x + 2', '-x/2'], ['e^x', 'cos(4x)']];
const nth = (k: number) => (k === 0 ? 'the curve itself' : k === 1 ? '1st derivative' : k === 2 ? '2nd derivative' : k === 3 ? '3rd derivative' : `${k}th derivative`);

/** Pass from one function to another without a seam that any derivative could find. */
export function GlueWorkshop() {
  const [one, setOne] = useState('sin(3x)');
  const [two, setTwo] = useState('0');
  const [[a, b], setEnds] = useState<[number, number]>([-0.7, 0.9]);
  const [k, setK] = useState(2);
  const [f, g] = useMemo(() => [formula(one), formula(two)], [one, two]);
  const jets = useMemo(() => {
    try {
      return Array.from({ length: POINTS + 1 }, (_, i) => glueJet(f.expr, g.expr, a, b, LO + ((HI - LO) * i) / POINTS, FACT.length - 1));
    } catch {
      return null;
    }
  }, [f, g, a, b]);
  const xs = Array.from({ length: POINTS + 1 }, (_, i) => LO + ((HI - LO) * i) / POINTS);
  const curve = jets ? jets.map((j) => j[0]) : [];
  const slope = jets ? jets.map((j) => j[k] * FACT[k]) : [];
  const spanA = spanOf(curve.filter((v) => Math.abs(v) < 50), 0.15, 50);
  const finite = slope.filter(Number.isFinite);
  const spanB = spanOf(finite, 0.12, 1e9);
  const broken = !jets || curve.some((v) => !Number.isFinite(v)) || slope.some((v) => !Number.isFinite(v));
  const most = finite.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.78, 440, 600)}
        label={`${one} up to ${plain(a)}, ${two} from ${plain(b)} on, and a smooth passage between them`}
        frame={(w, h) => makeFrame(w, h, [LO, HI], spanA, { left: 70, right: 14, top: 26, bottom: h * 0.5 + 24 })}
        deps={[jets, k]}
        handles={[
          { id: 'a', label: 'end of the first function', axis: 'x', x: a, y: spanA[0], colour: INK.point, step: 0.02, set: (x) => setEnds([clamp(x, LO + 0.1, b - 0.1), b]) },
          { id: 'b', label: 'start of the second function', axis: 'x', x: b, y: spanA[0], colour: INK.epsilon, step: 0.02, set: (x) => setEnds([a, clamp(x, a + 0.1, HI - 0.1)]) },
        ]}
        draw={(ctx, q) => {
          axes(ctx, q, [-3, -2, -1, 0, 1, 2, 3], ticks(spanA[0], spanA[1], 4));
          const l = makeFrame(q.w, q.h, [LO, HI], spanB, { left: 70, right: 14, top: q.h * 0.5 + 36, bottom: 26 });
          for (const p of [q, l]) box(ctx, p.x(a), p.top, p.x(b) - p.x(a), p.height, 'rgba(251, 191, 36, 0.10)');
          trace(ctx, q, graphOf(f.f, q), 'rgba(226, 232, 240, 0.55)', 1.6, [6, 4]);
          trace(ctx, q, graphOf(g.f, q), 'rgba(226, 232, 240, 0.55)', 1.6, [2, 4]);
          trace(ctx, q, xs.map((x, i): [number, number] => [x, curve[i]]), INK.curve, 3, [], 8);
          axes(ctx, l, [-3, -2, -1, 0, 1, 2, 3], ticks(spanB[0], spanB[1], 4), plain, (v) => (Math.abs(v) >= 1e5 ? sci(v) : plain(v)));
          trace(ctx, l, xs.map((x, i): [number, number] => [x, slope[i]]), INK.other, 2.6);
          caption(ctx, 'the glued curve', 8, 11);
          caption(ctx, nth(k), 8, l.top - 18);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>the glued curve</Key>
          <Key colour={INK.exact}>the two functions</Key>
          <Key colour={INK.other}>a derivative of the glued curve</Key>
          <Key colour={INK.point}>the passage</Key>
        </Legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <TypeBox label="first =" aria-label="first function" value={one} check={(s) => tryFormula(s).error} onChange={setOne} presets={PAIRS.map((p) => p[0])} />
          <TypeBox label="second =" aria-label="second function" value={two} check={(s) => tryFormula(s).error} onChange={setTwo} presets={PAIRS.map((p) => p[1])} />
        </div>
        <LabeledSlider label="Show derivative number" value={k} min={0} max={FACT.length - 1} onValueChange={setK} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={plain(Number(smoothSwitch((0 - a) / (b - a)).toPrecision(3)))} label="share of the second function at x = 0" tone="amber" />
          <Stat value={broken ? 'none' : sci(most)} label={`largest size of ${nth(k)} in the picture`} tone="blue" alarming={broken} />
        </div>
        <DemoCallout>
          {broken
            ? 'One of the two functions has no value or no derivative somewhere in this picture, and the glue cannot mend that.'
            : 'Before the passage the curve is exactly the first function, and after it exactly the second. No derivative of any order jumps at either end. The price is their size: make the passage shorter and see the higher derivatives grow.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
