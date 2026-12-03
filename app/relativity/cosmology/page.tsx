'use client';

import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FriedmannExplorer } from '@/components/Relativity/Cosmology/FriedmannExplorer';
import { CosmicRedshift } from '@/components/Relativity/Cosmology/CosmicRedshift';
import { UniverseGeometry } from '@/components/Relativity/Cosmology/UniverseGeometry';
import { ObservableUniverse } from '@/components/Relativity/Cosmology/ObservableUniverse';

export default function CosmologyPage() {
  return (
    <RelativityPageLayout slug="cosmology">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Universe Itself
        </h2>
        <p className="text-foreground/80">
          General relativity also describes the universe as a whole. It predicts a universe that
          expands, and ours turns out to be speeding up.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Friedmann Equation Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click Our Universe, then add Einstein-de Sitter and Big Crunch to overlay their
          expansion histories. Notice which keep growing, which slow down, and which collapse.
        </p>
        <FriedmannExplorer />
        <DeepDive title="The Universe Itself" accentColor="amber">
          <p>
            General relativity doesn&apos;t just describe black holes and
            orbits — it governs the evolution of the <strong>entire
            universe</strong>. The Friedmann equations, derived directly from
            Einstein&apos;s field equations, predict an expanding (or contracting)
            universe. The discovery that our universe is not only expanding but
            <strong> accelerating</strong> is one of the great mysteries of modern
            physics.
          </p>
        </DeepDive>
        <DeepDive title="Friedmann Equation Explorer" accentColor="amber">
          <p>
            The scale factor a(t) describes how the universe expands over time.
            Its behavior depends on the universe&apos;s composition: matter,
            radiation, dark energy, and spatial curvature. Adjust the density
            parameters to see expanding, decelerating, accelerating, and even
            collapsing universes.
          </p>
          <p>
            <strong>Try it:</strong> Our universe has Ω<sub>m</sub> &asymp; 0.3,
            Ω<sub>Λ</sub> &asymp; 0.7. Set these values to see the expansion
            history. Then try Ω<sub>m</sub> = 1 (Einstein-de Sitter) or Ω<sub>m</sub> &gt; 1
            (Big Crunch) to see the dramatic alternatives.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cosmic Redshift
        </h2>
        <p className="text-foreground/80 mb-4">
          Change the expansion rate and watch photon wavelengths stretch as space grows. A
          higher redshift z means more expansion since the light set out.
        </p>
        <CosmicRedshift />
        <DeepDive title="Cosmic Redshift" accentColor="amber">
          <p>
            As the universe expands, the wavelength of light stretches with it.
            A photon emitted by a distant galaxy arrives at Earth with a longer
            wavelength — shifted toward the red end of the spectrum. The redshift z
            tells us how much the universe has expanded since the light was emitted:
            1 + z = a(now)/a(then).
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Shape of Space
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between flat, spherical, and hyperbolic space and watch what happens to
          parallel lines and the angles of a triangle.
        </p>
        <UniverseGeometry />
        <DeepDive title="The Shape of Space" accentColor="amber">
          <p>
            General relativity allows three possible spatial geometries for the
            universe: <strong>flat</strong> (k = 0, parallel lines stay parallel),
            <strong> spherical</strong> (k = +1, parallel lines converge), and
            <strong> hyperbolic</strong> (k = -1, parallel lines diverge).
            Observations indicate our universe is very nearly flat.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Observable Universe & Horizons
        </h2>
        <p className="text-foreground/80 mb-4">
          Trace the particle horizon, the edge of what we can see, and the event horizon, the
          edge of what we can ever reach.
        </p>
        <ObservableUniverse />
        <DeepDive title="Observable Universe & Horizons" accentColor="amber">
          <p>
            The observable universe has a finite size — about 46 billion light-years
            in radius — even though the universe may be infinite. The <strong>particle
            horizon</strong> is the farthest distance from which light has had time
            to reach us. The <strong>event horizon</strong> is the distance beyond
            which light emitted <em>now</em> will never reach us.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Friedmann equations</strong> — Govern the expansion of the
            universe; derived from Einstein&apos;s field equations
          </li>
          <li>
            <strong>Cosmic redshift</strong> — Light stretches as the universe
            expands; z encodes expansion history
          </li>
          <li>
            <strong>Spatial geometry</strong> — The universe can be flat, spherical,
            or hyperbolic; observations favor flat
          </li>
          <li>
            <strong>Horizons</strong> — The observable universe is finite even if
            the universe itself is infinite
          </li>
        </ul>
      </section>
    </RelativityPageLayout>
  );
}
