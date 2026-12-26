import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, LINK, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { RepresenterDemo } from '@/components/FunctionalAnalysis/Duals/RepresenterDemo';
import { EdgeDemo } from '@/components/FunctionalAnalysis/Duals/EdgeDemo';
import { KernelMachineDemo } from '@/components/FunctionalAnalysis/Duals/KernelMachineDemo';
import { StillUnknownDemo } from '@/components/FunctionalAnalysis/Duals/StillUnknownDemo';

export const metadata: Metadata = {
  title: 'Functionals and Duals | Functional Analysis | MathAtlas',
  description:
    'Every fair question about a function is itself a function. From the Riesz theorem to kernel machines that learn from a handful of points.',
};

export default function FunctionalsAndDualsPage() {
  return (
    <FunctionalAnalysisPageLayout slug="functionals-and-duals">
      <PageHeader title="Functionals and Duals" theme="fuchsia">
        <p>What is the average of this function? Its value at ½? The first half minus the second? Each question takes in a function and gives back one number. The questions one can ask of a space make up a space of their own, and it tells you a great deal about the first.</p>
      </PageHeader>

      <DemoSection title="Questions Are Functions Too" try="Choose a question, then narrow it down to a single point. Compare what happens in the two pictures." demo={<RepresenterDemo />} minHeight={1000}>
        <Prose>A linear question with a bounded answer is called a functional. In a Hilbert space it always has the same form: take the inner product with some fixed function. The question and the function are the same thing in two roles.</Prose>
        <TheoremProof name="Riesz and Fréchet, 1907" accent="fuchsia" statement={<>For every bounded functional φ on a Hilbert space there is exactly one <em>g</em> with φ(<em>f</em>) = ⟨<em>f</em>, <em>g</em>⟩ for all <em>f</em>, and ‖φ‖ = ‖<em>g</em>‖.</>}>
          <p>If φ = 0 take <em>g</em> = 0. Otherwise let <em>M</em> be the set where φ = 0, a closed subspace and not the whole space. Pick a point outside <em>M</em> and subtract its shadow on <em>M</em>. Scaled to length 1, the rest is a vector <em>u</em> at a right angle to <em>M</em>.</p>
          <p>For any <em>f</em>, the vector φ(<em>f</em>)<em>u</em> − φ(<em>u</em>)<em>f</em> lies in <em>M</em>, since φ of it is 0. So it is at a right angle to <em>u</em>, which says φ(<em>f</em>) = φ(<em>u</em>)⟨<em>f</em>, <em>u</em>⟩. For real numbers, <em>g</em> = φ(<em>u</em>)<em>u</em> does it; for complex ones take the conjugate of φ(<em>u</em>).</p>
          <p>Two such functions would have a difference at a right angle to everything, itself included, so it is 0. Cauchy–Schwarz gives |φ(<em>f</em>)| ≤ ‖<em>f</em>‖ ‖<em>g</em>‖, with equality for <em>f</em> = <em>g</em>, so the norms agree.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="The Edge Nobody Reaches" try="Try to score 1 without a jump." demo={<EdgeDemo />} minHeight={850}>
        <Prose>In other spaces a question may have a least upper bound for its answers and no function that attains it. The score here is the first half’s area minus the second’s, for continuous curves between −1 and 1. In a Hilbert space such a thing can’t happen, because the function that answers best is the question itself, scaled to length 1.</Prose>
        <DeepDive title="Who is the dual of whom?" accentColor="fuchsia">
          <p>The dual of a space is the space of its bounded functionals. For lists with a finite sum of <em>p</em>-th powers, with <em>p</em> more than 1, it is the same kind of space with <em>q</em> in place of <em>p</em>, where 1⁄<em>p</em> + 1⁄<em>q</em> = 1. For <em>p</em> = 2 the space is its own dual. The dual of the lists with a finite sum, ℓ<sup>1</sup>, is the space ℓ<sup>∞</sup> of bounded lists.</p>
          <p>Then the pattern breaks. The dual of ℓ<sup>∞</sup> isn’t ℓ<sup>1</sup> but something far larger. It contains functionals that ignore any finite part of the list, such as the generalized limits in <Link href="/functional-analysis/slicing-with-planes" className={LINK}>Slicing with Planes</Link>. That they exist needs some form of the axiom of choice.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Kernel Machine" try="Click to place points, drag them about, and change the kernel. Then compare the machine’s curve with its rival." demo={<KernelMachineDemo />} minHeight={1150}>
        <Prose>Among all functions through your points, which is the simplest? If “simplest” means shortest in a Hilbert space where asking for a value is a fair question, there is a complete answer, and a computer can find it.</Prose>
        <Prose>In such a space the question “what is <em>f</em>(<em>a</em>)?” has its own function <em>K</em><sub><em>a</em></sub>, by the theorem above, with <em>f</em>(<em>a</em>) = ⟨<em>f</em>, <em>K</em><sub><em>a</em></sub>⟩. The values <em>K</em>(<em>a</em>, <em>b</em>) = ⟨<em>K</em><sub><em>a</em></sub>, <em>K</em><sub><em>b</em></sub>⟩ form the kernel, and the kernel knows the whole space.</Prose>
        <TheoremProof name="the shortest curve through points" accent="fuchsia" statement={<>Fix <em>n</em> places and a value at each. If any function in the space has those values, then exactly one of them is shortest, and it is a mix of the <em>n</em> functions <em>K</em><sub><em>a</em></sub> that belong to the places.</>}>
          <p>Let <em>f</em> have the right values and let <em>s</em> be its shadow on the space spanned by the <em>n</em> functions <em>K</em><sub><em>a</em></sub>. The rest <em>f</em> − <em>s</em> is at a right angle to each of them, which means that it is 0 at every one of the points. So <em>s</em> has the right values too, and ‖<em>f</em>‖<sup>2</sup> = ‖<em>s</em>‖<sup>2</sup> + ‖<em>f</em> − <em>s</em>‖<sup>2</sup>. Unless <em>f</em> = <em>s</em>, the shadow is shorter.</p>
        </TheoremProof>
        <Prose>So a search among infinitely many dimensions comes down to <em>n</em> equations for <em>n</em> numbers. Stanisław Zaremba met such kernels in 1907, and Nachman Aronszajn wrote down the general theory in 1950. Machine learning has used them heavily since the 1990s.</Prose>
      </DemoSection>

      <DemoSection title="What Is Still Unknown" try="Ask for the value at a few places and watch the fence close in. Where should you ask next?" demo={<StillUnknownDemo />} minHeight={950}>
        <Prose>A few values don’t fix a function. But if you also know that it has length at most 1, they fence it in. The same shadows that find the best guess also say how wrong it can be, at every place. Choosing where to look next, so as to learn the most, is what engineers do when each look costs a day of computing or a drill hole.</Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>In a Hilbert space every bounded question about functions is an inner product with one fixed function.</li>
          <li>Outside Hilbert spaces a functional may have a least upper bound that is never reached, and a space may be smaller than the dual of its dual.</li>
          <li>If point values are fair questions, the shortest function through <em>n</em> points is a mix of <em>n</em> kernel functions. This is how kernel machines learn.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/machine-learning/kernels">Kernels</ModuleLink> for the use of kernels in telling things apart, <ModuleLink href="/measure-theory/lp-spaces">The L<sup>p</sup> Spaces</ModuleLink> for the exponents <em>p</em> and <em>q</em>, and <ModuleLink href="/linear-algebra/least-squares">Least Squares</ModuleLink> for fitting in finite dimensions.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
