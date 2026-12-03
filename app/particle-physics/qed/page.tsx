'use client';

import { ParticlePhysicsPageLayout } from '@/components/ParticlePhysics/ParticlePhysicsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { VirtualPhotonExchange } from '@/components/ParticlePhysics/QED/VirtualPhotonExchange';
import { RunningCouplingQED } from '@/components/ParticlePhysics/QED/RunningCouplingQED';
import { ElectronSelfEnergy } from '@/components/ParticlePhysics/QED/ElectronSelfEnergy';
import { LambShiftDemo } from '@/components/ParticlePhysics/QED/LambShiftDemo';

export default function QEDPage() {
  return (
    <ParticlePhysicsPageLayout slug="qed">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Most Precise Theory in Physics
        </h2>
        <p className="text-foreground/80 mb-4">
          Quantum electrodynamics describes how light and charged matter interact, and it is the
          most precisely tested theory in science. Here are its main ideas, one demo at a time.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Virtual Photon Exchange
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch two electrons swap a virtual photon and push each other apart. Turn up the coupling
          strength and see the deflection grow.
        </p>
        <VirtualPhotonExchange />
        <DeepDive title="Virtual Photon Exchange" accentColor="rose">
          <p>
            Quantum Electrodynamics (QED) describes how light and matter interact. It is the
            most precisely tested theory in all of science — its predictions for the electron&apos;s
            magnetic moment agree with experiment to 12 decimal places. QED is the prototype
            for all modern quantum field theories.
          </p>
          <p>
            Electromagnetic forces arise from the exchange of virtual photons. Two electrons
            repel each other by tossing a photon back and forth. The Feynman diagram and the
            physical scattering are two views of the same process.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Running Coupling: α(Q)
        </h2>
        <p className="text-foreground/80 mb-4">
          Move the cursor across the plot to read &alpha; at different energies. Notice that it
          climbs from 1/137 as the energy rises.
        </p>
        <RunningCouplingQED />
        <DeepDive title="Running Coupling: α(Q)" accentColor="rose">
          <p>
            The fine structure constant α ≈ 1/137 is not actually constant. Due to vacuum
            polarization (virtual e⁺e⁻ pairs screening the charge), α increases at higher
            energies. At the Z boson mass, α ≈ 1/128.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Electron Self-Energy & Renormalization
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through with Next to see the loop appear, its integral blow up, and renormalization
          turn the infinity into a finite, measured mass.
        </p>
        <ElectronSelfEnergy />
        <DeepDive title="Electron Self-Energy & Renormalization" accentColor="rose">
          <p>
            An electron can emit and reabsorb a virtual photon, creating a loop in its
            propagator. This loop integral diverges — but through the miracle of renormalization,
            we absorb the infinity into the definition of the electron&apos;s mass and charge,
            leaving finite, measurable predictions.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Lamb Shift
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide from Dirac to QED and watch the 2S and 2P levels of hydrogen split apart.
        </p>
        <LambShiftDemo />
        <DeepDive title="The Lamb Shift" accentColor="rose">
          <p>
            In 1947, Willis Lamb measured a tiny energy splitting between the 2S₁/₂ and 2P₁/₂
            levels of hydrogen — levels that Dirac theory predicted should be degenerate. This
            ~1058 MHz shift was the first experimental proof of QED radiative corrections.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Virtual photon exchange</strong> — electromagnetic force arises from photon exchange</li>
          <li><strong>Vacuum polarization</strong> — virtual pairs screen charge, making α run with energy</li>
          <li><strong>Renormalization</strong> — absorb infinities into physical parameters → finite predictions</li>
          <li><strong>Lamb shift</strong> — QED&apos;s first triumph: correctly predicting the 2S-2P hydrogen splitting</li>
        </ul>
      </section>
    </ParticlePhysicsPageLayout>
  );
}
