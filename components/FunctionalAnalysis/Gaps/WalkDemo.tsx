'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { STEP_SHAPES, walk, type StepShape } from '@/lib/functional-analysis/spaces';
import { between, Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, line, pointsOf, SMALL, Stage } from '../shared/kit';

const MOST = 9;
export function WalkDemo() {
  const [kind, setKind] = useState<StepShape>('teeth');
  const [ratio, setRatio] = useState(0.6);
  const [signs, setSigns] = useState<number[]>([1, 1]);
  const { at, left } = useMemo(() => walk(kind, ratio, signs, 1024), [kind, ratio, signs]);
  const reach = ratio < 1 ? Math.min(12, 1 / (1 - ratio)) : 12;
  const step = (s: number) => setSigns((l) => (l.length < MOST ? [...l, s] : l));
  const bound = ratio < 1;
  const y: [number, number] = [-reach * 0.75 - 0.5, reach + 0.3];
  return (
    <DemoFrame>
      <Stage
        label={`The function after ${signs.length} steps, inside the tube that holds everything still to come`}
        height={(w) => clamp(w * 0.5, 230, 360)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, 1], y, xTicks: [0, 0.5, 1], yTicks: [-6, -4, -2, 0, 2, 4, 6, 8, 10].filter((v) => v > y[0] && v < y[1]), left: 34, bottom: 30 });
          if (bound) {
            const tube = Math.min(left, 30);
            between(ctx, c, at.map((v) => v + tube), at.map((v) => v - tube), INK.outSoft);
            c.curve(pointsOf(at.map((v) => v + tube)), INK.out, 1);
            c.curve(pointsOf(at.map((v) => v - tube)), INK.out, 1);
          }
          c.curve(pointsOf(at), INK.one, 2.4);
        }}
      />
      <Stage
        label="The lengths of the steps, end to end"
        height={() => 62}
        draw={(ctx, w) => {
          const total = bound ? 1 / (1 - ratio) : MOST;
          const [l, r] = [14, w - 14];
          let x = l;
          signs.forEach((s, k) => {
            const wide = (ratio ** k / total) * (r - l);
            ctx.fillStyle = s > 0 ? INK.one : INK.two;
            ctx.fillRect(x, 26, Math.max(1, wide - 1.5), 14);
            x += wide;
          });
          if (bound) {
            ctx.fillStyle = INK.outSoft;
            ctx.fillRect(x, 26, r - x, 14);
            line(ctx, r, 20, r, 46, INK.out, 2);
          }
          label(ctx, bound ? `lengths so far, and all that can ever follow: ${fmt(left, 2)}` : 'lengths so far, with no end in sight', l, 12, INK.dim, 'left', SMALL);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>where you are</Key>
          <Key colour={INK.out}>where you can still end up</Key>
        </Legend>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => step(1)} disabled={signs.length >= MOST}>Next step up</ActionButton>
          <ActionButton onClick={() => step(-1)} disabled={signs.length >= MOST}>Next step down</ActionButton>
          <ActionButton onClick={() => setSigns((l) => l.slice(0, -1))} disabled={signs.length < 2}>Step back</ActionButton>
          <ActionButton onClick={() => setSigns(Array.from({ length: MOST }, () => 1))}>All up</ActionButton>
        </div>
        <OptionGroup aria-label="Shape of the steps" value={kind} onValueChange={setKind} options={(Object.keys(STEP_SHAPES) as StepShape[]).map((k) => ({ value: k, label: STEP_SHAPES[k].name }))} />
        <LabeledSlider label="Each step is this many times the last" value={ratio} min={0.3} max={1} step={0.05} onValueChange={setRatio} displayValue={fmt(ratio, 2)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={signs.length} label={`steps taken, of ${MOST} here`} />
          <DemoStat value={bound ? fmt(left, 3) : 'no bound'} label="farthest any future step can take you" alarming={!bound} />
        </div>
        <Callout tone={bound ? undefined : 'orange'}>
          {bound
            ? <>However the next steps go, up or down, their lengths add up to at most {fmt(left, 2)}, so the walk stays in the tube. The tube narrows to nothing, and what it closes on is a function with no breaks. {kind === 'teeth' && ratio >= 0.5 ? 'With teeth and a factor of at least ½, that function has no slope at any point.' : ''}</>
            : <>Steps of full size for ever: the lengths add up beyond any bound, and nothing makes the walk settle.</>}
        </Callout>
        <DemoNote>Length here is the largest height. The tube comes from adding up the lengths alone. Continuous functions measured this way have no holes, so every such walk has somewhere to arrive. In a space with holes, some walk of finite total length arrives nowhere, and that is a test for completeness.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
