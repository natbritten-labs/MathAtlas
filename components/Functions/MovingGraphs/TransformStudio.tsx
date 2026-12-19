'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { show } from '@/lib/functions/format';
import { describeTransform, IDENTITY, movePoint, transformed, transformText, type Transform } from '@/lib/functions/transforms';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Label, Plot } from '../shared/Plot';
import { FormulaField, Key, Stage, useFormula } from '../shared/ui';

const skipZero = (v: number, old: number) => (v === 0 ? (old > 0 ? -0.25 : 0.25) : v);

/** Any graph under y = a·f(b(x − h)) + k, with one marked point followed through the move. */
export function TransformStudio() {
  const base = useFormula('x^2');
  const [t, setT] = useState<Transform>({ a: 1, b: 1, h: 2, k: -3 });
  const [u, setU] = useState(1);
  const g = useMemo(() => transformed(base.f, t), [base.f, t]);
  const v = base.f(u);
  const moved = movePoint([u, v], t);
  const words = describeTransform(t);
  const onChart = Number.isFinite(v) && Math.abs(v) < 7;
  const origin = { x: t.h, y: t.k };
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-8, 8]} y={[-7, 7]} label={`The graph of ${base.text} and its transformed copy ${transformText(t)}`}>
          {(s) => (
            <>
              <Curve f={base.f} s={s} colour={INK.ghost} width={2} dash="6 4" />
              <Curve f={g} s={s} width={2.8} />
              {onChart && (
                <>
                  <line clipPath={s.clip} x1={s.x(u)} y1={s.y(v)} x2={s.x(moved[0])} y2={s.y(moved[1])} stroke={INK.output} strokeDasharray="3 4" strokeWidth={1.4} />
                  <Dots points={[moved]} s={s} colour={INK.output} r={6} />
                </>
              )}
              <Handle s={s} x={u} y={onChart ? v : 0} lock="x" step={0.25} r={6} onMove={(x) => setU(x)} label="Point on the original graph" />
              <Handle s={s} x={origin.x} y={origin.y} step={0.5} r={6} colour={INK.g} onMove={(h, k) => setT({ ...t, h, k })} label="Where the old origin lands" />
              <Label x={s.box.right - 4} y={s.box.top + 12} anchor="end" colour={INK.f} size={13}>
                y = {transformText(t)}
              </Label>
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.ghost, label: 'the original, f(x)', dashed: true },
            { colour: INK.f, label: 'the moved graph' },
            { colour: INK.g, label: 'where the origin went', dot: true },
          ]}
        />
      </Stage>
      <DemoControls>
        <FormulaField formula={base} label="The original graph" presets={['x^2', 'sqrt(x)', '|x|', 'sin(x)', 'x^3 - x', '1/x', '2^x']} />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="a, height factor (outside)" value={t.a} min={-3} max={3} step={0.25} displayValue={show(t.a)} onValueChange={(a) => setT({ ...t, a: skipZero(a, t.a) })} />
          <LabeledSlider label="b, inside the brackets" value={t.b} min={-3} max={3} step={0.25} displayValue={show(t.b)} onValueChange={(b) => setT({ ...t, b: skipZero(b, t.b) })} />
          <LabeledSlider label="h, shift across (inside)" value={t.h} min={-8} max={8} step={0.5} displayValue={show(t.h)} onValueChange={(h) => setT({ ...t, h })} />
          <LabeledSlider label="k, shift up (outside)" value={t.k} min={-7} max={7} step={0.5} displayValue={show(t.k)} onValueChange={(k) => setT({ ...t, k })} />
        </div>
        <ActionButton onClick={() => setT(IDENTITY)}>Put it back</ActionButton>
        <DemoCallout>
          {words.length === 0 ? 'Nothing has been done to the graph yet: the copy sits exactly on the original.' : `To get the orange graph from the grey one: ${words.join(', then ')}.`}
          {!onChart && ` The yellow point is waiting on the axis at ${show(u)}, where the original ${Number.isFinite(v) ? 'is off this chart' : 'has no value'}.`}
          {onChart && words.length > 0 && ` The point (${show(u)}, ${show(v, 3)}) goes to (${show(moved[0], 3)}, ${show(moved[1], 3)}).`}
        </DemoCallout>
        <DemoNote>Drag the cyan dot to slide the whole graph, or the yellow dot to follow a different point.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
