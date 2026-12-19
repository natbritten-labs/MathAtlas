import React from 'react';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose, Takeaways } from '@/components/NavierStokes/shared/Lesson';
import { EnstrophyFalls } from '@/components/NavierStokes/TwoDimensions/EnstrophyFalls';
import { LadyzhenskayaRatio } from '@/components/NavierStokes/TwoDimensions/LadyzhenskayaRatio';
import { GuaranteeMap } from '@/components/NavierStokes/TwoDimensions/GuaranteeMap';

export const metadata: Metadata = {
  title: 'Two Dimensions Is Solved | The Navier–Stokes Problem | MathAtlas',
  description:
    'Try to raise the enstrophy of a two-dimensional flow, measure Ladyzhenskaya’s inequality on real functions, and map what is proved about a flow from its starting energy and enstrophy.',
};

export default function TwoDimensionsPage() {
  return (
    <NavierStokesPageLayout slug="two-dimensions-is-solved">
      <PageHeader title="Two Dimensions Is Solved" theme="violet">
        <p>
          For a fluid that moves only in a plane, the Millennium question has been answered for more than half a century: every smooth start stays smooth for ever, and
          the solution is unique. Jean Leray proved it for the whole plane in 1933, and Olga Ladyzhenskaya for flows inside a container in 1958 and 1959. Seeing why it
          works is the quickest way to see what goes wrong in space.
        </p>
      </PageHeader>

      <DemoSection
        title="Something That Can Only Fall"
        intro="The yellow curve is the enstrophy, the total amount of spin. Push the fluid to raise it, then let go."
        demo={<EnstrophyFalls />}
        minHeight={820}
      >
        <Theorem name="Global regularity in two dimensions" accent="violet">
          Let u<sub>0</sub> be a smooth, divergence-free velocity on the periodic square. Then the Navier–Stokes equations with ν &gt; 0 and no force have exactly one solution
          starting from u<sub>0</sub>, and it is smooth for all t &gt; 0.
        </Theorem>
        <Proof accent="violet" label="Proof idea">
          In the plane the stretching term vanishes, so ∂ω/∂t + (u·∇)ω = νΔω. Multiply by ω and integrate: d/dt ½∫ω² = −ν∫|∇ω|² ≤ 0. The enstrophy never exceeds its
          starting value. It is a subcritical quantity, and a bounded subcritical quantity lets a solution be continued past any time, so no singularity can form.
        </Proof>
      </DemoSection>

      <DemoSection
        title="Ladyzhenskaya’s Inequality"
        intro="Near a wall the vorticity argument fails, because walls create vorticity. Ladyzhenskaya found a way round with an inequality about how sharply a function can peak. Squeeze a bump and measure both sides."
        demo={<LadyzhenskayaRatio />}
        minHeight={760}
      >
        <Formula>
          ∫u⁴ dx ≤ C (∫u² dx)(∫|∇u|² dx) &nbsp; for functions on the plane
        </Formula>
        <Prose>
          The energy identity bounds the first factor on the right at every moment and the time integral of the second, so in the plane ∫∫u⁴ is under control. That is
          exactly enough to tame the term (u·∇)u. With three variables the same estimate is false.
        </Prose>
        <DeepDive title="How the inequality gives uniqueness" accentColor="violet">
          <p>
            Suppose u and v solve the equations from the same start, and let w = u − v. Subtracting and taking the product with w leaves d/dt ½‖w‖² + ν‖∇w‖² =
            −∫w·(w·∇)v. The right side is at most ‖w‖₄²‖∇v‖, and Ladyzhenskaya’s inequality turns that into C‖w‖‖∇w‖‖∇v‖.
          </p>
          <p>
            Half of that product can be absorbed by the viscous term, leaving d/dt‖w‖² ≤ (C′/ν)‖∇v‖²‖w‖². The energy identity says ∫‖∇v‖² dt is finite, so Grönwall’s
            inequality, from <ModuleLink href="/diff-equations">Differential Equations</ModuleLink>, keeps ‖w‖ at zero. In three dimensions the corresponding power is
            ‖∇v‖⁴, whose time integral nobody can bound.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="What Is Promised in Three Dimensions"
        intro="Choose a starting energy and enstrophy. In the green region smoothness for ever is a theorem. Switch dimensions to see how the map changes."
        demo={<GuaranteeMap />}
        minHeight={860}
      >
        <Prose>
          In space the best general estimate is dZ/dt ≤ CZ³/ν³, which allows the enstrophy to reach infinity in finite time without saying that it does. The promise of
          smoothness after a long time is in Leray’s 1934 paper, the subject of <LessonLink slug="weak-solutions" />.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'In two dimensions smooth flows stay smooth for ever, and solutions are unique. This is a theorem of Leray and Ladyzhenskaya.',
          'The reason is that enstrophy can only fall when there is no vortex stretching.',
          'Ladyzhenskaya’s inequality does the same job when there are walls. It holds for functions of two variables and fails for three.',
          'In three dimensions smoothness is proved for small flows, for a short time, and after a long time. The gap in between is the open problem.',
        ]}
        seeAlso={
          <>
            <LessonLink slug="vorticity" /> for stretching itself, and <LessonLink slug="euler-singularities" /> for two-dimensional flow without viscosity.
          </>
        }
      />
    </NavierStokesPageLayout>
  );
}
