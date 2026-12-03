'use client';

import { ParticlePhysicsPageLayout } from '@/components/ParticlePhysics/ParticlePhysicsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ParticleColliderSim } from '@/components/ParticlePhysics/ColliderPhysics/ParticleColliderSim';
import { DetectorEventDisplay } from '@/components/ParticlePhysics/ColliderPhysics/DetectorEventDisplay';
import { CrossSectionCalculator } from '@/components/ParticlePhysics/ColliderPhysics/CrossSectionCalculator';
import { InvariantMassHistogram } from '@/components/ParticlePhysics/ColliderPhysics/InvariantMassHistogram';

export default function ColliderPhysicsPage() {
  return (
    <ParticlePhysicsPageLayout slug="collider-physics">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Smashing Particles Together
        </h2>
        <p className="text-foreground/80 mb-4">
          Smash particles together fast enough and the energy turns into brand-new matter. This is
          how the Higgs boson was found.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Collision Simulator
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the energy and press Collide! Notice that higher energy sprays out more tracks and
          heavier particles, and that no two events look alike.
        </p>
        <ParticleColliderSim />
        <DeepDive title="Collision Simulator" accentColor="rose">
          <p>
            Particle colliders are the world&apos;s most powerful microscopes. By smashing particles
            together at nearly the speed of light, we convert kinetic energy into new particles
            (E = mc²). The Large Hadron Collider at CERN collides protons at 13 TeV — recreating
            conditions a trillionth of a second after the Big Bang.
          </p>
          <p>
            Watch two particle beams collide and produce a shower of new particles.
            Higher collision energy produces more and heavier particles. Each event is unique.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Detector Event Display
        </h2>
        <p className="text-foreground/80 mb-4">
          Press New Event and see where each particle stops in the detector layers. Look for the
          missing-energy arrow left by escaping neutrinos.
        </p>
        <DetectorEventDisplay />
        <DeepDive title="Detector Event Display" accentColor="rose">
          <p>
            Modern detectors like ATLAS and CMS wrap concentric layers around the collision
            point. Each layer identifies different particle types: the tracker measures charged
            particle paths, the ECAL catches electrons and photons, the HCAL catches hadrons,
            and the muon chambers catch muons. Neutrinos escape undetected as &quot;missing energy.&quot;
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cross Sections & Resonances
        </h2>
        <p className="text-foreground/80 mb-4">
          Run Auto Sweep, or click and drag on the plot, to scan the energy. Each sharp peak is a
          new particle being created.
        </p>
        <CrossSectionCalculator />
        <DeepDive title="Cross Sections & Resonances" accentColor="rose">
          <p>
            The cross section σ(E) tells us how likely a reaction is at a given energy. Peaks
            in the cross section correspond to resonances — the creation of real particles like
            the J/ψ, Υ, and Z boson. Each peak follows the Breit-Wigner distribution.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Discover the Higgs Boson
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch the events pile up in the histogram, using Speed to hurry them along. See if you can
          spot the Higgs bump near 125 GeV rising out of the background.
        </p>
        <InvariantMassHistogram />
        <DeepDive title="Discover the Higgs Boson" accentColor="rose">
          <p>
            The Higgs boson was discovered in 2012 by looking for a tiny bump in the
            invariant mass distribution of photon pairs (H → γγ). Watch events accumulate
            and see if you can spot the signal emerging from the background.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>E = mc²</strong> — colliders convert kinetic energy into new massive particles</li>
          <li><strong>Layered detectors</strong> — each layer identifies different particle types</li>
          <li><strong>Resonances</strong> — peaks in cross section reveal new particles</li>
          <li><strong>Discovery = statistics</strong> — the Higgs was found as a tiny bump over background</li>
        </ul>
      </section>
    </ParticlePhysicsPageLayout>
  );
}
