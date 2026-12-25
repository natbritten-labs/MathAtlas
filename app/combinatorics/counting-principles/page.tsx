import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { ChoiceTree } from '@/components/Combinatorics/Principles/ChoiceTree';
import { CountingRestrictionsDemo } from '@/components/Combinatorics/Principles/CountingRestrictionsDemo';
import { RoundTable } from '@/components/Combinatorics/Principles/RoundTable';

export default function CountingPrinciplesPage() {
  return (
    <CombinatoricsPageLayout slug="counting-principles">
      <Opening title="Counting Without Listing">
        Combinatorics is the art of saying how many without writing them all down. Three moves do most of the work: multiply when choices follow one another, add when cases do not overlap, and divide when everything has been counted the same number of times.
      </Opening>

      <DemoSection title="A Tree of Choices" try="Change the number of options at each step, then cut a branch and see what happens to the count." demo={<ChoiceTree />} minHeight={900}>
        <Prose>
          Read the tree from the middle outwards. Each ring is one choice, and each branch that reaches the edge is one finished outcome. If every branch splits in the same way, the outcomes are found by multiplying. Once the branches differ, multiplying gives the wrong
          answer, and the shares have to be added instead.
        </Prose>
        <Result name="the product rule">
          If the first of k choices can be made in n<sub>1</sub> ways, and after any such start the next can be made in n<sub>2</sub> ways, and so on, then the whole run can be made in n<sub>1</sub> × n<sub>2</sub> × … × n<sub>k</sub> ways.
        </Result>
        <Prose>
          The words that matter are <em>after any such start</em>. The options themselves may change with what came before, as they do when all letters must differ. Only their number has to stay the same.
        </Prose>
      </DemoSection>

      <DemoSection title="A Catalogue Too Long to Read" try="Drag a wheel, slide to any page of the list, or type a code to find its number." demo={<CountingRestrictionsDemo />} minHeight={1000}>
        <Prose>
          Two letters, three digits, two letters is the pattern of a British number plate. The list of all such codes would take years to read, yet the demo opens it anywhere at once. To find entry number k it asks how many codes begin with A, then with B, and
          skips whole blocks at a time. Counting and finding are the same skill: whoever can count every block can turn a number into an object and back.
        </Prose>
        <Drawer title="When no product works">
          <p>
            Take five letters in rising order. After a first letter C there are 23 letters left to choose from, and after an X only two. No single product describes that. But a set of five letters can be put in rising order in exactly one way, so rising codes
            correspond to sets of letters, and sets are counted by <LessonLink slug="combinations">binomial coefficients</LessonLink>: C(26, 5) = 65,780.
          </p>
          <p>
            For rules with no such shortcut, the counting still goes wheel by wheel. What the demo remembers about the earlier wheels is only what the rule can feel: the last character for <em>neighbours differ</em>, and how many digits, vowels and consonants are used
            up for <em>all different</em>. That trick is the heart of <ModuleLink href="/algorithms">dynamic programming</ModuleLink>.
          </p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Round the Table" try="Drag one friend onto another to swap them. Try to light every table in the second picture." demo={<RoundTable />} minHeight={860}>
        <Prose>
          Five friends can be written in a list in 120 orders. Round a table that may be turned, those 120 fall into groups of five that look the same, so there are only 24 tables. Allow mirror images as well and 12 are left.
        </Prose>
        <Formula>
          (n − 1)! round a table that turns, and (n − 1)! / 2 for a ring that can be flipped over (n ≥ 3)
        </Formula>
        <Prose>
          Dividing works here because every group has the same size. Paint beads in only two colours and the groups have different sizes, so plain division fails. <LessonLink slug="counting-up-to-symmetry">Counting up to Symmetry</LessonLink> shows how to
          count then.
        </Prose>
      </DemoSection>

      <Closing
        points={[
          'Multiply when each choice leaves the same number of choices after it, even if the choices themselves change.',
          'Add when the possibilities split into cases that do not overlap.',
          'Divide when every object has been counted the same number of times, and check that it really is the same number.',
          'If you can count every block of a sorted list, you can open the list anywhere.',
        ]}
      >
        <ModuleLink href="/probability">Probability</ModuleLink> for counts turned into chances, <ModuleLink href="/proof-techniques/counting-two-ways">Counting in Two Ways</ModuleLink> for proofs that count, and{' '}
        <LessonLink slug="permutations">Permutations</LessonLink> for what an order can hide.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
