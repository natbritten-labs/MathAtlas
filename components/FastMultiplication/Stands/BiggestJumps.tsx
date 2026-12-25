'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { RECORDS } from '@/lib/fast-multiplication/records';
import { Board, Caption, Key, PixelSvg, linear } from '../shared/Kit';
import { INK } from '../shared/palette';
import { STANDING_COLOUR } from '../shared/standing';

const JUMPS = RECORDS.map((r, i) => ({ ...r, drop: (i ? RECORDS[i - 1].omega : 3) - r.omega }));

/** How much each record lowered the bound, in order of date or of size. */
export function BiggestJumps() {
  const [sort, setSort] = useState<'date' | 'size'>('size');
  const list = sort === 'date' ? JUMPS : [...JUMPS].sort((a, b) => b.drop - a.drop);
  const top = Math.max(...JUMPS.map((j) => j.drop));
  const recent = JUMPS.filter((j) => j.at > 2026).reduce((s, j) => s + j.drop, 0);
  const laser = JUMPS.filter((j) => j.at > 1990.5 && j.at < 2026).reduce((s, j) => s + j.drop, 0);
  return (
    <DemoFrame>
      <Board>
        <Caption>How far each record lowered the bound on ω. Small drops are drawn at least a hair wide so they stay visible.</Caption>
        <PixelSvg height={JUMPS.length * 22 + 30} label="Drop in the bound for each record">
          {(w) => {
            const narrow = w < 600;
            const left = narrow ? w * 0.55 : 240;
            const x = linear(0, top, left, w - 70);
            return (
              <>
                {list.map((j, i) => (
                  <g key={j.at}>
                    <text x={left - 6} y={i * 22 + 18} fontSize={narrow ? 10 : 11} textAnchor="end" fill={INK.text}>
                      {narrow ? j.date.replace(/^\d+ (\w{3})\w* /, '$1 ') : j.date}, {narrow && j.who.length > 22 ? (/,| and /.test(j.who) ? `${j.who.split(/,| and /)[0]} et al.` : j.who.split(' ').slice(1).join(' ')) : j.who}
                    </text>
                    <rect x={left} y={i * 22 + 6} width={Math.max(2, x(j.drop) - left)} height={15} rx={2} fill={STANDING_COLOUR[j.standing]} />
                    <text x={Math.max(left + 2, x(j.drop)) + 4} y={i * 22 + 18} fontSize={10} fill={INK.dim}>{j.drop >= 0.001 ? j.drop.toFixed(3) : j.drop >= 0.0001 ? j.drop.toFixed(4) : j.drop.toExponential(1)}</text>
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[STANDING_COLOUR.refereed, 'refereed'], [STANDING_COLOUR.thesis, 'PhD thesis'], [STANDING_COLOUR.preprint, 'preprint'], [STANDING_COLOUR['lean-rechecked'], 'Lean proof, re-checked, not refereed']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Order" value={sort} onValueChange={setSort} options={[{ value: 'size', label: 'Biggest first' }, { value: 'date', label: 'By date' }]} />
        <DemoCallout>
          {`The records of 2026 lowered the bound by ${recent.toFixed(3)} in total; the thirty-five years of laser-method records before them, by ${laser.toFixed(4)}. The biggest single drops are Schönhage’s in 1981 and Strassen’s in 1969.`}
        </DemoCallout>
        <DemoNote>Each drop is measured from the record before it; Strassen’s is measured from 3, the ordinary method.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
