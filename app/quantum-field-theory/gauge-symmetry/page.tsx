import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { APhaseAtEveryPoint } from '@/components/QFT/Gauge/APhaseAtEveryPoint';
import { AharonovBohm } from '@/components/QFT/Gauge/AharonovBohm';
import { TheMostPrecisePrediction } from '@/components/QFT/Gauge/TheMostPrecisePrediction';

export const metadata: Metadata = {
  title: 'Gauge Symmetry and Light | Quantum Field Theory | MathAtlas',
  description:
    'The phase of an electron’s wavefunction cannot be observed. Paint a different phase onto every point of a lattice and watch the energy break, then switch on the field that repairs it; slide a hidden magnetic flux and move interference fringes without touching the electrons; and add up the loops of quantum electrodynamics until the electron’s magnetic moment matches experiment to twelve digits.',
};

export default function GaugeSymmetryPage() {
  return (
    <QFTPageLayout slug="gauge-symmetry">
      <PageHeader title="Gauge Symmetry and Light" theme="violet">
        <p>
          The phase of an electron’s wavefunction cannot be observed, so you may rotate it. Insist on rotating it by a
          different amount at every point of spacetime and the equations break, unless there is another field that
          soaks up the difference. That field is the electromagnetic field. Light exists so that a phase can be a
          private matter.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Phase at Every Point"
          theme="violet"
          description={
            <p>
              Turn the dial, then drag across the lattice to rotate some phases and not others, and watch the energy.
              Switch on the connection and paint again; then twist a single link to see what a real change looks like.
            </p>
          }
        />
        <APhaseAtEveryPoint />
        <DeepDive title="The Covariant Derivative and the Gauge Principle" accentColor="violet">
          <p>
            The energy of a matter field depends on how ψ differs between neighbouring points, and a difference
            ψ(y) − ψ(x) has no meaning once the phases at x and y can be chosen separately. The repair is a rule for
            carrying a phase from one point to the next: a number U = e<sup>iA</sup> on each link, with the difference
            replaced by ψ(y) − U ψ(x). In the continuum the link becomes a vector field A<sub>μ</sub> and the
            derivative becomes the covariant derivative D<sub>μ</sub> = ∂<sub>μ</sub> − ieA<sub>μ</sub>. Under ψ →
            e<sup>iα(x)</sup>ψ the field shifts by A<sub>μ</sub> → A<sub>μ</sub> + ∂<sub>μ</sub>α/e, which is the
            painted rule U → e<sup>iα(y)</sup> U e<sup>−iα(x)</sup>, and D<sub>μ</sub>ψ rotates exactly as ψ does.
          </p>
          <p>
            What survives every such change is the product of the links round a closed loop. For one small square of
            side a it is exp(i e a<sup>2</sup> F<sub>μν</sub>), where F<sub>μν</sub> = ∂<sub>μ</sub>A<sub>ν</sub> −
            ∂<sub>ν</sub>A<sub>μ</sub> is the field strength: the electric and magnetic fields. So demanding the
            freedom to rephase ψ locally brings in a vector field whose only physical content is F<sub>μν</sub>, and
            whose coupling to matter is the one electromagnetism has. A mass term m<sup>2</sup>A<sub>μ</sub>A
            <sup>μ</sup> is not invariant, so the same demand forbids a photon mass. This is the gauge principle. It
            is an argument for the simplest theory with the symmetry, not a derivation of electromagnetism from
            nothing: terms such as a magnetic moment coupled directly to F<sub>μν</sub> are also invariant, and are
            excluded on other grounds (See also: Infinities and Renormalisation).
          </p>
          <p>
            Hermann Weyl introduced the idea in 1918 with a change of length scale in place of a phase, which is where
            the word gauge comes from; that version failed. After quantum mechanics arrived, Vladimir Fock (1926) and
            Fritz London (1927) saw that the scale should be a phase, and Weyl put the principle in its modern form in
            1929. In 1954 Chen Ning Yang and Robert Mills replaced the phase by a matrix, and the links by matrices
            that do not commute; those theories describe the strong and weak forces (See also: Confinement on a
            Lattice; Lie Groups).
          </p>
          <p>
            The word symmetry is misleading here. A global rotation of the phase is a symmetry in the ordinary sense:
            it relates different states, and it gives a conserved charge (See also: Symmetry and Its Breaking). A
            gauge transformation relates two descriptions of one state. It is a redundancy of the description,
            accepted because it is the price of writing a theory of a massless spin-one particle with local fields.
            The demo is a toy: a classical field on a two-dimensional torus with the group U(1), and only the matter
            field’s energy.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Aharonov–Bohm Effect"
          theme="violet"
          description={
            <p>
              Slide the flux in the hidden solenoid and watch the fringes move, returning exactly when a whole flux
              quantum has been added. Then switch between the two vector potentials, on the screen and on the ring:
              the arrows change completely and no number does.
            </p>
          }
        />
        <AharonovBohm />
        <DeepDive title="What an Electron Can Know About a Field It Never Meets" accentColor="violet">
          <p>
            A charged particle carried along a path collects the phase (e/ħ) ∫ A · dl. For a single path that number
            depends on the gauge and means nothing. For two paths that start and end together the difference is the
            integral round a closed loop, which by Stokes’ theorem is the magnetic flux Φ through it:
            Δφ = eΦ/ħ = 2πΦ/Φ<sub>0</sub>, with Φ<sub>0</sub> = h/e ≈ 4.14 × 10<sup>−15</sup> weber. The flux can sit
            entirely where the particle never goes. Werner Ehrenberg and Raymond Siday pointed this out in 1949 in a
            paper on electron optics, and Yakir Aharonov and David Bohm made it famous in 1959.
          </p>
          <p>
            Robert Chambers saw the fringe shift in 1960 using a magnetised iron whisker, but some field leaked from
            the whisker’s ends and the result was disputed for years. Akira Tonomura and colleagues at Hitachi settled
            it in 1986 with a ring-shaped magnet a few micrometres across, wrapped in superconducting niobium so that
            no field escaped: electron waves passing through the hole and outside the ring arrived with a relative
            phase set by the trapped flux.
          </p>
          <p>
            The lesson is about what is real. The field strength alone is too little: it is zero along both paths, yet
            the pattern moves. The potential is too much: it changes with the gauge and the pattern does not. What is
            observable is e<sup>ie∮A</sup> for closed loops, the loop integral modulo a flux quantum. It is gauge
            invariant and it is not local: it belongs to the loop, not to any point on it. This object is called a
            Wilson loop, and in theories where the phase is a matrix it becomes the test for confinement (See also:
            Confinement on a Lattice).
          </p>
          <p>
            The ring shows the same thing without any interference pattern. Its levels are −2 cos((2πn + 2πΦ/Φ
            <sub>0</sub>)/N), they repeat when Φ grows by Φ<sub>0</sub>, and the slope of the lowest one is a current
            that flows for ever without a battery. Such persistent currents were predicted for ordinary metal rings by
            Markus Büttiker, Yoseph Imry and Rolf Landauer in 1983 and have since been measured in rings about a
            micrometre across. In a superconductor the carriers are pairs of charge 2e, and the flux through a
            superconducting ring is quantised in units of h/2e, as experiments found in 1961.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Most Precise Prediction"
          theme="violet"
          description={
            <p>
              Slide the order from zero to five and watch the digits of the electron’s magnetic moment turn emerald one
              group at a time. Then switch which measurement of α feeds the theory and see the prediction jump from
              one side of the experiment to the other.
            </p>
          }
        />
        <TheMostPrecisePrediction />
        <DeepDive title="Twelve Digits, and What Limits the Thirteenth" accentColor="violet">
          <p>
            Dirac’s equation gives the electron a magnetic moment with g exactly 2. In 1947 Polykarp Kusch and Henry
            Foley measured atomic spectra precisely enough to find g a little larger, and within months Julian
            Schwinger computed the first correction from the gauge theory of the first demo quantised: a = α/2π, a
            formula engraved on his tombstone. Each further order is a perturbative result with more loops: 7
            diagrams at two loops (Petermann and Sommerfield, 1957), 72 at three (finished analytically by Laporta
            and Remiddi in 1996), 891 at four (Laporta, 2017, to 1100 digits), and 12 672 at five, which no one can
            do analytically. Toichiro Kinoshita’s group spent decades integrating them numerically.
          </p>
          <p>
            The five-loop coefficient is the one place where the theory has had to be checked the hard way. Sergey
            Volkov recomputed it independently, and for the 6354 diagrams with no fermion loops his value disagreed
            with the published one by about five standard deviations. In work published in 2025, Aoyama, Hayakawa,
            Hirayama and Nio traced the difference to 98 of their integrals that had been sampled too thinly, re-ran
            them, and now agree with Volkov. The whole dispute moved the prediction by 0.06 × 10<sup>−12</sup>, less
            than half the error of the measurement.
          </p>
          <p>
            The measurement holds a single electron in a cold Penning trap. In the trap’s magnetic field the electron
            circles at the cyclotron frequency and its spin precesses at a slightly higher one; their ratio is g/2,
            and it is found by detecting single quantum jumps of the cyclotron motion. Fan, Myers, Sukra and
            Gabrielse reported g/2 = 1.001 159 652 180 59 (13) in 2023, an uncertainty of 1.3 parts in 10
            <sup>13</sup>.
          </p>
          <p>
            The level of agreement, as checked on 22 November 2026: the prediction needs α as an input, and the two
            best independent measurements of α, from the recoil of caesium atoms (Berkeley, 2018) and rubidium atoms
            (Paris, 2020), disagree with each other by 5.5 standard deviations, for reasons not yet understood. With
            the current five-loop coefficient the theory lies about 0.4 × 10<sup>−12</sup> below the measured a using
            rubidium (roughly 2.5 standard deviations) and about 1.0 × 10<sup>−12</sup> above it using caesium
            (roughly 3.6); the experimenters, using the earlier coefficient, quoted 2.1 and 3.9. So theory and
            experiment agree to about one part in 10<sup>12</sup> of g, and the test is limited by α, not by the
            diagrams or the trap. The series itself is not expected to converge: Freeman Dyson argued in 1952 that it
            is asymptotic (See also: A Field Theory in One Integral). That does not matter here, because the terms of
            such a series shrink until the order is of the size of 1/α, about 137, and five is a long way short of
            that. The muon’s magnetic moment has its own story (See also: What Is a Quantum Field Theory?).
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            Rotating a phase differently at every point changes the energy unless each link carries a compensating
            phase; that compensating field is electromagnetism.
          </li>
          <li>
            A gauge transformation changes the description and no observable: fluxes through closed loops are what is
            physical.
          </li>
          <li>
            An electron’s interference pattern shifts with a magnetic flux it never touches, by one fringe per flux
            quantum h/e, whatever gauge is used to compute it.
          </li>
          <li>
            Five orders of quantum electrodynamics, 13 643 diagrams, predict the electron’s magnetic moment to about
            one part in 10<sup>12</sup>, limited by how well α is known.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
