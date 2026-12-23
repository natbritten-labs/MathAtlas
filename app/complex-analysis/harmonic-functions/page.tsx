import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { LevelCurves } from '@/components/ComplexAnalysis/Harmonic/LevelCurves';
import { MeanOnACircle } from '@/components/ComplexAnalysis/Harmonic/MeanOnACircle';
import { PaintTheEdge } from '@/components/ComplexAnalysis/Harmonic/PaintTheEdge';

export const metadata: Metadata = {
  title: 'Harmonic Functions | Complex Analysis | MathAtlas',
  description: 'The real part of an analytic function is a steady temperature. See its level curves, check the mean value property, and solve for the heat in a plate whose edge you paint.',
};

export default function HarmonicPage() {
  return (
    <ComplexPageLayout slug="harmonic-functions">
      <Intro title="Harmonic Functions">
        Hold the edge of a metal plate at fixed temperatures and wait. The heat settles into a pattern, and that pattern is the real part of an analytic function. Splitting f into u + iv turns complex analysis into the study of heat, voltage and flow.
      </Intro>

      <Part
        title="Two Families of Curves"
        intro="Blue lines join points where the real part has one value, yellow lines where the imaginary part does. Drag z and read the angle at which they cross."
        demo={<LevelCurves />}
        minHeight={920}
      >
        <Theorem accent="orange">
          If f = u + iv is analytic, then ∂²u/∂x² + ∂²u/∂y² = 0, and the same holds for v. Wherever f′ ≠ 0, the level curves of u and v cross at right angles.
        </Theorem>
        <Prose>
          A function with ∂²u/∂x² + ∂²u/∂y² = 0 is called <strong>harmonic</strong>. The proof is one line from the Cauchy–Riemann equations in <LessonLink to="analytic">The Complex Derivative</LessonLink>: ∂²u/∂x² = ∂²v/∂x∂y = −∂²u/∂y². Conversely, on a region with no holes every harmonic u is the real part of some analytic f. If
          u is a voltage, the curves of v are the field lines.
        </Prose>
      </Part>

      <Part
        title="Every Point Is the Average of Its Surroundings"
        intro="Orange is hot, blue is cold. Put a circle anywhere and compare the average temperature round it with the temperature at its centre."
        demo={<MeanOnACircle />}
        minHeight={880}
      >
        <Theorem accent="orange" name="mean value property and maximum principle">
          If u is harmonic on a closed disc, its value at the centre is its average over the circle. So a harmonic function on a connected region that takes a largest value at an inside point is constant.
        </Theorem>
        <Prose>
          The second sentence follows from the first. A point hotter than everything round it could not equal the average of what surrounds it. So in a plate with no heater inside, the hottest and coldest places are on the edge.
        </Prose>
      </Part>

      <Part
        title="Paint the Edge, Find the Inside"
        intro="Choose a temperature and slide the brush round the edge. The inside is computed from the edge alone. Then drop walkers at z, let each one wander until it hits the edge, and average the temperatures they find there."
        demo={<PaintTheEdge />}
        minHeight={1060}
      >
        <DeepDive title="Why random walkers find the temperature" accentColor="orange">
          <p>
            Let p(z) be the average temperature found by walkers who start at z. A walker’s path is equally likely to leave a small circle round z at any point of it, and from there it goes on as if it had started there. So p(z) is the average of p over the circle. That is the mean value property, and it makes p harmonic. On the edge p equals the
            painted temperature. By the maximum principle there is only one such function.
          </p>
          <p>In the unit disc the chance of leaving through a small arc at angle φ, starting from z = re<sup>iθ</sup>, is known exactly. Averaging over the edge with those weights gives Poisson’s formula:</p>
          <Formula>u(re<sup>iθ</sup>) = (1/2π) ∫ (1 − r²)/(1 − 2r cos(θ − φ) + r²) · u(e<sup>iφ</sup>) dφ</Formula>
          <p>
            Shizuo Kakutani published the link between Brownian motion and harmonic functions in 1944. The walkers here do not take tiny steps. Each jumps straight to a random point of the largest circle that fits round it, which has the same effect and is much faster.
          </p>
        </DeepDive>
      </Part>

      <Takeaways
        points={[
          'The real and imaginary parts of an analytic function are harmonic, and their level curves cross at right angles where f′ ≠ 0.',
          'A harmonic function equals its average over every circle it is harmonic inside.',
          'Its largest and smallest values lie on the edge of the region.',
          'The values on the edge fix the values inside. A formula and a crowd of random walkers find the same ones.',
        ]}
      >
        <LessonLink to="applications">Wings and Electric Fields</LessonLink>, <LessonLink to="conformal">Conformal Maps</LessonLink> for carrying heat problems between shapes, <ModuleLink href="/fourier/heat-equation">Fourier: The Heat Equation</ModuleLink> for heat that is still moving, and{' '}
        <ModuleLink href="/electromagnetism/electric-potential">Electromagnetism: Electric Potential</ModuleLink>.
      </Takeaways>
    </ComplexPageLayout>
  );
}
