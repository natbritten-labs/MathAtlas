'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { CongruentPanel } from './CongruentPanel';
import { RanksAndShaPanel } from './RanksAndShaPanel';
import { DisproofPanel } from './DisproofPanel';

/**
 * What a proof brings, and what a disproof would have looked like, each with a live computation:
 * Tunnell’s counts deciding congruent numbers, the rank and Sha of every catalogue curve with what
 * is proved for it, and the board of (rank, order of vanishing) on which a counterexample
 * would have had to sit. One panel component per tab.
 */

type Tab = 'congruent' | 'ranks' | 'disproof';

export function WhatAProofWouldBring() {
  const [tab, setTab] = useState<Tab>('congruent');
  return (
    <DemoFrame>
      <div className="space-y-4 p-4" style={{ background: '#050510' }}>
        <OptionGroup
          aria-label="Consequence"
          value={tab}
          onValueChange={setTab}
          options={[
            { value: 'congruent' as Tab, label: 'Congruent numbers' },
            { value: 'ranks' as Tab, label: 'Ranks and Sha' },
            { value: 'disproof' as Tab, label: 'What a disproof would look like' },
          ]}
        />
        {tab === 'congruent' && <CongruentPanel />}
        {tab === 'ranks' && <RanksAndShaPanel />}
        {tab === 'disproof' && <DisproofPanel />}
      </div>
      <DemoControls>
        <DemoNote>
          {tab === 'congruent' &&
            'Tunnell’s counts are exact whole numbers; the triangle search tries x = d·a²/b² with a, b up to 40 for the chosen n (24 on the board), so “no triangle found here” says nothing about larger triangles. Teal is the counting side, fuchsia the analytic side, emerald a triangle found, which is a proof.'}
          {tab === 'ranks' &&
            'Points found are the catalogue generators, checked independent by the determinant of their height matrix. Orders of vanishing are judged numerically and the orders of Sha are the ones the formula predicts; what is proved for each curve is listed beside them. Rows shaded violet are the curves whose Sha is known to be finite only by the Lean proof of December 2026.'}
          {tab === 'disproof' &&
            'The hollow dashed curve is hypothetical: drag it, or use the arrow keys. Shading is what published theorems say about a curve on that square, and a violet outline marks the squares only the Lean proof of December 2026 rules out; the blue dots are real curves whose order of vanishing was computed here, numerically.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
