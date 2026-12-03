import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SpringsInARow } from '@/components/QFT/Oscillators/SpringsInARow';
import { QuantaOfAMode } from '@/components/QFT/Oscillators/QuantaOfAMode';
import { FromQuantaToWaves } from '@/components/QFT/Oscillators/FromQuantaToWaves';

export const metadata: Metadata = {
  title: 'From Oscillators to Fields | Quantum Field Theory | MathAtlas',
  description:
    'A quantum field is a row of oscillators joined by springs. Pluck a simulated chain and watch its normal modes keep their energy, climb the energy ladders of the modes to make particles with the relativistic energy–momentum relation, and compare a state with a definite number of quanta against the coherent state that behaves like a classical wave.',
};

export default function FieldsFromOscillatorsPage() {
  return (
    <QFTPageLayout slug="fields-from-oscillators">
      <PageHeader title="From Oscillators to Fields" theme="violet">
        <p>
          A quantum field sounds exotic, but it is the most ordinary thing in physics done many times over: one
          oscillator at every point of space, each joined to its neighbours. The waves that run through those
          oscillators are the field, and the quanta of those waves are the particles.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Springs in a Row"
          theme="violet"
          description={
            <p>
              Drag a few masses and let go, then watch the bars underneath: however tangled the motion, each mode keeps
              its energy. Tap a bar to see that mode alone, and raise the pinning strength to open a gap at the bottom
              of the curve.
            </p>
          }
        />
        <SpringsInARow />
        <DeepDive title="Normal Modes and the Klein–Gordon Equation" accentColor="violet">
          <p>
            Mass number x sits at displacement q<sub>x</sub> and feels its two neighbours and its own pinning spring:
            d<sup>2</sup>q<sub>x</sub>/dt<sup>2</sup> = q<sub>x+1</sub> + q<sub>x−1</sub> − 2q<sub>x</sub> − m
            <sup>2</sup>q<sub>x</sub>. Written for all the masses at once this is d<sup>2</sup>q/dt<sup>2</sup> = −Kq
            with a stiffness matrix K. The matrix is symmetric, so it has a full set of perpendicular eigenvectors, and
            along each one the chain moves as a single independent oscillator. On a ring the eigenvectors are the waves
            e<sup>ikx</sup> with k = 2πj/N, and their frequencies obey ω<sup>2</sup> = m<sup>2</sup> + 4 sin
            <sup>2</sup>(k/2). Because the equations are linear, the modes never exchange energy, which is why the
            bars stand still.
          </p>
          <p>
            Now let the masses crowd together. For waves much longer than the spacing, the difference q<sub>x+1</sub> +
            q<sub>x−1</sub> − 2q<sub>x</sub> becomes a second derivative, and the chain obeys the Klein–Gordon equation
            ∂<sup>2</sup>φ/∂t<sup>2</sup> − ∂<sup>2</sup>φ/∂x<sup>2</sup> + m<sup>2</sup>φ = 0, whose waves have ω
            <sup>2</sup> = k<sup>2</sup> + m<sup>2</sup>: the dashed curve in the demo. Read with the quantum rules E =
            ħω and p = ħk, that is Einstein’s E<sup>2</sup> = p<sup>2</sup> + m<sup>2</sup> in units where c = 1. The
            pinning spring is the mass term. Without it, long waves cost almost nothing and the field is massless; with
            it, even a wave of infinite length vibrates at frequency m.
          </p>
          <p>
            The lattice is not a claim that space is made of beads. It is a way of holding a field in a computer, and a
            statement of how many oscillators are being kept. The speed of sound in the chain plays the part of the
            speed of light, and the chain agrees with the relativistic curve only for waves long compared with the
            spacing. Later lessons shrink the spacing and ask what survives. The simulation is a real one, using the
            velocity Verlet method, which is why the energy readout drifts in its fifth digit instead of being exactly
            constant.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Quanta of a Mode"
          theme="violet"
          description={
            <p>
              Tap above a ladder’s marked rung to add a quantum to that mode, below it to take one away, and watch each
              occupied mode appear as a particle on the energy–momentum curve. Then compare the two lists in the
              counting panel.
            </p>
          }
        />
        <QuantaOfAMode />
        <DeepDive title="Ladder Operators, Fock Space and Identical Particles" accentColor="violet">
          <p>
            A quantum oscillator of frequency ω has energies (n + ½)ω for n = 0, 1, 2, … The operators a and a
            <sup>†</sup>, built from position and momentum as a = (ωq + ip)/√(2ω), step down and up this ladder, and
            they obey [a, a<sup>†</sup>] = 1. The chain has one such pair for every mode, and its field operator is a
            sum over modes: φ<sub>x</sub> = Σ<sub>k</sub> (a<sub>k</sub>e<sup>ikx</sup> + a<sub>k</sub>
            <sup>†</sup>e<sup>−ikx</sup>)/√(2ω<sub>k</sub>N). A state is fixed by how many steps each mode has been
            raised above its ground state, |n<sub>1</sub>, n<sub>2</sub>, …⟩. The space of all such states is called
            Fock space, and the state with every n equal to zero is the vacuum.
          </p>
          <p>
            Raising mode k by one step adds energy ω<sub>k</sub> and momentum k, and nothing else. That is all a free
            particle is: something with a definite momentum and the energy that goes with it. So a<sub>k</sub>
            <sup>†</sup> is said to create a particle and a<sub>k</sub> to annihilate one. Two consequences come for
            free. A rung can be climbed any number of times, so any number of these particles can share a mode: they
            are bosons. And because the state records only the occupation numbers, exchanging two quanta is not a
            change at all. Particles of one kind are exactly identical because they are excitations of one field.
          </p>
          <p>
            Even the vacuum has energy ½ Σ ω<sub>k</sub>, one half step for every oscillator. On a lattice that is a
            finite number proportional to the number of sites. A continuous field has infinitely many oscillators in
            any stretch of space, and the sum diverges: the first of the infinities of quantum field theory. Only
            differences of energy are measured in this lesson, so it does no harm here.
          </p>
          <p>
            History: Born, Heisenberg and Jordan (1926), in the “three-man paper” that set out matrix mechanics,
            quantised a vibrating string in just this way; it was the first quantum field. Dirac (1927) quantised the
            electromagnetic field and derived the emission and absorption of photons. The idea had a forerunner in
            solids: Einstein (1907) and Debye (1912) explained the heat capacity of crystals by giving their
            vibrations quantised energies, and those quanta are now called phonons. The chain in these demos is
            literally a model of a one-dimensional crystal, and its quanta are phonons; what carries over to
            fundamental fields is the mathematics.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="From Quanta to Waves"
          theme="violet"
          description={
            <p>
              Press Play and compare the two panels: the number state never moves, while the coherent state swings like
              a pendulum. Slide the mean number down towards zero and watch the wave sink into its own fuzz.
            </p>
          }
        />
        <FromQuantaToWaves />
        <DeepDive title="Number Against Phase" accentColor="violet">
          <p>
            A state with exactly n quanta is a stationary state: its probability distribution |ψ<sub>n</sub>(q)|
            <sup>2</sup> does not change, and the average amplitude ⟨q⟩ is zero at every moment. Asking where such a
            wave is in its cycle has no answer. A coherent state is the opposite bargain. It is the superposition Σ
            <sub>n</sub> c<sub>n</sub>|n⟩ with |c<sub>n</sub>|<sup>2</sup> = e<sup>−n̄</sup>n̄<sup>n</sup>/n!, a Poisson
            distribution, and its amplitude distribution is the vacuum’s Gaussian carried rigidly along the classical
            path ⟨q⟩ = √(2n̄/ω) cos ωt. The number of quanta is uncertain by √n̄; in exchange the phase is sharp.
            Number and phase are complementary in the way position and momentum are.
          </p>
          <p>
            The width of the Gaussian is fixed while the swing grows as √n̄, so the fuzz is a fraction 1/(2√n̄) of the
            amplitude. The beam of a laser and the signal from a radio aerial are coherent states with an enormous
            mean number of photons in a mode, which is why Maxwell’s classical waves describe them so well. Schrödinger
            found these states of the oscillator in 1926; Glauber (1963) showed that they describe laser light and
            built the quantum theory of optical coherence on them.
          </p>
          <p>
            A single quantum is not a faint classical wave. In the lower strip, the one-quantum packet has an expected
            field of zero at every point and time. What can be plotted is its expected energy density, a lump that
            moves at the group velocity dω/dk and spreads because nearby modes have slightly different speeds. In the
            continuum that velocity is k/ω = p/E, which is below 1, the speed of light, whenever m &gt; 0. The crests
            of the coherent wave move at ω/k, which is above 1; that is no contradiction, because crests of an endless
            wave carry no signal.
          </p>
          <p>
            The curves here are computed exactly from the oscillator’s wavefunctions, with no sampling. They are
            distributions of outcomes over many identically prepared systems, not pictures of something jittering.
            See also: The Vacuum Is Not Empty, where the same Gaussian, with n̄ = 0 in every mode, is sampled across a
            whole lattice.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            A chain of coupled oscillators splits into independent normal modes with ω<sup>2</sup> = m<sup>2</sup> + 4
            sin<sup>2</sup>(k/2), which becomes the relativistic E<sup>2</sup> = p<sup>2</sup> + m<sup>2</sup> for long
            waves.
          </li>
          <li>
            Each mode is a quantum oscillator; one step up its ladder is a particle of momentum k and energy ω
            <sub>k</sub>.
          </li>
          <li>
            A state is only a list of occupation numbers, so quanta of one field are identical and are counted as
            bosons.
          </li>
          <li>
            Classical waves are coherent states with many quanta and an uncertain count; a state with a definite number
            of particles has no wave to point at.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
