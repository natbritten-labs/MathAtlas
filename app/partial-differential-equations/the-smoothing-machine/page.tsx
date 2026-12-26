import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { HowFarDemo } from '@/components/PartialDifferentialEquations/Smoothing/HowFarDemo';
import { MaximumDemo } from '@/components/PartialDifferentialEquations/Smoothing/MaximumDemo';
import { SpikesDemo } from '@/components/PartialDifferentialEquations/Smoothing/SpikesDemo';

export const metadata: Metadata = {
  title: 'The Smoothing Machine | Partial Differential Equations | MathAtlas',
  description: 'Build any start out of bells, ask how far warmth has got after a millionth of a second, and try to beat the maximum principle.',
};

export default function TheSmoothingMachinePage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="the-smoothing-machine">
      <Opening title="The Smoothing Machine">
        Give the heat equation a jagged start, full of jumps and spikes. A moment later it is perfectly smooth. How can that be, how soon does it happen, and what is lost?
      </Opening>

      <Part title="Every Start Is a Crowd of Spikes" intro="Draw a start, cut it into slices, and let each slice spread. How few slices will do?" demo={<SpikesDemo />} minHeight={1050}>
        <Prose>
          Drop a unit of heat at one point of a long rod. After a time t it has become a bell of width √(2t). The heat equation is <strong>linear</strong>: two heaps do not disturb each other, so you may let each one spread alone and add up at the end. Any start is made of thin slices, every slice is nearly a spike, and so the answer is a sum of bells.
        </Prose>
        <Fact kind="Theorem" name="The heat kernel">
          Let f be bounded and continuous on the whole line. Then u(x, t) = (4πt)<sup>−1/2</sup> ∫ e<sup>−(x − y)²/4t</sup> f(y) dy solves u<sub>t</sub> = u<sub>xx</sub> for t &gt; 0, tends to f(x) as t tends to 0, and has derivatives of every order at every t &gt; 0. It is the only bounded solution that starts from f.
        </Fact>
        <Prose>
          The bell itself is as smooth as a function can be, and sums of it inherit that. This holds for a start with jumps as well. The word “bounded” in the last sentence matters. In 1935 Andrey Tikhonov found a solution that is zero at time 0 and not zero afterwards. It grows wildly far out, as if heat had rushed in from infinity.
        </Prose>
      </Part>

      <Part title="How Far Has It Got?" intro="Move the time close to 0 and read off how far away a thermometer with twelve decimals would notice something." demo={<HowFarDemo />} minHeight={950}>
        <Prose>
          The bell is nowhere zero. Taken at its word, the equation says that a match struck here warms the far side of the Moon in the same instant. No signal does that, so the model must be wrong out there. But look at the size of the claim. One metre along a copper rod, a millionth of a second after the match, the warmth is a decimal number with nearly a thousand million zeros after the point.
        </Prose>
        <Prose>
          One can repair the model by letting the flow of heat lag a little behind the slope that drives it. Carlo Cattaneo proposed this in 1948, and the result is the telegraph equation. Its heat travels no faster than a fixed speed. In everyday metal the lag is so tiny that nobody can tell the two models apart.
        </Prose>
      </Part>

      <Part title="No New Records" intro="Draw the start and what happens at both ends. Try to make the hottest moment fall inside the picture." demo={<MaximumDemo />} minHeight={1250}>
        <Fact kind="Theorem" name="The maximum principle">
          Let u be continuous on the rectangle 0 ≤ x ≤ L, 0 ≤ t ≤ T, with u<sub>t</sub> = u<sub>xx</sub> for 0 &lt; x &lt; L and 0 &lt; t ≤ T. Then the largest and the smallest value of u are taken at time 0 or at one of the two ends.
        </Fact>
        <Prose>
          Follow the argument with a finger on the picture. At a hottest point inside, the curve would bend downwards, u<sub>xx</sub> ≤ 0, so the point would be cooling or at best standing still. Then it was at least as hot a moment before. The drawer makes this watertight.
        </Prose>
        <Prose>
          The principle is worth more than it seems. Take two solutions with the same start and the same ends. Their difference solves the equation as well, and it is zero all along the edge, so it is zero inside too. There is only one solution. In the same way, if you know the edge to within a hundredth, you know the inside to within a hundredth.
        </Prose>
        <Drawer title="The proof">
          <p>Let M be the largest value on the start and the two ends. For a small ε &gt; 0 look at v = u + εx<sup>2</sup>. It satisfies v<sub>t</sub> − v<sub>xx</sub> = −2ε &lt; 0.</p>
          <p>Suppose v had its largest value at a point inside, or at the final moment with 0 &lt; x &lt; L. There v<sub>xx</sub> ≤ 0, and v<sub>t</sub> ≥ 0, because v cannot have been larger before. So v<sub>t</sub> − v<sub>xx</sub> ≥ 0, which contradicts −2ε. Hence v is largest on the edge, and u ≤ v ≤ M + εL<sup>2</sup> everywhere. This is true for every ε, so u ≤ M. For the smallest value, use −u.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'A spike of heat becomes a bell, and every solution is a sum of bells.',
        'Jumps vanish at once, and the start leaks away into ever smaller decimals.',
        'Without a source, heat never sets a new record. That alone makes the solution unique.',
      ]}>
        <Link href="/partial-differential-equations/heat" className={LINK}>Heat</Link> to paint your own start, <Link href="/partial-differential-equations/random-walkers-solve-it" className={LINK}>Random Walkers Solve It</Link> for the bell as a crowd, and <ModuleLink href="/fourier/heat-equation">the heat equation</ModuleLink> in Fourier Analysis for the same smoothing seen ripple by ripple.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
