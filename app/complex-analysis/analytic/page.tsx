import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { EveryDirection } from '@/components/ComplexAnalysis/Derivative/EveryDirection';
import { SmallShapes } from '@/components/ComplexAnalysis/Derivative/SmallShapes';
import { TinyCircles } from '@/components/ComplexAnalysis/Derivative/TinyCircles';

export const metadata: Metadata = {
  title: 'The Complex Derivative | Complex Analysis | MathAtlas',
  description: 'A derivative that has to be the same in every direction. Test your own function all round a point, see it act as a turn and a stretch, and measure the Cauchy–Riemann equations.',
};

export default function AnalyticPage() {
  return (
    <ComplexPageLayout slug="analytic">
      <Intro title="The Complex Derivative">
        The definition is the one from ordinary calculus: divide the change in f by the change in z and let the step shrink. But now the step can come from any direction, and all of them must agree. That small demand is what sets complex analysis apart.
      </Intro>

      <Part
        title="The Same from Every Side"
        intro="Forty-eight steps leave z, each in its own colour. On the right is the slope each one gives. Shrink the steps. For z² the dots close in on one number. Then try conj(z)."
        demo={<EveryDirection />}
        minHeight={960}
      >
        <Theorem accent="orange" kind="Definition">
          f has the derivative f′(z) at z if (f(z + h) − f(z))/h tends to f′(z) as the complex number h tends to 0, from whatever direction. If this happens at every point of an open region, f is analytic there.
        </Theorem>
        <Prose>
          The familiar rules survive because their proofs never mention direction: (zⁿ)′ = nzⁿ⁻¹, (eᶻ)′ = eᶻ, and the product, quotient and chain rules. Polynomials, the exponential, sine and cosine are analytic everywhere, and quotients wherever the denominator is not zero.
        </Prose>
      </Part>

      <Part
        title="The Derivative Is a Turn and a Stretch"
        intro="Near z, f(z + h) is about f(z) + f′(z)h, and multiplying by f′(z) turns and stretches. So a small enough letter F should come out as a turned, resized F. The green dashes are that prediction."
        demo={<SmallShapes />}
        minHeight={900}
      >
        <Prose>
          This is why analytic maps preserve angles wherever f′ is not 0, the theme of <LessonLink to="conformal">Conformal Maps</LessonLink>. In <ModuleLink href="/linear-algebra/transformations">linear algebra</ModuleLink> terms, a general smooth map is approximated by any 2 × 2 matrix, and an analytic one only by those of the form (a, −b; b, a).
        </Prose>
      </Part>

      <Part
        title="Two Equations That Decide It"
        intro="Write f = u + iv and measure how u and v change along x and along y. Four slopes, two equations. Where they hold, a tiny circle goes to a circle. Where they fail, it is squashed or turned over."
        demo={<TinyCircles />}
        minHeight={920}
      >
        <Theorem accent="orange" name="the Cauchy–Riemann equations">
          Suppose u and v have continuous partial derivatives in an open region. Then f = u + iv is analytic there exactly when ∂u/∂x = ∂v/∂y and ∂u/∂y = −∂v/∂x throughout.
        </Theorem>
        <DeepDive title="Where the two equations come from" accentColor="orange">
          <p>Take the step h along the real axis, and the slope tends to ∂u/∂x + i ∂v/∂x. Take it along the imaginary axis, h = ik, and it tends to</p>
          <Formula>(1/i)(∂u/∂y + i ∂v/∂y) = ∂v/∂y − i ∂u/∂y.</Formula>
          <p>If the two agree, the real parts give the first equation and the imaginary parts the second. Conversely, when the partial derivatives are continuous, f is well approximated by a linear map, and the equations say that this map is multiplication by a complex number. So every direction gives the same slope.</p>
          <p>There is a compact form. Any smooth f satisfies f(z + h) ≈ f(z) + a·h + b·h̄, where b is written ∂f/∂z̄. The two equations together say b = 0: an analytic function is one that does not depend on z̄.</p>
          <p>The equations appear in d’Alembert’s work on fluids in 1752, and in Euler’s. Cauchy built his theory of integrals on them from 1814, and Riemann made them the definition in his dissertation of 1851.</p>
        </DeepDive>
      </Part>

      <Takeaways
        points={[
          'A complex derivative must come out the same whichever way the step points.',
          'Where it exists and is not 0, f acts on small shapes as one turn and one stretch.',
          'The Cauchy–Riemann equations say this in terms of the real and imaginary parts.',
          'z̄, Re z and |z|² are smooth to the eye, yet z̄ and Re z have a complex derivative nowhere, and |z|² only at 0.',
        ]}
      >
        <LessonLink to="harmonic-functions">Harmonic Functions</LessonLink>, <LessonLink to="cauchys-formula">Cauchy’s Integral Formula</LessonLink> for what this demand forces, and <ModuleLink href="/differential-calculus">Differential Calculus</ModuleLink> for the derivative on the real line.
      </Takeaways>
    </ComplexPageLayout>
  );
}
