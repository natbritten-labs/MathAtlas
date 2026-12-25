import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { UpperLowerSums } from '@/components/RealAnalysis/Integration/UpperLowerSums';
import { IntegrabilityConditions } from '@/components/RealAnalysis/Integration/IntegrabilityConditions';
import { FundamentalTheoremDemo } from '@/components/RealAnalysis/Integration/FundamentalTheoremDemo';

export default function IntegrationPage() {
  return (
    <RealAnalysisPageLayout slug="integration">
      <Opening title="Riemann’s Integral">
        What is the area under a curve? You can’t measure it with a ruler, but you can name an area that is surely too small and another that is surely too large. When the two can be brought as close together as you like, only one number is left between them.
      </Opening>

      <Part
        title="Too Little and Too Much"
        intro={<>Tap the picture to cut the interval, or let the machine choose where a cut does the most good. Green is certainly area, red is still in doubt.</>}
        demo={<UpperLowerSums />}
        minHeight={950}
      >
        <Fact kind="Definition" name="Riemann integral, in the form given by Darboux in 1875">
          Let f be bounded on the interval from a to b. If the greatest lower bound of its upper sums equals the least upper bound of its lower sums, that number is the integral of f from a to b.
        </Fact>
        <Prose>The boxes do not come from trying many values of x. They are computed with bounds that hold for a whole piece at once, so the two sums are guarantees. Try sin(1/x): the red never leaves the start of the interval, but it can be squeezed into a sliver as thin as you like.</Prose>
        <Drawer title="Why every continuous function can be integrated">
          <p>A function that is continuous on a closed interval is uniformly continuous there: for any ε there is one δ such that values at points less than δ apart differ by less than ε.</p>
          <p>Cut the interval into pieces shorter than δ. On each piece the upper box is at most ε taller than the lower one. So the area in doubt is at most ε(b − a), and ε was as small as we liked.</p>
        </Drawer>
      </Part>

      <Part
        title="Integrating Popcorn"
        intro={<>This function is 1/q at the fraction p/q in lowest terms, and 0 at every irrational number. Choose where each piece of a Riemann sum reads its height by painting high or low, and try to keep the sum away from 0.</>}
        demo={<IntegrabilityConditions />}
        minHeight={900}
      >
        <Fact name="Henri Lebesgue">A bounded function on an interval has a Riemann integral exactly when the points where it is not continuous can be covered by intervals of total length as small as you like.</Fact>
        <Prose>The popcorn function is broken at every fraction, and fractions are everywhere. But there are only countably many, and a list of points can be covered by intervals of total length as small as you like. Dirichlet’s function is broken at every single point. To give it an integral you need <ModuleLink href="/measure-theory/lebesgue-integration">another way of adding up</ModuleLink>.</Prose>
      </Part>

      <Part
        title="Draw a Rate, Get a Total"
        intro={<>Draw how fast water flows into a tank; below zero it flows out. The second picture shows how much is in it. Then zoom in on the amber point.</>}
        demo={<FundamentalTheoremDemo />}
        minHeight={1000}
      >
        <Proved kind="Theorem" name="fundamental theorem of calculus" statement={<>Let f be integrable from a to b, and let F(t) be its integral from a to t. If f is continuous at t, then F′(t) = f(t).</>}>
          <p>Take any ε. Because f is continuous at t, its values stay between f(t) − ε and f(t) + ε on some short interval around t.</p>
          <p>For a small h &gt; 0, the difference F(t + h) − F(t) is the integral over the piece from t to t + h. So it lies between (f(t) − ε)h and (f(t) + ε)h. Divide by h: the quotient is within ε of f(t). For h &lt; 0 it goes the same way.</p>
        </Proved>
        <Prose>There is a companion: if G has the derivative f everywhere from a to b, and f is integrable, then the integral of f is G(b) − G(a). That is what makes integrals computable by formula. The condition matters. A derivative can be unbounded, and then it has no Riemann integral at all.</Prose>
      </Part>

      <Closing
        points={[
          <>The integral is the one number between all lower sums and all upper sums, if there is only one.</>,
          <>A function may be broken at infinitely many points and still have an integral.</>,
          <>Where the rate is continuous, the slope of the total is the rate.</>,
        ]}
      >
        <LessonLink slug="when-limits-swap">When Limits Swap</LessonLink> for integrals of a whole sequence of functions, <ModuleLink href="/integral-calculus">Integral Calculus</ModuleLink> for ways to find integrals, and <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for what came after Riemann.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
