import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { CoefficientsDemo } from '@/components/FunctionalAnalysis/Coordinates/CoefficientsDemo';
import { DecayDemo } from '@/components/FunctionalAnalysis/Coordinates/DecayDemo';
import { ShiftDemo } from '@/components/FunctionalAnalysis/Coordinates/ShiftDemo';

export const metadata: Metadata = {
  title: 'Infinite Coordinates | Functional Analysis | MathAtlas',
  description:
    'Orthonormal bases of functions, live. See why every space of this kind is the same space in disguise, and what an endless list of coordinates may do that a finite one can’t.',
};

export default function InfiniteCoordinatesPage() {
  return (
    <FunctionalAnalysisPageLayout slug="infinite-coordinates">
      <PageHeader title="Infinite Coordinates" theme="fuchsia">
        <p>Choose axes, and an arrow becomes a list of numbers. A function has axes too, infinitely many of them, all at right angles. Along them, a function is an endless list of numbers whose squares have a finite sum, and every such list is a function.</p>
      </PageHeader>

      <DemoSection title="A Function as a List" try="Draw above and watch the bars, then pull a bar and watch the drawing." demo={<CoefficientsDemo />} minHeight={1050}>
        <Prose>The axes here are functions of length 1 at right angles to one another: waves, Haar’s steps, or Legendre’s polynomials. Coordinate number <em>k</em> is the inner product with axis number <em>k</em>, just as for arrows. Waves suit smooth hums, steps suit sudden jumps, and the same function can be a short list in one basis and a long one in another.</Prose>
        <TheoremProof name="one space for all" accent="fuchsia" statement={<>Let <em>e</em><sub>1</sub>, <em>e</em><sub>2</sub>, … be endlessly many functions of length 1 at right angles to one another, in a Hilbert space, whose mixes come as near as you like to every point. Then every <em>f</em> equals ⟨<em>f</em>, <em>e</em><sub>1</sub>⟩<em>e</em><sub>1</sub> + ⟨<em>f</em>, <em>e</em><sub>2</sub>⟩<em>e</em><sub>2</sub> + …, and ‖<em>f</em>‖<sup>2</sup> is the sum of the squares of its coordinates.</>}>
          <p>Let <em>s</em><sub><em>n</em></sub> be the sum of the first <em>n</em> terms, the shadow of <em>f</em> on the space of the first <em>n</em> axes. The error <em>f</em> − <em>s</em><sub><em>n</em></sub> is at a right angle to <em>s</em><sub><em>n</em></sub>, so by Pythagoras ‖<em>f</em>‖<sup>2</sup> = ‖<em>s</em><sub><em>n</em></sub>‖<sup>2</sup> + ‖<em>f</em> − <em>s</em><sub><em>n</em></sub>‖<sup>2</sup>, and ‖<em>s</em><sub><em>n</em></sub>‖<sup>2</sup> is the sum of the first <em>n</em> squares.</p>
          <p>Given ε, some mix of finitely many axes is within ε of <em>f</em>. If it uses the first <em>n</em>, then <em>s</em><sub><em>n</em></sub> is at least as near, since the shadow is the nearest point, and so are all the later ones. So ‖<em>f</em> − <em>s</em><sub><em>n</em></sub>‖ goes to 0, which gives both claims.</p>
        </TheoremProof>
        <Prose>Lengths and angles can thus be worked out from the lists alone. Every Hilbert space with an endless list of axes is a copy of the space of lists, ℓ<sup>2</sup>. The functions on an interval, on a sphere, or on all of space make up one and the same space, seen through different windows.</Prose>
      </DemoSection>

      <DemoSection title="Which Lists Are Functions?" try="Slide the power down past one half and watch the squares of the coordinates get out of hand." demo={<DecayDemo />} minHeight={950}>
        <Prose>Write down any endless list of numbers. Is it the list of some function? The answer of Riesz and Fischer is as simple as it could be: yes, if the squares have a finite sum, and otherwise no. Completeness does the work. The partial sums form a walk that crowds together exactly when the squares can be added up, so there is somewhere to arrive.</Prose>
        <Formula>1 + 1⁄2<sup>2<em>s</em></sup> + 1⁄3<sup>2<em>s</em></sup> + 1⁄4<sup>2<em>s</em></sup> + …  is finite exactly when <em>s</em> &gt; ½</Formula>
        <Prose>Look at the function near the edge: the closer the power comes to one half, the rougher the curve. How fast the coordinates die away tells how smooth the function is.</Prose>
      </DemoSection>

      <DemoSection title="Room at the Hotel" try="Shift right, then left. Now try left first, then right." demo={<ShiftDemo />} minHeight={950}>
        <Prose>Move every coordinate one place along and put a 0 in front. All lengths and all angles stay as they were, no two functions get mixed up, and yet there are functions that nothing is sent to. In finite dimensions this can’t happen: an operator that keeps lengths turns or reflects the whole space, and reaches everything.</Prose>
        <Prose>It is the hotel with infinitely many rooms, now with geometry. The shift is the simplest operator that is truly infinite, and it turns up again and again as a warning.</Prose>
        <DeepDive title="Are there spaces with more axes?" accentColor="fuchsia">
          <p>Yes. A Hilbert space may need more axes than can be listed one after another. But every point uses only a list of them, because at most <em>n</em><sup>2</sup> coordinates of a vector of length 1 can exceed 1 ⁄ <em>n</em> in size. Up to a change of names, a Hilbert space is known completely by one thing, the size of its set of axes. For most uses, in physics and elsewhere, an endless list is enough, and then there is only one such space.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>With axes at right angles, a function becomes its list of coordinates, and its squared length is the sum of their squares.</li>
          <li>Every list with a finite sum of squares belongs to a function. All spaces of this kind with an endless list of axes are the same space.</li>
          <li>In infinite dimensions an operator can keep every length and still miss part of the space. The shift is the example to remember.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/fourier/fourier-series">Fourier Series</ModuleLink> for the basis of waves, <ModuleLink href="/fourier/convergence-and-gibbs">Convergence and Gibbs</ModuleLink> for convergence at single points, <ModuleLink href="/set-theory/infinite-sets">Infinite Sets</ModuleLink> for the hotel, and <ModuleLink href="/linear-algebra/change-of-basis">Change of Basis</ModuleLink> for finitely many axes.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
