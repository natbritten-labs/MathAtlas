'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { cobweb, fateOf, orbit } from '@/lib/functions/compose';
import { show } from '@/lib/functions/format';
import { INK } from '../shared/palette';
import { Curve, Handle, Plot, Polyline } from '../shared/Plot';
import { FormulaField, Key, Stage, useFormula } from '../shared/ui';

const PRESETS: { src: string; x: number }[] = [
  { src: 'cos(x)', x: 0.2 },
  { src: 'x/2 + 1', x: 5 },
  { src: '(x + 2/x)/2', x: 4 },
  { src: '3.2x(1 - x)', x: 0.1 },
  { src: '3.9x(1 - x)', x: 0.1 },
  { src: 'x^2', x: 1.1 },
];

/** Feed a function its own output, over and over. */
export function OverAndOver() {
  const formula = useFormula(PRESETS[0].src);
  const [x0, setX0] = useState(PRESETS[0].x);
  const [steps, setSteps] = useState(12);
  const xs = useMemo(() => orbit(formula.f, x0, steps), [formula.f, x0, steps]);
  const fate = useMemo(() => fateOf(formula.f, x0), [formula.f, x0]);
  const view = useMemo(() => {
    const seen = orbit(formula.f, x0, 60).filter((v) => Math.abs(v) <= 20);
    const [lo, hi] = [Math.min(0, ...seen), Math.max(1, ...seen)];
    const pad = (hi - lo) * 0.12;
    return [lo - pad, hi + pad] as const;
  }, [formula.f, x0]);
  const list = xs.slice(0, 9).map((v) => show(v, 4));
  return (
    <DemoFrame>
      <Stage>
        <Plot x={view} y={view} height={(w) => Math.min(400, Math.max(280, w * 0.78))} label={`Repeating ${formula.text} from ${show(x0)}`}>
          {(s) => (
            <>
              <Curve f={(t) => t} s={s} colour={INK.ghost} dash="5 5" width={1.4} />
              <Curve f={formula.f} s={s} width={2.6} />
              <Polyline points={cobweb(xs)} s={s} colour={INK.output} width={1.4} opacity={0.9} />
              <Handle s={s} x={x0} y={0} lock="x" step={0.05} xRange={[-10, 10]} onMove={(v) => setX0(v)} label="Starting value" />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.f, label: `f(x) = ${formula.text}` },
            { colour: INK.ghost, label: 'y = x', dashed: true },
            { colour: INK.output, label: 'the path of the values' },
          ]}
        />
        <p className="mt-2 overflow-x-auto whitespace-nowrap px-1 font-mono text-xs" style={{ color: INK.output }}>
          {list.join(' → ')}
          {xs.length > 9 ? ' → …' : ''}
        </p>
      </Stage>
      <DemoControls>
        <FormulaField formula={formula} label="The function to repeat" />
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.src}
              className="h-7 px-2 font-mono text-xs"
              onClick={() => {
                formula.setSrc(p.src);
                setX0(p.x);
              }}
            >
              {p.src}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Starting value" value={x0} min={-10} max={10} step={0.05} displayValue={show(x0)} onValueChange={setX0} tone="amber" />
          <LabeledSlider label="Times applied" value={steps} min={1} max={60} displayValue={steps} onValueChange={setSteps} />
        </div>
        <DemoCallout>
          {fate.kind === 'settles'
            ? `The values settle at ${show(fate.at, 6)}. That is where the curve meets the line y = x: an input the function hands straight back.`
            : fate.kind === 'cycles'
              ? `The values end up going round ${fate.points.length} numbers for ever: ${fate.points.map((v) => show(v, 4)).join(', ')}.`
              : fate.kind === 'escapes'
                ? 'The values run away and never come back.'
                : fate.kind === 'drifts'
                  ? `After five thousand steps the values are still creeping steadily, and have reached ${show(fate.at, 4)}. They may settle very slowly or never stop: a table of numbers cannot say which.`
                : fate.kind === 'stuck'
                  ? `After ${fate.steps === 0 ? 'no steps at all' : `${fate.steps} ${fate.steps === 1 ? 'step' : 'steps'}`} the next value is undefined, so the chain stops.`
                  : 'After five thousand steps the values have neither settled nor started to repeat. Nudge the starting value and the path soon changes completely.'}
        </DemoCallout>
        <DemoNote>Up or down to the curve applies the function; across to the dashed line makes the output the next input. Dragging the yellow dot changes the start.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
