'use client';

import React, { useMemo, useState } from 'react';
import { DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { LEDUC, RegretSolver, exploitability } from '@/lib/game-theory/poker';
import { plain } from '../shared/Kit';
import { PokerTable } from '../shared/PokerTable';

const LEVELS = [{ value: 1, label: 'After 1 pass' }, { value: 10, label: 'After 10' }, { value: 600, label: 'After 600' }];

/** Leduc hold'em against a strategy trained on the spot, for as long as the reader chooses. */
export function PlayLeduc() {
  const [passes, setPasses] = useState(600);
  const { policy, weak } = useMemo(() => {
    const solver = new RegretSolver(LEDUC, 'plus');
    solver.run(passes);
    const p = solver.average();
    return { policy: p, weak: exploitability(LEDUC, p) };
  }, [passes]);
  return (
    <DemoFrame>
      <PokerTable rules={LEDUC} policy={policy} seed={42} note={(n) => (n < 50 ? 'With pots this size luck hides skill for a long time.' : 'The cost of your choices says more than the chips do.')} />
      <div className="space-y-3 px-4 pb-4">
        <OptionGroup aria-label="How long the solver trained" value={passes} onValueChange={setPasses} options={LEVELS} />
        <DemoNote>Leduc hold’em: six cards, two each of jack, queen and king. One chip each to start, a round of betting in 2s, a shared card, then a round in 4s, with at most one raise a round. A pair with the shared card wins; otherwise the higher card. This version was trained in your browser and a perfect opponent could win {plain(weak, 4)} chips a hand from it. A new choice takes effect with the next hand.</DemoNote>
      </div>
    </DemoFrame>
  );
}
