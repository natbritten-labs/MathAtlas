'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { add, degree, distinctRoots, equal, mul, wronskianProof, type Poly } from '@/lib/abc/poly';
import { INK } from '../shared/canvas';
import { PolyText, PRESETS, presetPolys, type PresetId } from './shared';

/**
 * The Wronskian proof of Mason–Stothers, one step at a time, for a chosen triple. Every polynomial
 * shown is computed exactly from the triple.
 */

const STEPS = [
  'The Wronskian',
  'It is not zero',
  'Repeated roots divide it',
  'Count degrees',
  'Conclude',
] as const;

const CHOICES = PRESETS.filter((p) => p.id !== 'shared');

export function WronskianSteps() {
  const [preset, setPreset] = useState<PresetId>('davenport');
  const [step, setStep] = useState(0);
  const { a, b } = useMemo(() => presetPolys(preset), [preset]);
  const c = useMemo(() => add(a, b), [a, b]);
  const proof = useMemo(() => wronskianProof(a, b), [a, b]);
  const abc = useMemo(() => mul(mul(a, b), c), [a, b, c]);
  const n0 = distinctRoots(abc);
  const degABC = degree(abc);

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="Triple"
          options={CHOICES.map((p) => ({ value: p.id as PresetId, label: p.label }))}
          value={preset}
          onValueChange={(v) => {
            setPreset(v);
            setStep(0);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            Back
          </ActionButton>
          <ActionButton primary onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))} disabled={step === STEPS.length - 1}>
            Next step
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            Step {step + 1} of {STEPS.length}: {STEPS[step]}
          </span>
        </div>
      </DemoControls>
      <div className="space-y-3 p-4">
        <div className="space-y-1 rounded-lg border p-3">
          <PolyText p={a} prefix="a =" colour={INK.a} />
          <PolyText p={b} prefix="b =" colour={INK.b} />
          <PolyText p={c} prefix="c =" colour={INK.c} />
        </div>
        <ol className="space-y-3">
          <Step n={0} current={step} title="W = a b′ − a′ b">
            <PolyText p={proof.W} prefix="W =" colour={INK.rad} />
            <p className="text-xs text-muted-foreground">
              Since c′ = a′ + b′, the same W comes out as a c′ − a′ c{' '}
              {equal(proof.W, proof.Wfromc) ? '(checked: the two agree term by term)' : ''}, and as c b′ − c′ b.
            </p>
          </Step>
          <Step n={1} current={step} title="W is not the zero polynomial">
            <p className="text-sm">
              {proof.W.length
                ? `W has degree ${proof.degW}. If W were 0, then (a/b)′ = −W/b² would vanish, so a would be a constant times b, impossible for coprime a and b that are not both constant.`
                : 'W is zero: then a is a constant multiple of b.'}
            </p>
          </Step>
          <Step n={2} current={step} title="Every repeated root of abc is a root of W">
            <PolyText p={proof.D} prefix="D =" colour={INK.hit} />
            <p className="text-xs text-muted-foreground">
              D = gcd(a, a′)·gcd(b, b′)·gcd(c, c′) collects each root of multiplicity e in a, b or c, e − 1 times. A root of
              multiplicity e of a is a root of multiplicity at least e − 1 of a′, so of both terms of a b′ − a′ b; the same for b,
              and for c using W = a c′ − a′ c. So D divides W:
            </p>
            <PolyText p={proof.quotient} prefix="W ÷ D =" />
            <p className="text-xs text-muted-foreground">remainder {proof.remainderIsZero ? '0, exactly' : 'non-zero'}.</p>
          </Step>
          <Step n={3} current={step} title="Count degrees">
            <ul className="space-y-1 text-sm">
              <li>
                deg D = deg(abc) − n₀(abc) = {degABC} − {n0} = <strong>{proof.degD}</strong>
              </li>
              <li>
                deg W ≤ deg a + deg b − 1 = <strong>{proof.degBound}</strong> (the top terms of a b′ and a′ b cancel or not; here deg W ={' '}
                {proof.degW})
              </li>
              <li>
                D divides W, so {proof.degD} ≤ {proof.degW} ≤ {proof.degBound}
              </li>
            </ul>
          </Step>
          <Step n={4} current={step} title="So deg c ≤ n₀(abc) − 1">
            <p className="text-sm">
              deg(abc) − n₀(abc) ≤ deg a + deg b − 1 rearranges to deg c ≤ n₀(abc) − 1: here {Math.max(0, degree(c))} ≤ {n0 - 1}. The same
              argument with the roles of a, b, c swapped bounds the other two degrees.
            </p>
          </Step>
        </ol>
      </div>
      <DemoControls>
        <StepCallout step={step} proof={proof} n0={n0} c={c} />
        <DemoNote>
          All polynomials are computed with exact fractions. The proof is Snyder’s short version (2000) of the argument of Stothers
          (1981) and Mason (1983).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function Step({ n, current, title, children }: { n: number; current: number; title: string; children: React.ReactNode }) {
  if (n > current) return null;
  return (
    <li className={`rounded-lg border p-3 ${n === current ? 'border-primary/50 bg-primary/5' : 'opacity-80'}`}>
      <div className="mb-1 text-sm font-semibold">
        {n + 1}. {title}
      </div>
      <div className="min-w-0 space-y-1">{children}</div>
    </li>
  );
}

function StepCallout({ step, proof, n0, c }: { step: number; proof: ReturnType<typeof wronskianProof>; n0: number; c: Poly }) {
  if (step < 2) return <DemoCallout>The Wronskian mixes a and b with their derivatives. Press Next step to see why it controls the repeated roots.</DemoCallout>;
  if (step === 2)
    return (
      <DemoCallout tone="emerald">
        D has degree {proof.degD}: that is how many roots of abc are “extra” copies of a root already counted. Dividing W by D leaves no
        remainder.
      </DemoCallout>
    );
  if (step === 3)
    return (
      <DemoCallout tone="violet">
        {proof.degD === proof.degBound
          ? `Both ends meet: ${proof.degD} = ${proof.degBound}. The repeated roots fill W completely, so this triple is extremal.`
          : `There is slack of ${proof.degBound - proof.degD} between the repeated part and the most W can hold.`}
      </DemoCallout>
    );
  return (
    <DemoCallout tone="emerald">
      Proved: deg c = {Math.max(0, degree(c))} ≤ n₀(abc) − 1 = {n0 - 1}. The whole argument uses only derivatives, which is why it has no
      counterpart for whole numbers: there is no derivative of an integer.
    </DemoCallout>
  );
}
