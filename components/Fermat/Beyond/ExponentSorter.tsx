'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { shapeOf, solveGeneral } from '@/lib/fermat/beyond';
import { num } from '@/lib/fermat/text';
import { Board, Key, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const LIMIT = 1e8;
const CAP = 200;
const PRESETS: [number, number, number][] = [[2, 2, 2], [2, 3, 5], [3, 3, 2], [3, 6, 2], [3, 3, 3], [3, 7, 2], [5, 2, 4], [2, 3, 9], [4, 5, 3]];
const NAMES = { spherical: 'above 1', flat: 'exactly 1', hyperbolic: 'below 1' } as const;

/** Three exponents, one number: 1/p + 1/q + 1/r against 1 decides how many coprime solutions to expect. */
export function ExponentSorter() {
  const [e, setE] = useState<[number, number, number]>([3, 7, 2]);
  const [p, q, r] = e;
  const { shape, num: top, den } = useMemo(() => shapeOf(p, q, r), [p, q, r]);
  const found = useMemo(() => solveGeneral(p, q, r, LIMIT, CAP), [p, q, r]);
  const full = found.length >= CAP;
  const parts = [[p, INK.x], [q, INK.y], [r, INK.z]] as const;
  const eq = (a: string | number, b: string | number, c: string | number) => `${a}${superscript(p)} + ${b}${superscript(q)} = ${c}${superscript(r)}`;

  return (
    <DemoFrame>
      <Board>
        <p className="text-center font-serif text-xl">{eq('x', 'y', 'z')}</p>
        <div className="relative" role="img" aria-label={`1/${p} + 1/${q} + 1/${r} = ${top}/${den}, ${NAMES[shape]}.`}>
          <div className="flex h-8 overflow-hidden rounded" style={{ background: INK.grid }}>
            {parts.map(([v, colour], i) => (
              <div key={i} className="flex items-center justify-center overflow-hidden text-xs font-medium text-black" style={{ width: `${100 / v / 1.5}%`, background: colour }}>
                {v < 8 ? `1/${v}` : ''}
              </div>
            ))}
          </div>
          <div className="absolute -bottom-1 -top-1 w-0.5" style={{ left: `${100 / 1.5}%`, background: INK.picked }} />
        </div>
        <Key items={[[INK.x, '1/p'], [INK.y, '1/q'], [INK.z, '1/r'], [INK.picked, 'the mark at 1']]} />
        <ul className="h-40 overflow-y-auto rounded border p-2 font-mono text-xs" style={{ borderColor: INK.faint }} tabIndex={0} aria-label="Coprime solutions found">
          {found.length === 0 && <li style={{ color: INK.fails }}>none with zʳ up to 10⁸</li>}
          {found.slice(0, 60).map((s) => (
            <li key={`${s.x},${s.y},${s.z}`}>
              {eq(num(s.x), num(s.y), num(s.z))} <span style={{ color: INK.dim }}>= {num(s.value)}</span>
            </li>
          ))}
          {found.length > 60 && <li style={{ color: INK.dim }}>and more</li>}
        </ul>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((t) => (
            <ActionButton key={t.join()} onClick={() => setE(t)}>
              {t.join(', ')}
            </ActionButton>
          ))}
        </div>
        {(['p', 'q', 'r'] as const).map((name, i) => (
          <LabeledSlider key={name} label={`Exponent ${name}`} value={e[i]} min={2} max={10} onValueChange={(v) => setE((s) => s.map((x, j) => (j === i ? v : x)) as [number, number, number])} />
        ))}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={top === den ? '1' : `${top}/${den}`} label={`1/p + 1/q + 1/r, ${NAMES[shape]}`} tone="amber" />
          <DemoStat value={full ? `${CAP}+` : found.length} label="coprime solutions with zʳ up to 10⁸" />
        </div>
        <DemoCallout tone={shape === 'spherical' ? 'emerald' : shape === 'flat' ? 'amber' : 'purple'}>
          {shape === 'spherical'
            ? 'Above 1. Solutions come in endless families given by formulas, as Pythagorean triples do. Even when the list here is short, there are infinitely many in the integers.'
            : shape === 'flat'
              ? `Exactly 1. These are the exponents 3, 3, 3 and 2, 4, 4 and 2, 3, 6, and each case is an elliptic curve. ${found.length ? 'The one solution is 1 + 8 = 9.' : 'There are no solutions in positive numbers.'}`
              : `Below 1. Darmon and Granville proved in 1995 that each such equation has only finitely many coprime solutions. ${found.length ? `The search finds ${found.length}.` : 'The search finds none, which does not rule out larger ones.'}`}
        </DemoCallout>
        <DemoNote>Coprime means that x, y and z share no common factor. Without that condition almost any choice of exponents has many solutions. The Pythagorean case and the like can run past the end of the list.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
