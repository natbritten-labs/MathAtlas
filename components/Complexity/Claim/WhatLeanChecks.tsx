'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import { VERIFIED_ON } from '@/lib/pnp/state-of-play';
import { MathText } from '@/components/shared/MathText';

/**
 * A machine-checked proof is a chain, and Lean checks one link of it. This
 * demo walks the chain for each of the two October 2026 papers — paper,
 * formal statement, proof check, bridge to the usual ETH, human review — and
 * lets the reader read the actual Lean statements line by line.
 */

type Claim = 'openai' | 'anthropic';
type Status = 'machine' | 'readable' | 'prose' | 'people' | 'pending';

const STATUS: Record<Status, { label: string; className: string }> = {
  machine: { label: 'checked by machine', className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  readable: { label: 'checked by reading', className: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
  prose: { label: 'argued in prose', className: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  people: { label: 'examined, not refereed', className: 'bg-teal-500/15 text-teal-300 border-teal-500/40' },
  pending: { label: 'not yet refereed', className: 'bg-rose-500/15 text-rose-300 border-rose-500/40' },
};

interface CodeLine {
  code: string;
  note?: string;
}

interface Layer {
  title: string;
  question: string;
  risk: string;
  claims: Record<Claim, { status: Status; text: string; code?: CodeLine[] }>;
}

const ANTHROPIC_CODE: CodeLine[] = [
  {
    code: 'def InTime (k : ℕ) (δ : ℝ≥0) : Prop :=',
    note: '“k-SAT can be decided in time O(2^(δn))”, defined from scratch.',
  },
  {
    code: '  ∃ (M : TM2ComputableAux Bool Bool) (c : ℕ), (∀ i, Finite (M.tm.Γ i)) ∧',
    note: 'There is one machine M, of Mathlib’s Turing-machine kind (finitely many stacks, finite alphabets), and one constant c…',
  },
  {
    code: '    DecidesKSat k M fun n => ⌊(c : ℝ) * (2 : ℝ) ^ ((δ : ℝ) * n)⌋₊',
    note: '…such that on every k-CNF with n variables, M halts within c·2^(δn) steps with the right yes/no answer. DecidesKSat fixes the input encoding bit by bit.',
  },
  { code: '' },
  {
    code: 'noncomputable def s (k : ℕ) : ℝ≥0∞ := ⨅ (δ : ℝ≥0) (_ : InTime k δ), (δ : ℝ≥0∞)',
    note: 'sₖ is the infimum of all achievable δ: exactly the sₖ that Impagliazzo and Paturi defined.',
  },
  { code: '' },
  {
    code: 'def ETH : Prop := 0 < s 3',
    note: 'ETH, in the form s₃ > 0, with a citation to Impagliazzo and Paturi (2001) in the file.',
  },
  {
    code: 'def ETHIsFalse : Prop := ¬ ETH',
    note: 'The claim: s₃ = 0. A separate proof file must produce a term of exactly this type.',
  },
];

const OPENAI_CODE: CodeLine[] = [
  {
    code: 'noncomputable def runtimeScale (n : ℕ) : ℝ :=',
    note: 'The shape of the time bound, as a function of the number of variables n.',
  },
  {
    code: '  (n : ℝ) * (Real.log (Real.log ((n : ℝ) + 16))) ^ 2 /',
    note: 'n · (log log n)²… (natural logs, with n + 16 so that the logs stay positive for small n).',
  },
  {
    code: '    Real.sqrt (Real.log ((n : ℝ) + 16))',
    note: '…divided by √(log n). The manuscript proves a sharper bound; this is the one Lean checks.',
  },
  { code: '' },
  {
    code: 'theorem exact_count_and_sat (k : ℕ) (hk : 2 ≤ k) :',
    note: 'For every fixed width k ≥ 2…',
  },
  {
    code: '    ∃ (machine : Computation.PrimitiveMachine) …',
    note: '…there is one machine, of a simple multi-tape kind defined in the same file…',
  },
  {
    code: '      ∀ (n : ℕ) (F : SAT.CNF (Fin n)), SAT.WidthAtMost k F →',
    note: '…that on every CNF with n variables and clauses of width at most k…',
  },
  {
    code: '        … tapes countTape = Turing.Tape.mk₁ ((countWord (SAT.count F)).map some)',
    note: '…writes the exact number of satisfying assignments on its count tape…',
  },
  {
    code: '        … (time : ℝ) ≤ runtimeBound C A d (formulaBitLength F) n ∧ …',
    note: '…within C·(input bits + 1)^d · 2^(A·runtimeScale n) steps, and (the last clause) visits only polynomially many tape cells.',
  },
];

const LAYERS: Layer[] = [
  {
    title: '1. The paper',
    question: 'Is the argument right?',
    risk:
      'Long proofs hide errors. On 7 October 2026 OpenAI withdrew three manuscripts from the same collection after a sign error invalidated a key cancellation. A human-readable argument is only as good as its checking.',
    claims: {
      openai: {
        status: 'pending',
        text: '“The Exponential Time Hypothesis is False”, dated 25 October 2026 and released 26 October in the openai/math repository, which OpenAI describes as raw research data rather than polished papers. A deterministic algorithm counts the satisfying assignments of any k-CNF in time (n+m)^(O_k(1)) · 2^(n/(log n)^(1/2+o(1))) and polynomial space.',
      },
      anthropic: {
        status: 'pending',
        text: '“A 2^(o(n)) Time Algorithm for 3-SAT”, by Claude (Anthropic), released 26 October (US time) in the anthropics/formal-math repository. A deterministic algorithm counts the satisfying assignments of k-CNF formulas in time 2^(O(n log log n / √log n)), by speeding up the contraction of tensor networks.',
      },
    },
  },
  {
    title: '2. The formal statement',
    question: 'Does the Lean statement say what the paper says?',
    risk:
      'Lean checks that the proof proves the statement, not that the statement means what we want. Get one definition slightly wrong and a true, useless theorem gets proved. The Anthropic file gives a real example: if clauses could be repeated, no time bound in n alone could hold, so the definitions must forbid repeats.',
    claims: {
      openai: {
        status: 'readable',
        code: OPENAI_CODE,
        text: 'The statement file defines CNFs, a canonical bit encoding and a primitive multi-tape machine from scratch, then states that one machine counts solutions within the bound. The Lean bound has (log log n)², weaker than the manuscript’s, but still subexponential.',
      },
      anthropic: {
        status: 'readable',
        code: ANTHROPIC_CODE,
        text: 'One short file, MainResults.lean, imports only Mathlib and contains definitions only: ETH itself and the main counting theorem with the paper’s bound. Its README says plainly that no machine checks this file says what the paper says, so it is kept short enough to read.',
      },
    },
  },
  {
    title: '3. The proof check',
    question: 'Does the proof really prove the statement?',
    risk:
      'This is the link Lean secures. The residual risks are a bug in Lean’s kernel, which is small and heavily used, or a hidden axiom or “sorry”, which printing the axioms rules out.',
    claims: {
      openai: {
        status: 'machine',
        text: 'Formalized in Lean, with a Comparator challenge: the statement file ends in “sorry”, and Comparator checks that the separate proof proves exactly that statement. Anyone can re-run the check, and Totó Busnello and Carlos Toledo, both outside OpenAI, have done so.',
      },
      anthropic: {
        status: 'machine',
        text: 'Both theorems depend only on Lean’s three standard axioms (propext, Classical.choice, Quot.sound). The repository’s check also uses Comparator, and re-checks the proof with a second, independently written kernel, nanoda. The build takes about 8 minutes on 24 cores, and Totó Busnello and Carlos Toledo, both outside Anthropic, have repeated it.',
      },
    },
  },
  {
    title: '4. The bridge to ETH',
    question: 'Does this machine model match the usual meaning of “time”?',
    risk:
      'ETH is about algorithms in the usual sense. Each formal statement uses its own simple machine and encoding. Translating to a standard random-access machine costs a polynomial factor, and that is harmless only because a 3-CNF with no repeated clauses has length polynomial in n.',
    claims: {
      openai: {
        status: 'prose',
        text: 'The Lean theorem is the counting algorithm. The step from it to “ETH is false” (polynomial in the input length is 2^(o(n)) for 3-CNFs, and counting decides satisfiability) is standard, and is made in the manuscript rather than in Lean.',
      },
      anthropic: {
        status: 'prose',
        text: 'ETHIsFalse is stated in Lean, for Mathlib’s stack machines. The file’s header argues in prose that a random-access machine simulates these machines with constant overhead per step, so s₃ = 0 here gives s₃ = 0 in the usual sense, and says outright that this simulation is not part of the Lean proofs.',
      },
    },
  },
  {
    title: '5. Independent review',
    question: 'Do experts who did not write it accept it?',
    risk:
      'Even a correct proof needs people to understand it, to check that the statement matters, and to settle what is new. When it came out, Ryan Williams said the proof had “two or three alien-looking parts” that the community needed to work through together.',
    claims: {
      openai: {
        status: 'people',
        text: `An independent working group led by Russell Impagliazzo and Ramamohan Paturi (UC San Diego), who proposed ETH, and Ryan Williams (MIT) has worked through it, unpaid and without non-disclosure agreements. Its blog published independent runs of the Lean check. Carlos Toledo proved in Lean that the formal statement contradicts the textbook ETH in the paper’s machine model, and Williams’s lecture notes give a self-contained proof that the strong hypothesis fails. The group has issued no formal verdict, and as of ${VERIFIED_ON} the paper is not refereed.`,
      },
      anthropic: {
        status: 'people',
        text: `The working group’s review covers this paper too, and outside readers have re-run its Lean check. In November Noam Mazor and Rafael Pass posted their own refutation of ETH by a different route, which, if right, supports the conclusion without relying on either laboratory’s proof. As of ${VERIFIED_ON} neither paper is refereed.`,
      },
    },
  },
];

export function WhatLeanChecks() {
  const [claim, setClaim] = useState<Claim>('anthropic');
  const [layerIndex, setLayerIndex] = useState(1);
  const [lineIndex, setLineIndex] = useState<number | null>(null);
  const layer = LAYERS[layerIndex];
  const detail = layer.claims[claim];

  return (
    <DemoFrame>
      <div className="grid gap-0 bg-[#0a0a1a] text-slate-200 md:grid-cols-[240px_1fr]">
        <ol className="flex flex-row gap-1 overflow-x-auto border-b border-white/10 p-3 md:flex-col md:border-b-0 md:border-r">
          {LAYERS.map((l, i) => {
            const st = STATUS[l.claims[claim].status];
            return (
              <li key={l.title} className="min-w-[150px] md:min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setLayerIndex(i);
                    setLineIndex(null);
                  }}
                  aria-pressed={i === layerIndex}
                  className={cn(
                    'w-full rounded-lg border px-3 py-2 text-left transition-colors',
                    i === layerIndex ? 'border-fuchsia-400/70 bg-fuchsia-500/10' : 'border-white/10 hover:border-white/25'
                  )}
                >
                  <div className="text-sm font-semibold"><MathText>{l.title}</MathText></div>
                  <span className={cn('mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px]', st.className)}>
                    <MathText>{st.label}</MathText>
                  </span>
                </button>
                {i < LAYERS.length - 1 && <div className="mx-auto hidden h-2 w-px bg-white/15 md:block" aria-hidden />}
              </li>
            );
          })}
        </ol>
        <div className="min-h-[360px] min-w-0 space-y-4 p-4">
          <div>
            <div className="text-xs uppercase tracking-wide text-slate-400">The question at this link</div>
            <div className="text-lg font-semibold text-fuchsia-200"><MathText>{layer.question}</MathText></div>
          </div>
          <p className="text-sm leading-relaxed text-slate-300"><MathText>{detail.text}</MathText></p>
          {detail.code && (
            <div>
              <div className="mb-1 text-xs text-slate-400">
                Excerpt of the statement ({claim === 'openai' ? 'openai/math' : 'anthropics/formal-math'}, Apache 2.0,
                abridged). Click a line to read it in English.
              </div>
              <pre className="overflow-x-auto rounded-lg border border-white/10 bg-black/40 p-2 text-[12px] leading-relaxed">
                {detail.code.map((line, i) =>
                  line.code ? (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setLineIndex(i === lineIndex ? null : i)}
                      className={cn(
                        'block w-full whitespace-pre rounded px-2 text-left font-mono transition-colors',
                        i === lineIndex ? 'bg-fuchsia-500/20 text-fuchsia-100' : 'text-slate-300 hover:bg-white/5'
                      )}
                    >
                      {line.code}
                    </button>
                  ) : (
                    <span key={i} className="block h-3" />
                  )
                )}
              </pre>
              <div className="mt-2 min-h-[2.5rem] rounded-md border border-dashed border-white/15 px-3 py-2 text-sm text-slate-300">
                <MathText>{lineIndex !== null && detail.code[lineIndex]?.note ? detail.code[lineIndex].note : 'Pick a line above.'}</MathText>
              </div>
            </div>
          )}
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Which claim"
          options={[
            { value: 'anthropic' as const, label: 'Anthropic (Claude)' },
            { value: 'openai' as const, label: 'OpenAI' },
          ]}
          value={claim}
          onValueChange={(c) => {
            setClaim(c);
            setLineIndex(null);
          }}
        />
        <DemoCallout>
          <strong>What could go wrong here:</strong> <MathText>{layer.risk}</MathText>
        </DemoCallout>
        <DemoNote>
          Click the links of the chain on the left, and switch between the two papers. Only link 3 is guaranteed by
          a computer. Links 2 and 4 are short enough for experts to check by reading, and links 1 and 5
          depend on people working through the argument. Statuses as of {VERIFIED_ON}, from the two public repositories and press reports.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
