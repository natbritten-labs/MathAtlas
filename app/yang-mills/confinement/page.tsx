import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ForceScan } from '@/components/YangMills/Confinement/ForceScan';
import { PullApart } from '@/components/YangMills/Confinement/PullApart';
import { TileTheLoop } from '@/components/YangMills/Confinement/TileTheLoop';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';

export const metadata: Metadata = {
  title: 'Confinement | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'The area law, the string between quarks, and what strong coupling proves. Tile a Wilson loop, scan U(1) against SU(2), and pull charges apart.',
};

export default function ConfinementPage() {
  return (
    <YangMillsPageLayout slug="confinement">
      <PageHeader title="Confinement" theme="orange">
        <p>
          Nobody has seen a quark on its own. In pure Yang–Mills theory the statement is about a test: carry a quark round a large loop, and ask how fast the average holonomy falls as the loop grows. If it falls with the area, the energy between quark and antiquark grows
          without limit. On a lattice with strong coupling this can be proved.
        </p>
      </PageHeader>

      <Section
        title="Paying by the Tile"
        intro="Span the loop with tiles. Raise a few, change β, and compare the weight of your surface with the loop measured in a running simulation."
        demo={<TileTheLoop />}
        minHeight={860}
      >
        <TheoremProof
          accent="orange"
          name="Area law at strong coupling"
          statement={
            <>
              For SU(2) lattice gauge theory in any dimension there is a β<sub>0</sub> &gt; 0 such that for 0 &lt; β &lt; β<sub>0</sub> the average Wilson loop is at most Ce<sup>−σRT</sup> for some σ &gt; 0, and correlations of local observables decay exponentially.
            </>
          }
        >
          <p>
            Here is the mechanism. Expand each plaquette’s weight in characters of SU(2). A link variable integrates to zero unless the representations meeting at that link can combine to the trivial one. The loop carries spin ½, so every link of
            the loop needs a plaquette beside it carrying a half-integer spin, every edge of that plaquette needs another, and so on. The only way to finish is a surface whose boundary is the loop.
          </p>
          <p>
            Each plaquette in the surface contributes at most a factor u = I<sub>2</sub>(β)/I<sub>1</sub>(β) ≈ β/4, and the smallest surface has RT plaquettes. The number of connected surfaces with n plaquettes through a given place is at most K<sup>n</sup>, so when Ku is
            small enough the sum over all of them is dominated by the smallest. Konrad Osterwalder and Erhard Seiler made this into a proof, uniform in the volume, in 1978.
          </p>
        </TheoremProof>
      </Section>

      <Section
        title="Does It Survive?"
        intro="Strong coupling confines whatever the group, so it confines electromagnetism too. Something has to change on the way to weak coupling. Scan both groups."
        demo={<ForceScan />}
        minHeight={780}
      >
        <Prose>
          For U(1) in four dimensions the change of phase is a theorem. Alan Guth in 1980, and Jürg Fröhlich and Thomas Spencer in 1982, proved that at weak coupling charges are not confined. So a proof of confinement for SU(2) at weak coupling must use the
          fact that the group is not commutative, and nothing in the strong-coupling argument does.
        </Prose>
        <DeepDive title="Gap, confinement and the centre of the group" accentColor="orange">
          <p>
            The centre of SU(N) is the set of N multiples of the identity e<sup>2πik/N</sup>. Gluons do not notice it, and quarks do. A charge that the centre can see cannot be screened by any number of gluons, and only such charges are held by unbreakable strings. If the
            theory has quarks of finite mass, they can screen everything, and the area law fails at large distances although no free quark appears.
          </p>
          <p>
            A mass gap and an area law are different statements, and the Millennium problem asks for the first. They are related: Sourav Chatterjee proved in 2021 that a lattice gauge theory confines when its correlations decay exponentially in a sufficiently
            strong form and the symmetry under the centre is unbroken.
          </p>
        </DeepDive>
      </Section>

      <Section
        title="Pull Two Charges Apart"
        intro="Drag the charges and read the energy. The string behaves differently depending on what is at its ends."
        demo={<PullApart />}
        minHeight={860}
      >
        <Prose>
          The linear energy is how √σ gets its value of about 440 MeV, which sets the scale for lattice results such as those in <Lesson slug="glueballs" />. To measure the potential between static quarks in a live simulation, see{' '}
          <ModuleLink href="/quantum-field-theory/confinement">Quantum Field Theory: Confinement</ModuleLink>.
        </Prose>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>An area law for Wilson loops means that the energy of a static quark pair grows in proportion to its length.</li>
          <li>At strong coupling on a lattice the area law and the mass gap are theorems for any compact gauge group with a nontrivial centre seen by the loop.</li>
          <li>Four-dimensional U(1) theory has a transition to an unconfined phase, so strong coupling alone proves nothing about the continuum.</li>
          <li>Simulations of SU(2) show no transition between strong and weak coupling. This is evidence and not a proof.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}
