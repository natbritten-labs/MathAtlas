import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { LoopBooks } from '@/components/ComplexAnalysis/Residues/LoopBooks';
import { AnyRadius } from '@/components/ComplexAnalysis/Residues/AnyRadius';
import { ResiduesOnTheSphere } from '@/components/ComplexAnalysis/Residues/ResiduesOnTheSphere';

export const metadata: Metadata = {
  title: 'The Residue Theorem | Complex Analysis | MathAtlas',
  description: 'Draw any loop and integrate any function round it. The answer is fixed by one number at each singularity inside, checked here as two separate calculations.',
};

export default function ResiduesPage() {
  return (
    <ComplexPageLayout slug="residues">
      <Intro title="The Residue Theorem">
        An integral round a loop adds up infinitely many contributions. For an analytic function almost all of that work cancels. What is left depends on a few points inside, and on one number at each of them.
      </Intro>

      <Part
        title="Keep the Books on a Loop"
        intro="Draw a loop, as tangled as you like. The left-hand number is the integral, added up along your loop. The right-hand one never looks at the loop’s shape: it counts turns round each singularity and adds residues."
        demo={<LoopBooks />}
        minHeight={1160}
      >
        <Theorem accent="orange" name="the residue theorem">
          Let f be analytic in a simply connected region except at isolated singularities a₁, …, aₙ, and let C be a closed piecewise smooth path in the region that avoids them. Then
        </Theorem>
        <Formula>
          ∮<sub>C</sub> f(z) dz = 2πi Σ (turns of C round a<sub>k</sub>) × Res(f, a<sub>k</sub>).
        </Formula>
        <Prose>
          The <strong>residue</strong> at a is the coefficient a₋₁ of 1/(z − a) in the Laurent series there. Every other power of z − a has an antiderivative, so it integrates to 0 round a loop. Only 1/(z − a) does not, and it gives 2πi per turn.
        </Prose>
      </Part>

      <Part
        title="The Circle Does Not Matter"
        intro="Integrate over circles of every radius round one singularity. The result does not grow, shrink or drift with the radius. It stays put until the circle swallows another singularity, and then it jumps."
        demo={<AnyRadius />}
        minHeight={920}
      >
        <DeepDive title="Finding a residue by hand" accentColor="orange">
          <p>At a simple pole, multiply by z − a and take the limit: Res = lim (z − a)f(z). If f = p/q with q(a) = 0 and q′(a) ≠ 0, this is p(a)/q′(a). For cot z = cos z/sin z it gives 1 at every multiple of π.</p>
          <p>At a pole of order n, clear the pole and differentiate:</p>
          <Formula>
            Res(f, a) = lim<sub>z→a</sub> (1/(n − 1)!) · dⁿ⁻¹/dzⁿ⁻¹ [(z − a)ⁿ f(z)]
          </Formula>
          <p>At an essential singularity there is no such rule, and one reads the coefficient from the series. For e<sup>1/z</sup> = 1 + 1/z + 1/(2z²) + … it is 1. Cauchy introduced the word <em>résidu</em> in 1826.</p>
        </DeepDive>
      </Part>

      <Part
        title="The One at Infinity"
        intro="Wrap the plane into a sphere with ∞ at the top. A circle now has something on both sides. Slide it up from 0 to ∞ and compare the residues below it with those above."
        demo={<ResiduesOnTheSphere />}
        minHeight={1000}
      >
        <Theorem accent="orange" kind="Corollary">
          For a rational function, or any function with finitely many singularities, all the residues, with the one at ∞ included, add up to 0.
        </Theorem>
        <Prose>
          This saves work. An integral round twenty poles can be replaced by one residue at ∞. For the function 1/z there is no pole at ∞ in the usual sense, since 1/z tends to 0 there, yet the residue at ∞ is −1. A residue belongs to f(z) dz, not to f alone. In that form it generalises to curves and surfaces: see{' '}
          <ModuleLink href="/hodge-conjecture/integrals-that-see-holes">Hodge Conjecture: Integrals That See Holes</ModuleLink>.
        </Prose>
      </Part>

      <Takeaways
        points={[
          'A loop integral of an analytic function equals 2πi times the residues inside, each counted by the number of turns.',
          'The residue is the coefficient of 1/(z − a), the only power that does not integrate to 0.',
          'It is the same whatever circle round a is used, as long as no other singularity is inside.',
          'On the sphere all residues together add up to 0.',
        ]}
      >
        <LessonLink to="real-integrals">Real Integrals by Contour</LessonLink>, <LessonLink to="counting-zeros">Counting Zeros</LessonLink> and <ModuleLink href="/topology/winding-numbers">Topology: Winding Numbers</ModuleLink>.
      </Takeaways>
    </ComplexPageLayout>
  );
}
