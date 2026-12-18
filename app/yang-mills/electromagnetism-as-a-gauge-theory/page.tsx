import type { Metadata } from 'next';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClosedBox } from '@/components/YangMills/Electromagnetism/ClosedBox';
import { DiracSphere } from '@/components/YangMills/Electromagnetism/DiracSphere';
import { HiddenSolenoid } from '@/components/YangMills/Electromagnetism/HiddenSolenoid';
import { Lesson, Prose, Section } from '@/components/YangMills/shared/Section';
import { YangMillsPageLayout } from '@/components/YangMills/YangMillsPageLayout';

export const metadata: Metadata = {
  title: 'Electromagnetism as a Gauge Theory | Yang–Mills and the Mass Gap | MathAtlas',
  description:
    'The gauge group U(1) gives Maxwell’s theory. Solve the Schrödinger equation past a hidden solenoid, see why magnetic field lines never end, and find Dirac’s condition on magnetic charge.',
};

export default function ElectromagnetismPage() {
  return (
    <YangMillsPageLayout slug="electromagnetism-as-a-gauge-theory">
      <PageHeader title="Electromagnetism as a Gauge Theory" theme="orange">
        <p>
          The simplest gauge theory takes phases for its group, the circle U(1). Its connection is the electromagnetic potential and its curvature is the electric and magnetic field.
          Half of Maxwell’s equations then hold automatically, because a closed surface has no boundary. And an electron can notice the connection in places where the field is zero.
        </p>
      </PageHeader>

      <Section
        title="A Field the Electron Never Meets"
        intro="A wave of electrons comes in from the left and passes a wall with two slits. Between the slits, sealed inside the wall, is a solenoid. Change the flux in it and watch the fringes on the right."
        demo={<HiddenSolenoid />}
        minHeight={900}
      >
        <Formula>
          phase difference = (e/ħ) ∮ A · dx = 2πΦ/(h/e)
        </Formula>
        <Prose>
          Werner Ehrenberg and Raymond Siday described the effect in 1949 (<em>Proc. Phys. Soc. B</em> 62, 8), and Yakir Aharonov and David Bohm found it again and drew out its meaning
          in 1959 (<em>Physical Review</em> 115, 485). Robert Chambers saw the fringes shift in 1960. Akira Tonomura and colleagues closed the remaining loophole in 1986 with a tiny ring
          magnet wrapped in a superconductor, so that no field could leak out. What the electron responds to is the holonomy of A, neither A itself nor the field along its path.
        </Prose>
      </Section>

      <Section
        title="The Box That Always Balances"
        intro="Each edge of the cube carries an angle, and the flux through a face is the sum round it. Select an edge, change it, and look at the total."
        demo={<ClosedBox />}
        minHeight={720}
      >
        <TheoremProof
          accent="orange"
          kind="Proposition"
          name="two of Maxwell’s equations, for free"
          statement="If the field is the curvature of a U(1) connection, then the flux out of any small closed box is zero."
        >
          <p>
            The flux through each face is the sum of A along its edges, walked anticlockwise as seen from outside. Every edge of the box belongs to exactly two faces, and they walk it in
            opposite directions. So in the total each edge appears once with each sign, and everything cancels.
          </p>
        </TheoremProof>
        <Prose>
          In space this says ∇ · B = 0, and with one side of the box along time it is Faraday’s law. Geometers call it the Bianchi identity, and a version with commutators holds for
          every gauge group. The other two of Maxwell’s equations say how the field responds to charges, and they come from{' '}
          <Lesson slug="the-yang-mills-equations">minimising an action</Lesson>. For the equations in their usual form, see{' '}
          <ModuleLink href="/electromagnetism/maxwell-equations">Electromagnetism: Maxwell’s Equations</ModuleLink>.
        </Prose>
      </Section>

      <Section
        title="Dirac’s Whole Numbers"
        intro="Suppose a magnetic charge did sit inside a sphere. Work out the phase round the yellow circle from the orange cap above it, then from the blue cap below."
        demo={<DiracSphere />}
        minHeight={640}
      >
        <Prose>
          Paul Dirac made this argument in 1931 (<em>Proc. R. Soc. A</em> 133, 60). If a single magnetic monopole exists anywhere, then every electric charge must be a multiple of one unit. None has been found. In the
          language of bundles, the two caps carry separate connections glued along the circle, and the whole number is the first Chern class of the bundle.
        </Prose>
        <DeepDive title="Why a lattice photon can be confined" accentColor="orange">
          <p>
            In the cube demo the angles were free to be large, and monopoles appeared. On a lattice with strong coupling that happens all the time. Alexander Polyakov showed in 1977
            that in three dimensions these monopoles, acting as events scattered through spacetime, give lattice electromagnetism a mass gap and confine charges at every coupling
            (<em>Nuclear Physics B</em> 120, 429).
          </p>
          <p>
            In four dimensions the lattice theory has two phases. At strong coupling it confines. At weak coupling the monopoles are rare, the photon is massless, and charges attract
            by Coulomb’s law. You can find the change in <Lesson slug="confinement" />, where U(1) and SU(2) are scanned side by side. For a non-abelian group in four dimensions no
            such change is expected, and proving its absence is part of the open problem.
          </p>
        </DeepDive>
      </Section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Electromagnetism is the gauge theory of the group U(1): its connection is the potential and its curvature is the field.</li>
          <li>An electron’s interference pattern shifts with the flux enclosed by its two paths, even where the field is zero.</li>
          <li>A flux of a whole number of quanta h/e has no effect at all.</li>
          <li>∇ · B = 0 and Faraday’s law follow from having a connection.</li>
          <li>A magnetic charge, if one exists, must be a whole number of units.</li>
        </ul>
      </SummaryCard>
    </YangMillsPageLayout>
  );
}
