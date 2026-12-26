import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FunctionalAnalysisPageLayout } from '@/components/FunctionalAnalysis/FunctionalAnalysisPageLayout';
import { DemoSection, Prose } from '@/components/FunctionalAnalysis/shared/DemoSection';
import { PaintOperatorDemo } from '@/components/FunctionalAnalysis/Finite/PaintOperatorDemo';
import { ResonanceDemo } from '@/components/FunctionalAnalysis/Finite/ResonanceDemo';
import { UnblurDemo } from '@/components/FunctionalAnalysis/Finite/UnblurDemo';

export const metadata: Metadata = {
  title: 'Almost Finite | Functional Analysis | MathAtlas',
  description:
    'Compact operators behave nearly like matrices. Paint an integral kernel, meet Fredholm’s alternative at resonance, and see why unblurring a photo is hard.',
};

export default function AlmostFinitePage() {
  return (
    <FunctionalAnalysisPageLayout slug="almost-finite">
      <PageHeader title="Almost Finite" theme="fuchsia">
        <p>Most operators on functions are wild. One family is tame: machines that blur, average and smooth, and so squeeze infinitely many dimensions almost flat. For them nearly everything true of matrices is true again.</p>
      </PageHeader>

      <DemoSection title="Paint an Operator" try="Paint the board, then use only the first few parts and see how near they come to the whole." demo={<PaintOperatorDemo />} minHeight={1200}>
        <Prose>A board of numbers <em>K</em>(<em>x</em>, <em>y</em>) acts on functions as a matrix acts on lists, with an integral in place of the sum. Such operators are compact: they turn the unit ball, which has no end of room in it, into a set that closed up is compact. In a Hilbert space that is the same as being a limit of operators with finite rank.</Prose>
        <Formula><em>Kf</em> = <em>s</em><sub>1</sub>⟨<em>f</em>, <em>v</em><sub>1</sub>⟩<em>u</em><sub>1</sub> + <em>s</em><sub>2</sub>⟨<em>f</em>, <em>v</em><sub>2</sub>⟩<em>u</em><sub>2</sub> + …,  with <em>s</em><sub>1</sub> ≥ <em>s</em><sub>2</sub> ≥ … → 0</Formula>
        <Prose>Each part listens for one shape and answers with another. This is the singular value decomposition with an endless list. Erhard Schmidt had it for integral equations in 1907, long before the version for matrices was in everyday use.</Prose>
        <DeepDive title="Does that hold in every Banach space?" accentColor="fuchsia">
          <p>Limits of finite-rank operators are always compact. Is every compact operator such a limit? The question goes back to Banach’s time. In 1936 Stanisław Mazur wrote a problem that turned out to be equivalent into the Scottish Book, the notebook of problems kept at a café in Lwów, and promised a live goose for the answer. Per Enflo found a space where it fails, and was given the goose in Warsaw in 1972; the paper came out in 1973.</p>
          <p>The same space answered an older question. It has no basis of the kind Juliusz Schauder defined in 1927, that is, no list of vectors in which each point has exactly one endless expansion.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Pushing at the Right Moment" try="Move λ until the answer explodes. Then remove the wave that causes it." demo={<ResonanceDemo />} minHeight={1000}>
        <Prose>Ivar Fredholm found around 1900 that equations with such an operator obey the same law as <em>n</em> equations for <em>n</em> unknowns. For λ other than 0 there are only two cases.</Prose>
        <Formula>either λ<em>f</em> − <em>Kf</em> = <em>g</em> has exactly one solution for every <em>g</em>, or λ<em>f</em> − <em>Kf</em> = 0 has solutions other than 0</Formula>
        <Prose>The demo writes the equation as <em>f</em> − λ<em>Kf</em> = <em>g</em>, with its λ standing for 1 over this one. To show that a solution exists, it is enough to show that there can’t be two. For operators that aren’t compact this fails: the shift of an endless list mixes nothing up and still misses some targets.</Prose>
        <TheoremProof name="few resonances of each kind" accent="fuchsia" statement={<>If <em>K</em> is compact and λ ≠ 0, then the solutions of <em>Kf</em> = λ<em>f</em> form a space of finite dimension.</>}>
          <p>Call the space of solutions <em>E</em>; it is closed. Take any sequence <em>f</em><sub>1</sub>, <em>f</em><sub>2</sub>, … in its unit ball. Because <em>K</em> is compact, some part of the sequence <em>Kf</em><sub>1</sub>, <em>Kf</em><sub>2</sub>, … converges. But <em>Kf</em><sub><em>n</em></sub> = λ<em>f</em><sub><em>n</em></sub>, so the same part of the sequence <em>f</em><sub><em>n</em></sub> converges as well. Hence the unit ball of <em>E</em> is compact, and by the theorem of Frigyes Riesz the dimension of <em>E</em> is finite.</p>
        </TheoremProof>
        <Prose>More is true. The eigenvalues form a list that can only pile up at 0. This is why a drum or a string has separate tones, each with finitely many shapes.</Prose>
      </DemoSection>

      <DemoSection title="Undoing a Blur" try="Undo the blur with no care at all. Then add care until the picture is useful." demo={<UnblurDemo />} minHeight={1000}>
        <Prose>A blur loses almost nothing, in principle. Undoing it is another matter. Since the strengths <em>s</em><sub><em>k</em></sub> run down to 0, the inverse multiplies some waves by enormous numbers, and with them the noise that every measurement contains. In infinite dimensions the inverse of a compact operator is never bounded.</Prose>
        <Prose>Scanners that look inside the body, seismic surveys and telescopes all face equations of this sort. The remedy is to ask for a little less than the exact answer: give up on what the noise has drowned, and prefer solutions that are not too large.</Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A compact operator is one that finite-rank operators come near to, in a Hilbert space. Smoothing by an integral is the typical case.</li>
          <li>For λ ≠ 0, one solution at most means one solution always. Otherwise λ is an eigenvalue, with a space of solutions of finite dimension.</li>
          <li>The inverse of a compact operator in infinite dimensions is unbounded, so undoing a blur magnifies noise and has to be done with care.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/linear-algebra/singular-value-decomposition">The Singular Value Decomposition</ModuleLink> for the same splitting of a matrix, <ModuleLink href="/fourier/vibrating-strings-and-drums">Vibrating Strings and Drums</ModuleLink> for the tones, <ModuleLink href="/fourier/convolution">Convolution</ModuleLink> for blurs, and <ModuleLink href="/linear-algebra/solving-systems">Solving Systems</ModuleLink> for the finite alternative.
        </p>
      </SummaryCard>
    </FunctionalAnalysisPageLayout>
  );
}
