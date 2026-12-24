import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { SphereDemo } from '@/components/QuantumMechanics/Angular/SphereDemo';
import { TiltDemo } from '@/components/QuantumMechanics/Angular/TiltDemo';
import { TumblingDemo } from '@/components/QuantumMechanics/Angular/TumblingDemo';

export const metadata: Metadata = {
  title: 'Angular Momentum | Quantum Mechanics | MathAtlas',
  description:
    'Turn the waves that fit on a sphere, see why only one component of angular momentum can be known at a time, and measure a molecule with radio lines.',
};

export default function AngularMomentumPage() {
  return (
    <QuantumMechanicsPageLayout slug="angular-momentum">
      <PageHeader title="Angular Momentum" theme="emerald">
        <p>
          A wave running round a circle has to meet itself after one turn, so it fits only with a whole number of wavelengths. That simple demand fixes how much an electron, or a whole molecule, can turn.
        </p>
      </PageHeader>

      <DemoSection title="Waves on a Sphere" try="Change l and m, turn the shape, and paint the same wave on a ball." demo={<SphereDemo />} minHeight={900}>
        <Prose>
          The waves that fit on a sphere are called spherical harmonics and written Y<sub>lm</sub>. The number m counts how often the phase turns on the way round the axis. A wave that runs round has l − |m| circles where it is zero, and the standing wave made from m and −m has l of them. They are also the states of definite angular momentum:
        </Prose>
        <Formula>L² = l(l + 1) ħ²,&nbsp; L<sub>z</sub> = mħ,&nbsp; m = −l, …, l</Formula>
        <Prose>
          They have nothing to do with electricity. Anything whose energy depends only on the distance to a centre has states shaped like these in direction, which is why they turn up in atoms, in molecules, in nuclei, and in maps of the Earth’s gravity.
        </Prose>
      </DemoSection>

      <DemoSection title="One Component at a Time" try="Fix the part along one axis, then ask about an axis tilted away from it." demo={<TiltDemo />} minHeight={820}>
        <Prose>
          An arrow has three components, and all three can be known. An angular momentum has a definite length and one definite component. Measure another component and the first loses its value, as happens with <Link className={LINK} href="/quantum-mechanics/spin">magnets in a row</Link>. The averages still behave like an arrow’s.
        </Prose>
        <DeepDive title="Why not all three" accentColor="emerald">
          <TheoremProof
            kind="Theorem"
            name="Components of angular momentum"
            accent="emerald"
            statement={<>L<sub>x</sub>L<sub>y</sub> − L<sub>y</sub>L<sub>x</sub> = iħL<sub>z</sub>, and L² commutes with each component. In any state ΔL<sub>x</sub> ΔL<sub>y</sub> ≥ ½ħ|⟨L<sub>z</sub>⟩|.</>}
          >
            <p>
              With L<sub>x</sub> = yp<sub>z</sub> − zp<sub>y</sub>, L<sub>y</sub> = zp<sub>x</sub> − xp<sub>z</sub> and [z, p<sub>z</sub>] = iħ, the only products that fail to cancel are yp<sub>x</sub>[p<sub>z</sub>, z] + xp<sub>y</sub>[z, p<sub>z</sub>] = iħ(xp<sub>y</sub> − yp<sub>x</sub>) = iħL<sub>z</sub>. The other two follow by going round x → y → z → x.
            </p>
            <p>
              For the square, [L<sub>x</sub>², L<sub>z</sub>] = L<sub>x</sub>[L<sub>x</sub>, L<sub>z</sub>] + [L<sub>x</sub>, L<sub>z</sub>]L<sub>x</sub> = −iħ(L<sub>x</sub>L<sub>y</sub> + L<sub>y</sub>L<sub>x</sub>), and [L<sub>y</sub>², L<sub>z</sub>] is the same with a plus sign. They cancel, and L<sub>z</sub>² commutes with L<sub>z</sub>.
            </p>
            <p>
              The bound on the spreads is the general uncertainty inequality ΔA ΔB ≥ ½|⟨AB − BA⟩|. If all three components were definite, every such average would vanish, so ⟨L<sub>x</sub>⟩ = ⟨L<sub>y</sub>⟩ = ⟨L<sub>z</sub>⟩ = 0, and with no spread L² = 0. All three can be known only when there is no angular momentum at all. ∎
            </p>
          </TheoremProof>
          <p>
            These three operators generate the rotations of space. What that means for symmetry in general is the subject of <ModuleLink href="/representation-theory">Representation Theory</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Molecule That Sings in Radio" try="Adjust one length until eight computed lines meet the measured ones." demo={<TumblingDemo />} minHeight={860}>
        <Prose>
          A molecule tumbling end over end has energy L²/2I, where I = μr² is its moment of inertia. With L² = J(J + 1)ħ², neighbouring levels differ by an amount in proportion to J, and the lines are evenly spaced. Carbon monoxide’s first line, at 2.6 mm, was found in the Orion Nebula in 1970 by Robert Wilson, Keith Jefferts and Arno Penzias. Astronomers have used it since to map the cold clouds where stars form. Hydrogen, which makes up most of those clouds, gives off almost nothing at such temperatures.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Waves on a sphere are labelled by l, the number of nodal circles, and m, the turns of phase around the axis.</li>
          <li>The length of the angular momentum and one component can be definite together. The other two components then have a spread.</li>
          <li>The largest component, lħ, is less than the length √(l(l + 1)) ħ whenever l is not zero.</li>
          <li>A tumbling molecule has evenly spaced lines, and their spacing gives the length of its bond.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link className={LINK} href="/quantum-mechanics/the-hydrogen-atom">The Hydrogen Atom</Link>, where these shapes become orbitals, and <ModuleLink href="/classical-mechanics/rotation">Rotation</ModuleLink> for the angular momentum of wheels and skaters.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
