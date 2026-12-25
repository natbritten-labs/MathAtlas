import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SkySentences } from '@/components/Logic/Predicate/SkySentences';
import { OrderOfQuantifiers } from '@/components/Logic/Predicate/OrderOfQuantifiers';
import { VariableBindingDemo } from '@/components/Logic/Predicate/VariableBindingDemo';

export const metadata: Metadata = {
  title: 'Predicate Logic: Worlds You Build and Sentences That Flip | Mathematical Logic | MathAtlas',
  description: 'Drag suns, moons and comets while first-order sentences turn true and false, swap quantifiers, and see how variables get captured.',
};

export default function PredicateLogicPage() {
  return (
    <LogicPageLayout slug="predicate-logic">
      <Opening title="For All and There Exists">
        “Every moon has a sun near it.” Truth tables cannot see inside such a sentence. Two new signs can: <strong>∀</strong>, for all, and <strong>∃</strong>, there is.
      </Opening>

      <Part
        title="A Sky You Can Argue About"
        intro={<>Drag the things around and watch the sentences flip. Press a sentence to see which things settle it.</>}
        demo={<SkySentences />}
        minHeight={1000}
      >
        <Fact kind="Rule">
          “Not for all” is “there is one that does not”: ¬∀<em>x</em> <em>P</em>(<em>x</em>) says the same as ∃<em>x</em> ¬<em>P</em>(<em>x</em>). And ¬∃<em>x</em> <em>P</em>(<em>x</em>) says the same as ∀<em>x</em> ¬<em>P</em>(<em>x</em>).
        </Fact>
        <Prose>Gottlob Frege introduced quantifiers in his <em>Begriffsschrift</em> of 1879. The logic of names, predicates, connectives and quantifiers over things is called first-order logic, or predicate logic. Nearly all of mathematics can be written in it, starting from <ModuleLink href="/set-theory">set theory</ModuleLink>.</Prose>
      </Part>

      <Part
        title="The Order Matters"
        intro={<>Everybody likes somebody. Is there somebody everybody likes? The words are the same. Only their order has changed.</>}
        demo={<OrderOfQuantifiers />}
        minHeight={940}
      >
        <Drawer title="Where this order decides a definition">
          <p>In calculus, a function is continuous when for every point and every tolerance there is a distance that works. It is uniformly continuous when for every tolerance there is one distance that works for every point. The second is stronger, for the same reason that one sun near every moon is more than a sun for each moon.</p>
          <p>For centuries people argued with such sentences in words, and sometimes slid from one order to the other without noticing.</p>
        </Drawer>
      </Part>

      <Part
        title="Who Controls Which Variable"
        intro={<>A variable belongs to the nearest quantifier with its name. When you replace a variable by something else, that something can be caught by a quantifier it never met.</>}
        demo={<VariableBindingDemo />}
        minHeight={860}
      >
        <Prose>Programmers know the same trouble as a clash between local names. Every program that handles proofs or code has to get this right, and it is a well-known source of mistakes.</Prose>
      </Part>

      <Closing
        points={[
          <>One exception sinks “for all”, and one example proves “there is”.</>,
          <>∃<em>y</em> ∀<em>x</em> is stronger than ∀<em>x</em> ∃<em>y</em>: one for everybody, against one for each.</>,
          <>In an empty world every “for all” is true and every “there is” is false.</>,
          <>A bound variable is only a placeholder, and renaming it changes nothing.</>,
        ]}
      >
        <ModuleLink href="/logic/quantifier-games">Quantifiers as Games</ModuleLink>, <ModuleLink href="/model-theory">Model Theory</ModuleLink>, and <ModuleLink href="/set-theory">Set Theory</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
