'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { factorNumber } from '@/lib/abc/factor';
import { chenKind, type ChenKind } from '@/lib/twin-primes/chen';
import { primeTable } from '@/lib/twin-primes/sieve';
import { INK } from '../shared/canvas';

/**
 * The primes in a window, each coloured by what p + 2 is: prime (a twin, purple), a product of
 * two primes (a Chen prime, emerald), or something with more factors (grey). Click one to see p + 2 factored.
 */

const SPAN = 600;
const T_MAX = 7;

function omegaOf(n: number): number {
  return factorNumber(n).reduce((a, [, e]) => a + e, 0);
}

const COLOUR: Record<ChenKind, string> = { twin: INK.twin, chen: INK.chen, other: 'rgba(148, 163, 184, 0.6)' };

export function ChenStrip() {
  const [t, setT] = useState(2);
  const start = Math.max(2, Math.round(10 ** t));
  const items = useMemo(() => {
    const table = primeTable(start + SPAN);
    const out: { p: number; kind: ChenKind }[] = [];
    for (let p = start; p <= start + SPAN; p++) if (table[p]) out.push({ p, kind: chenKind(omegaOf(p + 2)) });
    return out;
  }, [start]);
  const [picked, setPicked] = useState<number | null>(null);
  const shown = items.find((i) => i.p === picked) ?? items.find((i) => i.kind === 'chen') ?? items[0];
  const twins = items.filter((i) => i.kind === 'twin').length;
  const chen = items.filter((i) => i.kind === 'chen').length;
  const other = items.length - twins - chen;
  const f = shown ? factorNumber(shown.p + 2) : [];

  return (
    <DemoFrame>
      <div className="flex flex-wrap gap-1.5 p-4 font-mono text-xs">
        {items.map(({ p, kind }) => (
          <button
            key={p}
            type="button"
            onClick={() => setPicked(p)}
            className="rounded border px-1.5 py-0.5"
            style={{
              borderColor: COLOUR[kind],
              color: kind === 'other' ? INK.dim : COLOUR[kind],
              background: shown?.p === p ? (kind === 'twin' ? INK.twinSoft : kind === 'chen' ? INK.chenSoft : 'rgba(148,163,184,0.15)') : 'transparent',
            }}
          >
            {grouped(p)}
          </button>
        ))}
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={items.length} label={`primes in [${grouped(start)}, ${grouped(start + SPAN)}]`} tone="cyan" />
          <DemoStat value={twins} label="p + 2 prime: twins" />
          <DemoStat value={chen} label="p + 2 = q·r: Chen, not twin" tone="emerald" />
          <DemoStat value={other} label="p + 2 has 3 or more factors" />
        </div>
        {shown && (
          <div className="rounded border border-border p-3 font-mono text-sm">
            p = {grouped(shown.p)}, p + 2 = {grouped(shown.p + 2)} ={' '}
            {f.map(([q, e], i) => (
              <React.Fragment key={q}>
                {i > 0 && ' · '}
                {grouped(q)}
                {e > 1 ? <sup>{e}</sup> : null}
              </React.Fragment>
            ))}
          </div>
        )}
        <LabeledSlider label="window starts at (log scale)" min={0.5} max={T_MAX} step={0.01} value={t} displayValue={grouped(start)} onValueChange={setT} />
        <Legend>
          <Key colour={INK.twin}>twin prime</Key>
          <Key colour={INK.chen}>Chen prime, not a twin</Key>
          <Key colour={COLOUR.other}>neither</Key>
        </Legend>
        <DemoCallout tone="emerald">
          {shown
            ? `${shown.kind === 'twin' ? `${grouped(shown.p)} and ${grouped(shown.p + 2)} are twin primes, so ${grouped(shown.p)} is a Chen prime too.` : shown.kind === 'chen' ? `${grouped(shown.p + 2)} is a product of two primes, so ${grouped(shown.p)} is a Chen prime without being a twin.` : `${grouped(shown.p + 2)} has ${omegaOf(shown.p + 2)} prime factors, so ${grouped(shown.p)} is not a Chen prime.`} In this window ${chen + twins} of the ${items.length} primes are Chen primes, ${(((chen + twins) / Math.max(1, items.length)) * 100).toFixed(0)}%, against ${twins} twins. Chen proved there are infinitely many emerald-or-purple primes; nobody can prove there are infinitely many purple ones.`
            : 'No primes in this window.'}
        </DemoCallout>
        <DemoNote>Each p + 2 is factored exactly in the browser. Chen’s theorem allows p + 2 to be a square of a prime too, as for p = 47, p + 2 = 7².</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
