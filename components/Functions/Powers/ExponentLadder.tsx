'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { show } from '@/lib/functions/format';
import { ladder } from '@/lib/functions/powers';
import { INK } from '../shared/palette';
import { Label, Plot } from '../shared/Plot';
import { Stage } from '../shared/ui';

const [FROM, TO] = [-2, 3];

/** Whole powers are repeated multiplication. Filling the gaps evenly says what the others must be. */
export function ExponentLadder() {
  const [base, setBase] = useState(4);
  const [q, setQ] = useState(1);
  const [at, setAt] = useState(1);
  const step = ladder(base, q)[1];
  const bars = Array.from({ length: (TO - FROM) * q + 1 }, (_, i) => {
    const num = FROM * q + i;
    return { num, e: num / q, v: base ** (num / q) };
  });
  const chosen = bars[Math.min(bars.length - 1, Math.max(0, Math.round((at - FROM) * q)))];
  const name = (num: number) => (num % q === 0 ? show(num / q) : `${show(num)}/${q}`);
  const before = bars[bars.indexOf(chosen) - 1];
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[FROM - 0.35, TO + 0.35]} y={[0, base ** TO * 1.12]} left={48} xTicks={[-2, -1, 0, 1, 2, 3]} xLabel="exponent" label={`Powers of ${base} from ${base} to the minus 2 up to ${base} cubed`}>
          {(s) => {
            const w = Math.min(34, ((s.x(1) - s.x(0)) / q) * 0.72);
            return (
              <>
                {bars.map((b) => {
                  const whole = b.num % q === 0;
                  const on = b === chosen;
                  const top = Math.min(s.y(b.v), s.y(0) - 1.5);
                  return (
                    <rect key={b.num} x={s.x(b.e) - w / 2} width={w} y={top} height={s.y(0) - top} rx={1.5} fill={on ? INK.input : whole ? INK.f : INK.g} opacity={on ? 1 : 0.75} onClick={() => setAt(b.e)} style={{ cursor: 'pointer' }} />
                  );
                })}
                <Label x={Math.max(s.box.left + 30, Math.min(s.box.right - 30, s.x(chosen.e)))} y={Math.min(s.y(chosen.v), s.y(0) - 2) - 8} anchor="middle" colour={INK.input} size={13}>
                  {show(chosen.v)}
                </Label>
              </>
            );
          }}
        </Plot>
      </Stage>
      <DemoControls>
        <OptionGroup
          aria-label="Steps between whole powers"
          options={[
            { value: 1, label: 'Whole powers only' },
            { value: 2, label: 'Halves' },
            { value: 3, label: 'Thirds' },
            { value: 4, label: 'Quarters' },
          ]}
          value={q}
          onValueChange={(v) => {
            setQ(v);
            setAt(Math.round(at * v) / v);
          }}
        />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Base" value={base} min={2} max={10} displayValue={base} onValueChange={setBase} />
          <LabeledSlider label="Exponent" value={chosen.num} min={FROM * q} max={TO * q} displayValue={name(chosen.num)} onValueChange={(v) => setAt(v / q)} />
        </div>
        <DemoCallout>
          {before ? `${show(before.v, 5)} × ${show(step, 5)} = ${show(chosen.v, 5)}, which is ${base} to the power ${name(chosen.num)}. ` : `${base} to the power −2 is ${show(chosen.v, 5)}, or 1/${base * base}. `}
          {q === 1
            ? `One step right multiplies by ${base}; one step left divides by ${base}. Going left from ${base} gives 1, then 1/${base}, so that is what the powers 0 and −1 have to be.`
            : `${q} equal steps must multiply by ${base} altogether, so each one multiplies by the number whose ${q === 2 ? 'square' : q === 3 ? 'cube' : 'fourth power'} is ${base}: the ${['', '', 'square', 'cube', 'fourth'][q]} root, ${show(step, 5)}.`}
        </DemoCallout>
        <DemoNote>Orange bars are whole powers and cyan ones fill the gaps. Select a bar or use the slider.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
