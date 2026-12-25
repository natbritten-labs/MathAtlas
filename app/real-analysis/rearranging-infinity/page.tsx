import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { RearrangementMachine } from '@/components/RealAnalysis/Rearranging/RearrangementMachine';
import { DrawThePath } from '@/components/RealAnalysis/Rearranging/DrawThePath';
import { SteerThePlane } from '@/components/RealAnalysis/Rearranging/SteerThePlane';

export default function RearrangingInfinityPage() {
  return (
    <RealAnalysisPageLayout slug="rearranging-infinity">
      <Opening title="Rearranging Infinity">
        Your shopping costs the same whichever item goes through the till first. With infinitely many items this can fail completely. The series 1 − 1/2 + 1/3 − 1/4 + … adds up to ln 2, or to 100, or to −7. It depends only on the order.
      </Opening>

      <Part
        title="Name Your Total"
        intro={<>Drag the amber line to any total. The machine takes the next unused positive term when the sum is too low, and the next unused negative one when it is not.</>}
        demo={<RearrangementMachine />}
        minHeight={1000}
      >
        <Proved kind="Theorem" name="Bernhard Riemann, 1854" statement={<>If a series converges but the sizes of its terms have an infinite sum, then for every number T some order of the terms makes it add up to T.</>}>
          <p>Suppose the positive terms had a finite sum. Since the whole series converges, the negative ones would have a finite sum too, and so would the sizes. They don’t. So both the positive and the negative terms have an infinite sum.</p>
          <p>Now steer as the machine does. While the sum is too low, positive terms are added, and since their sum is infinite it gets past T after finitely many. Then negative terms take over until it is below T again. So neither supply is ever abandoned, and every term is used once. At each crossing the sum misses T by at most the size of the last term, and the terms go to 0.</p>
        </Proved>
        <Fact>If the sizes of the terms have a finite sum, every order gives the same total.</Fact>
      </Part>

      <Part
        title="One Series Draws Anything"
        intro={<>Draw a curve in the picture in one stroke. The same infinite supply of small arrows is put into an order that follows it.</>}
        demo={<DrawThePath />}
        minHeight={850}
      >
        <Prose>The machine always picks a good arrow from those that are left. It can do this for ever, because in every direction there are infinitely many arrows, they get shorter and shorter, and their combined length has no bound. When the pen reaches the end of your line, the series converges there.</Prose>
      </Part>

      <Part
        title="What Can Be Reached?"
        intro={<>Now each term is an arrow and the target is a point. Some series can be steered to the whole plane, others to a single line, and some can’t be steered at all.</>}
        demo={<SteerThePlane />}
        minHeight={900}
      >
        <Fact name="Paul Lévy, 1905, and Ernst Steinitz, 1913">For a convergent series of arrows in the plane, the totals that can be reached by changing the order form the whole plane, a line or a single point.</Fact>
        <Drawer title="What decides which it is">
          <p>Look at the series from one direction, by measuring only how far each arrow goes that way. That is an ordinary series of numbers. If the sizes of those numbers have a finite sum, the total in that direction is fixed, whatever the order. If not, it can be steered.</p>
          <p>The directions in which the total is fixed form a point, a line or a plane through 0. The theorem says that all other directions can be steered at the same time. Lévy proved this at the age of 19. Steinitz filled gaps in his proof for three and more dimensions, and gave another one.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>If plus and minus only just balance, the order of the terms decides the total.</>,
          <>A series whose sizes have a finite sum is safe: every order gives the same result.</>,
          <>For arrows in the plane the reachable totals form a point, a line or the whole plane, and nothing in between.</>,
        ]}
      >
        <LessonLink slug="when-limits-swap">When Limits Swap</LessonLink> for the same danger with two limits, <LessonLink slug="series">Infinite Series</LessonLink> for tests of convergence, and <ModuleLink href="/fourier/convergence-and-gibbs">Convergence and Gibbs</ModuleLink> for the wave series that Riemann was studying.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
