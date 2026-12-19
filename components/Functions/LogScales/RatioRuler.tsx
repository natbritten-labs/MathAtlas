'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, show } from '@/lib/functions/format';
import { combineDecibels, differenceFor, hydrogenIons, LOG_SCALES, ratioBetween, type LogScale } from '@/lib/functions/scales';
import { INK } from '../shared/palette';
import { Handle, Label, Plot } from '../shared/Plot';
import { Stage } from '../shared/ui';

const A1 = 55;
const START: Record<LogScale['id'], [number, number]> = { decibel: [60, 100], ph: [7, 2], magnitude: [6, 8], octave: [2.25, 3] };
const text = (scale: LogScale, v: number) => (scale.id === 'octave' ? `${show(A1 * 2 ** v, 4)} Hz` : scale.id === 'ph' ? `pH ${fixed(v, 1)}` : scale.id === 'decibel' ? `${v} dB` : fixed(v, 1));

function extra(scale: LogScale, a: number, b: number): string {
  switch (scale.id) {
    case 'decibel':
      return `Two sounds of ${b} dB together make ${fixed(combineDecibels([b, b]), 0)} dB, not ${2 * b}: double the intensity is only 3 dB more.`;
    case 'ph':
      return `At pH ${fixed(b, 1)} there are ${show(hydrogenIons(b), 2)} moles of hydrogen ions in a litre. Larger pH means fewer.`;
    case 'magnitude':
      return `The shaking drawn by a seismograph goes up about ${show(10 ** Math.abs(b - a), 3)} times, and the energy by even more. One whole step of magnitude is about ${show(scale.perUnit, 2)} times the energy.`;
    case 'octave':
      return `The gap is ${show(Math.abs(b - a) * 12, 3)} semitones of the piano. Each semitone multiplies the frequency by the twelfth root of 2, ${show(2 ** (1 / 12), 5)}.`;
  }
}

/** Two marks on an everyday logarithmic scale, and the ratio that the distance between them stands for. */
export function RatioRuler() {
  const [id, setId] = useState<LogScale['id']>('decibel');
  const [pairs, setPairs] = useState(START);
  const scale = LOG_SCALES.find((s) => s.id === id) ?? LOG_SCALES[0];
  const [a, b] = pairs[id];
  const put = (i: 0 | 1, v: number) => setPairs({ ...pairs, [id]: i === 0 ? [v, b] : [a, v] });
  const ratio = ratioBetween(scale, a, b);
  const pad = (scale.max - scale.min) * 0.03;
  const more = ratio >= 1;
  return (
    <DemoFrame>
      <Stage>
        <Plot key={id} x={[scale.min - pad, scale.max + pad]} y={[0, 1]} height={220} left={12} yTicks={[]} xLabel={scale.unit} label={`${scale.name} with two marks`}>
          {(s) => {
            const y0 = s.box.bottom;
            const arc = s.y(0.28);
            return (
              <>
                {scale.landmarks.map((l, i) => {
                  const y = s.box.top + 14 + (i % 5) * 18;
                  const right = s.x(l.at) > (s.box.left + s.box.right) / 2;
                  return (
                    <g key={l.label}>
                      <line x1={s.x(l.at)} x2={s.x(l.at)} y1={y + 3} y2={y0} stroke={INK.ghost} strokeWidth={1} opacity={0.5} />
                      <Label x={s.x(l.at) + (right ? -5 : 5)} y={y} anchor={right ? 'end' : 'start'} size={12}>
                        {l.label}
                      </Label>
                    </g>
                  );
                })}
                <line x1={s.x(a)} x2={s.x(b)} y1={arc} y2={arc} stroke={INK.output} strokeWidth={3} />
                <line x1={s.x(a)} x2={s.x(a)} y1={arc} y2={y0} stroke={INK.input} />
                <line x1={s.x(b)} x2={s.x(b)} y1={arc} y2={y0} stroke={INK.f} />
                <Label x={Math.max(s.box.left + 40, Math.min(s.box.right - 40, (s.x(a) + s.x(b)) / 2))} y={arc - 8} anchor="middle" colour={INK.output} size={14}>
                  {more ? '×' : '÷'}
                  {show(more ? ratio : 1 / ratio, 3)}
                </Label>
                <Handle s={s} x={a} y={0} lock="x" step={scale.step} xRange={[scale.min, scale.max]} onMove={(v) => put(0, v)} label="First mark" />
                <Handle s={s} x={b} y={0} lock="x" step={scale.step} xRange={[scale.min, scale.max]} colour={INK.f} onMove={(v) => put(1, v)} label="Second mark" />
              </>
            );
          }}
        </Plot>
      </Stage>
      <DemoControls>
        <OptionGroup aria-label="Scale" options={LOG_SCALES.map((s) => ({ value: s.id, label: s.name }))} value={id} onValueChange={setId} />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="From" value={a} min={scale.min} max={scale.max} step={scale.step} displayValue={text(scale, a)} onValueChange={(v) => put(0, v)} tone="amber" />
          <LabeledSlider label="To" value={b} min={scale.min} max={scale.max} step={scale.step} displayValue={text(scale, b)} onValueChange={(v) => put(1, v)} />
        </div>
        <DemoCallout>
          {Math.abs(a - b) < 1e-9
            ? 'The two marks are together, so the quantities are equal.'
            : `From ${text(scale, a)} to ${text(scale, b)} the ${scale.quantity} is ${more ? 'multiplied' : 'divided'} by ${show(more ? ratio : 1 / ratio, 3)}.`}{' '}
          {extra(scale, a, b)}
        </DemoCallout>
        <DemoNote>Wherever you put the marks, a tenfold change is always the same distance: {show(Math.abs(differenceFor(scale, 10)), 3)} on this scale. Named examples are typical values.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
