'use client';

import { ParticlePhysicsPageLayout } from '@/components/ParticlePhysics/ParticlePhysicsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ParticleGallery3D } from '@/components/ParticlePhysics/ParticleZoo/ParticleGallery3D';
import { ParticlePropertyCard } from '@/components/ParticlePhysics/ParticleZoo/ParticlePropertyCard';
import { MassScaleComparison } from '@/components/ParticlePhysics/ParticleZoo/MassScaleComparison';
import { DecayChainAnimator } from '@/components/ParticlePhysics/ParticleZoo/DecayChainAnimator';

export default function ParticleZooPage() {
  return (
    <ParticlePhysicsPageLayout slug="particle-zoo">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Meet the Fundamental Particles
        </h2>
        <p className="text-foreground/80 mb-4">
          Everything you have ever touched is built from just <strong>17 fundamental particles</strong>.
          Meet the whole cast, see how wildly their masses differ, and watch the heavy ones decay.
        </p>
      </section>

      {/* Demo 1: 3D Particle Gallery */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Standard Model Gallery
        </h2>
        <p className="text-foreground/80 mb-4">
          Orbit the gallery and click any particle to inspect it. Quarks glow rose, leptons blue,
          gauge bosons amber, and the Higgs emerald.
        </p>
        <ParticleGallery3D />
        <DeepDive title="The Standard Model Gallery" accentColor="rose">
          <p>
            The Standard Model contains exactly <strong>17 fundamental particles</strong>: 6 quarks,
            6 leptons, 4 gauge bosons, and the Higgs boson. These are the building blocks of
            everything in the universe. Every atom, every star, every living thing is made from
            combinations of these particles interacting through the fundamental forces.
          </p>
          <p>
            Click any particle to learn about its properties. Quarks (rose) carry color charge
            and feel the strong force. Leptons (blue) do not. Gauge bosons (amber) carry the forces.
            The Higgs (emerald) gives mass to other particles.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Property Card */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Particle Properties
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a particle, or step through with Prev and Next, to read its ID card: mass, charge,
          spin, and flavor quantum numbers.
        </p>
        <ParticlePropertyCard />
        <DeepDive title="Particle Properties" accentColor="rose">
          <p>
            Each particle has a unique set of quantum numbers: mass, electric charge, spin,
            and various flavor quantum numbers. Select a particle to see its complete ID card.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Mass Scale */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Mass Hierarchy
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag to pan and scroll to zoom along the mass scale. Notice how far the top quark sits
          from the electron, and the neutrinos from both.
        </p>
        <MassScaleComparison />
        <DeepDive title="The Mass Hierarchy" accentColor="rose">
          <p>
            Particle masses span an astonishing range. The top quark is 340,000 times heavier
            than the electron, and neutrinos are lighter still. This enormous hierarchy is one
            of the great unsolved puzzles of particle physics.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Decay Chains */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Decay Chains
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a decay and watch heavy parents cascade down to stable daughters. Use Restart and
          the speed slider to replay it.
        </p>
        <DecayChainAnimator />
        <DeepDive title="Decay Chains" accentColor="rose">
          <p>
            Heavy particles are unstable — they decay into lighter ones. The top quark decays
            in about 10⁻²⁵ seconds, while the proton (if it decays at all) has a lifetime
            greater than 10³⁴ years. Watch how decay chains cascade from heavy parents to
            stable daughters.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>17 fundamental particles</strong> — 6 quarks, 6 leptons, 4 gauge bosons, 1 Higgs</li>
          <li><strong>Three generations</strong> — particles come in three families of increasing mass</li>
          <li><strong>Mass hierarchy</strong> — masses span more than 12 orders of magnitude</li>
          <li><strong>Most particles are unstable</strong> — only electrons, protons, photons, and neutrinos are stable</li>
        </ul>
      </section>
    </ParticlePhysicsPageLayout>
  );
}
