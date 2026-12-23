import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { CloseTheContour } from '@/components/ComplexAnalysis/RealIntegrals/CloseTheContour';
import { WrongHalfPlane } from '@/components/ComplexAnalysis/RealIntegrals/WrongHalfPlane';
import { OntoTheCircle } from '@/components/ComplexAnalysis/RealIntegrals/OntoTheCircle';
import { KeyholeContour } from '@/components/ComplexAnalysis/RealIntegrals/KeyholeContour';

export const metadata: Metadata = {
  title: 'Real Integrals by Contour | Complex Analysis | MathAtlas',
  description: 'Close the contour above or below and see when the arc can be ignored. Turn trigonometric integrals into circles and slip round a branch cut with a keyhole.',
};

export default function RealIntegralsPage() {
  return (
    <ComplexPageLayout slug="real-integrals">
      <Intro title="Real Integrals by Contour">
        The real line is part of the plane. Some real integrals that resist every trick of substitution become easy once the line is made part of a loop, because a loop needs only residues. The skill lies in choosing the rest of the loop so that it costs nothing.
      </Intro>

      <Part
        title="Close the Contour"
        intro="Go along the real line from −R to R and return along a half circle. The loop is worth 2πi times the residues inside, whatever R is. Then let R grow and see how much of that belongs to the arc."
        demo={<CloseTheContour />}
        minHeight={1120}
      >
        <Theorem accent="orange">
          Let p and q be polynomials with deg q ≥ deg p + 2, and let q have no real zeros. Then ∫ p(x)/q(x) dx over the whole real line is 2πi times the sum of the residues of p/q in the upper half-plane.
        </Theorem>
        <Prose>
          The arc has length πR, and on it |p/q| is at most a constant over R², so its share is at most a constant over R. With only one degree to spare the bound fails, and so does the arc: try z/(1 + z²).
        </Prose>
      </Part>

      <Part
        title="The Wrong Half-Plane"
        intro="With an oscillating factor there is a right side and a wrong side. On one, e^(iaz) shrinks away from the line and the arc’s share dies. On the other it grows without bound. The residue theorem holds on both, but only one of them tells you the integral."
        demo={<WrongHalfPlane />}
        minHeight={1020}
      >
        <DeepDive title="Jordan’s lemma" accentColor="orange">
          <p>
            Suppose g is continuous on the upper half circles of large radius R, that a &gt; 0, and that the maximum M(R) of |g| on them tends to 0 as R grows. Then the integral of e<sup>iaz</sup>g(z) along them tends to 0 too. No rate is needed for M(R), which is why x sin x/(1 + x²) can be handled even though it converges only through cancellation.
          </p>
          <Formula>
            |∫<sub>arc</sub> e<sup>iaz</sup>g(z) dz| ≤ M(R) ∫<sub>0</sub><sup>π</sup> e<sup>−aR sin θ</sup> R dθ ≤ πM(R)/a
          </Formula>
          <p>The last step uses sin θ ≥ 2θ/π for θ between 0 and π/2: the sine lies above its chord. For a &lt; 0 everything is mirrored, and the arc must go below.</p>
          <p>
            The integral of cos(ax)/(1 + x²) is πe<sup>−|a|</sup>. The absolute value appears because the contour has to change sides at a = 0. It is a Fourier transform: see <ModuleLink href="/fourier/fourier-transform">Fourier: The Fourier Transform</ModuleLink>.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="Once Round the Clock"
        intro="An integral over θ from 0 to 2π is already a loop. Put z = e^(iθ) and it becomes an integral round the unit circle of a fraction in z, with one pole inside."
        demo={<OntoTheCircle />}
        minHeight={940}
      >
        <Prose>
          The same circle explains why adding up equally spaced samples works so well for a smooth periodic function. The error shrinks like |p|ᴺ for N samples, with p the pole nearest to the circle from inside.
        </Prose>
      </Part>

      <Part
        title="Slip Round the Cut"
        intro="A power such as x^(a−1) has a branch cut, and here that helps. Run out just above the cut and back just below it. The function has changed by a fixed factor in between, so the two trips do not cancel."
        demo={<KeyholeContour />}
        minHeight={1000}
      >
        <Formula>
          ∫<sub>0</sub><sup>∞</sup> x<sup>a−1</sup>/(1 + x) dx = π/sin πa, &nbsp; 0 &lt; a &lt; 1
        </Formula>
        <Prose>
          The integral also equals Γ(a)Γ(1 − a), so this is Euler’s reflection formula for the gamma function, which <LessonLink to="analytic-continuation">Analytic Continuation</LessonLink> takes further. With a = ½ it gives Γ(½)² = π.
        </Prose>
      </Part>

      <Takeaways
        points={[
          'Make the real integral one side of a closed contour, and the residues inside give the total.',
          'The method works when the other sides vanish in the limit, or are a known multiple of the first.',
          'For e^(iaz) with a > 0 close above, with a < 0 below. On the wrong side the arc keeps a share that cannot be dropped.',
          'Integrals of cosines and sines over a full turn are integrals round the unit circle.',
        ]}
      >
        <LessonLink to="residues">The Residue Theorem</LessonLink>, <ModuleLink href="/integral-calculus/improper-integrals">Integral Calculus: Improper Integrals</ModuleLink> and <ModuleLink href="/integral-calculus/numerical-integration">Numerical Integration</ModuleLink>.
      </Takeaways>
    </ComplexPageLayout>
  );
}
