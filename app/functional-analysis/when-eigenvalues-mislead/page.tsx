import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { LandscapeDemo } from '@/components/FunctionalAnalysis/Mislead/LandscapeDemo';
import { TransientDemo } from '@/components/FunctionalAnalysis/Mislead/TransientDemo';
import { TruncationDemo } from '@/components/FunctionalAnalysis/Mislead/TruncationDemo';

export const metadata: Metadata = {
  title: 'When Eigenvalues Mislead | Functional Analysis | MathAtlas',
  description:
    'Pseudospectra, transient growth and the shift operator. See why eigenvalues can say “stable” about a system that first grows out of hand.',
};

export default function WhenEigenvaluesMisleadPage() {
  return (
    <FunctionalAnalysisPageLayout slug="when-eigenvalues-mislead">
      <PageHeader title="When Eigenvalues Mislead" theme="fuchsia">
        <p>An engineer computes the eigenvalues, finds every one of them on the safe side, and declares the design stable. Then it shakes itself to pieces. The eigenvalues were right, and they were the wrong thing to look at.</p>
      </PageHeader>

      <DemoSection title="The Spectrum as a Landscape" try="Drag z across the map. Then shake the matrix a little and see where its eigenvalues go." demo={<LandscapeDemo />} minHeight={1250}>
        <Prose>Over each number <em>z</em> raise a mountain as high as the greatest stretch of (<em>z</em> − <em>A</em>)<sup>−1</sup>. At an eigenvalue the height is infinite. For a symmetric matrix, or any other normal one, the rest of the landscape holds no news: the height is 1 divided by the distance to the nearest eigenvalue. For other matrices there can be a high plateau far from every eigenvalue, and it is there that the trouble lies.</Prose>
        <TheoremProof name="two views of one map" accent="fuchsia" statement={<>For a square matrix <em>A</em>, a number <em>z</em> that isn’t an eigenvalue and ε &gt; 0, these are the same: ‖(<em>z</em> − <em>A</em>)<sup>−1</sup>‖ ≥ 1 ⁄ ε; and <em>z</em> is an eigenvalue of <em>A</em> + <em>E</em> for some <em>E</em> with ‖<em>E</em>‖ ≤ ε.</>}>
          <p>Suppose (<em>A</em> + <em>E</em>)<em>v</em> = <em>zv</em> with ‖<em>v</em>‖ = 1 and ‖<em>E</em>‖ ≤ ε. Then (<em>z</em> − <em>A</em>)<em>v</em> = <em>Ev</em>, so <em>v</em> = (<em>z</em> − <em>A</em>)<sup>−1</sup><em>Ev</em>, and 1 = ‖<em>v</em>‖ ≤ ‖(<em>z</em> − <em>A</em>)<sup>−1</sup>‖ ε.</p>
          <p>Now suppose the first. Choose <em>w</em> of length 1 that (<em>z</em> − <em>A</em>)<sup>−1</sup> stretches most, by the factor <em>s</em> ≥ 1 ⁄ ε, and let <em>sv</em> be its image, with ‖<em>v</em>‖ = 1. Then (<em>z</em> − <em>A</em>)<em>v</em> = <em>w</em> ⁄ <em>s</em>. Let <em>E</em> be the matrix that sends <em>x</em> to ⟨<em>x</em>, <em>v</em>⟩<em>w</em> ⁄ <em>s</em>. Its norm is 1 ⁄ <em>s</em> ≤ ε, and <em>Ev</em> = <em>w</em> ⁄ <em>s</em>, so (<em>A</em> + <em>E</em>)<em>v</em> = <em>zv</em>.</p>
        </TheoremProof>
        <Prose>So where the land is high, a tiny error in the matrix is enough to make an eigenvalue appear. The set where the height is at least 1 ⁄ ε is called the pseudospectrum. The book by Nick Trefethen and Mark Embree on the subject appeared in 2005.</Prose>
        <DeepDive title="How much can a matrix stretch, if you know where it lives?" accentColor="fuchsia">
          <p>Take all the averages ⟨<em>Av</em>, <em>v</em>⟩ over vectors of length 1. They fill a convex region of the complex plane, the numerical range, which says much more than the eigenvalues do. In 2004 Michel Crouzeix conjectured that for every polynomial <em>p</em> the norm of <em>p</em>(<em>A</em>) is at most twice the largest |<em>p</em>(<em>z</em>)| in that region. In 2017 César Palencia and Crouzeix had the bound with 1 + √2 in place of 2.</p>
          <p>Status, as of 26 December 2026: several proofs were claimed in 2026. Preprints came from Shanmu Jin in July and from Emiel Lorist and Felix Schwenninger in August. Anne Greenbaum and Alex Townsend wrote in August that they and Crouzeix had gone through Jin’s proof and believe it to be correct. A stronger form, with matrices as coefficients of the polynomial, was part of the OpenAI release of October 2026. That one has a Lean proof, re-run by MathVet, an independent reviewer, and is not yet refereed.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Growing Before Dying" try="Lean the two directions close together and find the start that grows most." demo={<TransientDemo />} minHeight={1050}>
        <Prose>Both parts of this motion die away, each at its own pace. Even so the whole can grow first, by as much as you like. Large arrows that nearly cancel make a small one. When one of the large ones fades sooner, the other is uncovered.</Prose>
        <Formula>what the eigenvalues give: the size after a very long time.  What they leave out: everything before.</Formula>
        <Prose>This was the way out of an old embarrassment. Smooth flow through a pipe is stable by its eigenvalues at every speed, and in experiments it breaks up into turbulence. In 1993 Lloyd Trefethen, Anne Trefethen, Satish Reddy and Tobin Driscoll described how small disturbances can grow by factors of the order of 100,000 in such flows. By then a disturbance is no longer small, and the linear equations have had their day.</Prose>
      </DemoSection>

      <DemoSection title="Cutting the Infinite Down to Size" try="Pick a matrix and add rows. Do the eigenvalues spread out over the coloured region?" demo={<TruncationDemo />} minHeight={1000}>
        <Prose>A computer can only hold a finite corner of an endless matrix. One would hope that the eigenvalues of larger and larger corners show the spectrum. For self-adjoint matrices everything in the spectrum does get approached, though false values may turn up in the gaps. For others even that fails.</Prose>
        <TheoremProof kind="Proposition" name="the shift" accent="fuchsia" statement={<>Let <em>S</em> move an endless list one place along, (<em>x</em><sub>1</sub>, <em>x</em><sub>2</sub>, …) ↦ (0, <em>x</em><sub>1</sub>, <em>x</em><sub>2</sub>, …). Its spectrum is the whole disc |λ| ≤ 1. Every finite corner has 0 as its only eigenvalue.</>}>
          <p>Take |λ| &lt; 1, and let <em>w</em> be the list 1, λ, λ<sup>2</sup>, … with each entry replaced by its complex conjugate; its length is finite. For any <em>x</em> the product ⟨(<em>S</em> − λ)<em>x</em>, <em>w</em>⟩ is the sum of <em>x</em><sub><em>n</em></sub>λ<sup><em>n</em></sup> − λ<em>x</em><sub><em>n</em></sub>λ<sup><em>n</em>−1</sup>, counted from <em>n</em> = 1, which is 0. So everything that <em>S</em> − λ produces is at a right angle to <em>w</em>. It misses <em>w</em> itself and can’t be undone. The spectrum is closed and ‖<em>S</em>‖ = 1, so it is exactly the disc.</p>
          <p>A corner with <em>n</em> rows has 1s just below the diagonal and 0s elsewhere. Its <em>n</em>-th power is 0, so its only eigenvalue is 0.</p>
        </TheoremProof>
        <Prose>Take the shift. The endless one never reaches the first coordinate, and its corner loses what falls off the end. These are different accidents, and no number of rows makes them the same. The landscape of the corner does show the disc, as a plateau that rises without limit.</Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>For matrices that aren’t normal, a tiny change can move the eigenvalues a long way. The pseudospectrum shows where they can go.</li>
          <li>A system can grow enormously before it obeys its eigenvalues and dies away.</li>
          <li>The eigenvalues of finite corners need not come near the spectrum of the endless matrix. The shift is the standard warning.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/fluids/boundary-layers">Boundary Layers</ModuleLink> and <ModuleLink href="/fluids/turbulence">Turbulence</ModuleLink> for the flows, <ModuleLink href="/diff-equations/stability">Stability</ModuleLink> for eigenvalues at rest points, and <ModuleLink href="/linear-algebra/eigenvectors">Eigenvectors</ModuleLink> for when they tell the truth.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
