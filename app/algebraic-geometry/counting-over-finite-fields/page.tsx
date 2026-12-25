import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { PointsOnAClock } from '@/components/AlgebraicGeometry/Counting/PointsOnAClock';
import { TheShapeOfTheErrors } from '@/components/AlgebraicGeometry/Counting/TheShapeOfTheErrors';
import { CountTwiceKnowAll } from '@/components/AlgebraicGeometry/Counting/CountTwiceKnowAll';

export default function CountingPage() {
  return (
    <AlgebraicGeometryPageLayout slug="counting-over-finite-fields">
      <PageHeader title="Counting over Finite Fields" theme="violet">
        <p>
          On a clock with p hours an equation in x and y has only finitely many candidates, so you can test them all. The answers look haphazard. Yet hidden in them is the shape of the complex curve: how many pieces it has, and how many holes.
        </p>
      </PageHeader>

      <DemoSection title="Solutions on a Clock" try="Change p, then compare the smooth cubic with the pairs of lines." demo={<PointsOnAClock />} minHeight={1020}>
        <Prose>
          Hours on a clock with a prime number p of hours can be added, multiplied and also divided, so they form a <strong>field</strong>. Any equation with whole numbers in it makes sense there. For each x there are p candidates for y, and one of them works about once on average. So a curve in one piece should have about p solutions.
        </Prose>
        <Prose>
          The interesting part is the difference from p. For a line it is zero. For a circle it is 1, one way or the other. For a cubic it seems to have no pattern at all. The lines x<sup>2</sup> + y<sup>2</sup> = 0 are a warning: they need a square root of −1, so they can be seen only on the clocks that have one.
        </Prose>
      </DemoSection>

      <DemoSection title="The Shape of the Errors" try="Wait for the count to finish, then compare the first two curves." demo={<TheShapeOfTheErrors />} minHeight={860}>
        <Prose>
          Emil Artin guessed in the 1920s how large the error can be, and Helmut Hasse proved it for cubics in 1933: never more than 2√p. If each x were decided by tossing a coin, an error of about √p would be typical, but nothing would stop a larger one now and then. For a curve something does.
        </Prose>
        <DeepDive title="Why a half circle?" accentColor="violet">
          <p>
            Around 1960 Mikio Sato and John Tate, working separately, suggested the law. Write the error as 2√p·cos θ. Then θ should be spread over 0 to π in proportion to sin<sup>2</sup>θ, which gives the half circle. It is the same spread as for a random rotation of a special kind.
          </p>
          <p>
            For cubics over the ordinary fractions without complex multiplication, this is now a theorem. Laurent Clozel, Michael Harris, Nicholas Shepherd-Barron and Richard Taylor proved it for a large class in papers that appeared from 2008, and Thomas Barnet-Lamb, David Geraghty, Harris and Taylor finished the case in 2011. See <ModuleLink href="/birch-swinnerton-dyer">Birch and Swinnerton-Dyer</ModuleLink> for what else the errors know.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Count Twice, Know All" try="Press the button to test the predictions, one field after another." demo={<CountTwiceKnowAll />} minHeight={920}>
        <Prose>
          There are finite fields with p<sup>2</sup>, p<sup>3</sup> and any other power of p elements, each built by adding a new number to the clock, as i is added to the real numbers. Each one holds more points of the curve. The counts obey a rule that no one would guess from the first few.
        </Prose>
        <TheoremProof kind="Theorem" name="Weil, for curves" statement={<>Let a smooth projective curve in one piece have genus g over the field with p elements. There are 2g complex numbers α, each of absolute value √p, such that for every k the number of points over the field with p<sup>k</sup> elements is p<sup>k</sup> + 1 − Σ α<sup>k</sup>.</>} accent="violet">
          <Formula>|N − (q + 1)| ≤ 2g√q,  where q = p<sup>k</sup></Formula>
          <p>André Weil announced a proof in 1940 and published it in 1948. The idea is to count fixed points. Raising each coordinate to the power p is a map of the curve to itself, and the points with coordinates on the clock are just the ones that it leaves in place. In topology, fixed points of a map can be counted from what it does to loops, and a surface with g holes has 2g independent loops.</p>
          <p>For a curve over a finite field there are no loops in the usual sense. Weil found a substitute, and saw that a proper theory of “loops” for all varieties over all fields would give much more.</p>
        </TheoremProof>
        <DeepDive title="From curves to everything" accentColor="violet">
          <p>
            In 1949 Weil stated what should hold in every dimension. The search for that theory of loops reshaped the subject. Bernard Dwork proved the first part in 1960 by other means. Alexander Grothendieck, Michael Artin and others built the theory, called étale cohomology, and Pierre Deligne completed the proof in 1974.
          </p>
          <p>
            The statement that all α have the same size is called the Riemann hypothesis for curves over finite fields, because the α play the part of the zeros of the zeta function. See <ModuleLink href="/riemann-hypothesis">Riemann Hypothesis</ModuleLink>, and <ModuleLink href="/schemes">Schemes</ModuleLink> for the language in which this was done.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>A plane curve that stays in one piece over every larger field has about p points modulo p.</li>
          <li>The error is at most about 2g√p, where g is the number of holes of the complex curve, at every prime where the curve stays smooth.</li>
          <li>Counting over the first g fields decides the count over all the others.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="elliptic-curves">Adding Points on a Cubic</LessonLink>, where the points modulo p are added, and <LessonLink slug="genus-and-riemann-surfaces">Genus and Riemann Surfaces</LessonLink>.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
