import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { PhaseCircleDemo } from '@/components/WavesAndOptics/Oscillations/PhaseCircleDemo';
import { PendulumPortraitDemo } from '@/components/WavesAndOptics/Oscillations/PendulumPortraitDemo';
import { AnyWellDemo } from '@/components/WavesAndOptics/Oscillations/AnyWellDemo';

export const metadata: Metadata = {
  title: 'Oscillations | Waves and Optics | MathAtlas',
  description:
    'Hooke’s law gives simple harmonic motion, a point going round a circle in phase space. Swing a pendulum through any angle and time it against the exact period, then find the spring hiding at the bottom of any well.',
};

const LINK = 'text-module hover:underline';

export default function OscillationsPage() {
  return (
    <WavesAndOpticsPageLayout slug="oscillations">
      <PageHeader title="Oscillations" theme="fuchsia">
        <p>
          Every wave is made of oscillations: each bit of string, air or water moves back and forth about where it rests, a little out of step with its neighbours. So waves start
          here, with one thing that oscillates. Pull a mass on a spring aside and the spring pulls back with a force proportional to how far you pulled, F = −kx. Robert Hooke
          published that rule in 1678 as <em>ut tensio, sic vis</em>: as the extension, so the force. Everything in this lesson follows from it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Motion on a Circle"
          theme="fuchsia"
          description={
            <p>
              Drag the fuchsia mass sideways and let go. Beside it, its state, position across and velocity up, is a single point. Watch the point go round, and its shadow on
              the axis slide back and forth exactly as the mass does.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <PhaseCircleDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Simple harmonic motion"
          accent="fuchsia"
          statement={
            <>
              A mass m on a spring of stiffness k obeys m x″ = −k x. Every solution is x(t) = A cos(ωt + φ) with ω = √(k/m), so the period 2π√(m/k) does not depend on the
              amplitude A.
            </>
          }
        >
          <p>
            Put y = x′/ω. Then x′ = ωy and y′ = x″/ω = −ωx: the point (x, y) moves at right angles to the line from the origin, at speed ω times its distance from it. So its
            distance from the origin never changes, and it goes round a circle at angular speed ω. Its x coordinate is A cos(ωt + φ), where the radius A and starting angle φ are
            set by where you let go.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The independence of amplitude is what makes oscillators good clocks: a balance spring in a watch keeps the same beat whether it swings wide just after winding or
          narrowly hours later. Waves carry the same phase angle ωt + φ. Two waves that add up or cancel are, at each point, two of these circles
          turning in or out of step.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Pendulum at Any Angle"
          theme="fuchsia"
          description={
            <p>
              Choose a release angle. The simulation times each swing and plots it against the exact period. The phase portrait beside it shows every possible motion at once.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <PendulumPortraitDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A pendulum is pulled back by the part of gravity along its arc, proportional to sin θ rather than θ. For small swings sin θ ≈ θ and the pendulum is a spring with
          period 2π√(L/g), a result published in 1673 by Christiaan Huygens, who had built the first pendulum clock in 1656. Large swings are slower. The closed loops of the phase portrait are swings; the
          red curve through ±180° separates them from the motions that go right over the top.
        </p>
        <DeepDive title="The exact period and the arithmetic–geometric mean" accentColor="fuchsia">
          <p>
            Conservation of energy gives the angular speed at every angle, and the period is the time to cover the swing at that speed: an integral that cannot be written with
            elementary functions. It is a complete elliptic integral, and Gauss found in 1799 that it equals π/2 divided by the arithmetic–geometric mean of two numbers. Here:
          </p>
          <Formula>T = 2π√(L/g) / AGM(1, cos(θ<sub>0</sub>/2)).</Formula>
          <p>
            The AGM of a and b is found by replacing them with their average (a + b)/2 and their geometric mean √(ab) again and again; the two meet very fast, doubling the
            correct digits each round. At θ<sub>0</sub> = 90° the period is 1.18034 times the small-swing value, and expanding for small angles gives T ≈ 2π√(L/g)(1 + θ<sub>0</sub>²/16), which is
            the correction a clockmaker needs.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Spring at the Bottom of Every Well"
          theme="fuchsia"
          description={<p>Choose a shape of well and a release point. The ball rolls under the force −V′(x); the dashed parabola is the spring that fits the bottom of the well.</p>}
        />
        <ClientOnly minHeight={560}>
          <AnyWellDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Expand any smooth potential about its minimum: V(x) ≈ V(0) + ½V″(0)x², because the slope there is zero. The force is then −V″(0)x, which is Hooke’s law with stiffness
          V″(0). This is why simple harmonic motion is everywhere: atoms in a crystal, a boat rocking, the air in a bottle you blow across, the charge in a radio’s tuning circuit.
          Small disturbances from any stable rest oscillate, and those oscillations, passed from one place to the next, are waves.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Hooke’s law F = −kx gives x = A cos(ωt + φ) with ω = √(k/m): a point going round a circle in phase space, seen edge on.</li>
          <li>The period of simple harmonic motion does not depend on its amplitude. A pendulum’s does, slowly: 18% longer at 90°, and without limit near 180°.</li>
          <li>Near the bottom of any smooth well the restoring force is proportional to the displacement, so small oscillations everywhere are simple harmonic.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/damping-and-resonance" className={LINK}>
            Damping and Resonance
          </Link>{' '}
          for oscillators that lose energy and are pushed, <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for the forces and energy behind them, and{' '}
          <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for second-order equations and phase portraits in general.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
