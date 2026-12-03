'use client';

import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { EinsteinsElevator } from '@/components/Relativity/EquivalencePrinciple/EinsteinsElevator';
import { GravitationalRedshift } from '@/components/Relativity/EquivalencePrinciple/GravitationalRedshift';
import { FallingLightBeam } from '@/components/Relativity/EquivalencePrinciple/FallingLightBeam';
import { PoundRebkaExperiment } from '@/components/Relativity/EquivalencePrinciple/PoundRebkaExperiment';

export default function EquivalencePrinciplePage() {
  return (
    <RelativityPageLayout slug="equivalence-principle">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Einstein&apos;s Happiest Thought
        </h2>
        <p className="text-foreground/80">
          In a closed elevator you can&apos;t tell whether you are standing on Earth or
          accelerating through empty space. Einstein built general relativity on that fact.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Einstein&apos;s Elevator
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose Drop Ball or Shine Light and press Play. The elevator resting in gravity and
          the one accelerating through space give the same result every time.
        </p>
        <EinsteinsElevator />
        <DeepDive title="Einstein's Happiest Thought" accentColor="amber">
          <p>
            In 1907, Einstein realized that a person in free fall feels no gravity.
            Conversely, an accelerating rocket in empty space feels exactly like
            gravity. This <strong>equivalence principle</strong> — that gravitational
            and inertial mass are identical — became the foundation of general
            relativity. It implies that gravity isn&apos;t a force at all, but a
            manifestation of curved spacetime.
          </p>
        </DeepDive>
        <DeepDive title="Einstein's Elevator" accentColor="amber">
          <p>
            No experiment performed inside a closed elevator can distinguish between
            uniform gravitational acceleration and rocket acceleration. Drop a ball,
            throw a projectile, shine a light beam — the results are identical.
          </p>
          <p>
            <strong>Try it:</strong> Toggle between the gravity and acceleration
            scenarios. Drop objects and watch their trajectories — they&apos;re
            indistinguishable from inside the elevator.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gravitational Redshift
        </h2>
        <p className="text-foreground/80 mb-4">
          Raise the gravity strength and watch photons climbing upward stretch toward longer,
          redder wavelengths.
        </p>
        <GravitationalRedshift />
        <DeepDive title="Gravitational Redshift" accentColor="amber">
          <p>
            A photon climbing out of a gravitational field loses energy — its
            frequency decreases and its wavelength increases (shifts toward red).
            This is a direct consequence of the equivalence principle: in an
            accelerating frame, photons traveling &quot;upward&quot; are redshifted.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Falling Light Beam
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between Inertial Frame and Elevator Frame and press Play. A beam that runs
          straight for an outside observer curves downward inside the accelerating elevator, so
          gravity must bend light too.
        </p>
        <FallingLightBeam />
        <DeepDive title="The Falling Light Beam" accentColor="amber">
          <p>
            If gravity and acceleration are equivalent, then light must bend in a
            gravitational field. A horizontal light beam in an accelerating elevator
            curves downward — and by the equivalence principle, the same must happen
            near a massive object. This was confirmed by Eddington&apos;s 1919 solar
            eclipse observations.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Pound-Rebka Experiment
        </h2>
        <p className="text-foreground/80 mb-4">
          Watch gamma rays climb the 22.5-meter tower, then press Show Results to compare the
          measured frequency shift with Einstein&apos;s prediction.
        </p>
        <PoundRebkaExperiment />
        <DeepDive title="The Pound-Rebka Experiment" accentColor="amber">
          <p>
            In 1959, Pound and Rebka measured gravitational redshift directly by
            sending gamma rays up a 22.5-meter tower at Harvard. The tiny frequency
            shift of 2.46 &times; 10⁻¹⁵ matched Einstein&apos;s prediction precisely.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Equivalence principle</strong> — Gravity and acceleration are
            locally indistinguishable
          </li>
          <li>
            <strong>Gravitational redshift</strong> — Photons lose energy
            climbing out of a gravitational well
          </li>
          <li>
            <strong>Light bends in gravity</strong> — A direct prediction confirmed
            by the 1919 eclipse
          </li>
          <li>
            <strong>Gravity as geometry</strong> — The equivalence principle leads
            inevitably to curved spacetime
          </li>
        </ul>
      </section>
    </RelativityPageLayout>
  );
}
