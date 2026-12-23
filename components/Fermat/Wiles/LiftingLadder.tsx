'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { agreements, liftTraces, LIFT_CURVES, LIFT_PRIMES } from '@/lib/fermat/lifting';
import { Board, Ink, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

const SHOWN = 22;
const TARGETS = [33, 11, 37] as const;

/** Climb the powers of 3 and watch the curves that still look the same drop away. */
export function LiftingLadder() {
  const [conductor, setConductor] = useState<(typeof TARGETS)[number]>(33);
  const [n, setN] = useState(1);
  const target = LIFT_CURVES.find((c) => c.conductor === conductor)!;
  const rows = useMemo(() => agreements(target, n), [target, n]);
  const others = rows.filter((r) => r.failsAt === null && r.curve !== target);
  const names = others.map((r) => r.curve.conductor);
  const shown = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : `${names[0]}`;
  const m = 3 ** n;
  const examplePrime = LIFT_PRIMES.findIndex((p) => p === 13);
  const residue = (((liftTraces(target)[examplePrime] ?? 0) % m) + m) % m;

  return (
    <DemoFrame>
      <Board>
        <p className="text-center font-serif text-base">
          Who agrees with conductor {conductor} <Ink c={INK.picked}>modulo {m}</Ink>?
        </p>
        <ul className="space-y-1" aria-label={`Agreement modulo ${m}`}>
          {rows.map(({ curve, marks, failsAt }) => {
            const alive = failsAt === null;
            return (
              <li key={curve.conductor} className="grid grid-cols-[2.2rem_1fr_4.6rem] items-center gap-2 text-xs" style={{ opacity: alive ? 1 : 0.6 }}>
                <span className="text-right font-mono" style={{ color: curve === target ? INK.picked : alive ? INK.z : INK.dim }}>{curve.conductor}</span>
                <span className="flex h-3.5 gap-px" aria-hidden="true">
                  {marks.slice(0, SHOWN).map((ok, i) => (
                    <span key={i} className="flex-1 rounded-[1px]" style={{ background: ok === null ? INK.grid : ok ? INK.z : INK.fails }} />
                  ))}
                </span>
                <span style={{ color: curve === target ? INK.picked : alive ? INK.z : INK.dim }}>{curve === target ? 'itself' : alive ? 'agrees' : `fails at ${failsAt}`}</span>
              </li>
            );
          })}
        </ul>
        <Key items={[[INK.z, `same aₚ modulo ${m}`], [INK.fails, 'different'], [INK.grid, 'p divides a conductor']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Target curve" options={TARGETS.map((c) => ({ value: c, label: `conductor ${c}` }))} value={conductor} onValueChange={setConductor} />
        <LabeledSlider label="Power of 3" value={n} min={1} max={4} onValueChange={setN} displayValue={`3${'¹²³⁴'[n - 1]} = ${m}`} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={others.length} label="other curves that still agree" />
          <DemoStat value={residue} label={`remainder of the target’s a at p = 13, modulo ${m}`} tone="amber" />
        </div>
        <DemoCallout tone={others.length ? 'amber' : 'emerald'}>
          {others.length
            ? n === 1
              ? `Modulo 3 the curve${others.length > 1 ? 's' : ''} of conductor ${shown} cannot be told apart from ${conductor}. If one of them is modular, so is everything they share modulo 3. That is the foothold.`
              : `Modulo ${m} only the curve of conductor ${shown} still agrees. Each rung asks for more, and fewer candidates survive.`
            : `Modulo ${m} nothing else in the collection is left. Climb for ever and the aₚ are pinned down exactly, since a whole number is fixed by its remainders modulo every power of 3.`}
        </DemoCallout>
        <DemoNote>
          Each strip shows the first {SHOWN} primes other than 3; agreement is checked at all primes below 200, which is evidence and not a proof. Wiles had to show that every permitted lift of the bottom rung comes from a modular form, not only the lifts in a list.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
