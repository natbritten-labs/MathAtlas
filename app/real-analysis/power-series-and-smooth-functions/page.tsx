import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { TaylorPolynomials } from '@/components/RealAnalysis/PowerSeries/TaylorPolynomials';
import { FlatterThanAnyPower } from '@/components/RealAnalysis/PowerSeries/FlatterThanAnyPower';
import { GlueWorkshop } from '@/components/RealAnalysis/PowerSeries/GlueWorkshop';

export default function PowerSeriesPage() {
  return (
    <RealAnalysisPageLayout slug="power-series-and-smooth-functions">
      <Opening title="Power Series and Smooth Functions">
        Some functions give themselves away completely at a single point: from their derivatives there you can rebuild them far off. It is tempting to think that every smooth function is like that. It isn’t, and that is good news for anyone who wants to build things.
      </Opening>

      <Part
        title="The Invisible Wall"
        intro={<>The function 1/(1 + x<sup>2</sup>) is smooth on the whole line, and yet its series refuses to go beyond 1. Look at the complex numbers around the line to see what stops it.</>}
        demo={<TaylorPolynomials />}
        minHeight={1050}
      >
        <Proved kind="Theorem" name="radius of convergence" statement={<>For every power series c<sub>0</sub> + c<sub>1</sub>z + c<sub>2</sub>z<sup>2</sup> + … there is an R between 0 and ∞ such that it converges for |z| &lt; R and diverges for |z| &gt; R.</>}>
          <p>Suppose the series converges at some w ≠ 0. Then its terms c<sub>n</sub>w<sup>n</sup> tend to 0, so all of them are smaller than some number M.</p>
          <p>Now take any z with |z| &lt; |w|, and let q = |z|/|w|. Then |c<sub>n</sub>z<sup>n</sup>| &lt; M q<sup>n</sup>. A geometric series with q &lt; 1 has a finite sum, so the series converges at z too.</p>
          <p>So convergence at one point brings with it everything closer to 0. The set where the series converges is a disc, possibly with some points of its rim. It can also be just the point 0, or the whole plane.</p>
        </Proved>
        <Prose>Jacques Hadamard’s formula finds R from the coefficients: 1/R is the <LessonLink slug="limsup-and-subsequences">limsup</LessonLink> of |c<sub>n</sub>|<sup>1/n</sup>. For a function built from the usual formulas, the circle grows until it <ModuleLink href="/complex-analysis/singularities">runs into a point</ModuleLink> where the function breaks down.</Prose>
      </Part>

      <Part
        title="Flatter Than Any Power"
        intro={<>One curve is e<sup>−1/x²</sup>, the other a rival that you choose. The window is always stretched so that the rival fills it. Pull it outwards to zoom, and tilt the line in the second picture for a higher power.</>}
        demo={<FlatterThanAnyPower />}
        minHeight={850}
      >
        <Fact name="smooth but not analytic">
          Let f(x) = e<sup>−1/x²</sup> for x ≠ 0 and f(0) = 0. Then f has derivatives of every order everywhere, and at 0 all of them are 0. Its Taylor series at 0 is 0 + 0x + 0x<sup>2</sup> + …, which equals f(x) only at x = 0.
        </Fact>
        <Drawer title="Why every derivative at 0 is 0">
          <p>Away from 0, each derivative of f has the form p(1/x) e<sup>−1/x²</sup> with some polynomial p. You can check that differentiating such an expression gives another of the same kind.</p>
          <p>With s = 1/x this is p(s)/e<sup>s²</sup>. As x tends to 0, s runs off to ∞ or −∞, and the exponential outgrows every polynomial. So each derivative tends to 0 at 0, and so does each divided by x. That quotient is what defines the next derivative at 0.</p>
        </Drawer>
      </Part>

      <Part
        title="Glue Without a Trace"
        intro={<>Take any two functions. Up to the amber point the curve is the first one, from the violet point on it is the second. Look at one derivative after another for the seam.</>}
        demo={<GlueWorkshop />}
        minHeight={1150}
      >
        <Prose>The glue is made of e<sup>−1/x</sup>, a cousin of the flat function. It gives a switch that is exactly 0 up to one point and exactly 1 from another, and smooth all the way. No power series could do this. If two power series agree on a stretch, however short, they agree wherever both converge. An analytic function can’t change its mind; a smooth one can.</Prose>
        <Prose>Engineers and geometers rely on this. On a curved surface you can work patch by patch and then <ModuleLink href="/topology/manifolds">blend the patches</ModuleLink>, without spoiling anything on the way.</Prose>
      </Part>

      <Closing
        points={[
          <>A power series converges inside a circle, and the reason for its size may be off the real line.</>,
          <>A function can have all its derivatives equal to 0 at a point and still leave 0.</>,
          <>Smooth functions can be glued together without a seam. Power series can’t.</>,
        ]}
      >
        <LessonLink slug="approximating-functions">Approximating Functions</LessonLink> for polynomials that do better than Taylor’s, <ModuleLink href="/integral-calculus/taylor-series">Taylor Series</ModuleLink> for computing with them, and <ModuleLink href="/complex-analysis/series">Series</ModuleLink> in the complex plane, where one derivative is enough for a power series.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
