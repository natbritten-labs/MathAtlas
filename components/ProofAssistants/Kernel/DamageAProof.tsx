'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { type Report, attack } from '@/lib/proof-assistants/fuzz';
import { KernelError } from '@/lib/proof-assistants/kernel';
import { print } from '@/lib/proof-assistants/print';
import { DAMAGE, type Damage, damage, seeded } from '@/lib/proof-assistants/sabotage';
import { arithmeticKernel } from '@/lib/proof-assistants/session';
import { same } from '@/lib/proof-assistants/term';
import { Board, Box, Key, plural, useLoop } from '../shared/Kit';
import { INK } from '../shared/palette';

const TITLES: Record<Damage, string> = { variable: 'Wrong variable', name: 'Wrong lemma', swap: 'Swapped', drop: 'Step left out', copy: 'Pasted over' };
const KINDS = Object.keys(TITLES) as Damage[];
const THEOREMS = [
  { value: 'trans', label: 'a = b = c' },
  { value: 'And.left', label: 'p ∧ q gives p' },
  { value: 'zero_ne_succ', label: '0 ≠ n + 1' },
  { value: 'mul_one', label: 'n · 1 = n' },
];
const TESTS = 600;

/** The two texts with their common beginning and end set apart. */
function split(a: string, b: string) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return { head: a.slice(0, i), was: a.slice(i, a.length - j), is: b.slice(i, b.length - j), tail: a.slice(a.length - j) };
}
function hurt(name: string, kind: Damage, seed: number) {
  const kernel = arithmeticKernel();
  const d = kernel.decls.find((x) => x.name === name)!;
  if (d.k !== 'def') throw new Error(`${name} has no proof`);
  const names = [...kernel.env].filter(([, e]) => e.kind !== 'recursor' && e.kind !== 'axiom').map(([n]) => n);
  const value = damage(d.value, kind, seeded(seed), names);
  let message: string | null = null;
  try {
    kernel.fork().add({ ...d, name: 'the damaged proof', value });
  } catch (e) {
    if (!(e instanceof KernelError)) throw e;
    message = e.message;
  }
  const unchanged = same(value, d.value);
  // Arguments that are usually left unsaid may be the ones that were hurt. Then the whole term is shown.
  const full = !unchanged && print(d.value) === print(value);
  return { type: print(d.type), unchanged, full, message, ...split(print(d.value, { full }), print(value, { full })) };
}

export function DamageAProof() {
  const [name, setName] = useState('trans');
  const [kind, setKind] = useState<Damage>('variable');
  const [seed, setSeed] = useState(3);
  const [report, setReport] = useState<Report | null>(null);
  const [running, setRunning] = useState(false);
  const work = useRef<Generator<Report, Report> | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const one = useMemo(() => hurt(name, kind, seed), [name, kind, seed]);
  useLoop(box, running, () => {
    const r = work.current!.next();
    setReport({ ...r.value, kinds: { ...r.value.kinds } });
    if (r.done) setRunning(false);
  });
  const start = () => {
    work.current = attack({}, seed, TESTS, 12);
    setReport(null);
    setRunning(true);
  };
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Box tone={INK.goal} title="The theorem"><p className="font-mono text-[13px]" style={{ overflowWrap: 'anywhere' }}>{one.type}</p></Box>
        <Box tone={one.message ? INK.bad : INK.good} title={one.full ? 'Its proof, damaged. Written out in full, because the damage is in a part that is usually left unsaid' : 'Its proof, damaged'}>
          <p className="font-mono text-[13px] leading-relaxed" style={{ overflowWrap: 'anywhere' }}>
            <span style={{ color: INK.dim }}>{one.head}</span>
            {one.was && <del style={{ color: INK.slate }}>{one.was}</del>}
            {one.is && <ins className="font-bold no-underline" style={{ color: INK.picked }}>{one.is}</ins>}
            <span style={{ color: INK.dim }}>{one.tail}</span>
          </p>
          <p className="mt-2 text-xs" style={{ color: one.message ? INK.bad : INK.good }}>{one.message ? `✕ Refused: ${one.message}.` : one.unchanged ? '✓ Accepted. The damage put back exactly what was there.' : '✓ Accepted. This is a different proof, and it is also correct.'}</p>
        </Box>
        {report && (
          <Box tone={INK.type} title={`${plural(report.tests, 'proof')} from the whole library, damaged at random`}>
            <ul className="space-y-1.5">
              {KINDS.map((k) => {
                const { tests, accepted } = report.kinds[k];
                return (
                  <li key={k} className="grid grid-cols-[6.5rem_1fr_4rem] items-center gap-2 text-xs">
                    <span>{TITLES[k]}</span>
                    <span className="flex h-3 overflow-hidden rounded-sm" style={{ background: INK.panel }}>
                      <span style={{ width: `${(100 * accepted) / Math.max(1, tests)}%`, background: INK.good }} />
                      <span style={{ width: `${(100 * (tests - accepted)) / Math.max(1, tests)}%`, background: INK.bad, opacity: 0.6 }} />
                    </span>
                    <span className="text-right font-mono tabular-nums">{accepted} / {tests}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-2"><Key items={[[INK.good, 'accepted: still a proof of the same theorem'], [INK.bad, 'refused']]} /></div>
          </Box>
        )}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Theorem" options={THEOREMS} value={name} onValueChange={setName} />
        <OptionGroup aria-label="Damage" options={KINDS.map((k) => ({ value: k, label: TITLES[k] }))} value={kind} onValueChange={setKind} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSeed((s) => s + 1)}>Damage it again</ActionButton>
          <ActionButton onClick={start} disabled={running}>{running ? 'Working…' : `Damage ${TESTS} proofs`}</ActionButton>
        </div>
        <DemoCallout tone={report && !running ? 'emerald' : one.message ? 'rose' : 'emerald'}>
          {report && !running
            ? `${report.tests - report.accepted} of ${report.tests} were refused. The other ${report.accepted} were accepted because they still prove what they claim: ${report.found.length ? `a second kernel disagreed about ${report.found.length}` : 'a second kernel, written another way, agreed about every one'}. Nothing the damage did could make the kernel accept a wrong proof.`
            : `This damage ${DAMAGE[kind]}. ${one.message ? 'The kernel does not know that anything was changed. The proof just no longer fits.' : 'An accepted proof does not have to be the one you had in mind.'}`}
        </DemoCallout>
        <DemoNote>Think of the damage as a tactic with a bug, a careless machine, or a fault in memory. All of these are outside the kernel, and the kernel looks at the result in the same way every time.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
