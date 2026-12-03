import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { StretchingAMode } from '@/components/QFT/Observers/StretchingAMode';
import { TheUnruhEffect } from '@/components/QFT/Observers/TheUnruhEffect';
import { ABlackHoleThatGlows } from '@/components/QFT/Observers/ABlackHoleThatGlows';

export const metadata: Metadata = {
  title: 'Particles Depend on the Observer | Quantum Field Theory | MathAtlas',
  description:
    'What counts as a particle depends on who is counting. Change an oscillator’s frequency and compute the quanta that appear, create pairs from the vacuum by stretching space, integrate the response of an accelerating detector and find a Planck spectrum, and follow the same mathematics to a moving mirror and a black hole that glows.',
};

export default function ParticlesDependOnTheObserverPage() {
  return (
    <QFTPageLayout slug="particles-depend-on-the-observer">
      <PageHeader title="Particles Depend on the Observer" theme="violet">
        <p>
          A particle is a quantum of a mode of the field. But which modes? Change the background, by stretching space
          or simply by accelerating, and the natural modes change with it, and the state everyone agreed was empty
          turns out to contain particles. Followed to its end, the same arithmetic makes black holes glow.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Stretching a Mode"
          theme="violet"
          description={
            <p>
              Press Play, then drag the duration slider from slow to fast and watch the wavefunction start to breathe
              and the count of quanta climb the chart. In the second panel, stretch a whole universe, then set the
              mass to zero.
            </p>
          }
        />
        <StretchingAMode />
        <DeepDive title="Bogoliubov Transformations: One Vacuum Is Another’s Crowd" accentColor="violet">
          <p>
            While its frequency is constant, a mode of the field is an oscillator with solutions e<sup>−iωt</sup> and
            e<sup>+iωt</sup>, and the annihilation operator a is the coefficient of the first. If the frequency
            changes from ω<sub>1</sub> to ω<sub>2</sub>, the solution that began as pure e<sup>−iω<sub>1</sub>t</sup>{' '}
            ends as a mixture, α e<sup>−iω<sub>2</sub>t</sup> + β e<sup>+iω<sub>2</sub>t</sup>, up to normalisation.
            The operator that annihilates quanta of the new frequency is then b = α a + β* a<sup>†</sup>: a mixture of
            the old annihilation and creation operators. The state with no a-quanta is therefore not the state with no
            b-quanta. It contains ⟨b<sup>†</sup>b⟩ = |β|<sup>2</sup> of them, and the commutation rules force |α|
            <sup>2</sup> − |β|<sup>2</sup> = 1. Nikolai Bogoliubov introduced transformations of this kind in 1947,
            for superfluids.
          </p>
          <p>
            In the oscillator’s own language the state remains a Gaussian, ψ(x) ∝ exp(−Bx<sup>2</sup>/2), whose
            complex B is fixed by the mode function. After a slow change B is real and equal to ω<sub>2</sub>: the new
            ground state, as the adiabatic theorem promises, with |β|<sup>2</sup> exponentially small in the duration.
            After a fast one B oscillates, the width breathes, and the state is a squeezed vacuum. For a jump, |β|
            <sup>2</sup> = (ω<sub>1</sub> − ω<sub>2</sub>)<sup>2</sup>/(4ω<sub>1</sub>ω<sub>2</sub>). For the tanh
            step used in the demo the answer is known in closed form at every speed, which is the emerald curve.
          </p>
          <p>
            A field in an expanding universe is this, once per mode. Erwin Schrödinger noticed in 1939 that expansion
            could mix positive and negative frequencies. Leonard Parker established the effect as particle creation in
            his 1966 thesis and papers of 1968–69, and found that massless particles with conformally invariant
            equations are not created. The model in the demo, a<sup>2</sup>(η) = A + B tanh(ρη) in one space
            dimension, is from Claude Bernard and Anthony Duncan (1977), with |β<sub>k</sub>|<sup>2</sup> = sinh
            <sup>2</sup>(πω<sub>−</sub>/ρ) / [sinh(πω<sub>in</sub>/ρ) sinh(πω<sub>out</sub>/ρ)] and ω<sub>−</sub> = (ω
            <sub>out</sub> − ω<sub>in</sub>)/2. In three space dimensions a massless scalar is created unless it has
            the conformal coupling to curvature; photons are not.
          </p>
          <p>
            The same mechanism, applied to quantum fluctuations during inflation, is the standard account of the
            origin of the density variations seen in the cosmic microwave background (Viatcheslav Mukhanov and Gennady
            Chibisov, 1981). That account is supported by observation, not proved by it. See also: Relativity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Unruh Effect"
          theme="violet"
          description={
            <p>
              Switch the detector between rest, uniform velocity and uniform acceleration and watch the lime points:
              flat at zero, then a Planck curve. Slide the acceleration to heat the vacuum, then trace out the hidden
              side of the horizon.
            </p>
          }
        />
        <TheUnruhEffect />
        <DeepDive title="The Vacuum Is Warm If You Accelerate" accentColor="violet">
          <p>
            The detector is the simplest model of an observer: a two-level system with gap Ω, coupled weakly to the
            field (William Unruh, 1976; Bryce DeWitt, 1979). To first order its rate of excitation is ∫ ds e
            <sup>−iΩs</sup> W(s), the Fourier transform along its worldline of the vacuum two-point function W = −1/(4π
            <sup>2</sup>[(Δt − iε)<sup>2</sup> − Δx<sup>2</sup>]). On an inertial worldline W = −1/(4π<sup>2</sup>(s −
            iε)<sup>2</sup>), which has no positive-frequency part, and the rate vanishes for every Ω &gt; 0. On the
            hyperbola of uniform acceleration the interval becomes (2/a) sinh(as/2), and W is then periodic in
            imaginary proper time with period 2π/a. That periodicity is the defining property of a thermal state at
            temperature a/2π, and the transform is (Ω/2π)/(e<sup>2πΩ/a</sup> − 1).
          </p>
          <p>
            The reason is the horizon. The accelerating observer’s natural modes live in the wedge of spacetime they
            can exchange signals with, and Stephen Fulling showed in 1973 that quantising with those modes gives a
            different notion of particle from the inertial one. Paul Davies (1975) and Unruh (1976) found the
            temperature. The ordinary vacuum, written in the observer’s modes, is an entangled state of pairs, one
            member on each side, with amplitudes e<sup>−πΩn/a</sup>; ignoring the unreachable member leaves the
            Boltzmann weights e<sup>−2πΩn/a</sup>. The mathematical core is a theorem of Joseph Bisognano and Eyvind
            Wichmann (1975–76): in any quantum field theory satisfying the standard axioms, the vacuum restricted to
            such a wedge is thermal with respect to boosts.
          </p>
          <p>
            In everyday units T = ħa/(2πc k<sub>B</sub>), about 4 × 10<sup>−21</sup> kelvin for each metre per second
            squared. The effect has not been directly observed. It is nonetheless a consequence of standard quantum
            field theory rather than a speculation, and whether the residual depolarisation of electrons circling in
            storage rings counts as an observation of a related effect has been debated since John Bell and Jon
            Leinaas proposed it in 1983.
          </p>
          <p>
            There is no contradiction between the observers. They agree on every event: when the accelerated detector
            clicks, the inertial observer sees it click too, and describes the same event as the detector emitting a
            quantum while being pushed by whatever accelerates it. They disagree only about whether to call the state
            empty. The lesson is that “particle” is not a fundamental notion. The field and its correlation functions
            are.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Black Hole That Glows"
          theme="violet"
          description={
            <p>
              Step through the mirror’s trajectories and compare the flux each one radiates: nothing, nothing, nothing,
              then a steady glow. Then slide the mass in the calculator past the point where a black hole is colder
              than the sky.
            </p>
          }
        />
        <ABlackHoleThatGlows />
        <DeepDive title="From a Mirror to a Horizon" accentColor="violet">
          <p>
            A collapsing star does to light rays what the accelerating mirror does. A ray that enters, passes through
            the centre and escapes just before the horizon forms is delayed and stretched; rays entering at evenly
            spaced times leave at times that pile up logarithmically, u ≈ −(1/κ) ln(v<sub>H</sub> − v), with κ the
            surface gravity. Stephen Fulling and Paul Davies introduced the moving mirror in 1976–77 as a model with
            the same ray-tracing function and no gravity, in which the radiated flux is exactly −(1/24π) times the
            Schwarzian derivative of p(u). An exponential p gives the constant κ<sup>2</sup>/(48π) = πT<sup>2</sup>/12
            with T = κ/2π; the trajectory that does so for all time was written down by Robert Carlitz and Raymond
            Willey in 1987. Fractional-linear p, which covers rest, constant velocity and uniform acceleration, gives
            zero.
          </p>
          <p>
            Jacob Bekenstein proposed in 1972–73 that a black hole has an entropy proportional to the area of its
            horizon, arguing from the fact that the area never decreases. Stephen Hawking at first objected: a body
            with entropy has a temperature and must radiate, and nothing escapes a black hole. Setting out to examine
            the question with quantum fields on the collapse geometry, he found that it does radiate, announced the
            result in 1974 and published the full calculation in 1975. The temperature T = ħκ/(2πc k<sub>B</sub>) fixes
            Bekenstein’s constant: S = k<sub>B</sub>c<sup>3</sup>A/(4Għ), a quarter of the area in Planck units.
          </p>
          <p>
            The connection with the previous demo is direct. An observer hovering just above the horizon must
            accelerate enormously to stay there and sees Unruh radiation at the corresponding temperature; climbing
            out of the gravitational field redshifts it to exactly the Hawking temperature at infinity. An observer
            falling freely through the horizon is, locally, inertial, and sees nothing special there.
          </p>
          <p>
            The numbers in the calculator are idealised. A real black hole is not a perfect black body: its
            gravitational field reflects part of each wave back in, which multiplies the spectrum by frequency-dependent
            greybody factors, and it emits every species of particle light enough for its temperature. These change the
            power and lifetime by factors of order one for cold holes and by much more for hot ones. None of it has
            been tested: the derivation is solid, the observation is absent, and what becomes of the information that
            fell in is an open problem.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            Changing a mode’s frequency mixes its creation and annihilation operators, so the old vacuum holds |β|
            <sup>2</sup> quanta of the new mode: slowly, almost none; suddenly, (ω<sub>1</sub> − ω<sub>2</sub>)
            <sup>2</sup>/(4ω<sub>1</sub>ω<sub>2</sub>).
          </li>
          <li>
            An expanding universe creates pairs of massive particles with opposite momenta, and none at all of a
            conformally invariant massless field.
          </li>
          <li>
            A uniformly accelerated detector responds to the vacuum as to a heat bath at T = a/2π, because the horizon
            hides half of an entangled state; this Unruh effect is derived, not yet observed.
          </li>
          <li>
            A mirror or a horizon that peels light rays apart exponentially radiates thermally, giving a black hole
            the temperature ħc<sup>3</sup>/(8πGMk<sub>B</sub>): 6 × 10<sup>−8</sup> K for one solar mass.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
