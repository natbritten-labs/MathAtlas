import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { BugList } from '@/components/ProofAssistants/Wrong/BugList';
import { HuntAtRandom } from '@/components/ProofAssistants/Wrong/HuntAtRandom';
import { TwoCheckers } from '@/components/ProofAssistants/Wrong/TwoCheckers';
import { WhenASecondHelps } from '@/components/ProofAssistants/Wrong/WhenASecondHelps';

export const metadata: Metadata = {
  title: 'When the Checker Was Wrong: Bugs in Proof Checkers | Proof Assistants | MathAtlas',
  description: 'Get one file past two flawed checkers, see how much a second checker is worth, read the real bug lists of Lean and Rocq, and hunt for a fault with random proofs.',
};

export default function CheckerBugsPage() {
  return (
    <ProofAssistantsPageLayout slug="when-the-checker-was-wrong">
      <Opening title="When the Checker Was Wrong">
        Kernels are small, and people wrote them, so they have had mistakes. Some of those mistakes allowed a proof of something false. What matters is how they are found, and what stands behind the first line of defense.
      </Opening>

      <Part
        title="Two Checkers, One File"
        intro={<>Each of these two checkers has one mistake. The file on show uses both. Repair one of them, and try the other files.</>}
        demo={<TwoCheckers />}
        minHeight={960}
      />

      <Part
        title="How Much Is a Second Checker Worth?"
        intro={<>Each small square is a wrong file. Rose ones fooled every checker by separate mistakes, and orange ones by a mistake they have in common.</>}
        demo={<WhenASecondHelps />}
        minHeight={900}
      >
        <Fact kind="Rule" name="Independent checkers">
          If each of <em>n</em> checkers is fooled with chance <em>p</em>, separately, all of them are fooled with chance <em>p</em><sup><em>n</em></sup>. If they also share a mistake with chance <em>s</em>, that becomes <em>s</em> + (1 − <em>s</em>)<em>p</em><sup><em>n</em></sup>, which is never less than <em>s</em>.
        </Fact>
        <Prose>Independence has to be earned. In July 2026 Lean’s kernel and lean4lean were wrong together, because one had been translated from the other. The nanoda checker was written separately, and it did not have that mistake.</Prose>
      </Part>

      <Part
        title="What Has Really Gone Wrong"
        intro={<>Four episodes from Lean in 2026, and everything on the list that Rocq’s developers keep of their own critical bugs.</>}
        demo={<BugList />}
        minHeight={760}
      />

      <Part
        title="Hunting at Random"
        intro={<>Damage thousands of proofs, give each one to two checkers, and look for a difference. The first checker is broken in the way you choose.</>}
        demo={<HuntAtRandom />}
        minHeight={760}
      />

      <Closing
        points={[
          <>Real kernels have accepted false proofs, and the reports are public.</>,
          <>A second checker helps as far as its mistakes are its own.</>,
          <>Random tests find careless mistakes. Subtle ones have been found by people, and lately by machines, who were looking for them.</>,
        ]}
      >
        <ModuleLink href="/proof-techniques/proofs-and-computers">Proofs and Computers</ModuleLink>, <ModuleLink href="/logic/soundness-completeness">Soundness and Completeness</ModuleLink>, and <ModuleLink href="/proof-assistants/trusting-a-proof">Trusting a Proof</ModuleLink> for who checks the checker.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
