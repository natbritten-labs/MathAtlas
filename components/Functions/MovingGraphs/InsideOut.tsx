'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { plus, show } from '@/lib/functions/format';
import { FLAG } from '@/lib/functions/targets';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Label, Plot } from '../shared/Plot';
import { Stage } from '../shared/ui';

/** Why f(x − 3) moves right: a ruler for x beside a ruler for what f is handed. */
export function InsideOut() {
  const [mode, setMode] = useState<'shift' | 'stretch'>('shift');
  const [h, setH] = useState(3);
  const [b, setB] = useState(2);
  const [x, setX] = useState(4);
  const shift = mode === 'shift';
  const inside = (v: number) => (shift ? v - h : b * v);
  /** The x whose inside value is u. */
  const back = (u: number) => (shift ? u + h : u / b);
  const name = shift ? `x${plus(-h)}` : `${show(b)}x`;
  const fed = inside(x);
  const marks = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-7, 7]} y={[-0.6, 2.8]} height={(w) => Math.min(230, Math.max(170, w * 0.35))} yTicks={[0, 1, 2]} label={`The shape f(x) in grey and f(${name}) in orange`}>
          {(s) => (
            <>
              <Curve f={FLAG} s={s} colour={INK.ghost} dash="6 4" width={2} />
              <Curve f={(v) => FLAG(inside(v))} s={s} width={2.8} />
              <line x1={s.x(x)} x2={s.x(x)} y1={s.y(0)} y2={s.y(FLAG(fed))} stroke={INK.input} strokeDasharray="4 4" />
              <Dots points={[[x, FLAG(fed)]]} s={s} colour={INK.output} r={6} />
              <Handle s={s} x={x} y={0} lock="x" step={0.25} onMove={(v) => setX(v)} label="Input x" />
            </>
          )}
        </Plot>
        <Plot x={[-7, 7]} y={[0, 1]} height={112} axes={false} label={`Two rulers: x above, and ${name} below`}>
          {(s) => {
            const [top, low] = [34, 78];
            return (
              <>
                <Label x={s.box.left - 34} y={top - 14} colour={INK.input}>
                  x, where you stand
                </Label>
                <Label x={s.box.left - 34} y={low + 30} colour={INK.f}>
                  {name}, what f is handed
                </Label>
                <line x1={s.x(-7)} x2={s.x(7)} y1={top} y2={top} stroke={INK.input} />
                <line x1={s.x(-7)} x2={s.x(7)} y1={low} y2={low} stroke={INK.f} />
                {marks.map((u) => {
                  const at = back(u);
                  const seen = Math.abs(at) <= 7;
                  return (
                    <g key={u} fontSize={11}>
                      <line x1={s.x(u)} x2={s.x(u)} y1={low - 4} y2={low + 4} stroke={INK.f} />
                      <text x={s.x(u)} y={low + 15} textAnchor="middle" fill={INK.f}>
                        {show(u)}
                      </text>
                      {seen && <line x1={s.x(at)} y1={top} x2={s.x(u)} y2={low} stroke={u === 0 ? INK.output : INK.grid} strokeWidth={u === 0 ? 2 : 1.2} />}
                    </g>
                  );
                })}
                {Math.abs(fed) <= 7 && <line x1={s.x(x)} y1={top} x2={s.x(fed)} y2={low} stroke={INK.input} strokeWidth={2.4} />}
                <circle cx={s.x(x)} cy={top} r={5} fill={INK.input} />
                {Math.abs(fed) <= 7 && <circle cx={s.x(fed)} cy={low} r={5} fill={INK.input} />}
              </>
            );
          }}
        </Plot>
      </Stage>
      <DemoControls>
        <OptionGroup
          aria-label="Change inside the brackets"
          options={[
            { value: 'shift', label: 'Subtract inside: f(x − h)' },
            { value: 'stretch', label: 'Multiply inside: f(bx)' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        {shift ? (
          <LabeledSlider label="h" value={h} min={-5} max={5} step={0.5} displayValue={show(h)} onValueChange={setH} />
        ) : (
          <LabeledSlider label="b" value={b} min={0.25} max={4} step={0.25} displayValue={show(b)} onValueChange={setB} />
        )}
        <DemoCallout>
          At x = {show(x)} the machine is handed {name} = {show(fed)}, so the orange graph is as high here as the grey one is at {show(fed)}: {show(FLAG(fed), 3)}.{' '}
          {shift
            ? h === 0
              ? 'With h = 0 nothing changes.'
              : `Whatever f does at 0 now happens when ${name} = 0, at x = ${show(h)}. ${h > 0 ? 'Taking away inside makes everything happen later, so the graph moves right.' : 'Adding inside makes everything happen sooner, so the graph moves left.'}`
            : b === 1
              ? 'With b = 1 nothing changes.'
              : `f is handed 2 when ${name} = 2, at x = ${show(2 / b, 3)}. ${b > 1 ? `Multiplying by ${show(b)} gets to every inside value ${show(b)} times as fast, so the graph is squashed, not stretched.` : 'The inside value crawls along, so the graph is stretched out.'}`}
        </DemoCallout>
        <DemoNote>The green line joins 0 on the lower ruler to the x that produces it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
