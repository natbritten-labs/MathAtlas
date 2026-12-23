'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { switchReport, type SwitchReport } from '@/lib/fermat/galois';
import { toWeierstrass, type Coefficients } from '@/lib/fermat/forms';
import { parseWhole } from '@/lib/fermat/input';
import { num } from '@/lib/fermat/text';
import { Board, NumberField } from '../shared/Kit';
import { INK } from '../shared/palette';

const PRESETS: { label: string; a: Coefficients }[] = [
  { label: 'conductor 11', a: [0, -1, 1, 0, 0] },
  { label: 'conductor 14', a: [1, 0, 1, -1, 0] },
  { label: 'conductor 19', a: [0, 1, 1, 1, 0] },
  { label: 'conductor 37', a: [0, 0, 1, -1, 0] },
  { label: 'conductor 32', a: [0, 0, 0, -1, 0] },
  { label: 'conductor 50', a: [1, 0, 1, -1, -2] },
];
const NAMES = ['a₁', 'a₂', 'a₃', 'a₄', 'a₆'] as const;

function Step({ on, question, answer, detail, good }: { on: boolean; question: string; answer: string; detail: string; good: boolean }) {
  return (
    <li className="rounded-lg border p-3" style={{ borderColor: on ? (good ? INK.z : INK.data) : INK.faint, opacity: on ? 1 : 0.45 }}>
      <p className="flex items-baseline justify-between gap-3">
        <span>{question}</span>
        <span className="shrink-0 font-mono font-bold" style={{ color: on ? (good ? INK.z : INK.data) : INK.dim }}>{on ? answer : 'not asked'}</span>
      </p>
      {on && <p className="mt-1 text-xs" style={{ color: INK.dim }}>{detail}</p>}
    </li>
  );
}

const witnessText = (q: number, w: NonNullable<SwitchReport['three']['witness']>) =>
  `Proved by ℓ = ${w.ell}: a = ${String(w.trace).replace('-', '−')}, and a² − 4ℓ leaves ${w.value} modulo ${q}, which is not a square.`;

/** The case split in Wiles's proof, run on any curve the reader types. */
export function SwitchPath() {
  const [text, setText] = useState(PRESETS[1].a.map(String));
  const parsed = useMemo(() => text.map((t) => parseWhole(t, { min: -500, max: 500 })), [text]);
  const ok = parsed.every((p) => p.ok);
  const r = useMemo(() => (parsed.every((p) => p.ok) ? switchReport(toWeierstrass(parsed.map((p) => (p.ok ? Number(p.value) : 0)) as unknown as Coefficients)) : null), [parsed]);
  const threeWay = r?.semistable && !r.threeReducible;
  const fiveWay = r?.semistable && r.threeReducible;

  return (
    <DemoFrame>
      <Board>
        <p className="text-center font-serif text-base">y² + a₁xy + a₃y = x³ + a₂x² + a₄x + a₆</p>
        {r ? (
          <ol className="space-y-2">
            <Step on question="Is the curve semistable?" answer={r.semistable ? 'yes' : 'no'} good={r.semistable} detail={`Conductor ${num(r.conductor)}${r.semistable ? ', with no repeated prime factor.' : ', which is divisible by the square of a prime.'}`} />
            <Step
              on={r.semistable}
              question="Is the 3-torsion irreducible?"
              answer={r.threeReducible ? 'no' : 'yes'}
              good={!r.threeReducible}
              detail={r.three.witness ? witnessText(3, r.three.witness) : r.threeReducible ? 'The 3-division polynomial has a rational root, so one line of 3-torsion points is carried to itself.' : 'The 3-division polynomial has no rational root.'}
            />
            <Step
              on={!!fiveWay}
              question="Is the 5-torsion irreducible?"
              answer={r.five.witness ? 'yes' : 'seems not'}
              good={!!r.five.witness}
              detail={r.five.witness ? witnessText(5, r.five.witness) : `No prime among the ${r.five.tested} tested proves it.`}
            />
          </ol>
        ) : (
          <p className="py-10 text-center" style={{ color: INK.fails }}>{ok ? 'This equation gives a singular curve.' : 'Type five whole numbers.'}</p>
        )}
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setText(p.a.map(String))}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {NAMES.map((name, i) => {
            const p = parsed[i];
            return <NumberField key={name} className="font-serif text-sm" label={name} value={text[i]} error={p.ok ? null : p.error} onChange={(v) => setText((t) => t.map((s, j) => (j === i ? v : s)))} />;
          })}
        </div>
        <DemoCallout tone={threeWay ? 'emerald' : fiveWay && r?.five.witness ? 'purple' : 'amber'}>
          {!r
            ? 'The path starts once the equation describes an elliptic curve.'
            : !r.semistable
              ? `This curve is outside the theorem of 1995, which covers semistable curves. Its modularity is part of the full theorem of 2001.${r.threeReducible && !r.five.witness ? ' Both the 3-torsion and the 5-torsion appear reducible here. Among semistable curves that never happens.' : ''}`
              : threeWay
                ? 'The front door. Langlands and Tunnell give a modular form that matches the curve modulo 3, and the lifting theorem carries the match all the way up. The curve is modular.'
                : r.five.witness
                  ? 'The side door. The prime 3 is no use for this curve, so Wiles switches to 5. There is a second curve with the same 5-torsion whose 3-torsion is irreducible. That one goes through the front door, and it hands its modularity back through the prime 5.'
                  : 'No witness turned up at 3 or at 5. For a semistable curve one of the two must be irreducible, so a longer search would find one.'}
        </DemoCallout>
        <DemoNote>A witness prime is a proof of irreducibility. Reducibility at 3 is decided exactly from a quartic polynomial. At 5 a missing witness, over the primes up to 1000, is only evidence.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
