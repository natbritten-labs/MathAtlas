import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { ChainOfDiscs } from '@/components/ComplexAnalysis/Continuation/ChainOfDiscs';
import { GammaStepByStep } from '@/components/ComplexAnalysis/Continuation/GammaStepByStep';
import { ZetaPastTheEdge } from '@/components/ComplexAnalysis/Continuation/ZetaPastTheEdge';
import { NaturalBoundary } from '@/components/ComplexAnalysis/Continuation/NaturalBoundary';

export const metadata: Metadata = {
  title: 'Analytic Continuation | Complex Analysis | MathAtlas',
  description: 'Carry a function along a path with overlapping power series, extend the gamma and zeta functions past the edge of their definitions, and meet a boundary that cannot be crossed.',
};

export default function AnalyticContinuationPage() {
  return (
    <ComplexPageLayout slug="analytic-continuation">
      <Intro title="Analytic Continuation">
        An analytic function known on a tiny disc is known, in principle, wherever it can be followed. This is how a factorial gets a value at −½ and how the zeta function escapes the series that defines it. Some functions, though, end at a wall.
      </Intro>

      <Part
        title="A Chain of Discs"
        intro="A power series says what the function is inside one disc. Choose a point near the edge, expand again, and the new disc reaches further. Follow a path this way, first over the top and then underneath, and compare the values at the end."
        demo={<ChainOfDiscs />}
        minHeight={1120}
      >
        <Theorem accent="orange" name="continuation is unique">
          If two functions analytic on a connected region agree on a small disc in it, or merely at a sequence of points that closes in on a point of the region, they agree on the whole region.
        </Theorem>
        <Prose>
          So along a given path there is at most one continuation. Two paths with the same ends can disagree, but only if a singularity lies between them. If one path can be slid into the other with the function continuing along every path on the way, the results are equal. This is the monodromy theorem. See <LessonLink to="many-valued-functions">Functions with Many Values</LessonLink>.
        </Prose>
      </Part>

      <Part
        title="The Factorial of −½"
        intro="Euler’s integral extends the factorial to every z with positive real part. One simple rule then carries it to the left, a strip at a time. Add strips and move z into them."
        demo={<GammaStepByStep />}
        minHeight={1060}
      >
        <Formula>Γ(z) = ∫<sub>0</sub><sup>∞</sup> t<sup>z−1</sup> e<sup>−t</sup> dt for Re z &gt; 0, Γ(z) = Γ(z + 1)/z</Formula>
        <Prose>
          Integration by parts gives Γ(z + 1) = zΓ(z). Read from right to left, the rule defines Γ(z) for Re z &gt; −1 except at 0, then for Re z &gt; −2, and so on. Each division by zero leaves a simple pole, at 0, −1, −2 and so on. By uniqueness there is no other way to do it.
        </Prose>
      </Part>

      <Part
        title="Zeta Past the Edge of Its Series"
        intro="The series 1 + 1/2ˢ + 1/3ˢ + … converges only when the real part of s is greater than 1. Change every second sign and it converges as far as 0. A simple factor turns one into the other."
        demo={<ZetaPastTheEdge />}
        minHeight={940}
      >
        <Formula>ζ(s) = (1 − 2<sup>−s</sup> + 3<sup>−s</sup> − 4<sup>−s</sup> + …)/(1 − 2<sup>1−s</sup>), for Re s &gt; 0</Formula>
        <DeepDive title="Where the factor comes from" accentColor="orange">
          <p>
            The alternating series is the plain one with twice its even terms taken away. The even terms are 2<sup>−s</sup> + 4<sup>−s</sup> + 6<sup>−s</sup> + … = 2<sup>−s</sup>ζ(s). So the alternating series equals ζ(s) − 2·2<sup>−s</sup>ζ(s) = (1 − 2<sup>1−s</sup>)ζ(s) when Re s &gt; 1. Both sides are analytic further left, so the equation goes on holding there.
          </p>
          <p>
            The factor is 0 at s = 1, which gives ζ its pole. It is also 0 at 1 + 2πik/log 2 for every whole number k except 0. There the alternating series is 0 too, and ζ has an ordinary value.
          </p>
        </DeepDive>
        <Prose>
          The Riemann hypothesis, proved in November 2026, says that every zero of ζ with real part between 0 and 1 has real part exactly ½. The hypothesis is about the continued function: the series that defines ζ does not converge at any of those zeros. See <ModuleLink href="/riemann-hypothesis/beyond-the-edge">Riemann Hypothesis: Continuing Past the Edge</ModuleLink>.
        </Prose>
      </Part>

      <Part
        title="A Wall No Path Can Cross"
        intro="Most power series stop at a few bad points, and there is room to get past between them. In z + z² + z⁴ + z⁸ + … each exponent is double the last, and the bad points are everywhere on the circle."
        demo={<NaturalBoundary />}
        minHeight={920}
      >
        <Theorem accent="orange" name="a natural boundary">
          The function f(z) = z + z² + z⁴ + z⁸ + … is analytic for |z| &lt; 1 and cannot be continued past any arc of the circle |z| = 1.
        </Theorem>
        <Prose>
          As z goes to 1 along the radius, more and more terms are close to 1, and the sum has no limit. The series satisfies f(z) = z + f(z²), so it also blows up on the way to −1, then on the way to the square roots of −1, and in the end on the way to every point that repeated squaring takes to 1. Those points crowd every arc. In 1892 Jacques Hadamard showed that any power series with radius of convergence 1 behaves like this if each exponent is at least some fixed multiple, greater than 1, of the one before.
        </Prose>
      </Part>

      <Takeaways
        points={[
          'A power series in one disc determines the function along every path where it can be continued.',
          'Paths that pass a branch point on different sides can arrive at different values.',
          'The rule Γ(z + 1) = zΓ(z) carries the gamma function to the whole plane except 0, −1, −2 and so on.',
          'An alternating series carries ζ(s) from Re s > 1 to Re s > 0, with a pole at s = 1.',
          'Some functions have a natural boundary, where every point blocks the way.',
        ]}
      >
        <LessonLink to="series">Taylor and Laurent Series</LessonLink>, <LessonLink to="many-valued-functions">Functions with Many Values</LessonLink> and <ModuleLink href="/riemann-hypothesis">Riemann Hypothesis</ModuleLink>.
      </Takeaways>
    </ComplexPageLayout>
  );
}
