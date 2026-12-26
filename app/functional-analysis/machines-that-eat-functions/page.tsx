import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, LINK, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { MachineBenchDemo } from '@/components/FunctionalAnalysis/Machines/MachineBenchDemo';
import { PlaneNormDemo } from '@/components/FunctionalAnalysis/Machines/PlaneNormDemo';

export const metadata: Metadata = {
  title: 'Machines That Eat Functions | Functional Analysis | MathAtlas',
  description:
    'Operators turn functions into functions. Measure how much each can stretch its input, and meet the ones that have no limit at all.',
};

export default function MachinesThatEatFunctionsPage() {
  return (
    <FunctionalAnalysisPageLayout slug="machines-that-eat-functions">
      <PageHeader title="Machines That Eat Functions" theme="fuchsia">
        <p>Blurring a picture, adding up as you go, taking the slope: each takes in a whole function and gives out another. All of them treat a sum as the sum of the parts. Such a machine is called an operator, and the first question to ask is how much it can stretch.</p>
      </PageHeader>

      <DemoSection title="A Bench of Machines" try="Pick a machine and draw inputs until you hold its record. Then try to beat “take the slope”." demo={<MachineBenchDemo />} minHeight={1000}>
        <TheoremProof name="bounded means continuous" accent="fuchsia" statement={<>For a linear operator <em>T</em> between normed spaces, these are the same: <em>T</em> is continuous at one point; <em>T</em> is continuous everywhere; there is a number <em>M</em> with ‖<em>Tf</em>‖ ≤ <em>M</em>‖<em>f</em>‖ for all <em>f</em>.</>}>
          <p>If such an <em>M</em> exists, then ‖<em>Tf</em> − <em>Tg</em>‖ = ‖<em>T</em>(<em>f</em> − <em>g</em>)‖ ≤ <em>M</em>‖<em>f</em> − <em>g</em>‖, so near inputs have near outputs, everywhere.</p>
          <p>If <em>T</em> is continuous at one point <em>a</em>, there is a δ &gt; 0 such that ‖<em>T</em>(<em>a</em> + <em>h</em>) − <em>Ta</em>‖ ≤ 1 whenever ‖<em>h</em>‖ ≤ δ. The left-hand side is ‖<em>Th</em>‖. Any <em>f</em> other than 0 can be scaled to length δ, so ‖<em>Tf</em>‖ ≤ (1 ⁄ δ)‖<em>f</em>‖, and <em>M</em> = 1 ⁄ δ will do.</p>
        </TheoremProof>
        <Prose>The least such <em>M</em> is the norm of the operator. In finite dimensions every linear map has one. Taking slopes doesn’t: sin(<em>nx</em>) is no larger than sin(<em>x</em>), but its slope is <em>n</em> times as steep. Operators of that kind are called unbounded, and the most important ones of physics are among them.</Prose>
        <Prose>Adding up from 0 to <em>x</em> is the opposite. Its norm is 2 ⁄ π, reached by a quarter of a wave, and it makes everything smoother. It is named after Vito Volterra.</Prose>
        <DeepDive title="Unbounded operators come with a domain" accentColor="fuchsia">
          <p>Not every function has a slope, so “take the slope” isn’t complete as a description. One also has to say which functions may be put in: the domain. The choice isn’t a formality. The same formula with different rules at the ends of an interval gives different operators, with different spectra; <Link href="/functional-analysis/the-language-of-quantum-mechanics" className={LINK}>The Language of Quantum Mechanics</Link> lets you see it.</p>
          <p>A theorem of Ernst Hellinger and Otto Toeplitz explains why the matter can’t be dodged. If an operator on a Hilbert space is defined on every single vector and satisfies ⟨<em>Tf</em>, <em>g</em>⟩ = ⟨<em>f</em>, <em>Tg</em>⟩, then it is bounded. So the unbounded ones among them can’t be defined everywhere.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="One Matrix, Many Norms" try="Drag the two columns of the matrix, then slide p and watch the norm against the dashed line." demo={<PlaneNormDemo />} minHeight={950}>
        <Prose>How much a machine stretches depends on how length is measured on the way in and on the way out. For the diamond and the square the answer can be read off the matrix: the largest column sum and the largest row sum, with every entry counted by its size and without its sign. For the round ball in between it takes more work.</Prose>
        <Formula><span className="font-sans">‖</span><em>T</em><span className="font-sans">‖</span><sub><em>p</em></sub> ≤ <span className="font-sans">‖</span><em>T</em><span className="font-sans">‖</span><sub>1</sub><sup>1⁄<em>p</em></sup> · <span className="font-sans">‖</span><em>T</em><span className="font-sans">‖</span><sub>∞</sub><sup>1 − 1⁄<em>p</em></sup></Formula>
        <Prose>This is the simplest case of a theorem of Marcel Riesz and Olof Thorin. Check two easy cases and get all those between them for free. In that way a hard estimate for functions is often replaced by two that take a line each.</Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>An operator is a linear machine from functions to functions. It is continuous exactly when it has a finite greatest stretch, its norm.</li>
          <li>Averaging and blurring are bounded. Taking slopes is not, and such an operator needs a domain as well as a formula.</li>
          <li>The norm depends on how length is measured, and between two measures it can be bounded by the values at the ends.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/linear-algebra/transformations">Transformations</ModuleLink> for operators in finite dimensions, <ModuleLink href="/linear-algebra/singular-value-decomposition">The Singular Value Decomposition</ModuleLink> for the greatest stretch of a matrix, <ModuleLink href="/fourier/filtering">Filtering</ModuleLink> for machines that act on sound, and <ModuleLink href="/fourier/convolution">Convolution</ModuleLink> for blurring.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
