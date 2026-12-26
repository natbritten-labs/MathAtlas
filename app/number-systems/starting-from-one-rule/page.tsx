import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { ArrowsDemo } from '@/components/NumberSystems/Rules/ArrowsDemo';
import { DominoDemo } from '@/components/NumberSystems/Rules/DominoDemo';
import { LadderDemo } from '@/components/NumberSystems/Rules/LadderDemo';

export const metadata: Metadata = {
  title: 'Starting from One Rule | Number Systems | MathAtlas',
  description:
    'Draw what comes next as arrows until you have the counting numbers, climb from adding to towers of powers, and make a row of dominoes fall or fail.',
};

export default function StartingFromOneRulePage() {
  return (
    <NumberSystemsPageLayout slug="starting-from-one-rule">
            <Opening title="Starting from One Rule">
              What is a counting number? You could point to three apples and to three stars, but what is the three? Here is another approach. Do not ask what the numbers are. Ask only how they hang together. One thing to start from, and one rule, “the next one”, turn out to be enough for all of arithmetic.
            </Opening>

            <DemoSection title="Draw What Comes Next" try="The lasso breaks a law. Move one arrow to mend it. Which law breaks now?" demo={<ArrowsDemo />} minHeight={1150}>
              <Prose>
                Draw dots, and from each one an arrow to the dot that comes next. Most drawings look nothing like the counting numbers. Four simple demands rule out all the wrong ones.
              </Prose>
              <Prose>
                Everything has a next one. Nothing comes before 0. No two have the same next one. The fourth demand is the strange one: there is nothing except what you reach by counting from 0. Without it, a separate ring could hide next to the row, and the other three demands would never notice.
              </Prose>
              <Result
                kind="Theorem"
                name="Richard Dedekind, 1888"
                statement={<>Any two systems that meet the four demands have the same shape: there is exactly one way to match them so that 0 goes to 0 and next goes to next.</>}
              >
                <p>Match 0 with 0. Whenever x is matched with x′, match the next of x with the next of x′. By the fourth demand this reaches everything in the first system and in the second. By the second and the third demand no two are ever matched with the same one. And there was no choice at any point.</p>
              </Result>
              <Drawer title="Dedekind, Peano, and where the numbers live">
                <p>Dedekind published this analysis in 1888, and Giuseppe Peano gave the laws a compact form in 1889. They are called Peano’s axioms today. Hermann Grassmann had already derived the laws of arithmetic from “the next one” in 1861.</p>
                <p>The laws say what a number does and not what it is. If you want to have actual objects, set theory offers a set for each number: 0 is the empty set, and the next of n is n together with {'{'}n{'}'}. <ModuleLink href="/proof-assistants/numbers-from-nothing">Numbers from Nothing</ModuleLink> does the whole thing on a computer that checks every step.</p>
              </Drawer>
            </DemoSection>

            <DemoSection title="Climb the Ladder" try="Set a = 3 and b = 3, and climb from adding to towers. Then set b = 4." demo={<LadderDemo />} minHeight={1150}>
              <Prose>
                Adding b is taking the next one, b times. Multiplying by b is adding, b times. Powers repeat multiplying, and towers repeat powers. Each rung is defined by two lines: what happens at 0, and how to get from b to the next.
              </Prose>
              <Formula>a + 0 = a,  a + next(b) = next(a + b)</Formula>
              <Prose>
                On the first two rungs you may swap a and b. From the third on you may not: 2<sup>3</sup> is 8 and 3<sup>2</sup> is 9. And something else happens. The results run away from us. A tower of four 3s already has over three million million digits.
              </Prose>
            </DemoSection>

            <DemoSection title="Let Them All Fall" try="Watch n² + n + 41 fall for forty cases in a row, and then stop." demo={<DominoDemo />} minHeight={950}>
              <Prose>
                How can you prove something for all numbers, when there is no end to them? The fourth demand gives you the way. Show that it is true for 0. Show that whenever it is true for one number, it is true for the next. Then it is true for everything that counting reaches, and that is everything.
              </Prose>
              <Prose>
                Both parts are needed. If the first domino does not fall, sound steps are of no use. If one step is missing, forty successes before it prove nothing.
              </Prose>
            </DemoSection>

            <Takeaways points={[
              <>The counting numbers are fixed by a start, a rule for the next one, and four demands.</>,
              <>Adding, multiplying and powers all come from “the next one” by doing it again and again.</>,
              <>What holds for 0, and passes from each number to the next, holds for all of them.</>,
            ]}>
              <Link href="/number-systems/debts-and-directions" className={LINK}>Debts and Directions</Link> for how to go below 0, <ModuleLink href="/proof-techniques/mathematical-induction">Mathematical Induction</ModuleLink> for many more proofs of this kind, <ModuleLink href="/homotopy-type-theory/numbers-reborn">Numbers Reborn</ModuleLink> for a modern version, and <ModuleLink href="/set-theory/axiomatic-set-theory">Axiomatic Set Theory</ModuleLink> for numbers made of sets.
            </Takeaways>
    </NumberSystemsPageLayout>
  );
}
