import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, LINK, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { RuleDemo } from '@/components/FunctionalAnalysis/Calculus/RuleDemo';
import { StaircaseDemo } from '@/components/FunctionalAnalysis/Calculus/StaircaseDemo';

export const metadata: Metadata = {
  title: 'The Spectral Theorem | Functional Analysis | MathAtlas',
  description:
    'Take the square root of an operator, or its exponential. Draw any rule, apply it to the spectrum, and see a function split level by level.',
};

export default function TheSpectralTheoremPage() {
  return (
    <FunctionalAnalysisPageLayout slug="the-spectral-theorem">
      <PageHeader title="The Spectral Theorem" theme="fuchsia">
        <p>What is the square root of “minus the second derivative”? What is e to the power of an operator? For a large family of operators both questions have clear answers, because under the surface such an operator only multiplies by numbers.</p>
      </PageHeader>

      <DemoSection title="Any Rule You Can Draw" try="Run heat, vibration and the square root. Then draw a rule of your own and see what it does to the function." demo={<RuleDemo />} minHeight={1350}>
        <Prose>In the plane, a symmetric matrix is a stretch along axes at right angles. In a Hilbert space the operators that deserve the same treatment are the self-adjoint ones: <em>A</em> agrees with its own adjoint, which for a bounded operator means ⟨<em>Af</em>, <em>g</em>⟩ = ⟨<em>f</em>, <em>Ag</em>⟩ for all <em>f</em> and <em>g</em>.</Prose>
        <TheoremProof name="the spectral theorem" accent="fuchsia" statement={<>Every self-adjoint operator on a complex Hilbert space is multiplication by a real function in disguise: a change of coordinates that keeps all lengths and angles turns the space into functions on some space with a measure, and the operator into <em>f</em> ↦ <em>mf</em>.</>}>
          <p>Here is the step that carries the weight, for a bounded <em>A</em> with spectrum σ. For every real polynomial <em>p</em>, the norm of <em>p</em>(<em>A</em>) is the largest |<em>p</em>(λ)| for λ in σ.</p>
          <p>The operator <em>B</em> = <em>p</em>(<em>A</em>) is self-adjoint. So ‖<em>Bf</em>‖<sup>2</sup> = ⟨<em>B</em><sup>2</sup><em>f</em>, <em>f</em>⟩ ≤ ‖<em>B</em><sup>2</sup>‖ ‖<em>f</em>‖<sup>2</sup>, which gives ‖<em>B</em>‖<sup>2</sup> ≤ ‖<em>B</em><sup>2</sup>‖, and therefore ‖<em>B</em><sup>2</sup>‖ = ‖<em>B</em>‖<sup>2</sup>. Repeating it, ‖<em>B</em><sup><em>n</em></sup>‖ = ‖<em>B</em>‖<sup><em>n</em></sup> for <em>n</em> = 2, 4, 8, …. A formula of Israel Gelfand says that the largest |μ| in the spectrum of <em>B</em> is the limit of ‖<em>B</em><sup><em>n</em></sup>‖<sup>1⁄<em>n</em></sup>, which here is ‖<em>B</em>‖. And the spectrum of <em>p</em>(<em>A</em>) consists of the numbers <em>p</em>(λ), because if μ − <em>p</em>(<em>z</em>) is written as a product of factors in <em>z</em>, it can be undone exactly when each factor can.</p>
          <p>By Weierstrass’s theorem polynomials come near every continuous <em>h</em> on σ, and the equality of norms carries them along: <em>h</em>(<em>A</em>) is the limit of the <em>p</em>(<em>A</em>). Now fix a vector <em>f</em>. The rule <em>h</em> ↦ ⟨<em>h</em>(<em>A</em>)<em>f</em>, <em>f</em>⟩ is linear, never negative for <em>h</em> ≥ 0, and so is an integral ∫ <em>h</em> dμ for some measure μ on σ. The map <em>h</em>(<em>A</em>)<em>f</em> ↦ <em>h</em> keeps lengths, since ‖<em>h</em>(<em>A</em>)<em>f</em>‖<sup>2</sup> = ∫ <em>h</em><sup>2</sup> dμ, and it turns <em>A</em> into multiplication by λ. If one <em>f</em> doesn’t reach the whole space, repeat this in what is left at a right angle to it.</p>
        </TheoremProof>
        <Prose>Once an operator only multiplies, any rule for numbers is a rule for operators. Heat after time <em>t</em> is e<sup>−<em>tA</em></sup>. The swinging of a string is cos(<em>t</em>√<em>A</em>). The square root of −d<sup>2</sup> ⁄ d<em>x</em><sup>2</sup> exists and is an operator like any other, though it is neither the first derivative nor anything you could write with derivatives.</Prose>
        <Formula><em>h</em>(<em>A</em>)<em>k</em>(<em>A</em>) = (<em>hk</em>)(<em>A</em>)</Formula>
      </DemoSection>

      <DemoSection title="A Staircase for Every Function" try="Drag the level across. Compare the string, where the curve climbs in jumps, with position, where it glides." demo={<StaircaseDemo />} minHeight={1050}>
        <Prose>How should one say “the part of <em>f</em> that belongs to λ” if λ has no eigenvector? Ask for less: the part that belongs to all levels up to λ. That always makes sense, and it is a shadow of <em>f</em>. As λ rises the shadow grows from 0 to the whole of <em>f</em>, in jumps at eigenvalues and smoothly through continuous spectrum.</Prose>
        <Formula><em>A</em> = ∫ λ d<em>E</em>(λ)</Formula>
        <Prose>This one formula covers a matrix with three eigenvalues and the energy of an electron in a crystal. In quantum mechanics the height of the climb between two levels is the probability of finding a value between them.</Prose>
        <DeepDive title="What about other operators?" accentColor="fuchsia">
          <p>The theorem holds in nearly the same form for all normal operators, those that commute with their adjoints, with complex numbers in place of real ones. It also holds for unbounded self-adjoint operators, as John von Neumann showed around 1930. Beyond that there is nothing like it. An operator that isn’t normal may have a spectrum that says little about it, and in <Link href="/functional-analysis/when-eigenvalues-mislead" className={LINK}>When Eigenvalues Mislead</Link> you can see how badly that can go.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A self-adjoint operator is, after a change of coordinates that keeps lengths and angles, multiplication by a real function.</li>
          <li>So any reasonable rule for numbers can be applied to it: powers, roots, exponentials, cut-offs.</li>
          <li>Where eigenvectors are missing, the parts of a function below each level take their place. They rise in jumps at eigenvalues and smoothly elsewhere.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/linear-algebra/symmetric-matrices">Symmetric Matrices</ModuleLink> for the finite theorem, <ModuleLink href="/fourier/heat-equation">The Heat Equation</ModuleLink> for e<sup>−<em>tA</em></sup> at work, <ModuleLink href="/quantum-mechanics/measurement">Measurement</ModuleLink> for the probabilities, and <ModuleLink href="/real-analysis/approximating-functions">Approximating Functions</ModuleLink> for Weierstrass’s theorem.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
