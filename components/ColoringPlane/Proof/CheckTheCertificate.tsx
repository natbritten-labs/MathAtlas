'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { checkCertificate } from '@/lib/coloring-plane/certificate';
import { namedGraph } from '@/lib/coloring-plane/jobs';
import { clausesOf, ColoringSolver, symmetryBreak } from '@/lib/coloring-plane/solver';
import { Board, Caption } from '../shared/Kit';
import { INK } from '../shared/palette';

type Damage = 'none' | 'drop' | 'flip' | 'cut';
const words = (l: number): string => `${l & 1 ? 'not ' : ''}${Math.floor((l >> 1) / 3) + 1} is ${((l >> 1) % 3) + 1}`;

/** A certificate of impossibility from the solver, and a checker that trusts nothing. Damage it and see. */
export function CheckTheCertificate() {
  const [name, setName] = useState<'spindle' | 'golomb'>('golomb');
  const [free, setFree] = useState<'free' | 'plain'>('plain');
  const [damage, setDamage] = useState<Damage>('none');
  const [where, setWhere] = useState(1);
  const { clauses, proof } = useMemo(() => {
    const g = namedGraph(name);
    const p = { n: g.n, edges: g.edges, k: 3 };
    const problem = { ...p, fixed: free === 'free' ? symmetryBreak(p) : undefined };
    const s = new ColoringSolver(problem, { logProof: true });
    s.run();
    return { clauses: clausesOf(problem), proof: s.proof };
  }, [name, free]);
  const line = Math.min(where, proof.length);
  const lines = useMemo(() => {
    if (damage === 'drop') return proof.filter((_, i) => i !== line - 1);
    if (damage === 'flip') return proof.map((c, i) => (i === line - 1 && c.length ? [c[0] ^ 1, ...c.slice(1)] : c));
    if (damage === 'cut') return proof.slice(0, -1);
    return proof;
  }, [proof, damage, line]);
  const verdict = useMemo(() => checkCertificate(clauses, lines), [clauses, lines]);
  const touched = damage === 'flip' && proof[line - 1].length > 0;
  return (
    <DemoFrame>
      <Board>
        <Caption>What the solver says it has learned. Each line has to follow from the graph and the lines above it.</Caption>
        <ol className="max-h-80 space-y-1 overflow-y-auto pr-1 font-mono text-[12.5px]" tabIndex={0} aria-label="Certificate">
          {lines.map((c, i) => {
            const bad = !verdict.ok && verdict.line === i;
            const reached = i < verdict.checked || bad;
            return (
              <li key={i} className="flex gap-2 rounded px-1.5 py-0.5" style={{ background: bad ? 'rgba(251,113,133,0.18)' : i === line - 1 && touched ? INK.panel : undefined, opacity: reached ? 1 : 0.35 }}>
                <span className="w-5 shrink-0 text-right" style={{ color: INK.dim }}>{i + 1}</span>
                <span className="w-4 shrink-0" style={{ color: bad ? INK.bad : INK.good }}>{bad ? '✗' : reached ? '✓' : ''}</span>
                <span>{c.length ? c.map(words).join(' or ') : 'contradiction'}</span>
              </li>
            );
          })}
        </ol>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Graph" value={name} onValueChange={setName} options={[{ value: 'spindle', label: 'Spindle' }, { value: 'golomb', label: 'Golomb’s graph' }]} />
        <OptionGroup aria-label="Start" value={free} onValueChange={setFree} options={[{ value: 'plain', label: 'From nothing' }, { value: 'free', label: 'One triangle colored for free' }]} />
        <OptionGroup aria-label="Damage" value={damage} onValueChange={setDamage} options={[{ value: 'none', label: 'Leave it alone' }, { value: 'drop', label: 'Delete a line' }, { value: 'flip', label: 'Change a line' }, { value: 'cut', label: 'Cut off the end' }]} />
        {(damage === 'drop' || damage === 'flip') && <LabeledSlider label="Which line" value={line} min={1} max={proof.length} onValueChange={setWhere} />}
        <DemoStat value={verdict.ok ? 'accepted' : 'rejected'} label={`after ${verdict.checked} good ${verdict.checked === 1 ? 'line' : 'lines'}`} alarming={!verdict.ok} />
        <DemoCallout tone={verdict.ok ? undefined : 'rose'}>
          {verdict.ok
            ? damage === 'none'
              ? <>Every line checks out, down to the contradiction. To test a line, assume it is false and follow what is forced: a clash must turn up. No guessing is needed, so the checker can be short and simple. Now try to fool it.</>
              : damage === 'flip' && !touched
                ? <>The last line is empty, so there was nothing in it to change.</>
                : <>Still accepted, and rightly: {damage === 'drop' ? 'the lines after it can be reached without the one you removed.' : 'the changed line also follows, and so does the rest.'} A checker does not ask whether the certificate is the original one, only whether it proves the claim. Try another line.</>
            : verdict.reason === 'no-ending'
              ? <>Every line is true, but no contradiction is ever reached. True statements about the graph are not yet a proof that it cannot be colored.</>
              : <>Line {verdict.line + 1} does not follow by forced moves from what is above it, so the checker stops there. It may even be true. It has not been shown.</>}
        </DemoCallout>
        <DemoNote>“4 is 2” means that point 4 has color 2. The checker gets the list of demands and the certificate, and uses nothing else from the solver. Marijn Heule’s 5-chromatic graphs come with certificates of this kind, checked in the same way.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
