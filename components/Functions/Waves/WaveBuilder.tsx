'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { plus, show } from '@/lib/functions/format';
import { wave, type Wave } from '@/lib/functions/waves';
import { INK } from '../shared/palette';
import { Curve, Handle, Plot, Rule } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const START: Wave = { middle: 0, amplitude: 1, period: 4, shift: 0 };
const START_SHOWN: Wave = { middle: 1, amplitude: 2, period: 6, shift: 1 };

/** The four numbers of a sine wave, as sliders and as two points to drag. */
export function WaveBuilder() {
  const [w, setW] = useState<Wave>(START_SHOWN);
  const f = useMemo(() => wave(w), [w]);
  const plain = useMemo(() => wave(START), []);
  const crest = { x: w.shift + w.period / 4, y: w.middle + w.amplitude };
  const inside = w.shift === 0 ? 'x' : `(x${plus(-w.shift)})`;
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-6, 12]} y={[-6.5, 6.5]} label="A sine wave with its middle line, crest and trough">
          {(s) => (
            <>
              <Curve f={plain} s={s} colour={INK.ghost} dash="5 5" width={1.5} />
              <Rule s={s} y={w.middle} colour={INK.output} />
              <Curve f={f} s={s} width={2.8} />
              <line clipPath={s.clip} x1={s.x(crest.x)} x2={s.x(crest.x)} y1={s.y(w.middle)} y2={s.y(crest.y)} stroke={INK.input} strokeWidth={1.6} />
              <line clipPath={s.clip} x1={s.x(crest.x)} x2={s.x(crest.x + w.period)} y1={s.y(crest.y)} y2={s.y(crest.y)} stroke={INK.g} strokeWidth={1.6} strokeDasharray="4 3" />
              <Handle s={s} x={w.shift} y={w.middle} step={0.25} xRange={[-6, 6]} yRange={[-3, 3]} colour={INK.output} r={7} onMove={(shift, middle) => setW({ ...w, shift, middle })} label="Where the wave starts to rise" />
              <Handle
                s={s}
                x={crest.x}
                y={crest.y}
                step={0.25}
                xRange={[w.shift + 0.25, w.shift + 3]}
                yRange={[w.middle, w.middle + 3]}
                r={7}
                onMove={(x, y) => setW({ ...w, period: Math.max(1, (x - w.shift) * 4), amplitude: y - w.middle })}
                label="First crest"
              />
            </>
          )}
        </Plot>
        <p className="mt-2 overflow-x-auto whitespace-nowrap px-1 font-mono text-sm" style={{ color: INK.f }}>
          y = {show(w.middle)} + {show(w.amplitude)} sin(2π{inside} / {show(w.period)})
        </p>
        <Key
          items={[
            { colour: INK.input, label: 'amplitude' },
            { colour: INK.g, label: 'one period', dashed: true },
            { colour: INK.output, label: 'middle line', dashed: true },
            { colour: INK.ghost, label: 'a plain wave', dashed: true },
          ]}
        />
      </Stage>
      <DemoControls>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Amplitude" value={w.amplitude} min={0} max={3} step={0.25} displayValue={show(w.amplitude)} onValueChange={(amplitude) => setW({ ...w, amplitude })} tone="amber" />
          <LabeledSlider label="Period" value={w.period} min={1} max={12} step={0.5} displayValue={show(w.period)} onValueChange={(period) => setW({ ...w, period })} tone="cyan" />
          <LabeledSlider label="Middle" value={w.middle} min={-3} max={3} step={0.25} displayValue={show(w.middle)} onValueChange={(middle) => setW({ ...w, middle })} tone="emerald" />
          <LabeledSlider label="Shift" value={w.shift} min={-6} max={6} step={0.25} displayValue={show(w.shift)} onValueChange={(shift) => setW({ ...w, shift })} tone="emerald" />
        </div>
        <ActionButton onClick={() => setW({ ...w, shift: w.shift + w.period > 6 ? w.shift - w.period : w.shift + w.period })} disabled={w.shift + w.period > 6 && w.shift - w.period < -6}>
          Shift by one whole period
        </ActionButton>
        <DemoCallout>
          {w.amplitude === 0
            ? 'With amplitude 0 there is no wave left, only its middle line.'
            : `The wave swings between ${show(w.middle - w.amplitude)} and ${show(w.middle + w.amplitude)}, repeats every ${show(w.period)}, and rises through its middle at x = ${show(w.shift)}. It completes ${show(1 / w.period, 3)} ${w.period === 1 ? 'cycle' : 'of a cycle'} for each 1 along the axis, which is its frequency.`}
        </DemoCallout>
        <DemoNote>Drag the green dot to move the whole wave, or the yellow dot on the first crest to stretch it. The sine takes its angle in radians, so 2π is once round.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
