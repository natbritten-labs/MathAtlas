import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/MeasureTheory/shared/DemoSection';
import { WalkTheSphere } from '@/components/MeasureTheory/BanachTarski/WalkTheSphere';
import { OnePieceBecomesThree } from '@/components/MeasureTheory/BanachTarski/OnePieceBecomesThree';
import { HideAHole } from '@/components/MeasureTheory/BanachTarski/HideAHole';
import { EdgesAgainstSize } from '@/components/MeasureTheory/BanachTarski/EdgesAgainstSize';

export default function BanachTarskiPage() {
  return (
    <MeasureTheoryPageLayout slug="banach-tarski">
      <PageHeader title="The Banach–Tarski Paradox" theme="rose">
        <p>
          A solid ball can be cut into five pieces, and the pieces moved without stretching or bending until they form two balls, each as large as the first. Stefan Banach and Alfred Tarski proved in 1924 that finitely many pieces are enough, and Raphael Robinson brought the number down to five in 1947. Nothing is wrong with the proof. Some of the pieces are so scattered that no volume can be given to them, so there is no sum of volumes that could go wrong.
        </p>
      </PageHeader>

      <DemoSection title="Two Turns with No Way Home" try="Press the letters to turn the ball. Try to bring the amber point back without undoing your moves." demo={<WalkTheSphere />} minHeight={920}>
        <TheoremProof
          kind="Theorem"
          accent="rose"
          statement={<>Let a and b be turns about two axes at a right angle, both through the angle whose cosine is 3/5. No chain of a, b and their reverses brings the ball home, unless neighbouring letters cancel.</>}
        >
          <p>Five times each turn is a matrix of whole numbers. So a word of n letters is a turn W for which 5<sup>n</sup> W is made of whole numbers. If W were the identity, every entry of 5<sup>n</sup> W would be divisible by 5. Look at the remainders. Modulo 5,</p>
          <Formula>
            (5a)<sup>2</sup> ≡ 5a,
          </Formula>
          <p>
            because the block of 5a that does the turning has rows (3, −4) and (4, 3), and the square of that block has rows (−7, −24) and (24, −7), with the same remainders. So a run of one letter never becomes 0. For mixed words, note that the remainders of each of the four matrices have the form <em>column times row</em>. In a product, the row of one letter meets the column of the next, and that number is a remainder other than 0 except when the two letters cancel. So a word in which nothing cancels has a remainder
            other than 0 somewhere.
          </p>
        </TheoremProof>
        <Prose>
          Because of this, different words are different turns, and the words form a <strong>free group</strong> on two letters. Felix Hausdorff had the idea first. In 1914 he took a half turn and a third of a turn, about two axes that do not interfere, and used them to break up a sphere, except for a scattered list of points. The paradox of Banach and Tarski grew out of his.
        </Prose>
      </DemoSection>

      <DemoSection title="One Piece Becomes Three" try="Choose the first copy and turn the piece, then the second. Go back to all four pieces and choose more starting points." demo={<OnePieceBecomesThree />} minHeight={1040}>
        <Prose>
          The places that a starting point can reach fall into four pieces, by the last turn made. Turn one piece back by its own letter and that letter is struck off. The piece now covers everything that its opposite does not. The two of them make the whole orbit, and the other two pieces are still unused.
        </Prose>
        <Theorem kind="In symbols" accent="rose">
          If W(a) is the set of words that begin with a, then the whole group is W(a⁻¹) ∪ a⁻¹W(a), and also W(b⁻¹) ∪ b⁻¹W(b).
        </Theorem>
        <DeepDive title="From one orbit to a whole ball" accentColor="rose">
          <p>
            The sphere is made of such orbits, as many as there are points on a line. Choose one starting point in each, by the <ModuleLink href="/set-theory/axiom-of-choice">axiom of choice</ModuleLink>. Colour every orbit from its own starting point. Now the red piece is all the red points of all the orbits, and one turn moves the whole of it at once. That doubles the sphere, apart from the points that lie on the axis of some
            word. There are only as many of those as there are words, and they can be hidden as in the circle demo below.
          </p>
          <p>
            For the solid ball, let each point of the sphere carry the spoke that joins it to the centre. The centre is left over, one missing point, which is hidden in the same way. Robinson showed that five pieces are enough for the ball and that four are too few. A paper of 2026 by Cesare Straffelini and Kilian Zambanini, in <em>Fundamenta Mathematicae</em>, asks the same about making any
            number of balls.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Hiding a Hole" try="Turn the red flock and see the hole fill up. Then try 1/5 of a turn." demo={<HideAHole />} minHeight={820}>
        <Prose>
          A circle with a point missing can be cut into two pieces that make a circle with nothing missing. The trick is that of a hotel with endlessly many full rooms: when everyone moves one door down, a room is gained or lost. It works for any list of holes on a sphere too, since there is always some turn that never brings one hole onto another.
        </Prose>
      </DemoSection>

      <DemoSection title="Why It Fails in the Plane" try="Grow a square on the grid and a clump on the tree, and compare the links that leave them." demo={<EdgesAgainstSize />} minHeight={860}>
        <Prose>
          Nobody can double a square this way. Banach proved in 1923 that every set in the plane, however strange, can be given an area that agrees with the usual one, is unchanged by motions, and adds up over finitely many pieces. So finitely many pieces of a square never make two squares.
        </Prose>
        <Prose>
          John von Neumann found the reason in 1929. It lies in the motions and not in the space. The motions of the plane behave like the grid: there are large sets of them with hardly any edge, and averaging over such a set gives a fair size to everything. A free group behaves like the tree, where every set is mostly edge. Turns in space contain a free group. Turns and slides of the plane do not.
        </Prose>
        <DeepDive title="Cuts that can be measured" accentColor="rose">
          <p>
            Tarski asked in 1925 whether a disc can be cut into finitely many pieces that make a square of the same area. Miklós Laczkovich proved in 1990 that it can, by slides alone, with about 10<sup>50</sup> pieces that nobody could describe. In 2017 Łukasz Grabowski, András Máthé and Oleg Pikhurko did it with measurable pieces, and Andrew Marks and Spencer Unger with Borel sets, which need no choice at all.
          </p>
          <p>
            In space the paradox leaves one question for well-behaved sets: is volume the only fair size, if sizes need only add up over finitely many pieces? For Lebesgue measurable sets the answer has been yes since the 1980s. For Borel sets it was open. A preprint by Konstantin Slutsky of 18 November 2026 claims that the answer is yes there as well. It says that its main results were obtained by AI. We found no sign that it has been
            refereed.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Two turns of a ball can be independent, so that different chains of them always give different turns.</li>
          <li>In a free group, one piece out of four becomes three of the four when it is moved by one letter.</li>
          <li>The axiom of choice carries this to the ball. Some of the pieces have no volume, so no volume is doubled.</li>
          <li>In the plane the motions are too tame, and every finite cutting keeps area.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="non-measurable-sets">Non-Measurable Sets</LessonLink> for the choice on a circle, <LessonLink slug="why-measure-is-hard">Why Measure Is Hard</LessonLink> for honest cutting, and <ModuleLink href="/group-theory/cayley-diagrams">Cayley Diagrams</ModuleLink> for pictures of groups.
        </p>
      </SummaryCard>
    </MeasureTheoryPageLayout>
  );
}
