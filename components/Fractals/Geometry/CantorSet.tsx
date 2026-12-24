'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { cantorPieces, inCantorSet } from '@/lib/fractals/curves';
import { CanvasBox, DemoCallout, INK, count, disc, label, line, useCanvas } from '../shared/kit';

const FRACTIONS: readonly [number, number][] = [[1, 4], [1, 3], [1, 2], [3, 10], [7, 9], [4, 13]];

/** The middle third taken away from every piece, over and over, with the fate of a chosen fraction. */
export function CantorSet() {
  const [rounds, setRounds] = useState(5);
  const [p, setP] = useState(1);
  const [q, setQ] = useState(4);
  const top = Math.min(p, q);
  const fate = useMemo(() => inCantorSet(top, q), [top, q]);
  /** The round that removes the point: the place of its first digit 1. */
  const cut = fate.inside ? null : fate.digits.indexOf(1) + 1;
  const left = (2 / 3) ** rounds;

  const ref = useCanvas((ctx, w, h) => {
    const pad = 14;
    const wide = w - 2 * pad;
    const step = Math.min(46, (h - 46) / (rounds + 0.6));
    for (let k = 0; k <= rounds; k++) {
      const y = 12 + k * step;
      ctx.fillStyle = k === rounds ? INK.shape : 'rgba(45, 212, 191, 0.4)';
      for (const { from, to } of cantorPieces(k)) ctx.fillRect(pad + from * wide, y, Math.max(0.6, (to - from) * wide), step * 0.55);
    }
    const x = pad + (top / q) * wide;
    const end = cut !== null && cut <= rounds ? 12 + cut * step : 12 + rounds * step + step * 0.55;
    line(ctx, x, 6, x, end, INK.point, 1.5);
    disc(ctx, x, end, 4.5, cut !== null && cut <= rounds ? INK.warn : INK.point);
    label(ctx, `${top}/${q}`, x, h - 14, INK.point, 'center');
  }, [rounds, top, q, cut]);

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-64 w-full" role="img" aria-label="Rounds of the Cantor set, with a marked fraction" />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Rounds" value={rounds} min={0} max={8} onValueChange={setRounds} />
        <div className="grid grid-cols-2 gap-4">
          <LabeledSlider label="Fraction, top" value={top} min={0} max={q} onValueChange={setP} />
          <LabeledSlider label="Fraction, bottom" value={q} min={1} max={40} onValueChange={setQ} />
        </div>
        <div className="flex flex-wrap gap-2">
          {FRACTIONS.map(([a, b]) => (
            <ActionButton key={`${a}/${b}`} onClick={() => (setP(a), setQ(b))}>
              {a}/{b}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(2 ** rounds)} label="pieces" />
          <DemoStat value={left.toFixed(4)} label="total length left" />
          <DemoStat value={fate.inside ? 'stays' : `cut in round ${cut}`} label={`${top}/${q}, for ever`} tone="amber" />
        </div>
        <DemoCallout>
          {top}/{q} written in base three is 0.{digits(fate.digits, fate.repeatFrom)}.{' '}
          {fate.inside
            ? fate.repeatFrom === null || (fate.digits.length === 1 && fate.digits[0] === 2)
              ? 'It is the end of a piece, and ends are never removed.'
              : 'It can be written with only 0s and 2s, so no round ever removes it, and yet it is not the end of any piece.'
            : `The 1 in place ${cut} says that it falls in a middle third in round ${cut}, and is gone.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

/** Digits with the repeating part marked by dots of ellipsis: "02 02 02…". */
function digits(d: readonly number[], from: number | null): string {
  if (!d.length) return '0';
  if (from === null) return d.slice(0, 24).join('');
  const cycle = d.slice(from).join('');
  let out = d.slice(0, from).join('');
  while (out.length < 8) out += cycle || '0';
  return `${out.slice(0, 24)}…`;
}
