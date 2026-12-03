'use client';

import { ParticlePhysicsPageLayout } from '@/components/ParticlePhysics/ParticlePhysicsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { MexicanHatPotential } from '@/components/ParticlePhysics/SymmetryBreaking/MexicanHatPotential';
import { HiggsMechanism } from '@/components/ParticlePhysics/SymmetryBreaking/HiggsMechanism';
import { GoldstoneBosonDemo } from '@/components/ParticlePhysics/SymmetryBreaking/GoldstoneBosonDemo';
import { SymmetryBreakingTimeline } from '@/components/ParticlePhysics/SymmetryBreaking/SymmetryBreakingTimeline';

export default function SymmetryBreakingPage() {
  return (
    <ParticlePhysicsPageLayout slug="symmetry-breaking">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          How Particles Get Their Mass
        </h2>
        <p className="text-foreground/80 mb-4">
          A perfectly symmetric potential can still have a lopsided resting place. That small
          fact is how the Higgs field gives particles their mass.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Mexican Hat Potential
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust &mu; and &lambda; to change the shape of the hat, and press Reset Marble to watch
          it roll from the unstable top into the valley of broken symmetry.
        </p>
        <MexicanHatPotential />
        <DeepDive title="The Mexican Hat Potential" accentColor="rose">
          <p>
            The Higgs mechanism is one of the most profound ideas in physics. Through
            spontaneous symmetry breaking, the Higgs field gives mass to the W and Z bosons
            and to all fundamental fermions. The key is the &quot;Mexican hat&quot; potential — a
            potential with a symmetric shape but an asymmetric minimum.
          </p>
          <p>
            The Higgs potential V(φ) = −μ²|φ|² + λ|φ|⁴ looks like a Mexican hat. The
            top is an unstable equilibrium. The marble rolls to the circular valley — the
            vacuum expectation value (VEV). This breaks the symmetry and gives mass to particles.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Higgs Mechanism
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the VEV from zero to its full value and watch the W and Z gain mass. Notice that the
          photon stays massless.
        </p>
        <HiggsMechanism />
        <DeepDive title="The Higgs Mechanism" accentColor="rose">
          <p>
            Before electroweak symmetry breaking, all particles are massless and travel at the
            speed of light. After the Higgs field settles into its VEV (246 GeV), the W and Z
            bosons acquire mass, while the photon remains massless. Slide between the two states.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Goldstone vs Higgs Modes
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust &mu; and &lambda; and compare the two wiggles. The blue Goldstone mode runs around
          the valley for free; the rose Higgs mode climbs the wall and costs energy.
        </p>
        <GoldstoneBosonDemo />
        <DeepDive title="Goldstone vs Higgs Modes" accentColor="rose">
          <p>
            Excitations along the valley floor (angular direction) cost no energy — these are
            the massless Goldstone bosons, which get &quot;eaten&quot; by the W and Z to give them mass.
            Excitations up the valley walls (radial direction) cost energy — this is the massive
            Higgs boson discovered at CERN in 2012.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cosmological Symmetry Breaking
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Play and watch the universe cool as the forces split apart one by one. Pause to read
          about the current epoch.
        </p>
        <SymmetryBreakingTimeline />
        <DeepDive title="Cosmological Symmetry Breaking" accentColor="rose">
          <p>
            Symmetry breaking happened at specific moments in the early universe as it cooled.
            The forces separated one by one, from the GUT scale down to the QCD phase transition.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Mexican hat potential</strong> — symmetric shape, asymmetric minimum → spontaneous symmetry breaking</li>
          <li><strong>VEV = 246 GeV</strong> — the Higgs field has a nonzero value everywhere in the universe</li>
          <li><strong>Goldstone bosons → W/Z mass</strong> — the eaten Goldstone modes become the longitudinal polarizations</li>
          <li><strong>Higgs boson = radial mode</strong> — the 125 GeV particle discovered at CERN in 2012</li>
        </ul>
      </section>
    </ParticlePhysicsPageLayout>
  );
}
