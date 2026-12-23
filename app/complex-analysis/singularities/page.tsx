import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { Theorem } from '@/components/ProofTechniques/shared/Proof';
import { ThreeKinds } from '@/components/ComplexAnalysis/Singularities/ThreeKinds';
import { EndlessZoom } from '@/components/ComplexAnalysis/Singularities/EndlessZoom';
import { FindAnyValue } from '@/components/ComplexAnalysis/Singularities/FindAnyValue';

export const metadata: Metadata = {
  title: 'Singularities | Complex Analysis | MathAtlas',
  description: 'Removable points, poles and essential singularities told apart by their portraits. Zoom into e^(1/z) without end, and test Picard’s theorem on any value you like.',
};

export default function SingularitiesPage() {
  return (
    <ComplexPageLayout slug="singularities">
      <Intro title="Singularities">
        A function can fail at a single point in only three ways. It can have a hole that is easily filled, it can go to infinity, or it can do something so wild that it comes as close as you like to every number there is.
      </Intro>

      <Part
        title="Three Ways to Fail"
        intro="Walk round the point on a circle and record the largest and smallest |f| you meet. Then shrink the circle. The two lines on the chart tell you which kind of point it is."
        demo={<ThreeKinds />}
        minHeight={920}
      >
        <Theorem accent="orange" kind="Classification">
          Let f be analytic near a, except perhaps at a itself. If its Laurent series at a has no negative powers, the singularity is removable. If it has finitely many, it is a pole, and the lowest power gives the order. If it has infinitely many, it is essential.
        </Theorem>
        <Prose>
          Riemann showed that the first case needs very little checking: if |f| merely stays bounded near a, the singularity is removable. A branch point such as that of √z at 0 is not on this list, since f is not a single-valued function in any ring round it. See <LessonLink to="many-valued-functions">Functions with Many Values</LessonLink>.
        </Prose>
      </Part>

      <Part
        title="Zoom In for Ever"
        intro="Here is 0 seen through e^(1/z). Zoom in, and compare with a pole. A pole looks the same at every scale. This never settles."
        demo={<EndlessZoom />}
        minHeight={960}
      >
        <Theorem accent="orange" name="Casorati and Weierstrass">
          If a is an essential singularity of f, then in every neighbourhood of a, however small, the values of f come arbitrarily close to every complex number.
        </Theorem>
        <DeepDive title="A proof in four lines" accentColor="orange">
          <p>
            Suppose f stays at least some distance d from the number w throughout a small neighbourhood of a. Then g(z) = 1/(f(z) − w) is analytic there except at a, and |g| ≤ 1/d. By Riemann’s theorem the singularity of g is removable. But f = w + 1/g. If g(a) ≠ 0, f has a removable singularity at a, and if g(a) = 0, a pole. Either way it is not essential.
          </p>
          <p>
            Felice Casorati published the theorem in 1868 and Karl Weierstrass in 1876. Julian Sokhotski had it in his master’s thesis of 1868, and in Russian it is known by his name.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="Ask for Any Value"
        intro="Close to every number is one thing. Picard proved much more: f takes every value exactly, over and over, with at most one exception. Choose a value w in the first picture and see where it is taken in the second."
        demo={<FindAnyValue />}
        minHeight={1000}
      >
        <Theorem accent="orange" name="Picard’s great theorem">
          In every neighbourhood of an essential singularity, an analytic function takes every complex value infinitely often, with at most one exception.
        </Theorem>
        <Prose>
          Émile Picard was in his early twenties when he published this and its companion in 1879. The companion, the little theorem, says that a non-constant function analytic in the whole plane misses at most one value. The exponential misses 0. No such function misses two.
        </Prose>
      </Part>

      <Takeaways
        points={[
          'An isolated singularity is removable, a pole or essential, according to the negative powers in its Laurent series.',
          'Near a removable point f has a limit, near a pole |f| tends to infinity, and near an essential singularity neither happens.',
          'Near an essential singularity every value is taken infinitely often, with at most one exception.',
          'For e^(1/z) the exception is 0.',
        ]}
      >
        <LessonLink to="residues">The Residue Theorem</LessonLink> and <LessonLink to="series">Taylor and Laurent Series</LessonLink>.
      </Takeaways>
    </ComplexPageLayout>
  );
}
