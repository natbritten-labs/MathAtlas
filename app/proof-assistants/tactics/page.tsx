import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { LogicBoard } from '@/components/ProofAssistants/Tactics/LogicBoard';
import { NumberBoard } from '@/components/ProofAssistants/Tactics/NumberBoard';
import { WhatAMoveWrites } from '@/components/ProofAssistants/Tactics/WhatAMoveWrites';

export const metadata: Metadata = {
  title: 'Proving by Moves: Play With Tactics | Proof Assistants | MathAtlas',
  description: 'Prove statements about logic and numbers move by move, with the proof term written beside you and checked by a kernel at the end. Type any goal of your own.',
};

export default function TacticsPage() {
  return (
    <ProofAssistantsPageLayout slug="tactics">
      <Opening title="Proving by Moves">
        Hardly anybody writes large proofs out as finished objects. You look at the goal, make a move, and see what is left. The moves are called tactics. While you play, the assistant writes the real proof.
      </Opening>

      <Part
        title="A Board for Logic"
        intro={<>What you know is blue, and what you have to show is amber. Two moves have been made. Finish the proof, or start another.</>}
        demo={<LogicBoard />}
        minHeight={900}
      >
        <Fact kind="Principle" name="Goals and moves">
          A <strong>goal</strong> is a list of known facts and one statement to prove from them. A <strong>move</strong> replaces a goal by others, perhaps none, and says how proofs of those give a proof of this one. When no goals are left, the pieces fit together into one complete proof.
        </Fact>
      </Part>

      <Part
        title="A Board for Numbers"
        intro={<>The laws of addition, proved from the definition. Choose “Your own” to type in any statement you like, true or false.</>}
        demo={<NumberBoard />}
        minHeight={900}
      >
        <Prose>If you try to prove something false, nothing stops you from playing. You will not reach the end. The board has no opinion about your statement. It only tells you what is left to show.</Prose>
      </Part>

      <Part
        title="What a Move Writes"
        intro={<>Each bar is the size of the proof after one more move. A few letters typed can add many symbols.</>}
        demo={<WhatAMoveWrites />}
        minHeight={860}
      >
        <Drawer title="Two ways to write a proof">
          <p>You may write the finished object yourself, as in <ModuleLink href="/proof-assistants/functions-that-prove">Functions That Prove</ModuleLink>. This is short and exact for small steps, and it is the usual style in Agda. Or you may give a list of moves, as here. That is the usual style in Lean, Rocq and Isabelle for longer arguments. Lean lets you change from one to the other in the middle of a line.</p>
          <p>A list of moves is hard to read without a computer, because it does not show the goals in between. Good formal proofs therefore state their main steps, in the manner of “have this, from that”. Mizar and Isabelle’s Isar language were designed around that idea.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>A tactic proof is a list of instructions for building a proof.</>,
          <>Known facts and the goal are always on the table, so you can see what is left.</>,
          <>A move may be as clever as it likes. What it writes is checked by the kernel.</>,
        ]}
      >
        <ModuleLink href="/logic/natural-deduction">Natural Deduction</ModuleLink> for the rules behind the moves, <ModuleLink href="/proof-techniques/direct-proof">Direct Proof</ModuleLink>, and <ModuleLink href="/proof-techniques/proof-by-cases">Proof by Cases</ModuleLink>.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
