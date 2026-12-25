'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Position } from '@/lib/proof-assistants/game';
import { arithmeticKernel, checkFile } from '@/lib/proof-assistants/session';
import { Board, Box, Code, GoalView, Panels } from '../shared/Kit';
import { INK } from '../shared/palette';

const COUNT = 'def pour (n : Nat) : Nat → Nat := match n with\n  | zero => fun a => a\n  | succ k ih => fun a => ih (Nat.succ a)';
const CLAIMS = [
  {
    id: 'weak', label: 'pour n 0 = n', goal: '∀ n : Nat, pour n 0 = n', moves: ['intro n', 'induction n', 'rfl', 'compute'],
    says: 'Stuck. The goal is about pouring onto 1, and the assumption ih is about pouring onto 0. It does not apply, although the claim is true.',
  },
  {
    id: 'other', label: 'pour n 1 = n + 1', goal: '∀ n : Nat, pour n 1 = n + 1', moves: ['intro n', 'induction n', 'rfl', 'compute'],
    says: 'Stuck in the same way, one further along: now the goal is about 2 and the assumption about 1. Fixing the second number is the mistake.',
  },
  {
    id: 'strong', label: 'For every a, pour n a = n + a', goal: '∀ n a : Nat, pour n a = n + a', moves: ['intro n', 'induction n', 'intro a', 'rw [zero_add]', 'rfl', 'intro a', 'rw [succ_add]', 'exact ih (Nat.succ a)'],
    says: 'Proved. This claim says more, and that made it easier: the assumption now covers every a, so it can be used for a + 1. The first claim is the case a = 0.',
  },
] as const;

export function ProveMore() {
  const [id, setId] = useState('weak');
  const [n, setN] = useState(4);
  const claim = CLAIMS.find((c) => c.id === id)!;
  const kernel = useMemo(() => checkFile(COUNT, arithmeticKernel()).kernel, []);
  const end = useMemo(() => Position.start(claim.goal, kernel).playAll(claim.moves), [claim, kernel]);
  const done = end.done && end.submit().ok;
  const [goal] = end.open();
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <Box tone={INK.type} title="Pour n into a, one at a time"><Code text={COUNT} small /></Box>
          <Box tone={INK.known} title={`pour ${n} 0, step by step`}>
            <p className="font-mono text-xs leading-relaxed" role="img" aria-label={`pour ${n} 0 gives ${n}`}>
              {Array.from({ length: n + 1 }, (_, i) => <span key={i} className="block"><span style={{ color: INK.known }}>{'●'.repeat(n - i) || '–'}</span> <span style={{ color: INK.dim }}>|</span> <span style={{ color: INK.goal }}>{'●'.repeat(i) || '–'}</span></span>)}
            </p>
          </Box>
        </Panels>
        <Box tone={INK.goal} title="The claim, and the proof attempted"><Code text={`${claim.goal} := by\n  ${end.script.join('\n  ')}`} small /></Box>
        {goal ? <GoalView goal={goal} title="Where the proof stands" /> : <Box tone={done ? INK.good : INK.bad} title={done ? '✓ Nothing is left to prove, and the kernel accepts it' : '✕ Refused'}><p className="text-xs" style={{ color: INK.dim }}>{claim.moves.length} moves.</p></Box>}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Claim" options={CLAIMS.map((c) => ({ value: c.id, label: c.label }))} value={id} onValueChange={setId} />
        <LabeledSlider label="Example with n" value={n} min={0} max={8} onValueChange={setN} />
        <DemoCallout tone={done ? 'emerald' : 'amber'}>{claim.says}</DemoCallout>
        <DemoNote>The computer cannot see that a claim should be made more general. Finding the right claim to prove by induction is often the whole difficulty.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
