'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { numeral, print } from '@/lib/proof-assistants/print';
import { run } from '@/lib/proof-assistants/reduce';
import { HALVES } from '@/lib/proof-assistants/samples';
import { arithmeticKernel, checkFile, readTerm } from '@/lib/proof-assistants/session';
import { spine } from '@/lib/proof-assistants/term';
import { Board, Box, Code, Verdicts } from '../shared/Kit';
import { INK } from '../shared/palette';

const FACTORIES = [
  { id: 'halves', label: 'Half of any number', name: 'halves', source: HALVES, reads: (n: number, m: number) => (n % 2 ? `${n} = ${m} + ${m} + 1` : `${n} = ${m} + ${m}`), note: 'Nobody told the proof how to divide by two. It proves that every number is a double or one more than a double, and running it does the division.' },
  { id: 'larger', label: 'A larger number', name: 'larger', source: 'theorem larger (n : Nat) : ∃ m : Nat, n + 1 ≤ m :=\n  Exists.intro (n + 1) (Exists.intro 0 Eq.refl)', reads: (n: number, m: number) => `${n} + 1 ≤ ${m}`, note: 'There is no largest number, because this machine beats any number you hand it.' },
  { id: 'square', label: 'A square', name: 'square', source: 'theorem square (n : Nat) : ∃ m : Nat, m = n * n :=\n  Exists.intro (n * n) Eq.refl', reads: (n: number, m: number) => `${m} = ${n} · ${n}`, note: 'The witness is written down by a formula, and the evidence for it is a computation.' },
] as const;
const MAX = 9;

export function EvidenceFactory() {
  const [id, setId] = useState('halves');
  const [n, setN] = useState(7);
  const f = FACTORIES.find((x) => x.id === id)!;
  const report = useMemo(() => checkFile(f.source, arithmeticKernel()), [f]);
  const made = useMemo(() => Array.from({ length: MAX + 1 }, (_, i) => {
    const result = run(readTerm(`${f.name} ${i}`, report.kernel).term, report.kernel, 3000, true).result;
    const [, args] = spine(result);
    const witness = numeral(run(args[2], report.kernel, 3000).result) ?? 0;
    return { witness, text: print(args[3]) };
  }), [f, report]);
  const now = made[n];
  const evidence = run(readTerm(`${f.name} ${n}`, report.kernel).term, report.kernel, 3000, true).result;
  const type = useMemo(() => print(report.kernel.env.get(f.name)!.type), [f, report]);
  return (
    <DemoFrame>
      <Board>
        <Box tone={INK.type} title={type}><Code text={f.source} small /></Box>
        <Verdicts report={report} />
        <div className="flex flex-wrap items-center justify-center gap-2 text-center font-mono" role="img" aria-label={`In goes ${n}. Out comes the witness ${now.witness}, with evidence that ${f.reads(n, now.witness)}`}>
          <span className="rounded-full px-4 py-2 text-xl font-bold" style={{ background: INK.known, color: INK.background }}>{n}</span>
          <span style={{ color: INK.dim }}>→</span>
          <span className="rounded-md px-4 py-3 text-sm" style={{ border: `2px solid ${INK.type}`, color: INK.type }}>{f.name}</span>
          <span style={{ color: INK.dim }}>→</span>
          <span className="rounded-full px-4 py-2 text-xl font-bold" style={{ background: INK.good, color: INK.background }}>{now.witness}</span>
          <span className="text-sm" style={{ color: INK.good }}>with evidence for {f.reads(n, now.witness)}</span>
        </div>
        <Box tone={INK.good} title="The evidence itself"><Code text={print(evidence).slice(0, 260) + (print(evidence).length > 260 ? '…' : '')} small /></Box>
        <div className="grid grid-cols-5 gap-1 text-center font-mono text-xs sm:grid-cols-10">
          {made.map((m, i) => (
            <button key={i} type="button" onClick={() => setN(i)} aria-pressed={i === n} aria-label={`n is ${i}, witness ${m.witness}`} className="min-h-9 rounded py-1 focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: i === n ? INK.picked : INK.panel, color: i === n ? INK.background : INK.text }}>
              {i} → {m.witness}
            </button>
          ))}
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Statement" options={FACTORIES.map((x) => ({ value: x.id, label: x.label }))} value={id} onValueChange={setId} />
        <LabeledSlider label="Feed it n" value={n} min={0} max={MAX} onValueChange={setN} />
        <DemoCallout>For n = {n} it returns the number {now.witness} and evidence that {f.reads(n, now.witness)}. {f.note}</DemoCallout>
        <DemoNote>The ten entries at the bottom are not the proof. Ten cases, or ten billion, would say nothing about the next one. The proof is the machine that makes them, and the kernel has checked the machine.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
