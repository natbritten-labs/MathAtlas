'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { MILESTONES, reduceExponent, settledTable } from '@/lib/fermat/exponents';
import { percent } from '@/lib/fermat/text';
import { Board, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

const N = 200;

/** Exponents 3 … 200, lit as they were settled. */
export function SettledTimeline() {
  const [at, setAt] = useState(4);
  const [pick, setPick] = useState(37);
  const table = useMemo(() => settledTable(N), []);
  const m = MILESTONES[at];
  const done = table.filter((k) => k <= at).length;
  const r = useMemo(() => reduceExponent(pick), [pick]);
  const settled = table[pick - 3] <= at;

  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(26px, 1fr))' }}>
          {table.map((k, i) => {
            const n = i + 3;
            const state = k === at ? INK.data : k < at ? INK.z : 'rgba(148,163,184,0.14)';
            return (
              <button
                key={n}
                type="button"
                aria-label={`Exponent ${n}, ${k <= at ? 'settled' : 'open'}`}
                aria-pressed={n === pick}
                onClick={() => setPick(n)}
                className="h-7 rounded-sm font-mono text-[11px] leading-none"
                style={{ background: state, color: k <= at ? INK.background : INK.dim, outline: n === pick ? `2px solid ${INK.picked}` : undefined }}
              >
                {n}
              </button>
            );
          })}
        </div>
        <Key items={[[INK.z, 'settled before'], [INK.data, `new in ${m.year}`], ['rgba(148,163,184,0.3)', 'still open'], [INK.picked, 'your exponent']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Year" value={at} min={0} max={MILESTONES.length - 1} displayValue={m.year === 1640 ? 'about 1640' : m.year} onValueChange={setAt} />
        <DemoCallout tone="amber">
          <strong>{m.who}.</strong> {m.what}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${done} of ${table.length}`} label={`exponents from 3 to ${N} settled`} />
          <DemoStat value={percent(done / table.length)} label="as a share" tone="amber" />
        </div>
        <p className="text-sm text-muted-foreground">
          Exponent {pick} {settled ? 'is settled by now' : 'is still open at this date'}
          {r.divisors[0] !== pick ? `. It reduces to ${r.divisors.join(' or ')}` : ', and has to be done on its own'}.
        </p>
        <DemoNote>Source for this step: {m.source}. The regular primes that light up in 1850 are recomputed here with Kummer’s own test.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
