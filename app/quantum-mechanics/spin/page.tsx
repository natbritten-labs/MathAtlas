import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { QuantumMechanicsPageLayout } from '@/components/QuantumMechanics/QuantumMechanicsPageLayout';
import { DemoSection, LINK, Prose } from '@/components/QuantumMechanics/shared/DemoSection';
import { SilverDemo } from '@/components/QuantumMechanics/Spin/SilverDemo';
import { ChainDemo } from '@/components/QuantumMechanics/Spin/ChainDemo';
import { NeutronDemo } from '@/components/QuantumMechanics/Spin/NeutronDemo';

export const metadata: Metadata = {
  title: 'Spin | Quantum Mechanics | MathAtlas',
  description:
    'Rerun the silver beam that split in two in 1922, turn magnets in a row and see one answer replace another, and rotate a neutron twice to bring its wave back.',
};

export default function SpinPage() {
  return (
    <QuantumMechanicsPageLayout slug="spin">
      <PageHeader title="Spin" theme="emerald">
        <p>
          An electron is a tiny magnet, and it carries angular momentum even when it is going nowhere. Measured along any direction you choose, that spin gives one of only two answers.
        </p>
      </PageHeader>

      <DemoSection title="Two Lips of Silver" try="Compare what spin does to a beam of silver with what tiny bar magnets would do." demo={<SilverDemo />} minHeight={820}>
        <Prose>
          In Frankfurt in February 1922, Walther Gerlach, working to a plan of Otto Stern’s, sent silver atoms through a magnet whose field was much stronger on one side than on the other. Such a field pushes a magnet towards one side or the other, by an amount that depends on how the magnet is tilted. The silver landed in two bands about a fifth of a millimetre apart, joined at the ends like a pair of lips.
        </Prose>
        <Prose>
          They took it as support for the orbits of Niels Bohr and Arnold Sommerfeld, in which the electron’s path could tilt only at certain angles. The orbit has nothing to do with it: the outer electron of silver has no orbital angular momentum at all. The splitting comes from the electron’s own spin, proposed by George Uhlenbeck and Samuel Goudsmit in 1925. Their paper did not mention the silver.
        </Prose>
      </DemoSection>

      <DemoSection title="Magnets in a Row" try="Turn the middle magnet, then let it join its two beams together again." demo={<ChainDemo />} minHeight={860}>
        <Prose>
          The state of a spin is two complex numbers, one for up and one for down along a chosen axis. A spin that is up along a direction tilted by θ is cos(θ/2) parts up and sin(θ/2) parts down along the old one. So after an answer of up, a magnet tilted by θ says up again with chance
        </Prose>
        <Formula>P(up) = cos²(θ/2)</Formula>
        <Prose>
          At 90° this is one half. A spin with a definite answer to “up or down?” has no definite answer to “this side or that side?”, and asking the second question leaves the first one open again.
        </Prose>
        <DeepDive title="Where cos²(θ/2) comes from" accentColor="emerald">
          <TheoremProof
            kind="Theorem"
            name="A tilted magnet"
            accent="emerald"
            statement={<>Measuring the component of a spin along the direction tilted by θ in the xz plane gives ±ħ/2, and a spin that was up along z gives + with probability cos²(θ/2).</>}
          >
            <p>
              In units of ħ/2 the components are the matrices of Wolfgang Pauli: σ<sub>z</sub> has rows (1, 0) and (0, −1), and σ<sub>x</sub> has rows (0, 1) and (1, 0). The component along the tilted direction is σ<sub>θ</sub> = cos θ σ<sub>z</sub> + sin θ σ<sub>x</sub>, with rows (cos θ, sin θ) and (sin θ, −cos θ).
            </p>
            <p>
              Its trace is 0 and its determinant −1, so its eigenvalues are +1 and −1, whatever θ is. The vector (cos θ/2, sin θ/2) is sent to (cos θ cos θ/2 + sin θ sin θ/2, sin θ cos θ/2 − cos θ sin θ/2) = (cos θ/2, sin θ/2), so it is the state for +1. The chance of finding it, starting from (1, 0), is the square of its first entry. ∎
            </p>
          </TheoremProof>
          <p>
            Two amplitudes make a <ModuleLink href="/quantum/bloch-sphere">qubit</ModuleLink>. The sphere on which every such state is a point, and what two entangled spins can do, are in the Quantum Computing module.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Turn Twice to Come Back" try="Slide the turn to 360°, then on to 720°." demo={<NeutronDemo />} minHeight={860}>
        <Prose>
          A half-angle appears in the state of a spin, so a full turn multiplies it by −1. On its own that changes no probability. Split the wave of one neutron along two paths, turn its spin on one of them only, and bring the paths together: now the sign decides whether they add or cancel.
        </Prose>
        <Prose>
          Two groups did this in 1975, one led by Helmut Rauch and one by Samuel Werner. An ordinary object can show something similar. Hold a plate flat on your palm and rotate your hand under your arm: after one full turn the plate is back and your arm is twisted, and after a second turn the same way the twist is gone.
        </Prose>
        <DeepDive title="Why the half-angle" accentColor="emerald">
          <p>
            A rotation by α about z multiplies a state of angular momentum mħ along z by e<sup>−imα</sup>. For spin one half, m = ±½, so up gains e<sup>−iα/2</sup> and down gains e<sup>+iα/2</sup>. At α = 2π both are −1. For angular momentum from motion in space, m is a whole number, because the wave has to match itself after a turn: see <Link className={LINK} href="/quantum-mechanics/angular-momentum">Angular Momentum</Link>. Spin is not a wave in space, so nothing forbids halves.
          </p>
          <p>
            For the interferometer, half of a spin pointing across the field is up and half is down. The two paths together give the share |½(1 + e<sup>−iα/2</sup>)|² = ½(1 + cos(α/2)) for the up half, and the same for the down half.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Measured along any axis, the spin of an electron is +ħ/2 or −ħ/2 and nothing else.</li>
          <li>Two magnets at an angle θ agree with probability cos²(θ/2). A measurement along one axis replaces an earlier answer along another.</li>
          <li>Joining two beams again, with no record of the path, undoes the split.</li>
          <li>A turn of 360° changes the sign of the state, and 720° restores it.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <Link className={LINK} href="/quantum-mechanics/identical-particles">Identical Particles</Link>, where the half matters most, and <ModuleLink href="/waves-and-optics/polarisation">Polarisation</ModuleLink>, where three filters in a row do for light what these magnets do for spin.
        </p>
      </SummaryCard>
    </QuantumMechanicsPageLayout>
  );
}
