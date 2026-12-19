'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { show } from '@/lib/functions/format';
import { fractionPower } from '@/lib/functions/powers';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Label, Plot, Rule } from '../shared/Plot';
import { Stage } from '../shared/ui';

const ROOTS = ['', '', 'square root', 'cube root', 'fourth root', 'fifth root'];
const ORDINALS = ['', '', 'square', 'cube', 'fourth power', 'fifth power', 'sixth power'];

const exponent = (p: number, q: number) => (q === 1 ? show(p) : `${show(p)}/${q}`);

function inWords(p: number, q: number): string {
  const size = Math.abs(p);
  if (p === 0) return 'x to the power 0 is 1 for every x: multiplying by x no times at all leaves 1. The exception is x = 0, which by convention also gives 1 here.';
  const start = q === 1 ? 'x' : `the ${ROOTS[q]} of x`;
  const body = size === 1 ? (q === 1 ? 'x itself' : `the ${ROOTS[q]} of x`) : `the ${ORDINALS[size]} of ${start}`;
  return p > 0 ? `This is ${body}.` : `The minus sign means one over: this is 1 divided by ${body}.`;
}

/** The graphs of x to the p/q. */
export function PowerFamily() {
  const [p, setP] = useState(1);
  const [q, setQ] = useState(2);
  const [x, setX] = useState(2.25);
  const { f, facts } = useMemo(() => fractionPower(p, q), [p, q]);
  const y = f(x);
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-4, 4]} y={[-4, 4]} height={(w) => Math.min(380, Math.max(270, w * 0.7))} label={`The graph of x to the power ${exponent(p, q)}`}>
          {(s) => (
            <>
              <Curve f={(v) => v} s={s} colour={INK.ghost} dash="5 5" width={1.4} />
              <Curve f={f} s={s} width={2.8} />
              <Dots points={[[1, 1]]} s={s} r={4} />
              <Rule s={s} x={x} colour={INK.input} />
              {Number.isFinite(y) && <Dots points={[[x, y]]} s={s} colour={INK.output} r={6} />}
              <Handle s={s} x={x} y={0} lock="x" step={0.25} onMove={(v) => setX(v)} label="Input x" />
              <Label x={s.box.left + 6} y={s.box.top + 16} colour={INK.f} size={16}>
                x
                <tspan dy={-6} fontSize={12}>
                  {exponent(facts.p, facts.q)}
                </tspan>
              </Label>
            </>
          )}
        </Plot>
      </Stage>
      <DemoControls>
        <LabeledSlider label="Top of the exponent, p" value={p} min={-6} max={6} displayValue={show(p)} onValueChange={setP} />
        <OptionGroup
          aria-label="Bottom of the exponent"
          options={[1, 2, 3, 4, 5].map((v) => ({ value: v, label: v === 1 ? 'whole powers' : `over ${v}` }))}
          value={q}
          onValueChange={setQ}
        />
        <DemoCallout>
          {inWords(facts.p, facts.q)} At x = {show(x)} it is {Number.isFinite(y) ? show(y, 5) : 'undefined'}
          {Number.isFinite(y) ? '. ' : x === 0 ? ', since nothing can be divided by 0. ' : ', since no real number multiplied by itself is negative. '}
          {facts.symmetry === 'even'
            ? 'The left half mirrors the right.'
            : facts.symmetry === 'odd'
              ? 'Turn the graph half way round the origin and it looks the same.'
              : 'There is nothing to the left of zero, because an even root of a negative number is not real.'}
        </DemoCallout>
        <DemoNote>Every one of these graphs passes through the white dot at (1, 1). The dashed line is y = x. Fractions are reduced first, so 2/4 is treated as 1/2.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
