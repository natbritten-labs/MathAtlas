import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { BlowUpDemo } from '@/components/PartialDifferentialEquations/Exist/BlowUpDemo';
import { FamilyAlbumDemo } from '@/components/PartialDifferentialEquations/Exist/FamilyAlbumDemo';
import { NoSolutionDemo } from '@/components/PartialDifferentialEquations/Exist/NoSolutionDemo';

export const metadata: Metadata = {
  title: 'Does a Solution Exist? | Partial Differential Equations | MathAtlas',
  description: 'Tip a heap between dying out and blowing up, meet an equation with no solution at all, and visit the wider family.',
};

export default function DoesASolutionExistPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="does-a-solution-exist">
      <Opening title="Does a Solution Exist?">
        Physics hands us an equation, and nature seems to solve it all the time. Is there really always an answer? Three demos: one where the answer ends in finite time, one where there is none, and three relatives that are doing well.
      </Opening>

      <Part title="Feed a Heap" intro="Find the height at which the heap can barely make up its mind. Let the page narrow it down for you." demo={<BlowUpDemo />} minHeight={1350}>
        <Prose>
          A heap spreads, and at the same time grows at the rate u<sup>p</sup>, the faster the higher it is. Already without space the equation u′ = u<sup>p</sup> with p &gt; 1 runs to infinity in a finite time. Spreading can save it, or not.
        </Prose>
        <Formula>u<sub>t</sub> = Δu + u<sup>p</sup></Formula>
        <Fact kind="Theorem" name="Fujita’s threshold, 1966">
          Let the start be continuous, bounded, nowhere negative and not zero everywhere, on all of n-dimensional space. If 1 &lt; p ≤ 1 + 2/n, every solution that stays nonnegative becomes infinite in finite time. If p &gt; 1 + 2/n, some small starts give solutions that last for ever.
        </Fact>
        <Prose>
          Hiroshi Fujita proved the cases away from the threshold, and others settled p = 1 + 2/n in the years after. Between the two fates there is a sharp edge, and a heap that starts exactly on it does neither for a long time. This is what a question about blow-up looks like: not whether a computer overflows, but whether the answer itself ends.
        </Prose>
      </Part>

      <Part title="No Answer at All" intro="Draw a right-hand side, and switch between the three coefficients. Then balance the lump and see what changes." demo={<NoSolutionDemo />} minHeight={1150}>
        <Prose>
          For a linear equation with smooth coefficients one might expect that at least some solution exists near a point, if nothing is asked of it at an edge. In 1957 Hans Lewy showed that this is wrong. He gave a simple equation in three variables, and a smooth right-hand side for which it has no solution in any region, however small. The demo uses a relative with two variables.
        </Prose>
        <Formula>u<sub>x</sub> + i x u<sub>y</sub> = f(x, y)</Formula>
        <Fact kind="Fact" name="Where it fails">
          There are functions f with derivatives of every order near the origin for which this equation has no solution with continuous first derivatives in any neighbourhood of the origin. With 1 or x<sup>2</sup> in place of x, every such f has a solution near the origin.
        </Fact>
        <Prose>
          What matters is that the coefficient x changes its sign from negative to positive. Louis Nirenberg and François Trèves found the general condition around 1970, and its proof was completed by Nils Dencker in the 2000s.
        </Prose>
        <Drawer title="One ripple at a time">
          <p>Write u and f as sums of ripples e<sup>iηy</sup>. Each ripple obeys an ordinary equation, û′ = ηxû + f̂. Its solutions contain the factor e<sup>ηx²/2</sup>, which for η &gt; 0 is smallest at 0 and grows towards both ends.</p>
          <p>There is one constant to choose. It can keep û small on one side only, unless ∫e<sup>−ηx²/2</sup> f̂ dx happens to vanish. If not, û has size about e<sup>η/2</sup> at one end of the strip. The ripples of a smooth f may fade like e<sup>−√η</sup>, which is not fast enough to make up for it.</p>
        </Drawer>
      </Part>

      <Part title="A Family Album" intro="Send a particle through two gaps, let an alloy come apart, and look into a flame." demo={<FamilyAlbumDemo />} minHeight={1050}>
        <Prose>
          For the three equations in the demo, on a square whose opposite sides are joined, the state of knowledge differs. For the particle in a smooth, bounded potential and for the alloy, it is proved that a smooth start leads to one smooth solution for all time. For the flame this is proved only when the square and the start are small enough. Whether it can break down otherwise was not known in December 2026.
        </Prose>
        <Prose>
          Many members of the family live elsewhere on this site. <ModuleLink href="/electromagnetism/maxwell-equations">Maxwell’s equations</ModuleLink> carry light. <ModuleLink href="/finance/pricing-options">Black and Scholes</ModuleLink> turned the pricing of options into the heat equation. <ModuleLink href="/relativity/einstein-equations">Einstein’s equations</ModuleLink> rule spacetime. Yvonne Choquet-Bruhat proved in 1952 that they have solutions, at least for a short time.
        </Prose>
        <Fact kind="Status" name="24 December 2026">
          For the <ModuleLink href="/navier-stokes/the-state-of-the-problem">Navier–Stokes equations</ModuleLink> in three dimensions no refereed solution of the question of smoothness existed on this date, and no prize had been awarded. A proof of breakdown with a smooth force, published by OpenAI on 8 September 2026, has a Lean version that an outside researcher, Deep Bhattacharjee, has re-run. It is not yet refereed. A second result, by Alpöge and Buckmaster on 20 November 2026, claims breakdown without a force.
        </Fact>
        <Prose>
          Another old question asks where such equations come from. Hilbert’s sixth problem includes deriving the laws of fluids from atoms that bounce off each other. Yu Deng, Zaher Hani and Xiao Ma do it for a dilute gas of hard balls in two steps. The first, from the balls to Boltzmann’s equation, was accepted by the <em>Annals of Mathematics</em> in October 2025. The second goes on to the equations of fluids, in a box with joined sides. It was posted in March 2025, and we found no refereed version of it in December 2026, so we call it claimed.
        </Prose>
      </Part>

      <Closing points={[
        'A solution can end in finite time, although nothing in the equation looks dangerous.',
        'There are linear equations with smooth coefficients that have no solution at all.',
        'For some of the most important equations of physics, existence for all time is still an open question.',
      ]}>
        <Link href="/partial-differential-equations/three-families" className={LINK}>Three Families</Link> for Hadamard’s three demands, <Link href="/partial-differential-equations/teaching-a-computer" className={LINK}>Teaching a Computer</Link> for trying equations of your own, <ModuleLink href="/navier-stokes/the-problem">The Problem</ModuleLink> for the million-dollar version of this lesson, and <ModuleLink href="/quantum-mechanics/the-schrodinger-equation">The Schrödinger Equation</ModuleLink> for the particle in the album.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
