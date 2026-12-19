import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ColourTransport } from '@/components/YangMills/NonAbelian/ColourTransport';
import { WavesThatCollide } from '@/components/YangMills/NonAbelian/WavesThatCollide';
import { WhoInteracts } from '@/components/YangMills/NonAbelian/WhoInteracts';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';

export const metadata: Metadata = {
  title: 'Non-abelian Fields | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'What changes when phases become matrices: carry a quark’s colour along two routes with SU(3) links, collide classical Yang–Mills waves, and read the interactions of gluons from the structure constants.',
};

export default function NonAbelianPage() {
  return (
    <YangMillsPageLayout slug="non-abelian-fields">
      <PageHeader title="Non-abelian Fields" theme="orange">
        <p>
          In 1954 Chen Ning Yang and Robert Mills, sharing an office at Brookhaven National Laboratory, asked what happens if the thing you may choose at every point is a matrix and
          not a phase. They used SU(2), hoping to describe protons and neutrons. The particle they got was wrong for that job, and the mathematics was right for another. Because
          matrices do not commute, the field interacts with itself.
        </p>
      </PageHeader>

      <Section
        title="The Order of the Corners"
        intro="A quark starts out red at the lower left. Two fields, A and B, rotate its colour on the way. Follow the orange route and the violet route to the same corner and compare the pies."
        demo={<ColourTransport />}
        minHeight={860}
      >
        <Prose>
          The links are SU(3) matrices, exp(iθλ<sub>a</sub>/2), built from the eight Gell-Mann matrices. A pie shows the chance of finding each colour. “Colour” is a name for a charge with three values and has nothing
          to do with light; for its role in the strong force, see <ModuleLink href="/particle-physics/qcd">Particle Physics: QCD</ModuleLink>.
        </Prose>
      </Section>

      <Section
        title="Waves That Do Not Pass Through"
        intro="Two pulses of pure field run into each other. The dashed curves show what light would do. Compare pulses of the same colour with pulses of different colours."
        demo={<WavesThatCollide />}
        minHeight={780}
      >
        <Theorem accent="orange" kind="Definition" name="the Yang–Mills field strength">
          F<sub>μν</sub> = ∂<sub>μ</sub>A<sub>ν</sub> − ∂<sub>ν</sub>A<sub>μ</sub> + g[A<sub>μ</sub>, A<sub>ν</sub>]. Under a change of gauge it becomes ΩF<sub>μν</sub>Ω⁻¹, so it is not itself an
          observable, but Tr F<sub>μν</sub>F<sup>μν</sup> is.
        </Theorem>
        <Prose>
          The energy contains F². With the bracket in F, multiplying out gives terms with three and four powers of A as well as two. In a quantum theory those are gluons splitting in two
          and gluons bouncing off gluons. In Maxwell’s theory there are only two powers, and waves add without noticing each other.
        </Prose>
      </Section>

      <Section
        title="Which Gluons Meet"
        intro="Choose a gauge field. Every orange triangle joins it to two others that it interacts with, and the thickness of the line is the strength."
        demo={<WhoInteracts />}
        minHeight={680}
      >
        <Formula>
          [T<sub>a</sub>, T<sub>b</sub>] = i f<sub>abc</sub>T<sub>c</sub>
        </Formula>
        <Prose>
          The numbers f<sub>abc</sub> are computed here from commutators of the Gell-Mann matrices. Their sum of squares, 2 for SU(2) and 3 for SU(3), measures how strongly a gluon feels other gluons. It is the number
          that makes the coupling fade at short distances in <Lesson slug="asymptotic-freedom" />.
        </Prose>
        <DeepDive title="Pauli’s question" accentColor="orange">
          <p>
            Wolfgang Pauli had worked out much of the same structure in 1953 and had not published it, because he saw a difficulty. When Yang presented the idea at the Institute for
            Advanced Study in February 1954, Pauli asked what the mass of the field was. Yang said they had no definite conclusion. Gauge symmetry seems to demand a massless particle,
            and a new massless particle carrying a nuclear force should have been seen long before. Pauli pressed the point, and Yang sat down until Robert Oppenheimer asked him to go on.
          </p>
          <p>
            Yang and Mills published in <em>Physical Review</em> 96, 191 (1954). Ronald Shaw, a student of Abdus Salam in Cambridge, reached the same theory independently in January 1954 and
            put it in his doctoral thesis. Physics later found two different answers to Pauli. The weak force’s particles gain mass from the Higgs field. The strong force’s gluons stay
            massless in the equations, and yet no massless particle appears, because the quantum theory is believed to have a mass gap. A proof of that would settle Pauli’s question.
          </p>
        </DeepDive>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Yang–Mills theory replaces the phases of electromagnetism by matrices from a group such as SU(2) or SU(3).</li>
          <li>Colour carried between two points depends on the path, and on the order of the steps.</li>
          <li>The field strength gains a commutator term, so the field is a source for itself.</li>
          <li>Pulses of different colours scatter. Pulses of the same colour pass through each other like light.</li>
          <li>The structure constants say which gluons interact, and how strongly.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}
