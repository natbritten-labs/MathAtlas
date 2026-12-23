import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { GrowTheDisc } from '@/components/ComplexAnalysis/Series/GrowTheDisc';
import { WhyItStops } from '@/components/ComplexAnalysis/Series/WhyItStops';
import { LaurentRings } from '@/components/ComplexAnalysis/Series/LaurentRings';

export const metadata: Metadata = {
  title: 'Taylor and Laurent Series | Complex Analysis | MathAtlas',
  description: 'Taylor discs that grow until they touch a singularity, the reason 1/(1 + x²) has a series that stops at 1, and Laurent series in the rings between singularities.',
};

export default function SeriesPage() {
  return (
    <ComplexPageLayout slug="series">
      <Intro title="Taylor and Laurent Series">
        Every analytic function is, near each point, an endless polynomial. How far that polynomial can be trusted has a simple answer, and the answer is visible only in the plane.
      </Intro>

      <Part
        title="A Disc That Grows Until It Meets Trouble"
        intro="The first picture is a function, the second a Taylor polynomial about c. Raise the degree and the second picture turns into the first, inside the yellow circle and nowhere else. Then move c."
        demo={<GrowTheDisc />}
        minHeight={940}
      >
        <Theorem accent="orange" name="Taylor’s theorem, in the plane">
          If f is analytic in the disc |z − c| &lt; R, then f(z) = Σ f⁽ⁿ⁾(c)(z − c)ⁿ/n! throughout that disc. The largest such R is the distance from c to the nearest point to which f cannot be extended analytically.
        </Theorem>
        <DeepDive title="From Cauchy’s formula to a power series" accentColor="orange">
          <p>In Cauchy’s formula for f(z), taken over a circle about c, write w for the point on the circle. Since |z − c| &lt; |w − c|, there is a geometric series:</p>
          <Formula>1/(w − z) = 1/((w − c) − (z − c)) = Σ (z − c)ⁿ/(w − c)ⁿ⁺¹</Formula>
          <p>It converges uniformly for w on the circle, so it can be integrated term by term. The coefficient of (z − c)ⁿ is (1/2πi)∮ f(w)/(w − c)ⁿ⁺¹ dw, which is f⁽ⁿ⁾(c)/n!. Any circle will do that stays clear of singularities, so the series reaches as far as the first of them.</p>
          <p>Compare the real line. The function e<sup>−1/x²</sup>, set to 0 at 0, has derivatives of every order there, all of them 0. Its Taylor series is 0 and never equals the function away from 0. That cannot happen to an analytic function.</p>
        </DeepDive>
      </Part>

      <Part
        title="What the Real Line Cannot Show"
        intro="The curve 1/(1 + x²) is smooth everywhere, yet its series about 0 fails past x = 1. Nothing on the graph explains why. Look at the plane beside it."
        demo={<WhyItStops />}
        minHeight={900}
      >
        <Prose>
          Slide the centre to 1 and the radius becomes √2, which is the distance from 1 to i. <ModuleLink href="/integral-calculus/taylor-series">Integral Calculus: Taylor Series</ModuleLink> treats these series on the line.
        </Prose>
      </Part>

      <Part
        title="Series in a Ring"
        intro="Past a singularity a power series cannot go. Allow negative powers too, and there is a new series on the other side. Move the white circle from ring to ring and watch the coefficients change."
        demo={<LaurentRings />}
        minHeight={1080}
      >
        <Theorem accent="orange" name="Laurent’s theorem">
          If f is analytic in the ring r &lt; |z − c| &lt; R, then f(z) = Σ aₙ(z − c)ⁿ there, with n running over all integers, and the coefficients are unique: aₙ = (1/2πi)∮ f(z)/(z − c)ⁿ⁺¹ dz over any circle in the ring about c.
        </Theorem>
        <Prose>
          Pierre Alphonse Laurent submitted this to the Paris Academy in 1843. Weierstrass had it in 1841 and left it unpublished. On the unit circle z = e<sup>iθ</sup> a Laurent series is a Fourier series: compare <ModuleLink href="/fourier/fourier-series">Fourier: Fourier Series</ModuleLink>.
        </Prose>
      </Part>

      <Takeaways
        points={[
          'An analytic function equals its Taylor series in the largest disc about c that it can fill.',
          'The radius of convergence is the distance to the nearest singularity, even when that lies off the real line.',
          'In a ring round singularities the series needs negative powers as well.',
          'Each ring has its own series for the same function.',
        ]}
      >
        <LessonLink to="singularities">Singularities</LessonLink>, <LessonLink to="analytic-continuation">Analytic Continuation</LessonLink> for getting past the edge of the disc, and <ModuleLink href="/real-analysis/function-sequences">Real Analysis: Function Sequences</ModuleLink>.
      </Takeaways>
    </ComplexPageLayout>
  );
}
