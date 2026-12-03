'use client';

import React from 'react';
import { DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { EmptySetCard, ExtensionalityCard, PairingCard, PowerSetCard, UnionCard } from './BuildersA';
import { ChoiceCard, FoundationCard, InfinityCard, ReplacementCard, SeparationCard } from './BuildersB';

/**
 * Demo 2, "The axioms, building": each ZFC axiom as a card with a plain statement, a small live
 * builder running the pure-set library, and the formal statement in a drawer.
 */
export function AxiomGallery() {
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 md:grid-cols-2 md:p-4">
        <ExtensionalityCard />
        <EmptySetCard />
        <PairingCard />
        <UnionCard />
        <PowerSetCard />
        <SeparationCard />
        <ReplacementCard />
        <InfinityCard />
        <FoundationCard />
        <ChoiceCard />
      </div>
      <DemoControls>
        <DemoNote>
          Sets are written with the von Neumann numerals by name: 0 = ∅, 1 = {'{'}0{'}'}, 2 = {'{'}0, 1{'}'}, and so on, so {'{'}1{'}'} is the set whose only member is 1. In
          the pictures each numeral keeps its own colour wherever it appears, and ∅ is the small ringed circle. Every result is computed from the sets you pick.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
