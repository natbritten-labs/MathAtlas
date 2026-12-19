import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DampingDemo } from '@/components/WavesAndOptics/Resonance/DampingDemo';
import { ResonanceCurveDemo } from '@/components/WavesAndOptics/Resonance/ResonanceCurveDemo';
import { FlutterDemo } from '@/components/WavesAndOptics/Resonance/FlutterDemo';

export const metadata: Metadata = {
  title: 'Damping and Resonance | Waves and Optics | MathAtlas',
  description:
    'Friction turns a ringing oscillator into a fading one in three different ways. Drive it, build the resonance curve point by point and measure its Q, and see why the Tacoma Narrows Bridge fell to flutter rather than resonance.',
};

const LINK = 'text-module hover:underline';

export default function DampingAndResonancePage() {
  return (
    <WavesAndOpticsPageLayout slug="damping-and-resonance">
      <PageHeader title="Damping and Resonance" theme="fuchsia">
        <p>
          A real oscillator loses energy, to air, to heat, to the sound it makes, and its swing dies away. Push it in time with its own swing and a small force builds a large
          motion. These two effects, damping and resonance, decide how a wine glass rings, how a radio picks out one station, and how sharply a guitar string sings. They
          are also often blamed for the most famous bridge collapse of the twentieth century, though resonance in the textbook sense was not the cause.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Three Ways to Stop"
          theme="fuchsia"
          description={<p>Set the damping rate and release the mass. The fuchsia curve is simulated; the dashed teal curve is the exact solution it should follow.</p>}
        />
        <ClientOnly minHeight={600}>
          <DampingDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Add a friction force proportional to the velocity, −γv per unit mass, and the equation becomes x″ + γx′ + ω<sub>0</sub>²x = 0. Trying x = e<sup>rt</sup> gives
          r² + γr + ω<sub>0</sub>² = 0, whose two roots decide everything. When they are complex (γ &lt; 2ω<sub>0</sub>) the motion is a swing inside a shrinking envelope e<sup>−γt/2</sup>; when
          they are equal it is critically damped; when they are real and different it creeps back without ever crossing.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Building a Resonance Curve"
          theme="fuchsia"
          description={
            <p>
              Choose a drive frequency and watch the motion settle down, then press Measure: a separate simulation runs to steady state and its amplitude is plotted. Sweep to
              fill in the whole curve.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <ResonanceCurveDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Steady-state response"
          accent="fuchsia"
          statement={
            <>
              Driven by a force per unit mass f cos ωt, the damped oscillator settles into x = A cos(ωt − δ), oscillating at the drive frequency, with amplitude and lag
              <span className="block overflow-x-auto py-1 text-center font-serif not-italic">A = f / √((ω<sub>0</sub>² − ω²)² + γ²ω²),  tan δ = γω / (ω<sub>0</sub>² − ω²).</span>
            </>
          }
        >
          <p>
            Write the drive as the real part of f e<sup>iωt</sup> and try x = Re(Z e<sup>iωt</sup>). The equation becomes (ω<sub>0</sub>² − ω² + iγω)Z = f, so Z = f/(ω<sub>0</sub>² − ω² + iγω).
            Its modulus is A and its argument is −δ. Whatever the oscillator started with is a solution of the undriven equation, which dies away as e<sup>−γt/2</sup>.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          At resonance the amplitude is Q = ω<sub>0</sub>/γ times the stretch a steady force would produce, and the peak of the power curve is about γ wide, so Q is also the frequency
          divided by the width. High Q means a tall, narrow peak: a tuning fork has a Q in the thousands, a quartz watch crystal tens of thousands, and the tuned
          circuit of a radio enough to hear one station and not its neighbour.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="What Happened at Tacoma Narrows"
          theme="fuchsia"
          description={
            <p>
              A bridge deck that twists, in two situations. With a periodic push, see how closely the frequency has to match. With a steady wind, raise the speed past the critical
              value.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <FlutterDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The Tacoma Narrows Bridge in Washington State opened on 1 July 1940 and collapsed on 7 November 1940, in a steady wind of roughly 65 km/h, after its deck had been
          filmed twisting through large angles. It is often presented as resonance, the wind pushing in time with the bridge. In 1991 K. Yusuf Billah and Robert Scanlan
          argued in the American Journal of Physics that this is wrong: there was no periodic force at the right frequency. The twisting was aeroelastic flutter, a
          self-excited oscillation in which the deck’s own motion changed the forces the wind exerted on it so that, above a critical speed, the wind supplied energy on
          every cycle, acting as negative damping.
        </p>
        <DeepDive title="Resonance and self-excitation are different instabilities" accentColor="fuchsia">
          <p>
            In forced resonance the force is given in advance and does not care how the structure moves. The response is large only near one frequency, and it stays finite,
            limited by damping. In self-excited oscillation the force depends on the motion itself, here on the twisting velocity. That adds a term to the damping, and if the total
            becomes negative the rest position is unstable: any disturbance grows at the structure’s own frequency until something nonlinear stops it, or the structure breaks.
          </p>
          <p>
            A bowed violin string, a squealing brake, a clarinet reed and a flag flapping are all self-excited in this sense. The van der Pol oscillator, x″ − μ(1 − x²)x′ + x = 0,
            is the textbook model, and the toy model above is a version of it. Later bridges were tested in wind tunnels before being built, and flutter speeds are now part of
            every long-span design.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Damping makes x″ + γx′ + ω<sub>0</sub>²x = 0: underdamped swings in a shrinking envelope e<sup>−γt/2</sup>, critical damping returns fastest, overdamping creeps.</li>
          <li>A driven oscillator settles at the drive frequency, with a peak of height Q times the static response and width about γ, and a lag of 90° at resonance.</li>
          <li>Q = ω<sub>0</sub>/γ measures sharpness: how long the oscillator rings and how narrow its resonance is.</li>
          <li>Tacoma Narrows was torsional flutter, a self-excited oscillation from negative aerodynamic damping, not forced resonance.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/coupled-oscillators" className={LINK}>
            Coupled Oscillators
          </Link>{' '}
          for oscillators that push on each other, <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for driving a pendulum into resonance, and{' '}
          <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for second-order linear equations and their characteristic roots.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
