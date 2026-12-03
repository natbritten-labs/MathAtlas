'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { OracleConstruction } from './OracleConstruction';
import { OracleGame } from './OracleGame';
import { OraclePspace } from './OraclePspace';

/**
 * Baker, Gill and Solovay's theorem in three parts: a game the reader loses
 * to an adversary, the staged construction of an oracle relative to which
 * P ≠ NP, and an oracle relative to which P = NP.
 */

type Part = 'game' | 'construction' | 'opposite';

const PARTS: Array<{ value: Part; label: string }> = [
  { value: 'game', label: '1. You against the adversary' },
  { value: 'construction', label: '2. Build a world where P ≠ NP' },
  { value: 'opposite', label: '3. A world where P = NP' },
];

export function OracleWorlds() {
  const [part, setPart] = useState<Part>('game');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup aria-label="Which part" options={PARTS} value={part} onValueChange={setPart} />
      </div>
      {part === 'game' ? <OracleGame /> : part === 'construction' ? <OracleConstruction /> : <OraclePspace />}
      <div className="border-t p-4">
        <DemoCallout tone="amber">
          <strong>The moral.</strong> Parts 2 and 3 are two worlds with opposite answers. A proof technique that works
          unchanged when every machine is handed the same oracle (it “relativises”) would give the same answer in
          both, which is impossible. Diagonalisation and step-by-step simulation both relativise. So neither can
          settle P versus NP, in either direction.
        </DemoCallout>
      </div>
    </DemoFrame>
  );
}
