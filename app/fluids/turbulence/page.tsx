'use client';

import { FluidsPageLayout } from '@/components/Fluids/FluidsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { LaminarToTurbulent } from '@/components/Fluids/Turbulence/LaminarToTurbulent';
import { EnergyCascade } from '@/components/Fluids/Turbulence/EnergyCascade';
import { MillenniumProblem } from '@/components/Fluids/Turbulence/MillenniumProblem';

export default function TurbulencePage() {
  return (
    <FluidsPageLayout slug="turbulence">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Turbulence &mdash; The Last Great Problem of Classical Physics
        </h2>
        <p className="text-foreground/80">
          Candle smoke, a ship&apos;s wake, the jet stream: most fluid in nature is turbulent.
          It is everywhere, and it is still one of the deepest unsolved problems in physics.
        </p>
      </section>

      {/* Demo 1: Laminar to Turbulent */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Laminar-to-Turbulent Transition
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the Reynolds number slider to recreate Reynolds&apos;s 1883 experiment. Watch the
          cyan dye streak go from a smooth line to intermittent wobbles to fully turbulent
          mixing.
        </p>
        <LaminarToTurbulent />
        <DeepDive title="Laminar-to-Turbulent Transition" accentColor="blue">
          <p>
            Turbulence is everywhere: in the smoke rising from a candle, the wake behind a
            ship, the jet stream that shapes our weather, and the blood flowing through our
            arteries. It is the most common state of fluid motion in nature, yet it remains one
            of the deepest unsolved problems in physics and mathematics.
          </p>
          <p>
            The transition from smooth, orderly <strong>laminar flow</strong> to chaotic{' '}
            <strong>turbulent flow</strong> is governed by the <strong>Reynolds number</strong>{' '}
            Re = UL/&nu;, the ratio of inertial forces to viscous forces. When Re is small,
            viscosity dominates and the flow is laminar. When Re is large, inertia dominates
            and the flow becomes turbulent.
          </p>
          <p>
            Osborne Reynolds&apos;s famous 1883 experiment injected a thin streak of dye into
            pipe flow and observed how it behaved as the flow rate increased. At low flow rates
            (Re &lt; 2300), the dye remained a perfectly straight line &mdash; laminar flow with
            a parabolic velocity profile. At higher flow rates, the dye began to wobble and
            eventually broke apart into chaotic mixing.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Energy Cascade */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Energy Cascade &amp; Kolmogorov Theory
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust the energy injection rate and viscosity and watch the energy spectrum.
          Lowering viscosity stretches the inertial range out to smaller scales.
        </p>
        <EnergyCascade />
        <DeepDive title="The Energy Cascade & Kolmogorov Theory" accentColor="blue">
          <blockquote className="border-l-4 border-blue-400 dark:border-blue-500 pl-4 py-2 bg-primary/10 rounded-r-lg">
            <p className="text-foreground italic text-lg leading-relaxed">
              &ldquo;Big whirls have little whirls that feed on their velocity, and little
              whirls have lesser whirls, and so on to viscosity.&rdquo;
            </p>
            <cite className="text-sm text-muted-foreground mt-2 block not-italic">
              &mdash; Lewis Fry Richardson (1922), paraphrasing Jonathan Swift
            </cite>
          </blockquote>
          <p>
            Richardson&apos;s poem captures the central idea of turbulence: energy is{' '}
            <strong>injected</strong> at large scales (by stirring, wind, or pressure
            differences), then <strong>cascades</strong> through a hierarchy of ever-smaller
            eddies, until it finally reaches scales so tiny that molecular viscosity can
            convert the kinetic energy into heat. This is the <strong>energy cascade</strong>.
          </p>
          <p>
            In 1941, Andrei Kolmogorov formalized this picture with his celebrated theory. In
            the <strong>inertial range</strong> &mdash; the vast span of scales between
            energy injection and viscous dissipation &mdash; the energy spectrum follows a
            universal power law: E(k) &prop; &epsilon;&sup2;&#8260;&sup3; k&#8315;&#8309;&#8260;&sup3;,
            where &epsilon; is the energy dissipation rate and k is the wavenumber. The smallest
            scales are set by the <strong>Kolmogorov microscale</strong>{' '}
            &eta; = (&nu;&sup3;/&epsilon;)&frac14;.
          </p>
          <p>
            Lowering viscosity extends the inertial range to smaller
            scales, increasing the Reynolds number of the flow.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Millennium Problem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Navier-Stokes Millennium Prize Problem
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the explanation and compare the two cases side by side: in 2D the flow
          stays smooth forever, while in 3D vortex stretching might drive a blow-up.
        </p>
        <MillenniumProblem />
        <p className="text-foreground/80 mt-4 mb-4">
          The mathematics of this question, with a dated record of the 2026 claims, has a module of its own:{' '}
          <ModuleLink href="/navier-stokes">The Navier–Stokes Problem</ModuleLink>.
        </p>
        <DeepDive title="The Navier-Stokes Millennium Prize Problem" accentColor="blue">
          <p>
            The Navier-Stokes equations have been used successfully for over 150 years to
            model fluid flow. Yet we still do not know, in three dimensions, whether smooth
            initial conditions always lead to smooth solutions &mdash; or whether the
            equations can develop a <strong>singularity</strong> (infinite velocity or
            infinite vorticity) in finite time.
          </p>
          <p>
            In 2D the question is settled: Olga Ladyzhenskaya proved in 1959 that smooth
            solutions exist for all time. The key difference is that in 2D there is no{' '}
            <strong>vortex stretching</strong> &mdash; the mechanism by which vortex tubes in 3D
            can intensify without bound. In 3D, vortex stretching is present, and nobody has
            been able to prove that it cannot produce a blow-up.
          </p>
        </DeepDive>
        <DeepDive title="Clay Mathematics Institute — Millennium Prize Problem" accentColor="blue">
          <p>
            In the year 2000, the Clay Mathematics Institute designated seven{' '}
            <strong>Millennium Prize Problems</strong>, each carrying a reward of{' '}
            <strong>$1,000,000</strong> for a correct solution. The{' '}
            <strong>Navier-Stokes existence and smoothness</strong> problem is one of them:
          </p>
          <blockquote className="border-l-4 border-amber-400 pl-4 py-2">
            <p className="text-sm italic">
              &ldquo;Prove or give a counter-example of the following statement: In three
              space dimensions and time, given an initial velocity field, there exists a
              vector velocity and a scalar pressure field, which are both smooth and globally
              defined, that solve the Navier-Stokes equations.&rdquo;
            </p>
          </blockquote>
          <p>
            Perelman&apos;s proof of the Poincar&eacute; Conjecture is the only Millennium
            Problem for which the Clay Institute has awarded the prize. The Riemann Hypothesis
            was proved by a machine-checked proof in November 2026. For Navier-Stokes, OpenAI
            claimed in September 2026 a Lean-checked proof of blowup in finite time with an outside
            force, and Alp&ouml;ge and Buckmaster claimed blowup without one in November. As of
            December 2026 neither has been refereed, and the problem is not settled.
          </p>
        </DeepDive>
      </section>
    </FluidsPageLayout>
  );
}
