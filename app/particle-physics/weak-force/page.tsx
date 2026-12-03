'use client';

import { ParticlePhysicsPageLayout } from '@/components/ParticlePhysics/ParticlePhysicsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { WZBosonExchange } from '@/components/ParticlePhysics/WeakForce/WZBosonExchange';
import { CKMMatrixVisualizer } from '@/components/ParticlePhysics/WeakForce/CKMMatrixVisualizer';
import { BetaDecayAnimation } from '@/components/ParticlePhysics/WeakForce/BetaDecayAnimation';
import { NeutrinoOscillation } from '@/components/ParticlePhysics/WeakForce/NeutrinoOscillation';

export default function WeakForcePage() {
  return (
    <ParticlePhysicsPageLayout slug="weak-force">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Force That Changes Flavor
        </h2>
        <p className="text-foreground/80 mb-4">
          The weak force is the only one that can turn one kind of particle into another. It is
          how neutrons decay, and why neutrinos change flavor in flight.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          W and Z Boson Exchange
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between W and Z exchange. Notice which one changes the particles&apos; flavor and
          which leaves them as they were.
        </p>
        <WZBosonExchange />
        <DeepDive title="W and Z Boson Exchange" accentColor="rose">
          <p>
            The weak force is unique: it is the only force that can change a particle&apos;s
            flavor (type). A down quark can become an up quark by emitting a W⁻ boson —
            this is how neutrons decay into protons. The weak force also violates parity
            (left-right symmetry) and CP symmetry, making it essential for understanding
            the matter-antimatter asymmetry of the universe.
          </p>
          <p>
            The W⁺ and W⁻ bosons carry electric charge and change quark/lepton flavors.
            The Z⁰ boson is neutral and mediates flavor-conserving weak interactions.
            Both are very massive (~80-91 GeV), which is why the weak force is short-ranged.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The CKM Matrix
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a cell to see how strongly two quarks couple, and move the &lambda;, &rho;&#772;, and
          &eta;&#772; sliders to reshape the matrix. Notice how bright the diagonal stays.
        </p>
        <CKMMatrixVisualizer />
        <DeepDive title="The CKM Matrix" accentColor="rose">
          <p>
            Quark mixing is described by the Cabibbo-Kobayashi-Maskawa (CKM) matrix. Its
            elements |V<sub>ij</sub>|² give the probability that an up-type quark i couples to a
            down-type quark j via the W boson. The matrix is nearly diagonal — quarks prefer
            to couple within their generation.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Beta Decay Step by Step
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the decay with Next and watch a down quark emit a W&#8315; and turn into an
          up quark.
        </p>
        <BetaDecayAnimation />
        <DeepDive title="Beta Decay Step by Step" accentColor="rose">
          <p>
            Neutron beta decay (n → p + e⁻ + ν̄ₑ) is the archetype of all weak processes.
            At the quark level, a down quark emits a W⁻ boson and becomes an up quark. The
            W⁻ then decays into an electron and an anti-electron-neutrino.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Neutrino Oscillations
        </h2>
        <p className="text-foreground/80 mb-4">
          Change the energy and the mixing angle and watch the flavor probabilities swing with
          distance from the source.
        </p>
        <NeutrinoOscillation />
        <DeepDive title="Neutrino Oscillations" accentColor="rose">
          <p>
            Neutrinos have a remarkable property: they oscillate between flavors as they
            travel. An electron neutrino produced in the Sun can arrive at Earth as a muon
            neutrino. This proves neutrinos have mass — the first evidence of physics beyond
            the Standard Model.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Flavor changing</strong> — only the weak force can transform one quark type into another</li>
          <li><strong>CKM matrix</strong> — parameterizes quark mixing; nearly diagonal with small off-diagonal elements</li>
          <li><strong>Beta decay</strong> — the prototype weak process: d → u + W⁻ → u + e⁻ + ν̄ₑ</li>
          <li><strong>Neutrino oscillations</strong> — prove neutrinos have mass; first BSM physics discovery</li>
        </ul>
      </section>
    </ParticlePhysicsPageLayout>
  );
}
