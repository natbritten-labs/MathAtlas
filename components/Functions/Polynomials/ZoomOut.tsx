'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { polyText, show } from '@/lib/functions/format';
import { degree, endBehaviour, evalPoly } from '@/lib/functions/polynomials';
import { INK } from '../shared/palette';
import { Curve, Plot } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const NAMES = ['1', 'x', 'x²', 'x³', 'x⁴', 'x⁵'];
const EXAMPLES = [
  { label: 'A cubic', p: [2, -8, -1, 1, 0, 0] },
  { label: 'A quartic, upside down', p: [4, 3, 9, 0, -1, 0] },
  { label: 'A quintic', p: [0, 9, 0, -9, 0, 1] },
];

/** Zoom out on a polynomial until it cannot be told from its highest power. */
export function ZoomOut() {
  const [coefs, setCoefs] = useState<number[]>(EXAMPLES[0].p);
  const [zoom, setZoom] = useState(0);
  const n = degree(coefs);
  const lead = coefs[n];
  const reach = 3 * 10 ** zoom;
  const f = useMemo(() => (x: number) => evalPoly(coefs, x), [coefs]);
  const alone = useMemo(() => (x: number) => lead * x ** n, [lead, n]);
  const tall = useMemo(() => {
    let top = 0;
    for (let i = 0; i <= 120; i++) {
      const x = reach * (i / 60 - 1);
      top = Math.max(top, Math.abs(evalPoly(coefs, x)), Math.abs(lead * x ** n));
    }
    return (top || 1) * 1.1;
  }, [coefs, lead, n, reach]);
  let miss = 0;
  for (let i = 0; i <= 120; i++) miss = Math.max(miss, Math.abs(f(reach * (i / 60 - 1)) - alone(reach * (i / 60 - 1))));
  const part = miss / tall;
  const ends = endBehaviour(coefs);
  const term = n === 0 ? show(lead) : polyText(coefs.map((c, k) => (k === n ? c : 0)));
  const arms =
    ends.left === 'level'
      ? 'A constant goes nowhere at either end.'
      : ends.left === ends.right
        ? `The highest power is even, so both arms go ${ends.left}.`
        : `The highest power is odd, so the arms part: ${ends.left} on the left and ${ends.right} on the right.`;
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[-reach, reach]} y={[-tall, tall]} left={62} label={`${polyText(coefs)} beside its leading term`}>
          {(s) => (
            <>
              <Curve f={alone} s={s} colour={INK.g} width={6} opacity={0.45} />
              <Curve f={f} s={s} width={2.6} />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.f, label: `y = ${polyText(coefs)}` },
            { colour: INK.g, label: `only its highest power, y = ${term}` },
          ]}
        />
      </Stage>
      <DemoControls>
        <LabeledSlider label="Zoom out" value={zoom} min={0} max={3} step={0.05} displayValue={`x from −${show(reach, 2)} to ${show(reach, 2)}`} onValueChange={setZoom} />
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <ActionButton key={e.label} onClick={() => setCoefs(e.p)}>
              {e.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
          {NAMES.map((name, k) => (
            <LabeledSlider key={name} label={k ? `Number of ${name}` : 'Constant'} value={coefs[k]} min={-9} max={9} displayValue={show(coefs[k])} onValueChange={(v) => setCoefs(coefs.map((c, j) => (j === k ? v : c)))} />
          ))}
        </div>
        <DemoCallout>
          {miss === 0
            ? 'There is nothing here but the highest power, so the two curves are the same.'
            : part < 0.004
              ? `At this scale the two curves are never more than ${show(part * 100, 2)}% of the half-height apart. The smaller powers are still there; they are just too small to see.`
              : `The two curves differ by up to ${show(part * 100, 2)}% of the half-height of the chart. Zoom out and watch that shrink.`}{' '}
          {arms}
        </DemoCallout>
        <DemoNote>The vertical scale changes as you zoom, so that the curve always fills the chart.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
