import React from 'react';
import type { Metadata } from 'next';
import { NavierStokesPageLayout } from '@/components/NavierStokes/NavierStokesPageLayout';
import { PageHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Proof, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose, Takeaways } from '@/components/NavierStokes/shared/Lesson';
import { FlatEuler } from '@/components/NavierStokes/Euler/FlatEuler';
import { StretchVersusCarry } from '@/components/NavierStokes/Euler/StretchVersusCarry';
import { HouLuoRace } from '@/components/NavierStokes/Euler/HouLuoRace';

export const metadata: Metadata = {
  title: 'Euler Singularities | The Navier–Stokes Problem | MathAtlas',
  description:
    'Remove the viscosity and watch 2D gradients grow without blowing up, set stretching against carrying in a one-dimensional model, and chase the Hou–Luo singularity on finer and finer grids.',
};

export default function EulerSingularitiesPage() {
  return (
    <NavierStokesPageLayout slug="euler-singularities">
      <PageHeader title="Euler Singularities" theme="violet">
        <p>
          Set the viscosity to zero and Navier–Stokes becomes the equation Leonhard Euler published in 1757. Nothing is left to smooth the flow, so if fluids can break
          down at all, this is the natural place to look. Many of the ideas behind the recent claims about Navier–Stokes were first worked out here.
        </p>
      </PageHeader>

      <DemoSection
        title="Flat Flows: Ever Finer, Never Infinite"
        intro="A two-dimensional flow with no viscosity at all. Watch its layers thin, and follow the largest vorticity and the steepest gradient on finer grids."
        demo={<FlatEuler />}
        minHeight={860}
      >
        <Prose>
          In two dimensions the vorticity is only carried about, so its largest value never changes. Witold Wolibner proved in 1933 that such flows stay
          smooth for all time. The gradient of the vorticity has no such protection. It can grow, but no faster than a double exponential, e to the power of a
          constant times e<sup>ct</sup>. In 2014 Alexander Kiselev and Vladimír Šverák found flows in a disk that really do grow that fast, with the action at the boundary.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Stretching Against Carrying"
        intro="In three dimensions the vorticity is both stretched and carried. This model on a circle keeps just those two effects. The slider sets how strong the carrying is."
        demo={<StretchVersusCarry />}
        minHeight={840}
      >
        <Formula>
          ∂ω/∂t + a u ∂ω/∂x = ω ∂u/∂x, <span className="whitespace-nowrap">with ∂u/∂x = Hω</span>
        </Formula>
        <Theorem name="Constantin, Lax and Majda, 1985" accent="violet">
          For a = 0 the solution is <span className="whitespace-nowrap">ω(x, t) = 4ω<sub>0</sub> / ((2 − t Hω<sub>0</sub>)² + t² ω<sub>0</sub>²).</span> It blows up if and only if there is a point where ω<sub>0</sub> = 0
          and Hω<sub>0</sub> &gt; 0, and then at the time 2/max Hω<sub>0</sub> taken over such points.
        </Theorem>
        <Proof accent="violet">
          The function z = Hω + iω is the boundary value of an analytic function, and the model is the imaginary part of <span className="whitespace-nowrap">dz/dt = z²/2</span>.
          At each x this is an ordinary equation with the solution <span className="whitespace-nowrap">z = 2z<sub>0</sub>/(2 − tz<sub>0</sub>)</span>. Its imaginary part is the formula above, and it
          becomes infinite only when tz<sub>0</sub> = 2, which needs z<sub>0</sub> to be real and positive.
        </Proof>
        <Prose>
          H is the Hilbert transform, which shifts every wave by a quarter of its length (see <ModuleLink href="/fourier">Fourier Analysis</ModuleLink>). Salvatore De Gregorio
          added the carrying term in 1990, and Hisashi Okamoto, Takashi Sakajo and Marcus Wunsch put the dial a on it in 2008. A model with stretching alone suggests that Euler
          flows blow up easily. The dial shows how much the carrying term, which is easy to overlook, can undo.
        </Prose>
        <DeepDive title="What is known at a = 1" accentColor="violet">
          <p>
            At a = 1 the two effects have the same strength as in the real vorticity equation, and the answer depends on the setting. On the whole line Jiajie Chen, Thomas Hou
            and De Huang proved that some smooth starts do blow up, with help from a computer. On a circle that result leaves open whether every smooth start stays smooth.
          </p>
          <p>
            On the circle, sin x is a steady state. In the demo, a lopsided start at a = 1 settles down and spreads out, while the same start at a = 0 blows up. Chen has proved that blow-up from smooth starts does occur on the circle for values of a just below 1.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="The Hou–Luo Scenario"
        intro="A one-dimensional model of flow along a wall, where a singularity seems to form. Run it on several grids and compare the blow-up times they suggest."
        demo={<HouLuoRace />}
        minHeight={840}
      >
        <Prose>
          In 2014 Guo Luo and Thomas Hou computed a swirling 3D Euler flow in a cylinder, with the top and bottom halves spinning in opposite directions. Where the dividing
          plane meets the wall, the vorticity grew by a factor of 300 million before the computation ended. The demo runs the one-dimensional model they wrote down for what happens on that wall.
          For the model, blow-up was proved in 2017 by Kyudong Choi, Hou, Kiselev, Luo, Šverák and Yao Yao.
        </Prose>
        <DeepDive title="From a computation to a proof" accentColor="violet">
          <p>
            A computer cannot follow a flow to infinity, but it can find an approximate blow-up <em>profile</em>: a shape that stays the same while it shrinks and grows taller.
            If the profile nearly solves the equation, with an error that has been rigorously bounded using interval arithmetic, and if it is stable, then an exact solution must
            exist close by. Jiajie Chen and Hou used this plan for the cylinder with a wall in two long preprints of 2022 and 2023. The second, with the rigorous
            numerics, appeared in a refereed journal in 2025. As of 18 December 2026 we found no journal version of the first, which holds the analysis.
          </p>
          <p>
            Without a wall, Tarek Elgindi proved in 2021 that Euler flows on all of space can blow up if the starting velocity is slightly rough: it has a derivative, but the
            derivative is only Hölder continuous with a small exponent. Since September 2026 there have been two announced proofs of blow-up from perfectly smooth starts, with no force
            and no wall: one from OpenAI on all of space, and one from Levent Alpöge, Tristan Buckmaster and Matei Coiculescu on the periodic torus. Carlos Toledo, who has no part in the work, has re-run the Lean proof of the first. Neither has been refereed
            yet. <LessonLink slug="the-state-of-the-problem" /> keeps the dated list.
          </p>
        </DeepDive>
        <Prose>
          A singularity for Euler is not one for Navier–Stokes. Viscosity acts hardest at the smallest scales, which is exactly where a singularity forms, so it may stop a
          collapse that Euler allows. The unforced Clay problem asks whether it always does.
        </Prose>
      </DemoSection>

      <Takeaways
        points={[
          'In two dimensions Euler flows stay smooth for ever, though their gradients can grow as fast as a double exponential.',
          'Stretching on its own blows up, with an exact formula. Carrying the vorticity along can slow the blow-up or prevent it.',
          'Estimates of a singular time that agree on finer and finer grids are evidence. Turning them into a proof takes rigorous error bounds.',
          'Blow-up for 3D Euler is a published theorem for slightly rough starts. For smooth ones there is a computer-assisted proof beside a wall, refereed in part, and without a wall two proofs announced in 2026 that had not been refereed by December, one of them with a Lean proof that has been re-checked independently.',
        ]}
        seeAlso={
          <>
            <LessonLink slug="vorticity" /> for stretching in three dimensions, <LessonLink slug="burgers-and-blow-up" /> for a blow-up you can predict by hand, and{' '}
            <LessonLink slug="partial-regularity" /> for the Beale–Kato–Majda test.
          </>
        }
      />
    </NavierStokesPageLayout>
  );
}
