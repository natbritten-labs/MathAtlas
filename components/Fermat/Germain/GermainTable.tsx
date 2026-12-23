'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { germainTable } from '@/lib/fermat/germain';
import { num } from '@/lib/fermat/text';
import { Board, Key } from '../shared/Kit';
import { INK, SERIES } from '../shared/palette';

const LIMITS = [100, 200, 600] as const;
const SHADE = [SERIES[0], SERIES[7], SERIES[4], SERIES[2], SERIES[8]];
const band = (k: number) => (k === 1 ? 0 : k === 2 ? 1 : k <= 5 ? 2 : k <= 10 ? 3 : 4);

/** The first auxiliary prime for every odd prime up to a limit: Germain's table, continued. */
export function GermainTable() {
  const [limit, setLimit] = useState<(typeof LIMITS)[number]>(100);
  const [pick, setPick] = useState(37);
  const rows = useMemo(() => germainTable(limit), [limit]);
  const row = rows.find((r) => r.p === pick) ?? rows[0];
  const missing = rows.filter((r) => !r.aux).length;
  const ones = rows.filter((r) => r.aux?.k === 1).length;
  const hardest = rows.reduce((a, b) => ((b.aux?.k ?? 0) > (a.aux?.k ?? 0) ? b : a));

  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(46px, 1fr))' }}>
          {rows.map((r) => (
            <button
              key={r.p}
              type="button"
              aria-pressed={r.p === row.p}
              aria-label={`Prime ${r.p}`}
              onClick={() => setPick(r.p)}
              className="rounded px-1 py-1 text-left font-mono leading-tight"
              style={{ background: r.aux ? SHADE[band(r.aux.k)] : INK.fails, color: INK.background, outline: r.p === row.p ? `2px solid ${INK.picked}` : undefined, outlineOffset: 1 }}
            >
              <span className="block text-sm font-bold">{r.p}</span>
              <span className="block text-[11px]">{r.aux ? r.aux.q : '?'}</span>
            </button>
          ))}
        </div>
        <Key items={[[SHADE[0], 'k = 1: 2p + 1 works'], [SHADE[1], 'k = 2'], [SHADE[2], 'k up to 5'], [SHADE[3], 'k up to 10'], [SHADE[4], 'k above 10']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Odd primes up to" options={LIMITS.map((v) => ({ value: v, label: `primes to ${v}` }))} value={limit} onValueChange={setLimit} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={rows.length} label="odd primes" />
          <DemoStat value={ones} label="settled by 2p + 1 alone" />
          <DemoStat value={missing} label="with no auxiliary prime found" alarming={missing > 0} />
        </div>
        <DemoCallout>
          {row.aux
            ? `For p = ${row.p} the first auxiliary prime that works is q = 2 × ${row.aux.k} × ${row.p} + 1 = ${num(row.aux.q)}, where the only non-zero powers are ${row.aux.powers.length <= 12 ? row.aux.powers.join(', ') : `${row.aux.powers.slice(0, 6).join(', ')} and ${row.aux.powers.length - 6} more`}. `
            : ''}
          {limit === 100
            ? 'Primes below 100 are the range of the table that Legendre’s memoir of 1823 credits to her.'
            : limit === 200
              ? 'Legendre himself pushed on to 197.'
              : `Up to ${limit}, ${hardest.p} is the most stubborn: it needs k = ${hardest.aux?.k}.`}{' '}
          So case I is settled for every prime shown. Whether every prime has such a partner is still not known.
        </DemoCallout>
        <DemoNote>Each tile shows p with its first working q beneath. Primes p for which 2p + 1 is also prime are now called Sophie Germain primes, and nobody knows whether there are infinitely many.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
