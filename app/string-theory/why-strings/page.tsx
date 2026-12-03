'use client';

import dynamic from 'next/dynamic';
import { StringTheoryPageLayout } from '@/components/StringTheory/StringTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const PlanckZoomJourney = dynamic(() => import('@/components/StringTheory/WhyStrings/PlanckZoomJourney').then(m => m.PlanckZoomJourney), { ssr: false });
import { VertexComparison } from '@/components/StringTheory/WhyStrings/VertexComparison';
import { QuantumFoamProbe } from '@/components/StringTheory/WhyStrings/QuantumFoamProbe';
import { OneStringManyParticles } from '@/components/StringTheory/WhyStrings/OneStringManyParticles';

export default function WhyStringsPage() {
  return (
    <StringTheoryPageLayout slug="why-strings">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Two Great Theories, One Deep Problem
        </h2>
        <p className="text-foreground/80">
          General relativity and quantum theory each work brilliantly, and they
          break down together at the Planck scale. String theory&apos;s fix: the
          smallest things in nature are tiny strings, not points.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          A Journey to the Planck Scale
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the zoom slider, or press Auto-Zoom, to fall from an atom to
          10⁻³⁵ meters. Notice how long you cross the empty desert before the
          string appears.
        </p>
        <PlanckZoomJourney />
        <DeepDive title="A Journey to the Planck Scale" accentColor="indigo">
          <p>
            Twentieth-century physics rests on two pillars. <strong>General
            relativity</strong> describes gravity as the smooth curvature of
            spacetime, and it rules the cosmos of planets, stars, and black holes.
            <strong> Quantum field theory</strong> describes the other three forces
            as jittery exchanges of particles, and it rules the microscopic world
            with absurd precision. Each is spectacularly successful — and they
            flatly contradict each other. Push them together at the{' '}
            <strong>Planck scale</strong>, around 10⁻³⁵ meters, and calculations of
            quantum gravity return infinities that cannot be tamed. String theory
            begins with a single audacious edit: the fundamental objects of nature
            are not points, but tiny extended <strong>strings</strong>.
          </p>

          <p>
            How far down is the Planck length? Start at an atom, 10⁻¹⁰ meters
            across. Zoom in ten-thousand-fold to reach the <strong>nucleus</strong>,
            then further to the <strong>quarks</strong> inside a proton at
            10⁻¹⁶ meters — the smallest structures ever probed by experiment.
            Between there and the Planck length stretches a{' '}
            <strong>desert of nineteen orders of magnitude</strong> where nothing
            is known. The gap between a quark and a string is as large as the gap
            between you and a quark.
          </p>
          <p>
            <strong>Try it:</strong> Drag the zoom slider through 25 orders of
            magnitude, or press Auto-Zoom to fall all the way down. Notice how
            long you spend crossing the empty desert before the vibrating string
            finally appears at 10⁻³⁵ meters.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Trouble with Points
        </h2>
        <p className="text-foreground/80 mb-4">
          Scrub the time slice upward through both diagrams. On the left
          everything funnels into one red vertex; on the right the cross-section
          stays a smooth loop.
        </p>
        <VertexComparison />
        <DeepDive title="The Trouble with Points" accentColor="indigo">
          <p>
            In quantum field theory, particles interact at a single spacetime
            point — a <strong>vertex</strong>. That zero-size meeting point is
            exactly where calculations diverge: forces grow without bound as the
            distance shrinks to nothing. Strings dissolve the problem. When two
            closed strings join, the process looks like a{' '}
            <strong>pair of pants</strong>: two tubes merging smoothly into one.
            There is no sharp corner anywhere on the surface — in fact different
            observers disagree about <em>when and where</em> the joining happened,
            so no single point can carry an infinity.
          </p>
          <p>
            <strong>Try it:</strong> Scrub the time slice upward through both
            diagrams. On the left, everything funnels into one singular red
            vertex. On the right, the cross-section is always a smooth loop —
            the interaction is smeared over a whole region of spacetime.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Quantum Foam and the Limits of Measurement
        </h2>
        <p className="text-foreground/80 mb-4">
          Shorten the probe wavelength past the Planck length with the point
          probe, then switch to the string probe. The point collapses into a
          black hole; the string never does.
        </p>
        <QuantumFoamProbe />
        <DeepDive title="Quantum Foam and the Limits of Measurement" accentColor="indigo">
          <p>
            Why does the Planck scale break physics? To resolve a small distance
            you need a probe with a short wavelength — and by quantum mechanics, a
            short wavelength means <strong>high energy</strong>. Near 10⁻³⁵ meters
            the required energy is so enormous that it curves spacetime violently,
            churning it into <strong>quantum foam</strong>. Push a point probe
            below the Planck length and its energy collapses into a{' '}
            <strong>black hole</strong> larger than the distance you were trying to
            measure. A string cannot be squeezed below its own length, so it never
            triggers the catastrophe — the string length acts as a built-in{' '}
            <strong>minimum distance</strong> for nature.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          One String, Many Particles
        </h2>
        <p className="text-foreground/80 mb-4">
          Click through the particle buttons and watch one string change its
          vibration pattern, and its identity, each time.
        </p>
        <OneStringManyParticles />
        <DeepDive title="One String, Many Particles" accentColor="indigo">
          <p>
            The Standard Model catalogs dozens of &quot;fundamental&quot;
            particles — quarks, leptons, gauge bosons, the Higgs — each inserted
            into the theory by hand. String theory proposes a radical unification:
            there is only <strong>one kind of string</strong>, and every particle
            is a different <strong>vibration pattern</strong> of it. Just as one
            guitar string produces many notes, one fundamental string produces the
            whole particle zoo — including, unavoidably, the graviton.
          </p>
          <p>
            <strong>Try it:</strong> Click through the particle buttons and watch
            the same string morph between vibration patterns — opening, closing,
            and changing its note as its identity changes. The next lesson makes
            this idea precise.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>General relativity and quantum field theory clash at the Planck scale, about 10⁻³⁵ m.</li>
          <li>Point interactions concentrate infinities; string interactions are smooth.</li>
          <li>A string can&apos;t be squeezed below its own length, so nature gets a minimum distance.</li>
          <li>Every particle may be a different vibration of one kind of string.</li>
        </ul>
      </section>
    </StringTheoryPageLayout>
  );
}
