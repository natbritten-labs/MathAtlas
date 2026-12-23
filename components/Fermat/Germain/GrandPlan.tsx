'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { planPrimes } from '@/lib/fermat/germain';
import { num, shortBig } from '@/lib/fermat/text';
import { Board, Ink, Key, PixelSvg, WRAP_STAT } from '../shared/Kit';
import { INK } from '../shared/palette';

const EXPONENTS = [3, 5, 7, 11, 13, 17] as const;

/** Germain's larger plan: primes q that would have to divide xyz. Infinitely many would prove the theorem; there never are. */
export function GrandPlan() {
  const [p, setP] = useState<(typeof EXPONENTS)[number]>(5);
  const [limit, setLimit] = useState(1000);
  const all = useMemo(() => planPrimes(p, 6000), [p]);
  const seen = all.filter((r) => r.q <= limit);
  const good = seen.filter((r) => r.works);
  const product = good.reduce((m, r) => m * BigInt(r.q), BigInt(1));
  const last = good[good.length - 1]?.q;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={(w) => Math.ceil(all.length / Math.floor((w - 4) / 11)) * 11 + 6} label={`Primes q of the form 2k·${p} + 1 up to 6000, marked by whether they must divide a solution.`}>
          {(w) => {
            const cols = Math.floor((w - 4) / 11);
            return all.map((r, i) => (
              <rect key={r.q} x={2 + (i % cols) * 11} y={2 + Math.floor(i / cols) * 11} width={9} height={9} rx={2} fill={r.works ? INK.z : INK.fails} opacity={r.q <= limit ? (r.works ? 1 : 0.55) : 0.12}>
                <title>{r.q}</title>
              </rect>
            ));
          }}
        </PixelSvg>
        <Key items={[[INK.z, 'must divide x, y or z'], [INK.fails, 'has neighbouring powers: says nothing']]} />
        <p className="font-mono text-xs [overflow-wrap:anywhere]">
          must divide xyz: <Ink c={INK.z}>{good.map((r) => r.q).join(', ') || 'none yet'}</Ink>
        </p>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Exponent p" options={EXPONENTS.map((v) => ({ value: v, label: `p = ${v}` }))} value={p} onValueChange={setP} />
        <LabeledSlider label="Look at primes q up to" value={limit} min={50} max={6000} step={50} displayValue={num(limit)} onValueChange={setLimit} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${good.length} of ${seen.length}`} label="primes q that must divide a solution" />
          <DemoStat className={WRAP_STAT} value={good.length ? shortBig(product, 20) : '—'} label="so xyz is a multiple of" tone="amber" />
        </div>
        <DemoCallout tone={limit > 3 * (last ?? limit) ? 'rose' : 'emerald'}>
          {p === 3
            ? 'For cubes, only 7 and 13 ever work. Germain found this herself, and wrote that the plan fails for the exponent 3.'
            : `If infinitely many primes had to divide xyz, there could be no solution, because no positive number has infinitely many prime factors. That was Germain’s plan. ${
                last && limit > 3 * last ? `But the green squares have dried up: none between ${num(last)} and ${num(limit)}.` : 'Look further along the list and see whether green squares keep coming.'
              }`}
        </DemoCallout>
        <DemoNote>The list always stops, whatever the exponent. Guglielmo Libri claimed this in 1829 and worked out exponents 3 and 4. Leonard Dickson gave explicit bounds in 1909, and Schur’s theorem of 1916 makes it easy. The demo looks only as far as 6,000.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
