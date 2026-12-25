import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { CutTheGrid } from '@/components/Combinatorics/Identities/CutTheGrid';
import { StarsAndBarsDemo } from '@/components/Combinatorics/Identities/StarsAndBarsDemo';
import { SumDetective } from '@/components/Combinatorics/Identities/SumDetective';

export default function IdentitiesPage() {
  return (
    <CombinatoricsPageLayout slug="identities">
      <Opening title="Identities and Why They Hold">
        An identity says that two formulas always give the same number. Algebra can check it. A combinatorial proof does something better: it finds one collection that both formulas count, and then there is nothing left to check.
      </Opening>

      <DemoSection title="Cut the Grid" try="Drag the dashed fence into any shape. Every route crosses it once, so every shape proves an identity." demo={<CutTheGrid />} minHeight={1000}>
        <Prose>
          The routes from the first corner to the last do not care about your fence. Sort them by the place where they cross, and each place contributes the ways to reach it times the ways to go on. A slanting fence and an upright one give two famous results. The
          crooked ones have no names, but they are just as true.
        </Prose>
        <Result
          kind="Vandermonde’s identity"
          proof={
            <p>
              Choose r people from a room with m women and n men. Either count directly, C(m + n, r). Or sort the choices by the number j of women in them: C(m, j) ways to choose the women, and for each of those C(n, r − j) ways to choose the men.
            </p>
          }
        >
          C(m + n, r) = Σ<sub>j</sub> C(m, j) C(n, r − j)
        </Result>
        <Prose>
          The identity carries the name of Alexandre-Théophile Vandermonde, who wrote about it in 1772. It appears in Zhu Shijie’s <em>Jade Mirror of the Four Unknowns</em> of 1303, more than four centuries before.
        </Prose>
      </DemoSection>

      <DemoSection title="Stars and Bars" try="Drag a bar to change who gets what, or sweep across the picture of all the ways at once. Then insist that nobody goes without." demo={<StarsAndBarsDemo />} minHeight={860}>
        <Prose>
          Nine sweets, all alike, for four children. The only thing that matters is how many each child gets, and a row of nine stars with three bars records exactly that. Every row is a sharing and every sharing is a row, so counting one counts the other.
        </Prose>
        <Formula>
          x<sub>1</sub> + x<sub>2</sub> + … + x<sub>k</sub> = n has C(n + k − 1, k − 1) solutions in whole numbers ≥ 0
        </Formula>
        <Prose>
          If the sweets are all different, each one chooses a child, and there are k<sup>n</sup> ways. If the children are alike as well, only the sizes of the heaps matter and the count is a number of <LessonLink slug="partitions">partitions</LessonLink>. The same
          question has several answers, depending on what you agree not to tell apart.
        </Prose>
      </DemoSection>

      <DemoSection title="The Sum Detective" try="Type a term in n and k. The machine adds it up exactly and looks for the rule behind the totals." demo={<SumDetective />} minHeight={980}>
        <Prose>
          Not every sum comes with a story. The detective works out 36 totals with exact fractions and asks which short rule connects each total with its neighbours. If the rule links only two of them, a closed form usually follows.
        </Prose>
        <Drawer title="A proof that fits in one fraction">
          <p>
            Herbert Wilf and Doron Zeilberger found in 1990 that many identities of the form Σ<sub>k</sub> F(n, k) = 1 can be proved by naming a single rational function R(n, k). Put G(n, k) = R(n, k) F(n, k). If F(n + 1, k) − F(n, k) = G(n, k + 1) − G(n, k), which is
            a finite check, then adding over all k makes the right-hand side collapse to 0. So the sum is the same for every n, and one small case finishes the proof.
          </p>
          <p>
            For Σ C(n, k) = 2<sup>n</sup> take F = C(n, k) / 2<sup>n</sup>. The certificate is R = −k / (2(n + 1 − k)). A computer finds such certificates by solving linear equations, and anyone can check one by hand.
          </p>
        </Drawer>
      </DemoSection>

      <Closing
        points={[
          'To prove an identity, find one collection that both sides count.',
          'Sorting a collection by any question with one answer for each member turns its size into a sum.',
          'Sharing n equal things among k people is the same as placing k − 1 bars in a row.',
          'Many sums of binomials obey a short rule that a machine can find and prove, even when no closed form exists.',
        ]}
      >
        <ModuleLink href="/proof-techniques/counting-two-ways">Counting in Two Ways</ModuleLink> for more proofs of this kind, <LessonLink slug="combinations">Combinations and Pascal’s Triangle</LessonLink> for the numbers themselves, and{' '}
        <LessonLink slug="generating-functions">Generating Functions</LessonLink> for identities proved with polynomials.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
