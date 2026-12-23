import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { RebuildTheInside } from '@/components/ComplexAnalysis/CauchyFormula/RebuildTheInside';
import { EveryDerivative } from '@/components/ComplexAnalysis/CauchyFormula/EveryDerivative';
import { ZerosMustExist } from '@/components/ComplexAnalysis/CauchyFormula/ZerosMustExist';

export const metadata: Metadata = {
  title: 'Cauchy’s Integral Formula | Complex Analysis | MathAtlas',
  description: 'Rebuild a function from its values on a circle, read off derivatives of every order, and follow Liouville’s theorem to the fundamental theorem of algebra.',
};

export default function CauchysFormulaPage() {
  return (
    <ComplexPageLayout slug="cauchys-formula">
      <Intro title="Cauchy’s Integral Formula">
        Know a smooth real function at two points and you know nothing about what it does between them. Know an analytic function on a circle and you know it at every point inside, exactly. This is the most surprising fact in complex analysis, and most of the others follow from it.
      </Intro>

      <Part
        title="The Edge Determines the Inside"
        intro="The left picture is the function. The right one is computed only from its values at the white dots. Inside the circle the two agree. Outside, the formula returns 0. Reduce the samples and see how few are enough."
        demo={<RebuildTheInside />}
        minHeight={940}
      >
        <Theorem accent="orange" name="Cauchy’s integral formula">
          Let f be analytic on and inside a simple closed piecewise smooth curve C, taken anticlockwise. Then for every a inside C,
        </Theorem>
        <Formula>f(a) = (1/2πi) ∮<sub>C</sub> f(z)/(z − a) dz.</Formula>
        <Prose>
          The integrand has one singularity inside, at a. Shrink C on to a tiny circle round a, which Cauchy’s theorem allows. There f(z) is nearly f(a), and what is left is f(a)∮ dz/(z − a) = 2πi f(a). When C is a circle centred on a, the formula says that f(a) is the average of f round it, the mean value property of{' '}
          <LessonLink to="harmonic-functions">Harmonic Functions</LessonLink>.
        </Prose>
      </Part>

      <Part
        title="Derivatives of Every Order"
        intro="Differentiate the formula with respect to a, and a appears only in 1/(z − a). So every derivative of f at a is also an integral of f itself over the circle. The table compares those integrals with ordinary differentiation."
        demo={<EveryDerivative />}
        minHeight={960}
      >
        <Theorem accent="orange">
          If f has one complex derivative throughout an open region, it has derivatives of every order there, and f⁽ⁿ⁾(a) = (n!/2πi) ∮ f(z)/(z − a)ⁿ⁺¹ dz over any circle about a that lies, with its inside, in the region.
        </Theorem>
        <Prose>
          On the real line nothing like this is true: x|x| has a derivative everywhere, 2|x|, and no second derivative at 0. For the real story, see <ModuleLink href="/real-analysis/differentiation">Real Analysis: Differentiation</ModuleLink>.
        </Prose>
      </Part>

      <Part
        title="Every Polynomial Has a Zero"
        intro="Suppose a polynomial p had no zeros. Then 1/p would be analytic everywhere, and its average over any circle about 0 would be 1/p(0). But far out |p| is huge, so the average must die away. Widen the circle and see how the contradiction is avoided."
        demo={<ZerosMustExist />}
        minHeight={900}
      >
        <Theorem accent="orange" name="the fundamental theorem of algebra">
          Every polynomial of degree at least 1 with complex coefficients has a complex zero.
        </Theorem>
        <DeepDive title="Liouville’s theorem" accentColor="orange">
          <p>
            Let f be analytic in the whole plane, and suppose |f| never exceeds M. Cauchy’s bound for the first derivative on a circle of radius r is |f′(a)| ≤ M/r. This holds for every r, however large, so f′(a) = 0 for every a.
          </p>
          <Formula>A function analytic in the whole plane and bounded there is constant.</Formula>
          <p>
            If p had no zeros, 1/p would be analytic everywhere. It would also be bounded, since |p| grows without limit away from 0. So 1/p would be constant, which is false. Cauchy published the theorem in 1844. It carries the name of Joseph Liouville, who lectured on it in 1847.
          </p>
          <p>
            Divide out the zero found, repeat, and a polynomial of degree n splits into n linear factors. There is another proof, by counting how the image of a large circle winds round 0, in <ModuleLink href="/topology/winding-numbers">Topology: Winding Numbers</ModuleLink>.
          </p>
        </DeepDive>
      </Part>

      <Takeaways
        points={[
          'The values of an analytic function on a loop determine its values everywhere inside.',
          'One complex derivative on an open region brings all the others with it.',
          'A bounded function analytic in the whole plane is constant.',
          'Therefore every non-constant polynomial has a zero.',
        ]}
      >
        <LessonLink to="series">Taylor and Laurent Series</LessonLink>, <LessonLink to="residues">The Residue Theorem</LessonLink> and <ModuleLink href="/galois-theory">Galois Theory</ModuleLink> for finding those zeros by formula.
      </Takeaways>
    </ComplexPageLayout>
  );
}
