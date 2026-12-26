'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { coupledStep, splitAction, splitError } from '@/lib/functional-analysis/strange';
import { Callout, chart, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, planeAxes, planeOf, SMALL, Stage } from '../shared/kit';

const TAUS = [1, 0.7, 0.5, 0.35, 0.25, 0.2, 0.15, 0.12, 0.1];
const BLOCK = 40;
export function TwoEndsDemo() {
  const [k, setK] = useState(3);
  const [minus, setMinus] = useState(1);
  const [plus, setPlus] = useState(-0.6);
  const tau = TAUS[k];
  const step = useMemo(() => coupledStep(tau), [tau]);
  const act = useMemo(() => splitAction(step, minus, plus, BLOCK), [step, minus, plus]);
  const errors = useMemo(() => TAUS.map((t) => splitError(coupledStep(t), minus, plus, BLOCK, 30)), [minus, plus]);
  const inner = act.slice(1, -1);
  const worst = Math.max(...inner.map((a) => Math.hypot(...a.act)));
  const D = step.u.length;
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`The couplings of the ${D} copies`} tone={INK.aid}>
          <Stage
            label={`Couplings: −1 for the first copy, 1 for the last, and small ones of size at most ${fmt(tau, 2)} between`}
            height={(w) => clamp(w * 0.8, 230, 300)}
            draw={(ctx, w, h) => {
              const v = planeOf(w, h, 1.35);
              planeAxes(ctx, w, h, v);
              ctx.strokeStyle = INK.dim;
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              ctx.arc(v.X(0), v.Y(0), tau * v.unit, 0, 7);
              ctx.stroke();
              ctx.setLineDash([]);
              step.u.forEach(([x, y], j) => disc(ctx, v.X(x), v.Y(y), j === 0 || j === D - 1 ? 7 : 4, j === 0 ? INK.one : j === D - 1 ? INK.two : INK.aid));
              label(ctx, 'first copy', v.X(-1), v.Y(0) - 16, INK.one, 'center', SMALL);
              label(ctx, 'last copy', v.X(1), v.Y(0) - 16, INK.two, 'center', SMALL);
              label(ctx, 'all the others', v.X(0), v.Y(-tau) + 14, INK.aid, 'center', SMALL);
            }}
          />
        </Panel>
        <Panel title="How far the polynomial is from doing exactly that" tone={INK.gap}>
          <Stage<number>
            label={`Error ${fmt(errors[k], 3)} at closeness ${fmt(tau, 2)}`}
            height={(w) => clamp(w * 0.8, 230, 300)}
            draw={(ctx, w, h) => {
              const top = Math.max(0.5, ...errors) * 1.1;
              const c = chart(ctx, w, h, { x: [0, 1.05], y: [0, top], xTicks: [0, 0.5, 1], yTicks: [0, Math.floor(top * 5) / 10, Math.floor(top * 10) / 10].filter((v, i, l) => l.indexOf(v) === i), yName: 'error', xName: 'size allowed for the couplings' });
              c.curve(TAUS.map((t, i): [number, number] => [t, errors[i]]), INK.gap, 2.4);
              TAUS.forEach((t, i) => c.dot(t, errors[i], INK.gap, 3));
              c.dot(tau, errors[k], INK.exact, 6);
            }}
          />
        </Panel>
      </Pair>
      <Stage
        label={`What one polynomial does on each copy: ${fmt(minus, 1)} on the first, ${fmt(plus, 1)} on the last, at most ${fmt(worst, 2)} between`}
        height={(w) => clamp(w * 0.36, 200, 260)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [-0.5, D - 0.5], y: [-1.15, 1.15], xTicks: [], yTicks: [-1, 0, 1], yName: 'one polynomial, copy by copy: its strength there', xName: `copy 1 to copy ${D}`, left: 34 });
          const wide = Math.max(1.5, ((c.right - c.left) / D) * 0.62);
          act.forEach((a, j) => {
            const tone = j === 0 ? INK.one : j === D - 1 ? INK.two : INK.aid;
            const r = Math.hypot(...a.act);
            if (j === 0 || j === D - 1) line(ctx, c.X(j), c.Y(0), c.X(j), c.Y(a.act[0]), tone, Math.max(7, wide));
            else line(ctx, c.X(j), c.Y(r / 2), c.X(j), c.Y(-r / 2), tone, wide);
          });
          c.level(0, INK.axis, []);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the first copy</Key>
          <Key colour={INK.two}>the last copy</Key>
          <Key colour={INK.aid}>every copy between, drawn by size only</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Wanted on the first copy" value={minus} min={-1} max={1} step={0.1} onValueChange={setMinus} displayValue={fmt(minus, 1)} />
          <LabeledSlider label="Wanted on the last copy" value={plus} min={-1} max={1} step={0.1} onValueChange={setPlus} displayValue={fmt(plus, 1)} />
        </div>
        <LabeledSlider label="Smaller couplings, more copies" value={k} min={0} max={TAUS.length - 1} onValueChange={setK} displayValue={`${fmt(tau, 2)}, ${D} copies`} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={D} label="copies of the block" />
          <DemoStat value={fmt(worst, 3)} label="most it does on any copy between" />
          <DemoStat value={fmt(errors[k], 3)} label="total error, as a share of the block’s own size" />
        </div>
        <Callout>
          One polynomial, applied to one operator, does {fmt(minus, 1)} times a thing at one end and {fmt(plus, 1)} times the same thing at the other, and {worst < 0.1 ? 'next to nothing between' : <>up to {fmt(worst, 2)} times it on the copies between</>}. Choose any two numbers. {tau > 0.4 ? 'With couplings this large there is still a good deal of spill: make them smaller.' : 'The smaller the couplings, the cleaner the split, and the more copies it takes.'}
        </Callout>
        <DemoNote>This is the splitting step of the December 2026 paper for the smallest interesting block, a 3 × 3 matrix, with a simplification: its tiny perturbation is taken to its limit. The couplings are chosen so that ∏(1 − u<sub>j</sub>z) = 1 + O(z³). The construction repeats the step for ever, each time with the whole of the last one as its block. This picture shows an idea in the proof and checks nothing about the theorem.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
