import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { BraceletPainter } from '@/components/Combinatorics/Symmetry/BraceletPainter';
import { CarbonSkeletons } from '@/components/Combinatorics/Symmetry/CarbonSkeletons';
import { PaintTheCube } from '@/components/Combinatorics/Symmetry/PaintTheCube';

export default function CountingUpToSymmetryPage() {
  return (
    <CombinatoricsPageLayout slug="counting-up-to-symmetry">
      <Opening title="Counting up to Symmetry">
        A bracelet on a table can be turned or picked up and laid down the other way, and it is still the same bracelet. So how many different ones are there? Counting all arrangements gives far too many, and dividing does not quite work. The way out is to count what each symmetry leaves alone.
      </Opening>

      <DemoSection title="All the Disguises of a Bracelet" try="Choose a colour and drag it over the beads. See which positions belong to the same bracelet, and try to collect every kind." demo={<BraceletPainter />} minHeight={1150}>
        <Prose>
          Six beads in two colours can be painted in 64 ways. A bracelet of six beads has 12 moves, six turns and six ways to turn it over. But 64 is not a multiple of 12. The trouble is that symmetric bracelets have fewer disguises than others, so they are not counted 12 times.
        </Prose>
        <Result
          name="the counting lemma of Cauchy, Frobenius and Burnside"
          proof={
            <>
              <p>
                For each arrangement, count the moves that leave it unchanged, and add these numbers up over all arrangements. Take one kind of bracelet with d disguises. Each disguise is left alone by g/d of the g moves, as the numbers under the demo show. So the d disguises together add
                exactly g to the sum, whatever d is.
              </p>
              <p>
                Every kind adds g, so the sum is g times the number of kinds. Now add up the same pairs the other way round, move by move: how many arrangements does each move leave alone? Dividing that sum by g gives the number of kinds.
              </p>
            </>
          }
        >
          The number of arrangements that are different up to symmetry is the average number of arrangements left unchanged by a move.
        </Result>
        <Prose>
          For six beads and two colours, the six turns leave 64, 2, 4, 8, 4 and 2 arrangements unchanged. Three of the ways to turn it over leave 16 and the other three leave 8. The sum is 156, and 156 ÷ 12 = 13 kinds.
        </Prose>
      </DemoSection>

      <DemoSection title="The Whole Inventory in One Polynomial" try="Tap the cube or its flat picture to paint it. Tap a turn to see what it does, then a term of the polynomial to see its patterns." demo={<PaintTheCube />} minHeight={1250}>
        <Prose>
          A move sends the painted parts round in cycles, and a pattern survives the move when each cycle has a single colour. So the cycle lengths are all that matters. George Pólya wrote a<sub>i</sub> for a cycle of length i, gave every move a product of such letters, and took the average. For
          the faces of a cube this cycle index is (a<sub>1</sub><sup>6</sup> + 6a<sub>1</sub><sup>2</sup>a<sub>4</sub> + 3a<sub>1</sub><sup>2</sup>a<sub>2</sub><sup>2</sup> + 6a<sub>2</sub><sup>3</sup> + 8a<sub>3</sub><sup>2</sup>)/24.
        </Prose>
        <Result name="Redfield 1927, Pólya 1937">
          Replace each a<sub>i</sub> in the cycle index by o<sup>i</sup> + b<sup>i</sup> + …, one term for each colour. In the polynomial that results, the coefficient of o<sup>p</sup>b<sup>q</sup>… is the number of patterns that use the first colour p times, the second q times, and so on.
        </Result>
        <Drawer title="Why the substitution works">
          <p>
            Take one move and one of its cycles, of length i. If the pattern is to survive, the whole cycle has a single colour, so it uses up i parts of orange, or i parts of blue. That is what o<sup>i</sup> + b<sup>i</sup> says. Multiplying over all cycles lists every surviving pattern by the
            amounts of paint it uses.
          </p>
          <p>
            Now fix the amounts and apply the counting lemma to just those patterns. The average over all moves is the coefficient. Setting o = b = 1 forgets the amounts and gives the total, which for two colours and the faces of a cube is 10.
          </p>
          <p>
            John Howard Redfield had found the main ideas ten years before Pólya, in the only mathematical paper he published in his lifetime. It went unnoticed for decades.
          </p>
        </Drawer>
      </DemoSection>

      <DemoSection title="How Many Molecules?" try="Tap atoms to attach carbons, and collect every skeleton with six or seven atoms." demo={<CarbonSkeletons />} minHeight={1050}>
        <Prose>
          Chemistry gave Pólya his best examples. In an alkane, carbon atoms with four bonds each are joined in a tree, and hydrogen fills the bonds left over. Two molecules with the same atoms joined in different ways are different substances with different boiling points. How many are there with
          n carbon atoms?
        </Prose>
        <Prose>
          Arthur Cayley counted them in the 1870s and made mistakes from 12 atoms on. Pólya’s method turns the question into an equation for a <LessonLink slug="generating-functions">generating function</LessonLink>. A side group is empty, or it is a carbon with three smaller side groups in any
          order. That sentence gives R(z) = 1 + z (R(z)<sup>3</sup> + 3R(z)R(z<sup>2</sup>) + 2R(z<sup>3</sup>))/6, where the bracket is the cycle index for three places in any order.
        </Prose>
        <Prose>
          From eleven carbons on, each further carbon multiplies the count by a little more than the one before, and the factor creeps up towards about 2.815. Pólya showed how to read such growth from the equation itself.
        </Prose>
      </DemoSection>

      <Closing
        points={[
          'The number of kinds is the average number of arrangements that a move leaves unchanged.',
          'Disguises times the moves that change nothing always gives the number of moves.',
          'Only the cycle lengths of each move matter, and one polynomial lists all patterns by the paint they use.',
          'The same method counts molecules, where the symmetry is that branches come in no order.',
        ]}
      >
        <LessonLink slug="permutations">Permutations</LessonLink> for cycles, <LessonLink slug="generating-functions">Generating Functions</LessonLink>, and <ModuleLink href="/group-theory">Group Theory</ModuleLink>, where symmetries are studied for their own sake.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
