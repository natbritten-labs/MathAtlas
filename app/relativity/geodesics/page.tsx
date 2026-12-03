'use client';

import dynamic from 'next/dynamic';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const SchwarzschildOrbitSim = dynamic(() => import('@/components/Relativity/Geodesics/SchwarzschildOrbitSim').then(m => m.SchwarzschildOrbitSim), { ssr: false });
import { GeodesicEquationStepper } from '@/components/Relativity/Geodesics/GeodesicEquationStepper';
import { EffectivePotentialDiagram } from '@/components/Relativity/Geodesics/EffectivePotentialDiagram';
import { GeodesicTypes } from '@/components/Relativity/Geodesics/GeodesicTypes';

export default function GeodesicsPage() {
  return (
    <RelativityPageLayout slug="geodesics">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Free Fall Through Curved Spacetime
        </h2>
        <p className="text-foreground/80">
          Planets don&apos;t orbit because something pulls on them. They follow the straightest
          paths through spacetime curved by mass, and those paths are called geodesics.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Schwarzschild Orbit Simulator
        </h2>
        <p className="text-foreground/80 mb-4">
          Use the presets to try Mercury-like precession, the innermost stable circular orbit
          (ISCO), and a plunge into the black hole. Turn on the Newtonian comparison to see the
          fixed ellipse GR makes rotate.
        </p>
        <SchwarzschildOrbitSim />
        <DeepDive title="Free Fall Through Curved Spacetime" accentColor="amber">
          <p>
            In general relativity, freely falling objects follow <strong>geodesics</strong> —
            the straightest possible paths through curved spacetime. There is no
            gravitational force; only the geometry of spacetime guiding motion.
            Planets orbit stars not because a force pulls them, but because they&apos;re
            following the curves of spacetime carved by mass.
          </p>
        </DeepDive>
        <DeepDive title="Schwarzschild Orbit Simulator" accentColor="amber">
          <p>
            Orbits in general relativity are richer than Newton predicted. Elliptical
            orbits <strong>precess</strong> — the ellipse slowly rotates with each
            revolution. This precession of Mercury&apos;s perihelion was the first
            triumph of general relativity, resolving a 60-year anomaly in 1915.
          </p>
          <p>
            <strong>Try it:</strong> Use the presets to see different orbit types —
            Mercury-like precession (the ellipse rotates), the innermost stable
            circular orbit (ISCO), and dramatic plunge orbits that spiral into the
            black hole. Toggle the Newtonian comparison to see why GR was needed.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Geodesic Equation
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the numerical integration, one step or ten at a time, and watch the
          Christoffel symbols bend the particle&apos;s path.
        </p>
        <GeodesicEquationStepper />
        <DeepDive title="The Geodesic Equation" accentColor="amber">
          <p>
            The geodesic equation d²x<sup>μ</sup>/dτ² + Γ<sup>μ</sup><sub>αβ</sub> (dx<sup>α</sup>/dτ)(dx<sup>β</sup>/dτ) = 0
            tells us exactly how free particles move. The Christoffel symbols Γ
            encode the &quot;gravitational field&quot; — really the connection
            coefficients of the metric. Step through the numerical integration to
            see each term at work.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Effective Potential
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the energy level up and down and change the angular momentum. Unlike
          Newton&apos;s curve, the GR barrier has a finite height: get over it and the particle
          falls in.
        </p>
        <EffectivePotentialDiagram />
        <DeepDive title="Effective Potential" accentColor="amber">
          <p>
            The Schwarzschild effective potential V<sub>eff</sub>(r) = (1 - r<sub>s</sub>/r)(1 + L²/r²)
            has a crucial difference from Newton&apos;s: a <strong>barrier</strong> near
            the black hole that allows particles to plunge inward. In Newton&apos;s
            theory, angular momentum always provides a centrifugal barrier. In GR,
            the barrier has finite height — overcome it, and you fall in.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Types of Geodesics
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle timelike, null, and spacelike geodesics to compare their paths through the
          Schwarzschild geometry.
        </p>
        <GeodesicTypes />
        <DeepDive title="Types of Geodesics" accentColor="amber">
          <p>
            Spacetime has three types of geodesics: <strong>timelike</strong> (massive
            particles, ds² &lt; 0), <strong>null</strong> (light, ds² = 0), and
            <strong> spacelike</strong> (ds² &gt; 0, not physically traversable by
            matter or light). Each type follows different paths through the
            Schwarzschild geometry.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Geodesics</strong> — The straightest paths in curved spacetime;
            objects in free fall follow them naturally
          </li>
          <li>
            <strong>Orbital precession</strong> — GR predicts ellipses that rotate;
            confirmed by Mercury&apos;s orbit
          </li>
          <li>
            <strong>Effective potential</strong> — GR&apos;s potential has a
            finite barrier, enabling plunge orbits absent in Newton
          </li>
          <li>
            <strong>ISCO</strong> — The innermost stable circular orbit marks the
            boundary of stable orbiting
          </li>
        </ul>
      </section>
    </RelativityPageLayout>
  );
}
