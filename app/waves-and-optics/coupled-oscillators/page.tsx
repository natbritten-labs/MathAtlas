import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { WavesAndOpticsPageLayout } from '@/components/WavesAndOptics/WavesAndOpticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TwoPendulumsDemo } from '@/components/WavesAndOptics/Coupled/TwoPendulumsDemo';
import { NormalModesDemo } from '@/components/WavesAndOptics/Coupled/NormalModesDemo';
import { ChainToWaveDemo } from '@/components/WavesAndOptics/Coupled/ChainToWaveDemo';

export const metadata: Metadata = {
  title: 'Coupled Oscillators | Waves and Optics | MathAtlas',
  description:
    'Two pendulums joined by a spring trade their energy back and forth. Their normal modes are eigenvectors, and so are those of a line of masses. Lengthen the line and a wave appears, with a speed set by the springs.',
};

const LINK = 'text-module hover:underline';

export default function CoupledOscillatorsPage() {
  return (
    <WavesAndOpticsPageLayout slug="coupled-oscillators">
      <PageHeader title="Coupled Oscillators" theme="fuchsia">
        <p>
          Join two oscillators and each pushes on the other. Their motion looks complicated, but it is a sum of a few simple motions, the normal modes, in which everything
          swings at one frequency. Join many oscillators in a line and the modes become standing waves, and a disturbance at one end becomes a wave travelling to the other.
          This lesson is the bridge from oscillations to waves.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Two Pendulums Trading Energy"
          theme="fuchsia"
          description={<p>Start one pendulum swinging and watch the graph: its energy drains into the other and comes back. Then start both together, or both opposite.</p>}
        />
        <ClientOnly minHeight={620}>
          <TwoPendulumsDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The sum x<sub>1</sub> + x<sub>2</sub> does not stretch the spring, so it swings at the pendulums’ own frequency ω<sub>0</sub>. The difference x<sub>1</sub> − x<sub>2</sub> stretches it twice over, and swings faster, at
          √(ω<sub>0</sub>² + 2κ). Starting one pendulum alone is half of each. The two modes drift in and out of step, and when they are half a cycle apart the first pendulum is at rest
          and the second has all the energy. This is the same arithmetic as the beats between two close musical notes in{' '}
          <Link href="/waves-and-optics/sound" className={LINK}>
            Sound
          </Link>
          .
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Normal Modes Are Eigenvectors"
          theme="fuchsia"
          description={<p>Drag the masses into any shape, or press a mode number. The bars show how much of each mode the shape contains; that amount never changes.</p>}
        />
        <ClientOnly minHeight={620}>
          <NormalModesDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Normal modes"
          accent="fuchsia"
          statement={
            <>
              For N equal masses joined by equal springs, x″ = −Kx with K the matrix with 2 on its diagonal and −1 beside it. K is symmetric, so it has N orthogonal eigenvectors
              vₙ with eigenvalues λₙ, and every motion from rest is x(t) = Σ cₙ vₙ cos(√λₙ t), with cₙ = vₙ · x(0). For this K, √λₙ = 2 sin(nπ / 2(N + 1)).
            </>
          }
        >
          <p>
            If x = c(t)v with Kv = λv, the equation becomes c″v = −λcv, so c″ = −λc: simple harmonic motion at frequency √λ, with the shape v unchanged. The spectral theorem says
            a symmetric matrix has an orthonormal basis of eigenvectors, so any starting shape is a combination of them, and since the equation is linear each part moves on its
            own. For the frequencies, try vₖ = sin(nπk/(N + 1)): the identity sin(a − b) + sin(a + b) = 2 sin a cos b shows Kv = (2 − 2cos(nπ/(N + 1)))v = 4 sin²(nπ/2(N + 1)) v.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The mode shapes are samples of sine curves, with one, two, three humps: already the harmonics of a string. The same idea finds the vibrations of a molecule, the
          sway modes of a skyscraper and the notes of a bell, and it is how{' '}
          <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> earns its keep in engineering.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="From a Chain of Masses to a Wave"
          theme="fuchsia"
          description={<p>Send a bump down a chain of 240 masses. Make it wide, then narrow, or send a packet of short waves and change their wavelength.</p>}
        />
        <ClientOnly minHeight={640}>
          <ChainToWaveDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Mass i obeys m u<sub>i</sub>″ = K(u<sub>i+1</sub> − 2u<sub>i</sub> + u<sub>i−1</sub>). When the displacement changes slowly from mass to mass, the bracket is a² times the second derivative of u along the chain, so
          the equation becomes u<sub>tt</sub> = (Ka²/m) u<sub>xx</sub>: the wave equation, with speed a√(K/m). Waves only a few masses long see the graininess, travel more slowly, and a narrow bump
          spreads out. This is dispersion, and it returns in{' '}
          <Link href="/waves-and-optics/light-is-a-wave" className={LINK}>
            Light Is a Wave
          </Link>
          .
        </p>
        <DeepDive title="Phonons, and why solids have a highest frequency" accentColor="fuchsia">
          <p>
            A crystal is a three-dimensional chain of atoms joined by bonds that act like springs, and its sound waves are the modes of that lattice. The dispersion curve flattens
            at k = π/a, the shortest wave the lattice can carry, so there is a highest frequency of vibration. Peter Debye used this cutoff in 1912 to explain why the heat
            capacity of solids falls towards zero at low temperature. In quantum mechanics each mode’s energy comes in lumps, and the lumps are called phonons.
          </p>
          <Formula>ω(k) = 2√(K/m) |sin(ka/2)|,  group velocity dω/dk = a√(K/m) cos(ka/2).</Formula>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Coupled oscillators move as a sum of normal modes, in each of which everything swings at one frequency.</li>
          <li>Two equal pendulums swap their energy completely every π/(ω<sub>2</sub> − ω<sub>1</sub>): beats between the two modes.</li>
          <li>The modes are the eigenvectors of the stiffness matrix, and the frequencies are square roots of its eigenvalues.</li>
          <li>A long chain obeys the wave equation for long waves, with speed a√(K/m); short waves are slower, so pulses spread.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/waves-and-optics/travelling-waves" className={LINK}>
            Travelling Waves
          </Link>{' '}
          for the wave equation on a string, <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for eigenvectors of symmetric matrices, and{' '}
          <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for coupled pendulums with friction and drive.
        </p>
      </SummaryCard>
    </WavesAndOpticsPageLayout>
  );
}
