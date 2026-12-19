import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { PulseDemo } from '@/components/WavesAndOptics/Travelling/PulseDemo';
import { WaveSpeedDemo } from '@/components/WavesAndOptics/Travelling/WaveSpeedDemo';
import { JunctionDemo } from '@/components/WavesAndOptics/Travelling/JunctionDemo';

export const metadata: Metadata = {
  title: 'Travelling Waves | Waves and Optics | MathAtlas',
  description:
    'The wave equation, solved on a string you can shake. Pulses split in two, flip at a fixed end and not at a free one, travel at √(T/μ), and partly bounce back where a light string meets a heavy one.',
};

const LINK = 'text-module hover:underline';

export default function TravellingWavesPage() {
  return (
    <WavesAndOpticsPageLayout slug="travelling-waves">
      <PageHeader title="Travelling Waves" theme="fuchsia">
        <p>
          A wave is a shape that moves while the stuff it is made of stays put. Each bit of a rope only goes up and down, yet the bump travels the length of it. Its speed is set by
          the rope, not by your hand. This lesson solves the wave equation on a string, numerically on a grid, and checks the grid against the exact solutions Jean le Rond
          d’Alembert found in 1747.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Pulses and Their Echoes"
          theme="fuchsia"
          description={<p>Send a pulse towards the right-hand end, release a bump from rest, or shake the left end yourself. Then change what the right-hand end is tied to.</p>}
        />
        <ClientOnly minHeight={560}>
          <PulseDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="d’Alembert’s solution (1747)"
          accent="fuchsia"
          statement={
            <>
              Every solution of the wave equation u<sub>tt</sub> = c²u<sub>xx</sub> on an endless string is a sum of two shapes travelling in opposite directions without change, u = f(x − ct) +
              g(x + ct). Released from rest in the shape φ, it is u = ½[φ(x − ct) + φ(x + ct)].
            </>
          }
        >
          <p>
            Change variables to ξ = x − ct and η = x + ct. The chain rule turns u<sub>tt</sub> − c²u<sub>xx</sub> into −4c² u<sub>ξη</sub>, so the equation says u<sub>ξη</sub> = 0: the η-derivative of u<sub>ξ</sub> is zero, so u<sub>ξ</sub>{' '}
            depends on ξ alone, and integrating, u = f(ξ) + g(η). Starting from rest means u<sub>t</sub> = −cf′ + cg′ = 0 at t = 0, so f = g up to a constant, and u(x, 0) = φ gives f = g =
            φ/2.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The ends are handled by imagining the string carrying on, with an image pulse coming the other way. At a fixed end the image is upside down, so the two cancel at the
          wall and the reflection is inverted. At a free end, a ring sliding on a smooth rod, the image is upright, so the slope there is zero and the reflection keeps its sign.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="What Sets the Speed"
          theme="fuchsia"
          description={<p>Set the tension and the mass per length of a metre of string, and time a pulse between the two marks. Or shake the end steadily and measure the wavelength.</p>}
        />
        <ClientOnly minHeight={560}>
          <WaveSpeedDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Take a short piece of string of length Δx and mass μΔx. Where the string curves, the tension pulls on its two ends in slightly different directions, and the net sideways
          force is T times the change in slope, T u<sub>xx</sub> Δx. Newton’s second law gives μΔx u<sub>tt</sub> = T u<sub>xx</sub> Δx, which is the wave equation with c = √(T/μ). A tighter string pulls back
          harder and a lighter one responds faster, so both speed the wave up. Shaken steadily at frequency f, each shake lays down one wavelength λ, and the wave advances by
          its speed each second: v = fλ.
        </p>
        <DeepDive title="Solving the wave equation on a grid, and the Courant condition" accentColor="fuchsia">
          <p>
            Every demo in this lesson replaces the string by points Δx apart and time by steps Δt. The second derivatives become differences, and the leapfrog scheme gives the
            next position of each point from its last two positions and those of its neighbours:
          </p>
          <Formula>u<sub>i</sub><sup>n+1</sup> = 2u<sub>i</sub><sup>n</sup> − u<sub>i</sub><sup>n−1</sup> + (cΔt/Δx)² (u<sub>i+1</sub><sup>n</sup> − 2u<sub>i</sub><sup>n</sup> + u<sub>i−1</sub><sup>n</sup>).</Formula>
          <p>
            In 1928 Richard Courant, Kurt Friedrichs and Hans Lewy showed that such a scheme can only work if cΔt ≤ Δx: in one step, the wave must not travel further than the
            grid can see. Break the condition and errors double every few steps until the numbers explode. The solver enforces it by choosing Δt from Δx and the fastest wave
            speed. At exactly cΔt = Δx this scheme happens to be exact for waves on the grid, which is why the simulated pulse and the exact one match so well.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Where Two Strings Meet"
          theme="fuchsia"
          description={<p>A light string is tied to a heavier one (or the other way round). Change the ratio of their masses per length and watch what happens at the knot.</p>}
        />
        <ClientOnly minHeight={560}>
          <JunctionDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          At the knot the string cannot break and cannot have a kink, so the displacement and the slope must match on both sides. Those two conditions fix the reflected and
          transmitted heights in terms of the impedance Z = √(Tμ), which measures how hard the string is to shake. The same arithmetic, with other impedances, decides how much
          light glass reflects in{' '}
          <Link href="/waves-and-optics/reflection-and-refraction" className={LINK}>
            Reflection and Refraction
          </Link>
          , and why an ultrasound scan needs gel between the probe and the skin.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>The wave equation u<sub>tt</sub> = c²u<sub>xx</sub> says any shape can travel either way unchanged; a string has c = √(T/μ).</li>
          <li>A fixed end reflects a pulse upside down, a free end the right way up; both follow from an imaginary image pulse.</li>
          <li>A steady wave obeys v = fλ: the source sets the frequency, the medium sets the speed, and together they fix the wavelength.</li>
          <li>Where the impedance changes, a wave is partly reflected, with heights (Z<sub>1</sub> − Z<sub>2</sub>)/(Z<sub>1</sub> + Z<sub>2</sub>) and 2Z<sub>1</sub>/(Z<sub>1</sub> + Z<sub>2</sub>).</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/superposition-and-standing-waves" className={LINK}>
            Superposition and Standing Waves
          </Link>{' '}
          for waves that meet, <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for numerical schemes and their stability, and{' '}
          <ModuleLink href="/fourier">Fourier</ModuleLink> for d’Alembert, Euler and Bernoulli’s argument over the vibrating string.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
