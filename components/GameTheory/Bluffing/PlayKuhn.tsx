'use client';

import React, { useMemo, useState } from 'react';
import { DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { KUHN, kuhnEquilibrium } from '@/lib/game-theory/poker';
import { PokerTable } from '../shared/PokerTable';

/** Three-card poker against an equilibrium strategy, with the exact cost of every choice. */
export function PlayKuhn() {
  const [bluff, setBluff] = useState(20);
  const policy = useMemo(() => kuhnEquilibrium(bluff / 100), [bluff]);
  return (
    <DemoFrame>
      <PokerTable rules={KUHN} policy={policy} seed={19} note={(n) => (n < 30 ? 'Chips swing a good deal over so few hands. What you gave up is the fairer measure.' : 'Over many hands your chips drift towards minus what you gave up.')} />
      <div className="space-y-3 px-4 pb-4">
        <LabeledSlider label="How often the solver bluffs with a jack when it acts first" value={bluff} displayValue={`${bluff}%`} min={0} max={33} onValueChange={setBluff} />
        <DemoNote>A change takes effect with the next hand. Every setting is an equilibrium, so none is easier to beat: over both seats the best you can do is break even. The solver does not learn from you. It would not profit from your habits as much as a player who studied you.</DemoNote>
      </div>
    </DemoFrame>
  );
}
