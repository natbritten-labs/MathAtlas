import React from 'react';
import type { Metadata } from 'next';
import { ProofAssistantsPageLayout } from '@/components/ProofAssistants/ProofAssistantsPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/ProofAssistants/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SameByComputing } from '@/components/ProofAssistants/Equality/SameByComputing';
import { RewriteTheLine } from '@/components/ProofAssistants/Equality/RewriteTheLine';
import { TellThemApart } from '@/components/ProofAssistants/Equality/TellThemApart';

export const metadata: Metadata = {
  title: 'Equality: When Is 0 + n the Same as n? | Proof Assistants | MathAtlas',
  description: 'Some equations hold by computing alone and others need a proof. Test pairs of expressions, rewrite one into another law by law, and prove that 0 is not 1.',
};

export default function EqualityPage() {
  return (
    <ProofAssistantsPageLayout slug="equality">
      <Opening title="Equality">
        A proof assistant has two notions of “the same”. Some things are equal because they compute to the same result, and that needs no argument. Others are equal because somebody proved it. Much of the daily work lies on the border between the two.
      </Opening>

      <Part
        title="The Same by Computing"
        intro={<>To a mathematician, <code>n + 0</code> and <code>0 + n</code> are equally obvious. To the kernel they are not.</>}
        demo={<SameByComputing />}
        minHeight={700}
      >
        <Fact kind="Definition" name="Equality">
          For any <code>a</code> there is one basic proof, <code>Eq.refl : a = a</code>. It also proves <code>a = b</code> whenever <code>a</code> and <code>b</code> compute to the same expression. Every other proof of an equation is built from this one with the rule below.
        </Fact>
      </Part>

      <Part
        title="Rewrite the Line"
        intro={<>Carry the first line to the goal, one law at a time. Choose the part to work on, then press a law that fits.</>}
        demo={<RewriteTheLine />}
        minHeight={720}
      >
        <Fact kind="Rule" name="Substitution, after Leibniz">
          If <code>a = b</code> and <code>P a</code> holds, then <code>P b</code> holds, for any property <code>P</code>. Equal things can stand in for each other anywhere.
        </Fact>
      </Part>

      <Part
        title="Tell Them Apart"
        intro={<>Turned around, the same rule proves that things are different. Find a property that holds for one number and not for the other.</>}
        demo={<TellThemApart />}
        minHeight={700}
      >
        <Drawer title="Can two proofs of one equation differ?">
          <p>In Lean, no: any two proofs of the same statement count as equal, and an equation is a statement. Other systems leave the question open. If you let equations have several different proofs, equality begins to look like a space, in which a proof is a path. That is <ModuleLink href="/homotopy-type-theory/equality-is-a-space">homotopy type theory</ModuleLink>, and the substitution rule becomes <ModuleLink href="/homotopy-type-theory/transport">transport</ModuleLink> along a path.</p>
        </Drawer>
        <Prose>There is no need to assume that 0 and 1 are different. The proof uses only the way the numbers were defined: a function on them may give different answers in different cases.</Prose>
      </Part>

      <Closing
        points={[
          <>Equal by computing costs nothing. Equal by proof costs a proof.</>,
          <>Equality is used by substitution: what holds of one holds of the other.</>,
          <>To show that two things differ, find a property that separates them.</>,
        ]}
      >
        <ModuleLink href="/homotopy-type-theory/equality-is-a-space">Equality Is a Space</ModuleLink>, <ModuleLink href="/homotopy-type-theory/transport">Transport</ModuleLink>, and <ModuleLink href="/theory-of-computation/lambda-calculus">Lambda Calculus</ModuleLink> for computing with functions.
      </Closing>
    </ProofAssistantsPageLayout>
  );
}
