'use client';

import { ParticlePhysicsPageLayout } from '@/components/ParticlePhysics/ParticlePhysicsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FourForcesComparison } from '@/components/ParticlePhysics/ForcesInteractions/FourForcesComparison';
import { ForceCarrierExchange } from '@/components/ParticlePhysics/ForcesInteractions/ForceCarrierExchange';
import { CouplingConstantExplorer } from '@/components/ParticlePhysics/ForcesInteractions/CouplingConstantExplorer';
import { ForceRangeVisualizer } from '@/components/ParticlePhysics/ForcesInteractions/ForceRangeVisualizer';

export default function ForcesPage() {
  return (
    <ParticlePhysicsPageLayout slug="forces-and-interactions">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Four Fundamental Forces
        </h2>
        <p className="text-foreground/80 mb-4">
          Every push, pull, and transformation in the universe comes from just four forces. Compare
          their strengths, watch their carriers at work, and see how range depends on mass.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Force Strength Comparison
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a bar to see that force&apos;s carrier, range, and the particles it acts on. The
          axis is logarithmic: each tick is a factor of ten.
        </p>
        <FourForcesComparison />
        <DeepDive title="Force Strength Comparison" accentColor="rose">
          <p>
            Everything in the universe is governed by just four forces: gravity,
            electromagnetism, the weak nuclear force, and the strong nuclear force. They
            span 39 orders of magnitude in strength, from the feeblest (gravity) to the
            mightiest (strong force). The Standard Model unifies three of the four.
          </p>
          <p>
            The strong force is 10³⁹ times stronger than gravity. This enormous hierarchy
            explains why nuclear physics and chemistry operate on completely different scales.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Force Carrier Exchange
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the photon, gluon, and W boson and watch the carrier bounce between the
          two particles.
        </p>
        <ForceCarrierExchange />
        <DeepDive title="Force Carrier Exchange" accentColor="rose">
          <p>
            Forces are mediated by the exchange of virtual bosons. The photon carries
            electromagnetism, gluons carry the strong force, and W/Z bosons carry the
            weak force. Watch the carriers bounce between particles.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Running Coupling Constants
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the energy and watch the three couplings move. Notice the strong force
          weakening and the three curves drawing together at high energy.
        </p>
        <CouplingConstantExplorer />
        <DeepDive title="Running Coupling Constants" accentColor="rose">
          <p>
            The strength of each force changes with energy! The strong coupling decreases
            at high energy (asymptotic freedom), while the electromagnetic coupling increases.
            At extremely high energies (~10¹⁵ GeV), all three may unify into a single force.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Force Range & Potentials
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the boson mass and watch the potential shrink. Notice that a heavier carrier gives
          a shorter-range force.
        </p>
        <ForceRangeVisualizer />
        <DeepDive title="Force Range & Potentials" accentColor="rose">
          <p>
            The range of a force depends on the mass of its carrier. Massless carriers (photon)
            give infinite-range forces. Massive carriers (W, Z) give short-range forces that fall
            off exponentially. The strong force is special: it gets <em>stronger</em> with distance.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Four forces</strong> — strong, electromagnetic, weak, gravity (SM includes first three)</li>
          <li><strong>Force carriers</strong> — gluons, photons, W/Z bosons (graviton hypothetical)</li>
          <li><strong>Running couplings</strong> — force strengths depend on energy scale</li>
          <li><strong>Possible unification</strong> — the three SM forces may converge at ~10¹⁵ GeV</li>
        </ul>
      </section>
    </ParticlePhysicsPageLayout>
  );
}
