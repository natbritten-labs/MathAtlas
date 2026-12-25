'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { add, constant, degree, mul, poly, type Poly } from '@/lib/algebraic-geometry/poly';
import { qfrom } from '@/lib/algebraic-geometry/rational';
import { capital, DemoCallout, INK, Key, Legend, words } from '../shared/kit';
import { inkCurve, Plane } from '../shared/Plane';
import { pieceText, traceOrSay, useCurve } from '../shared/curves';

const STARTS = {
  two: { name: 'Two ellipses', parts: ['4x^2 + y^2 - 4', 'x^2 + 4y^2 - 4'], span: 2.6, size: 3 },
  cubic: { name: 'Ellipse and line', parts: ['x^2 + 2y^2 - 2', 'y - x/3 - 1/5'], span: 2.4, size: 0.8 },
  lines: { name: 'Four lines', parts: ['y - 1', 'y + 1', 'x - 1', 'x + 1'], span: 2.4, size: 1.2 },
  three: { name: 'Three ellipses', parts: ['5x^2 + y^2 - 5', '2x^2 + 4y^2 - 7/2*x*y - 5', '2x^2 + 4y^2 + 7/2*x*y - 5'], span: 2.9, size: 14 },
} as const;
type Start = keyof typeof STARTS;
const best = (d: number) => ((d - 1) * (d - 2)) / 2 + 1;

export function BuildACurve() {
  const [start, setStart] = useState<Start>('two');
  const [push, setPush] = useState(0.1);
  const S = STARTS[start];
  const parts = useMemo(() => S.parts.map((s) => poly(s, 'xy')), [S]);
  const product = useMemo(() => parts.reduce(mul), [parts]);
  const p: Poly = useMemo(() => add(product, constant(2, qfrom(Math.round(push * S.size * 1000) / 1000))), [product, push, S]);
  const { c, message } = useCurve(p);
  const ghosts = useMemo(() => parts.map((q) => traceOrSay(q).c), [parts]);
  const d = degree(p);
  const pieces = c ? c.closed + c.unbounded : 0;
  return (
    <DemoFrame>
      <Plane
        window={{ cx: 0, cy: 0, span: S.span }}
        label={c ? `A curve of degree ${d} with ${pieceText(c)}` : 'No curve'}
        className="aspect-square sm:aspect-[8/5]"
        deps={[c, ghosts]}
        draw={(ctx, f) => {
          if (push !== 0) for (const g of ghosts) inkCurve(ctx, f, g, 'rgba(251, 191, 36, 0.55)', { width: 1.3, glow: false, dash: [5, 5] });
          inkCurve(ctx, f, c, INK.curve, { width: 3 });
        }}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Start with"
          options={(Object.keys(STARTS) as Start[]).map((k) => ({ value: k, label: STARTS[k].name }))}
          value={start}
          onValueChange={(k) => {
            setStart(k);
            setPush(0);
          }}
        />
        <LabeledSlider label="Push the product off zero" value={push} min={-1} max={1} step={0.01} displayValue={push.toFixed(2)} onValueChange={setPush} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setPush(-0.12)}>Push a little down</ActionButton>
          <ActionButton onClick={() => setPush(0)}>No push</ActionButton>
          <ActionButton onClick={() => setPush(0.12)}>Push a little up</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={d} label="degree" />
          <DemoStat value={c ? c.closed : '—'} label="closed loops" />
          <DemoStat value={best(d)} label="most pieces a smooth curve of this degree can have" />
        </div>
        <Legend>
          <Key colour={INK.curve}>product + push = 0</Key>
          <Key colour={INK.other} dashed>the pieces you started from</Key>
        </Legend>
        <DemoCallout>
          {!c ? (
            <p>{message}</p>
          ) : push === 0 ? (
            <p>
              <strong>Multiply equations and you put shapes together.</strong> The product is zero wherever one of its factors is, so the picture is {words(S.parts.length, 'shape')} at once, with {words(c.singular.length, 'crossing')}. Now push it a little: each crossing comes apart in one of two ways.
            </p>
          ) : c.singular.length ? (
            <p>At this push the curve still has {words(c.singular.length, 'singular point')}. Move the slider a touch further.</p>
          ) : (
            <p>
              <strong>{capital(pieceText(c))}.</strong>{' '}
              {c.unbounded
                ? 'Branches that run off to infinity join up there, so the full count is taken with the points at infinity included.'
                : pieces === best(d)
                  ? `That is the most a smooth curve of degree ${d} can have, by Axel Harnack’s theorem of 1876.`
                  : `Harnack’s theorem allows up to ${best(d)} pieces in degree ${d}.${d === 6 ? ' Eleven can be reached, but not by pushing with a constant.' : ' Push the other way and compare.'}`}
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
