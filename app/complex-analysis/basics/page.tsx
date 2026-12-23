import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { TurnAndStretch } from '@/components/ComplexAnalysis/Basics/TurnAndStretch';
import { PowersAndRoots } from '@/components/ComplexAnalysis/Basics/PowersAndRoots';
import { CubicsForcedThem } from '@/components/ComplexAnalysis/Basics/CubicsForcedThem';

export const metadata: Metadata = {
  title: 'Numbers That Turn | Complex Analysis | MathAtlas',
  description: 'Complex multiplication as a turn and a stretch, i² = −1 as two quarter turns, powers and roots in the plane, and the cubic equations that made the numbers unavoidable.',
};

export default function BasicsPage() {
  return (
    <ComplexPageLayout slug="basics">
      <Intro title="Numbers That Turn">
        Multiplying by 2 stretches the number line. Multiplying by −1 turns it half way round. Complex numbers fill in the turns between: they are the points of a plane, and to multiply by one is to turn and stretch the whole plane about 0.
      </Intro>

      <Part
        title="Multiply a Shape"
        intro="Drag w and the blue flag follows. Its size is |w| times the orange flag’s, and it is turned by the angle of w. Then set w = i and apply it twice."
        demo={<TurnAndStretch />}
        minHeight={940}
      >
        <Theorem accent="orange" name="how lengths and angles multiply">
          If z has length r and angle θ, and w has length s and angle φ, then wz has length rs and angle θ + φ.
        </Theorem>
        <DeepDive title="From (a + bi)(c + di) to a turn" accentColor="orange">
          <p>
            Multiply out, using only i² = −1, and (a + bi)(c + di) = (ac − bd) + (ad + bc)i. Write the two numbers as r(cos θ + i sin θ) and s(cos φ + i sin φ), and the product is
          </p>
          <Formula>rs[(cos θ cos φ − sin θ sin φ) + i(sin θ cos φ + cos θ sin φ)] = rs[cos(θ + φ) + i sin(θ + φ)].</Formula>
          <p>
            The brackets are the addition formulas for cosine and sine. So the rule for turning and the rule for multiplying out are the same rule. With Euler’s e<sup>iθ</sup> = cos θ + i sin θ it becomes e<sup>iθ</sup>e<sup>iφ</sup> = e<sup>i(θ + φ)</sup>.
          </p>
          <p>
            The picture is younger than the algebra. Caspar Wessel, a Norwegian surveyor, read a paper on it to the Danish academy in 1797. Jean-Robert Argand printed his own version in 1806. Neither was widely read until Gauss used the plane in 1831.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="Powers Spiral, Roots Make Polygons"
        intro="If multiplying adds angles, taking an n-th root divides them. There are n ways to do that, because adding a full turn to the angle of w changes nothing about w."
        demo={<PowersAndRoots />}
        minHeight={940}
      >
        <Prose>
          The n solutions of zⁿ = 1 are the <strong>roots of unity</strong>. They add up to 0 for every n above 1, since a regular polygon balances on its centre. The fast Fourier transform is built from them: see <ModuleLink href="/fourier/the-dft-and-fft">Fourier Analysis: The DFT and FFT</ModuleLink>.
        </Prose>
      </Part>

      <Part
        title="The Equation That Could Not Avoid Them"
        intro="Nobody needed √−1 to say that x² = −1 has no solution. Cubic equations were different. Here is one with three perfectly ordinary solutions, 4 among them, and a rule that finds them only by passing through the plane."
        demo={<CubicsForcedThem />}
        minHeight={1000}
      >
        <DeepDive title="Cardano, Bombelli and the irreducible case" accentColor="orange">
          <p>
            Gerolamo Cardano printed the rule in his <em>Ars Magna</em> of 1545. He had it from Niccolò Tartaglia, under a promise not to publish, and Scipione del Ferro had found it earlier still. To solve x³ = px + q, put x = u + v and ask that uv = p/3. Then u³ + v³ = q, and u³ and v³ are the two roots of a quadratic:
          </p>
          <Formula>u³, v³ = q/2 ± √((q/2)² − (p/3)³)</Formula>
          <p>
            For x³ = 15x + 4 the root is √−121. Rafael Bombelli saw what to do with it in his <em>Algebra</em> of 1572. He laid down rules for calculating with √−1, looked for a cube root of 2 + 11i that is itself of the form a + bi, and found 2 + i. The two halves are 2 + i and 2 − i, and their sum is 4.
          </p>
          <p>
            When a cubic with rational coefficients has three real irrational solutions and none rational, no formula built from real roots alone can express them. That was proved in the nineteenth century, and the case is still called the <em>casus irreducibilis</em>.
          </p>
        </DeepDive>
      </Part>

      <Takeaways
        points={[
          'Multiplying by w turns the plane by the angle of w and stretches it by |w|.',
          'i is a quarter turn, so i² is a half turn, which is −1.',
          'Every number but 0 has n different n-th roots, at the corners of a regular n-gon.',
          'Cardano’s rule for cubics reaches some real solutions only through complex numbers. That is how they entered mathematics.',
        ]}
      >
        <LessonLink to="functions">Reading a Phase Portrait</LessonLink> for functions of these numbers, <ModuleLink href="/geometry/trigonometric-identities">Geometry and Trigonometry: Trigonometric Identities</ModuleLink> and{' '}
        <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink>, where a turn and stretch is a 2 × 2 matrix.
      </Takeaways>
    </ComplexPageLayout>
  );
}
