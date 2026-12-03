import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ConservedCurrents } from '@/components/QFT/Symmetry/ConservedCurrents';
import { ThePhaseTransition } from '@/components/QFT/Symmetry/ThePhaseTransition';
import { GoldstoneAndHiggs } from '@/components/QFT/Symmetry/GoldstoneAndHiggs';

export const metadata: Metadata = {
  title: 'Symmetry and Its Breaking | Quantum Field Theory | MathAtlas',
  description:
    'Every continuous symmetry gives a conserved current, and a vacuum that breaks one gives a massless particle. Watch energy, momentum and charge hold steady in a simulated field until you break the symmetry behind each, run a lattice field through its phase transition, and diagonalise the spectrum to find the Goldstone mode and see a gauge field absorb it.',
};

export default function SymmetryBreakingPage() {
  return (
    <QFTPageLayout slug="symmetry-breaking">
      <PageHeader title="Symmetry and Its Breaking" theme="violet">
        <p>
          Symmetries do two jobs in field theory. Kept, each continuous symmetry hands you a conserved quantity:
          energy, momentum, charge. Broken by the vacuum, with the equations still symmetric but the state of lowest
          energy not, each one hands you a massless particle, unless a gauge field is there to absorb it and become
          massive instead.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Conserved Currents"
          theme="violet"
          description={
            <p>
              Watch the two packets collide while the three lines on the right stay flat. Then press each of the three
              switches in turn and see which single line starts to move.
            </p>
          }
        />
        <ConservedCurrents />
        <DeepDive title="Noether’s Theorem" accentColor="violet">
          <p>
            Emmy Noether proved in 1918 that every continuous symmetry of the action comes with a current j
            <sup>μ</sup> obeying ∂<sub>μ</sub>j<sup>μ</sup> = 0: a density whose total can change only by flowing out
            through the boundary, so that the total over all space is constant. Invariance under shifts in time gives
            energy, under shifts in space gives momentum, under rotations gives angular momentum. For a complex field
            the action does not change when φ is multiplied by a constant phase e<sup>iα</sup>, and the current that
            follows is j<sup>μ</sup> = i(φ* ∂<sup>μ</sup>φ − φ ∂<sup>μ</sup>φ*). Its time component is the charge
            density drawn in the demo.
          </p>
          <p>
            The theorem needs the symmetry to be continuous. The reflection φ → −φ of the next demo is a perfectly
            good symmetry, but it has no small version and gives no current. The theorem also says exactly how a
            conservation law fails when its symmetry is spoiled: with the term −(h/2) Re(φ<sup>2</sup>) added to the
            potential, the charge obeys dQ/dt = 2h ∫ Re φ Im φ dx, and the library’s tests check that rate against the
            simulation. (A term linear in the field, −h Re φ, also prefers a phase, but it changes the charge at the
            rate h ∫ Im φ dx, which averages to nothing over a rippling wave packet; the quadratic term is used here
            because its effect can be seen.)
          </p>
          <p>
            The demo is classical: the field is a complex number at each point, and the charge is a number that can
            take any value. In the quantum theory the same conserved charge counts particles minus antiparticles (See
            also: Why Antiparticles Exist), which is why a packet of positive-frequency waves carries positive charge
            here and one of negative-frequency waves carries negative charge. On the lattice the conservation of
            charge and momentum is exact up to rounding, because the leapfrog scheme respects the phase symmetry and
            the ring’s translations; energy is conserved only to the accuracy of the time step, since time itself has
            been cut into steps.
          </p>
          <p>
            A symmetry of the classical action can still fail in the quantum theory, when no way of cutting off the
            short-distance fluctuations respects it. Such a failure is called an anomaly (See also: Anomalies and
            Topology).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Phase Transition"
          theme="violet"
          description={
            <p>
              Slide m² down and watch one colour take over the lattice while the histogram of the magnetisation splits
              into two peaks. Then press Scan to sweep across the transition on two lattice sizes.
            </p>
          }
        />
        <ThePhaseTransition />
        <DeepDive title="A Symmetric Law with an Asymmetric State" accentColor="violet">
          <p>
            The classical potential ½m<sup>2</sup>φ<sup>2</sup> + (λ/4!)φ<sup>4</sup> has a single minimum at φ = 0
            when m<sup>2</sup> is positive and two, at φ = ±√(−6m<sup>2</sup>/λ), when it is negative. If fluctuations
            did not matter the transition would sit at m<sup>2</sup> = 0. They do matter: the field at each site
            jitters, the jitter costs quartic energy, and the effect is to add a positive amount to the effective m
            <sup>2</sup>. The transition therefore sits at a negative bare m<sup>2</sup>, further from zero the larger
            λ is, and the measured magnetisation in the broken phase lies inside the classical minima. The scan shows
            both, as numerical evidence on 16 × 16 and 32 × 32 lattices with the error bars drawn.
          </p>
          <p>
            Spontaneous symmetry breaking needs infinitely many degrees of freedom. A finite system tunnels between
            its two wells, so over a long enough run it spends equal time in each and its distribution is symmetric;
            that is the two-peaked histogram. The time between crossings grows exponentially with the length of the
            wall that must form between the two signs, and in the limit of infinite volume it is infinite: the system
            stays in the well it fell into, and the symmetry of the law is no longer visible in the state. The Binder
            cumulant, introduced by Kurt Binder in 1981, is a convenient way to see the limit coming: curves for
            different volumes cross near the transition and steepen as the volume grows.
          </p>
          <p>
            Lev Landau’s theory of phase transitions (1937) describes a transition by exactly such a potential for an
            order parameter, and Vitaly Ginzburg and Landau (1950) let the order parameter vary in space, which makes
            it a field theory. Close to the transition, detail stops mattering: the critical point of this model is
            in the same universality class as the Ising magnet, with the same critical exponents (See also: The
            Renormalisation Group). The symmetry broken here is discrete, a single reflection, so there is no current
            and no massless particle; in two dimensions only a discrete symmetry can break at all, which is the
            subject of the next drawer.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Goldstone and Higgs"
          theme="violet"
          description={
            <p>
              Drag the vacuum round the valley and push the ball each way, then compare the three spectra below. Raise
              the tilt ε to give the Goldstone branch a gap, and raise the gauge coupling e from zero to watch that
              branch disappear into the gauge field.
            </p>
          }
        />
        <GoldstoneAndHiggs />
        <DeepDive title="Massless Bosons, and How a Gauge Field Removes Them" accentColor="violet">
          <p>
            Yoichiro Nambu (1960) brought spontaneous symmetry breaking from superconductivity into particle physics,
            and Jeffrey Goldstone (1961) found the massless particle that comes with it. The Goldstone theorem, proved
            by Goldstone, Abdus Salam and Steven Weinberg in 1962, states that a relativistic theory has one massless
            spinless boson for each generator of a continuous symmetry that the vacuum breaks. The reason is the one
            the ball shows: moving along the valley costs no potential energy, so a wave that winds slowly round it
            costs as little as you like. With V = λ(|φ|<sup>2</sup> − v<sup>2</sup>/2)<sup>2</sup> the curvatures at
            the vacuum are 0 and 2λv<sup>2</sup>, and the second is the square of the Higgs mass. A tilt −ε Re φ
            leaves one vacuum at radius r and gives the valley direction the curvature ε/(√2 r): a small mass,
            growing as √ε.
          </p>
          <p>
            Philip Anderson noted in 1963 that a superconductor escapes the theorem: there the photon becomes massive
            and no massless mode is left. The relativistic version was found in 1964 by François Englert and Robert
            Brout, by Peter Higgs, and by Gerald Guralnik, Richard Hagen and Tom Kibble; Englert and Higgs shared the
            Nobel Prize in 2013. With a gauge field present, a shift of the phase of φ that varies from place to
            place can be undone by a change of gauge, so the valley direction is not a physical motion at all. Its
            degree of freedom reappears as the third polarisation of the gauge field, which acquires the mass m
            <sub>A</sub> = e·v. The demo checks the bookkeeping by diagonalising: 2 + 2 = 1 + 3.
          </p>
          <p>
            The calculation is done in the gauge A<sub>0</sub> = 0, which leaves gauge transformations that do not
            depend on time. They show up as one zero-frequency mode per site, and Gauss’s law removes them from the
            physical states. A gauge symmetry is a redundancy of the description, and it is never literally broken:
            Shmuel Elitzur’s theorem (1975) says that a local gauge symmetry cannot break spontaneously. “Spontaneously
            broken gauge symmetry” is shorthand for the phase in which the gauge boson is massive.
          </p>
          <p>
            The spectra are a small-oscillation analysis at the classical level, for fields in three space dimensions
            that vary along one axis. A simulation of a two-dimensional lattice would not show a Goldstone branch: in
            two spacetime dimensions a continuous symmetry cannot break spontaneously, because the fluctuations of
            the would-be massless mode grow without limit and wash the order out (David Mermin and Herbert Wagner,
            1966, for statistical systems; Sidney Coleman, 1973, for quantum fields). The real electroweak theory has
            the group SU(2) × U(1) in place of U(1), three massive vector bosons and one massless photon, and quantum
            corrections that this demo does not include.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            Noether’s theorem: each continuous symmetry of the action gives a conserved current, and breaking the
            symmetry unfreezes exactly that quantity.
          </li>
          <li>
            A symmetry is spontaneously broken when the equations have it and the lowest-energy state does not, which
            strictly needs infinite volume.
          </li>
          <li>
            A broken continuous global symmetry gives a gapless Goldstone branch; a small explicit breaking ε gives it
            a mass growing as √ε.
          </li>
          <li>
            With a gauge field the Goldstone mode becomes the third polarisation of a massive vector boson, with m
            <sub>A</sub> = e·v.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
