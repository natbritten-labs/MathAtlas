'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { GENERAL_LOWER_SOURCE, SMALL_CASES } from '@/lib/fast-multiplication/records';
import { Board, Caption, Key, PixelSvg, linear } from '../shared/Kit';
import { INK } from '../shared/palette';

/** For each small size: the ordinary count, the fewest products known, and the best proved lower bound. */
export function BoundsLadder() {
  const [picked, setPicked] = useState(1);
  const c = SMALL_CASES[picked];
  return (
    <DemoFrame>
      <Board>
        <Caption>Products needed for n × n matrices, as a share of the ordinary n<sup>3</sup>. Between the rose mark (the best refereed lower bound for every field) and the green one (the fewest known) nobody yet knows the answer.</Caption>
        <PixelSvg height={240} label="Gaps between lower bounds and best known schemes for 2 × 2 to 5 × 5">
          {(w, h) => {
            const b = { left: 20, right: w - 20, top: 20, bottom: h - 30 };
            const y = linear(0, 1, b.bottom, b.top);
            const step = (b.right - b.left) / SMALL_CASES.length;
            return SMALL_CASES.map((s, i) => {
              const x = b.left + step * (i + 0.5);
              const on = i === picked;
              return (
                <g key={s.dims} onClick={() => setPicked(i)} style={{ cursor: 'pointer' }}>
                  <line x1={x} x2={x} y1={y(0)} y2={y(1)} stroke={INK.faint} strokeWidth={8} strokeLinecap="round" />
                  <line x1={x} x2={x} y1={y(s.lower / s.schoolbook)} y2={y(s.best / s.schoolbook)} stroke={on ? INK.picked : INK.product} strokeWidth={8} />
                  <circle cx={x} cy={y(s.best / s.schoolbook)} r={7} fill={INK.c} />
                  <circle cx={x} cy={y(s.lower / s.schoolbook)} r={7} fill={INK.wrong} />
                  <text x={x + 12} y={y(s.best / s.schoolbook) + 4} fontSize={11} fill={INK.text}>{s.best}</text>
                  <text x={x + 12} y={y(s.lower / s.schoolbook) + 4} fontSize={11} fill={INK.text}>{s.lower}</text>
                  <text x={x} y={b.bottom + 20} fontSize={12} textAnchor="middle" fill={on ? INK.picked : INK.text}>{s.dims}</text>
                </g>
              );
            });
          }}
        </PixelSvg>
        <Key items={[[INK.c, 'fewest products known'], [INK.wrong, 'refereed lower bound'], [INK.product, 'the open gap']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Size" value={picked} onValueChange={setPicked} options={SMALL_CASES.map((s, i) => ({ value: i, label: s.dims }))} />
        <DemoCallout tone={c.lower === c.best ? 'emerald' : undefined}>
          {c.lower === c.best
            ? `${c.dims}: settled. ${c.best} products (${c.bestWho}) and no fewer (${c.lowerWho}).`
            : `${c.dims}: the ordinary method uses ${c.schoolbook}. The fewest known is ${c.best}, working with ${c.bestOver} (${c.bestWho}); the best proved lower bound is ${c.lower} (${c.lowerWho}). ${c.note ?? ''}`}
        </DemoCallout>
        <DemoNote>
          <a href={c.source} target="_blank" rel="noopener noreferrer" className="underline">Source for {c.dims}</a>.{' '}
          <a href={GENERAL_LOWER_SOURCE} target="_blank" rel="noopener noreferrer" className="underline">Bläser’s bound for every size</a> is 5n<sup>2</sup>/2 − 3n; better bounds for these particular sizes may exist. Lower bounds are for schemes like the
          ones in this module, over any field.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
