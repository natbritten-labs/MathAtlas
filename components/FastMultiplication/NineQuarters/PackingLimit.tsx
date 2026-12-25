'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { packingExponent } from '@/lib/fast-multiplication/packing';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const LINES = [
  { value: Math.log2(7), label: 'Strassen, 2.807', colour: INK.add },
  { value: 2.371339, label: 'laser method record, 2.371339', colour: INK.a },
  { value: 2.25, label: '9/4', colour: INK.c },
] as const;

/** The bound the packing proves with c products, falling towards 9/4 as c grows. */
export function PackingLimit() {
  const [power, setPower] = useState(20);
  const c = Math.round(10 ** (power / 10));
  const bound = packingExponent(Math.max(3, c));
  return (
    <DemoFrame>
      <Board>
        <Caption>
          The bound on ω the packing gives with c products, for c from 3 to a million. It beats Strassen from the start and the laser method’s record from c = 10, then creeps towards 9/4 without ever reaching it.
        </Caption>
        <PixelSvg height={230} label={`With ${c} products the packing gives omega at most ${bound.toFixed(4)}`}>
          {(w, h) => {
            const b = { left: 44, right: w - 12, top: 26, bottom: h - 34 };
            const x = linear(Math.log10(3), 6, b.left, b.right);
            const y = linear(2.2, 3, b.bottom, b.top);
            const pts = Array.from({ length: 121 }, (_, i) => Math.log10(3) + ((6 - Math.log10(3)) * i) / 120).map((l) => [x(l), y(packingExponent(10 ** l))] as const);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[1, 2, 3, 4, 5, 6]} yTicks={[2.25, 2.5, 2.75, 3]} formatX={(v) => `10${superscript(v)}`} formatY={(v) => v.toFixed(2)} xLabel="c, the number of products" yLabel="bound on ω" />
                {LINES.map((l) => <line key={l.label} x1={b.left} x2={b.right} y1={y(l.value)} y2={y(l.value)} stroke={l.colour} strokeDasharray="5 3" />)}
                <path d={pathThrough(pts)} fill="none" stroke={INK.product} strokeWidth={2.5} />
                <circle cx={x(Math.log10(Math.max(3, c)))} cy={y(bound)} r={6} fill={INK.picked} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.product, 'the packing’s bound'], ...LINES.map((l) => [l.colour, l.label] as const)]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="c" value={power} min={5} max={60} onValueChange={setPower} displayValue={c.toLocaleString('en-US')} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={bound.toFixed(5)} label={`bound with c = ${c.toLocaleString('en-US')}`} tone="violet" />
          <DemoStat value={(bound - 2.25).toFixed(5)} label="above 9/4" />
        </div>
        <DemoCallout>
          {bound < 2.371339
            ? `With ${c.toLocaleString('en-US')} products the packing beats the laser method’s best, which took decades of refinement.`
            : bound < Math.log2(7)
              ? `ω ≤ ${bound.toFixed(4)}: better than Strassen, not yet better than the laser method.`
              : `ω ≤ ${bound.toFixed(4)}: with so few products the packing is no better than Strassen.`}
          {' '}Every c gives a bound above 9/4, and they come as close to it as you like, which is exactly what ω ≤ 9/4 means.
        </DemoCallout>
        <DemoNote>
          The bound is 3/2 · log(1 + 3/(c − 1)) / log(1 + 2/c), as stated in Pass’s note. For large c both logarithms behave like their arguments, 3/c and 2/c, and the ratio tends to 3/2 · 3/2 = 9/4.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
