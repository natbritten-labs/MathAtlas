import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { InterchangeLimits } from '@/components/RealAnalysis/LimitsSwap/InterchangeLimits';
import { RunawayMass } from '@/components/RealAnalysis/LimitsSwap/RunawayMass';
import { StaircaseParadox } from '@/components/RealAnalysis/LimitsSwap/StaircaseParadox';

export default function WhenLimitsSwapPage() {
  return (
    <RealAnalysisPageLayout slug="when-limits-swap">
      <Opening title="When Limits Swap">
        Socks first, then shoes: some things depend on the order. Taking limits is one of them. An integral is a limit, a derivative is a limit, a length is a limit. Whenever two of them meet, someone has to ask who goes first.
      </Opening>

      <Part
        title="Two Roads to One Corner"
        intro={<>A table of numbers a(m, n), squeezed so that both infinities fit on the page. The strips along two of its edges show what is left when m or n has already gone to infinity.</>}
        demo={<InterchangeLimits />}
        minHeight={1000}
      >
        <Fact name="Moore–Osgood">
          Suppose a(m, n) has a limit in n for every m, and a limit in m for every n. If one of the two is uniform, which means that one N serves for all values of the other variable, then both orders give the same number.
        </Fact>
        <Prose>In m/(m + n) neither is uniform. The larger n is, the longer you wait until m has outgrown it. On the walk with m = n the value never leaves 1/2.</Prose>
      </Part>

      <Part
        title="The Area That Got Away"
        intro={<>Every function here has area 1. At every single x the values tend to 0. Choose how the area escapes, and drag the amber point to look for it.</>}
        demo={<RunawayMass />}
        minHeight={1050}
      >
        <Proved kind="Theorem" name="integrals and uniform limits" statement={<>If f<sub>n</sub> tends to f uniformly on the interval from a to b, and every f<sub>n</sub> has an integral, then f has one, and it is the limit of the integrals of f<sub>n</sub>.</>}>
          <p>Let d<sub>n</sub> be the largest distance between f<sub>n</sub> and f. The graph of f lies between f<sub>n</sub> − d<sub>n</sub> and f<sub>n</sub> + d<sub>n</sub>. So the upper sums of f are at most d<sub>n</sub>(b − a) above those of f<sub>n</sub>, and the lower sums at most as much below.</p>
          <p>As f<sub>n</sub> has an integral, its own sums can be brought together. What is left in doubt about f is at most 2d<sub>n</sub>(b − a), and that tends to 0. So f has an integral, and it differs from that of f<sub>n</sub> by at most d<sub>n</sub>(b − a).</p>
        </Proved>
        <Prose>Uniform convergence on a fixed interval is a safe rule, but a strict one. With Lebesgue’s integral a <ModuleLink href="/measure-theory/convergence-theorems">single roof of finite area</ModuleLink> over all the functions is enough.</Prose>
      </Part>

      <Part
        title="Is π Equal to 4?"
        intro={<>Put stairs around a circle of diameter 1 and make the steps smaller. The stairs close in on the circle. Now look at their length.</>}
        demo={<StaircaseParadox />}
        minHeight={950}
      >
        <Fact name="derivatives of a limit">
          Let f<sub>n</sub> have continuous derivatives on an interval. If f<sub>n</sub> tends to f at one point at least, and the derivatives f<sub>n</sub>′ converge uniformly to g, then f<sub>n</sub> converges on the whole interval, and its limit has the derivative g.
        </Fact>
        <Drawer title="Why derivatives are more delicate than integrals">
          <p>Look at sin(n<sup>2</sup>x)/n. Its largest value is 1/n, so these functions tend to 0 uniformly. Their derivatives are n cos(n<sup>2</sup>x), and at x = 0 that is n, which grows without bound.</p>
          <p>A small ripple has a small area, but it can be as steep as it likes. Integrals smooth ripples out, derivatives magnify them. That is why the theorem asks for uniform convergence of the derivatives, not of the functions.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Two limits taken in different orders can give different answers, or only one of them an answer.</>,
          <>On a fixed interval, uniform convergence lets you swap limit and integral.</>,
          <>Lengths and derivatives depend on direction, and curves can come close without lining up.</>,
        ]}
      >
        <LessonLink slug="function-sequences">Sequences of Functions</LessonLink> for uniform convergence, <LessonLink slug="rearranging-infinity">Rearranging Infinity</LessonLink> for sums that depend on their order, and <ModuleLink href="/measure-theory/convergence-theorems">Convergence Theorems</ModuleLink> for the strongest rules.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
