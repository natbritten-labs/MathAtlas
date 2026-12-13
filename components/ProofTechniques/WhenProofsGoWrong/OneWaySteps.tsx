'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fmt, solveByDividing, solveBySquaring, squaredQuadratic } from '@/lib/proofs/falseProofs';
import { INK } from '../shared/palette';

/**
 * Solving an equation is a chain of implications. Squaring both sides only goes forwards (it can
 * add solutions); dividing by the unknown silently assumes it is not zero (it can lose them).
 * The reader picks the equation; each candidate is checked in the original.
 */

type Mode = 'square' | 'divide';
const MODES = [
  { value: 'square' as Mode, label: 'Square both sides' },
  { value: 'divide' as Mode, label: 'Divide by x' },
];

const term = (k: number, sign: '+' | '−') => (k === 0 ? '' : ` ${(sign === '+') === k > 0 ? '+' : '−'} ${Math.abs(k)}`);

function Step({ text, arrow, note, bad }: { text: string; arrow: string; note: string; bad?: boolean }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3">
      <span className="w-6 text-right font-mono" style={{ color: bad ? INK.fails : INK.step }}>
        {arrow}
      </span>
      <span className="font-mono" style={{ color: INK.text }}>
        {text}
      </span>
      <span className="text-[11px]" style={{ color: bad ? INK.fails : INK.dim }}>
        {note}
      </span>
    </div>
  );
}

export function OneWaySteps() {
  const [mode, setMode] = useState<Mode>('square');
  const [a, setA] = useState(2);
  const [b, setB] = useState(0);
  const [c, setC] = useState(4);
  const run = solveBySquaring(a, b);
  const extra = run.candidates.filter((x) => !x.solves);
  const real = run.candidates.filter((x) => x.solves);
  const div = solveByDividing(c);
  const lost = div.actual.filter((x) => !div.divided.includes(x));
  const lhs = `√(x${term(a, '+')})`;
  const rhs = `x${term(b, '−')}`;

  return (
    <DemoFrame>
      <div className="space-y-1 p-3 text-sm" style={{ background: INK.background }}>
        {mode === 'square' ? (
          <>
            <Step arrow="" text={`${lhs} = ${rhs}`} note="the equation" />
            <Step arrow="⇒" text={`x${term(a, '+')} = ${b === 0 ? 'x²' : `(${rhs})²`}`} note="square both sides: only ⇒, since u² = w² does not give u = w" bad={extra.length > 0} />
            <Step arrow="⇔" text={squaredQuadratic(a, b)} note="expand and collect" />
            <Step
              arrow="⇔"
              text={run.candidates.length ? `x = ${run.candidates.map((x) => x.exact).join(' or x = ')}` : 'no real x'}
              note={`quadratic formula, discriminant ${run.disc}`}
            />
            {run.candidates.map((x, i) => (
              <div key={i} className="flex flex-wrap gap-x-2 pl-9 text-xs" style={{ color: x.solves ? INK.holds : INK.fails }}>
                <span>{x.solves ? '✓' : '✗'}</span>
                <span className="font-mono">x = {x.exact}</span>
                <span>
                  {x.solves
                    ? `solves it: x − ${b < 0 ? `(${fmt(b)})` : fmt(b)} ≥ 0`
                    : `extraneous: ${rhs} would be negative, but a square root never is`}
                </span>
              </div>
            ))}
          </>
        ) : (
          <>
            <Step arrow="" text={`x² = ${c === 0 ? '0' : `${fmt(c)}x`}`} note="the equation" />
            <Step arrow="⇒" text={`x = ${fmt(c)}`} note="divide both sides by x: needs x ≠ 0" bad={lost.length > 0} />
            <div className="pl-9 text-xs" style={{ color: INK.dim }}>
              Check every real x instead: x² − {c === 0 ? '0' : `${fmt(c)}x`} = x(x {c < 0 ? '+' : '−'} {Math.abs(c)}) = 0, so x = {div.actual.map(fmt).join(' or x = ')}.
            </div>
            {div.actual.map((x) => (
              <div key={x} className="flex gap-x-2 pl-9 text-xs" style={{ color: div.divided.includes(x) ? INK.holds : INK.fails }}>
                <span>{div.divided.includes(x) ? '✓ found by dividing' : '✗ lost by dividing'}</span>
                <span className="font-mono">x = {fmt(x)}</span>
              </div>
            ))}
          </>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Step" options={MODES} value={mode} onValueChange={setMode} />
        {mode === 'square' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledSlider label="a in √(x + a)" value={a} min={-6} max={12} onValueChange={setA} />
            <LabeledSlider label="b in x − b" value={b} min={-6} max={6} onValueChange={setB} />
          </div>
        ) : (
          <LabeledSlider label="c in x² = cx" value={c} min={-6} max={6} onValueChange={setC} />
        )}
        <div className="grid grid-cols-3 gap-3">
          {mode === 'square' ? (
            <>
              <DemoStat value={run.candidates.length} label="Candidates from the ⇒ steps" />
              <DemoStat value={real.length} label="Real solutions" tone="emerald" />
              <DemoStat value={extra.length} label="Extraneous" alarming={extra.length > 0} />
            </>
          ) : (
            <>
              <DemoStat value={div.divided.length} label="Found by dividing" />
              <DemoStat value={div.actual.length} label="Real solutions" tone="emerald" />
              <DemoStat value={lost.length} label="Lost" alarming={lost.length > 0} />
            </>
          )}
        </div>
        <DemoCallout tone={(mode === 'square' ? extra.length : lost.length) ? 'rose' : 'emerald'}>
          {mode === 'square' ? (
            run.candidates.length === 0 ? (
              <>The squared equation has no real roots (discriminant {run.disc} &lt; 0), so neither does the original. Here the one-way step did no harm.</>
            ) : extra.length ? (
              <>
                The forward steps prove only “if x solves the equation, then x is one of these”. That is the converse of what a solution needs. x = {extra[0].exact} passes every ⇒ step
                but fails the original: squaring turned {rhs} = −{lhs} into the same equation as {rhs} = {lhs}.
              </>
            ) : (
              <>
                Every candidate checks out this time ({run.disc <= 1 ? 'the discriminant is at most 1, so the smaller root also makes x − b ≥ 0' : 'there was only one'}). The proof
                still needed the check: the ⇒ step alone could not know that.
              </>
            )
          ) : lost.length ? (
            <>
              Dividing by x proves “if x solves it and x ≠ 0, then x = {fmt(c)}”. The case x = 0 was assumed away without being checked, and it is a solution. Split into cases
              instead: x = 0, or x ≠ 0 and then dividing is allowed.
            </>
          ) : (
            <>With c = 0 the two methods agree: x = 0 is the only solution. For any other c the division loses x = 0.</>
          )}
        </DemoCallout>
        <DemoNote>
          Candidates are decided exactly: a root of the squared equation solves √(x + a) = x − b exactly when x − b ≥ 0, which for the smaller root means the discriminant 4a + 4b + 1 is at
          most 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
