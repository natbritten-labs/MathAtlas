'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, show, superscript } from '@/lib/functions/format';
import { overtakes } from '@/lib/functions/growth';
import { INK } from '../shared/palette';
import { Curve, Dots, Plot } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

/** bˣ against xⁿ: the exponential always wins, but it may take its time. */
export function DoublingRace() {
  const [base, setBase] = useState(2);
  const [n, setN] = useState(5);
  const [zoom, setZoom] = useState(0.5);
  const [paper, setPaper] = useState<'plain' | 'log'>('plain');
  const from = overtakes(base, n);
  const reach = Math.max(3, from * 1.15) * zoom;
  const f = useMemo(() => (x: number) => base ** x, [base]);
  const g = useMemo(() => (x: number) => x ** n, [n]);
  const top = Math.max(f(reach), g(reach)) * 1.08;
  const ahead = f(reach) > g(reach);
  const log = paper === 'log';
  const x = Math.floor(reach);
  return (
    <DemoFrame>
      <Stage>
        <Plot key={paper} x={[log ? 1 : 0, Math.max(reach, 1.5)]} y={[log ? 1 : 0, Math.max(top, 2)]} logY={log} left={62} xLabel="x" label={`${base} to the x against x to the ${n}`}>
          {(s) => (
            <>
              <Curve f={g} s={s} colour={INK.g} />
              <Curve f={f} s={s} width={2.8} />
              {reach > from && from > 1 && <Dots points={[[from, f(from)]]} s={s} colour={INK.output} r={5} />}
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.f, label: `${show(base)} to the power x` },
            { colour: INK.g, label: `x${n === 1 ? '' : superscript(n)}` },
          ]}
        />
      </Stage>
      <DemoControls>
        <LabeledSlider label="See further" value={zoom} min={0.05} max={1} step={0.01} displayValue={`up to x = ${show(reach, 3)}`} onValueChange={setZoom} tone="amber" />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Each step multiplies by" value={base} min={1.1} max={3} step={0.1} displayValue={fixed(base, 1)} onValueChange={setBase} />
          <LabeledSlider label="The power of x" value={n} min={1} max={10} displayValue={n} onValueChange={setN} tone="cyan" />
        </div>
        <OptionGroup
          aria-label="Vertical axis"
          options={[
            { value: 'plain', label: 'Ordinary axis' },
            { value: 'log', label: 'Each step ×10' },
          ]}
          value={paper}
          onValueChange={setPaper}
        />
        <DemoCallout>
          At x = {x} the exponential is {show(f(x), 3)} and the power is {show(g(x), 3)}. {ahead ? 'The exponential leads at the edge of this chart.' : 'The power is still ahead at the edge of this chart. Look further.'}{' '}
          {from > 1 ? `Among whole numbers, the exponential is in front for good from x = ${show(from)}.` : 'Here the exponential is in front at every whole number.'}
        </DemoCallout>
        <DemoNote>Moving x on by one multiplies the exponential by {fixed(base, 1)} every time. It multiplies the power by less and less: going from 100 to 101, by only {show(1.01 ** n, 4)}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
