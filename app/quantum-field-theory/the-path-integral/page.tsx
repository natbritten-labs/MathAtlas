import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { EveryPathAtOnce } from '@/components/QFT/PathIntegral/EveryPathAtOnce';
import { ImaginaryTime } from '@/components/QFT/PathIntegral/ImaginaryTime';
import { Tunnelling } from '@/components/QFT/PathIntegral/Tunnelling';

export const metadata: Metadata = {
  title: 'The Path Integral | Quantum Field Theory | MathAtlas',
  description:
    'A quantum particle takes every path at once, each contributing an arrow turned by its action. Drag a path and watch its arrow, see the arrows of a family of paths curl into a spiral, rotate to imaginary time and sample paths by Monte Carlo against exact energy levels, and count the instantons that split the levels of a double well.',
};

export default function ThePathIntegralPage() {
  return (
    <QFTPageLayout slug="the-path-integral">
      <PageHeader title="The Path Integral" theme="violet">
        <p>
          A quantum particle does not take one path from here to there. It takes all of them, and each contributes an
          arrow of the same length whose direction is set by the path’s action. Almost everything cancels. What is left
          is quantum mechanics, and, once time is rotated to imaginary values, a problem in statistics that a computer
          can sample. Quantum mechanics is the smallest field theory, a field x(t) over a spacetime with no space in
          it, and the same ideas reappear in every later lesson.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Every Path at Once"
          theme="violet"
          description={
            <p>
              Drag the amber nodes to bend your path and watch its arrow turn, then lower ħ and see the spiral of
              arrows wind tighter around the classical path. Further down, add random paths and watch their sum fail to
              settle, then raise the number of time slices until the lime points land on the exact curve.
            </p>
          }
        />
        <EveryPathAtOnce />
        <DeepDive title="Summing e^(iS/ħ) over Paths, and Why Classical Mechanics Survives" accentColor="violet">
          <p>
            The amplitude to go from A to B is the propagator, K(B, A) = ∫ Dx e<sup>iS[x]/ħ</sup>, with S = ∫ (½ẋ
            <sup>2</sup> − V) dt the action of classical mechanics. The symbol ∫ Dx is defined by slicing: cut the
            time into N steps of length ε, integrate over the position at each intermediate time, and give every step
            the factor √(1/(2πiħε)). That factor is the normalisation of the measure. It is fixed by requiring that two
            short steps compose into one longer step, and without it the limit N → ∞ does not exist. For one short
            step the amplitude is √(1/(2πiħε)) exp(i[(Δx)<sup>2</sup>/(2ε) − εV]/ħ), and panel 3 of the demo multiplies
            these together on a grid, with no sampling.
          </p>
          <p>
            Each of those integrals oscillates without decaying, so it needs a rule to give it a value. The standard
            rule is to let time have a small negative imaginary part, ε → ε(1 − iη), which damps long jumps, and take η
            → 0 at the end. The demo keeps η visible because the computation cannot be done without it; the closed
            forms it is compared with are evaluated at the same complex time. For a free particle the result is K =
            √(1/(2πiT)) exp(i(Δx)<sup>2</sup>/(2T)), and for the oscillator it is Mehler’s formula.
          </p>
          <p>
            Where the action is stationary, neighbouring paths have nearly the same phase and their arrows add; away
            from there the phase changes quickly from one path to the next and the arrows cancel. The paths that count
            lie within about √ħ of a path of stationary action, in the sense that their action differs from it by less
            than about πħ. As ħ → 0 only the stationary path is left, and the condition δS = 0 is the principle of
            least action, which gives Newton’s equations. Classical mechanics is the stationary-phase approximation to
            the sum.
          </p>
          <p>
            Paul Dirac remarked in 1933 that the amplitude for a short time interval “corresponds to” e<sup>iS/ħ</sup>.
            Richard Feynman turned the remark into a formulation of quantum mechanics, in his thesis of 1942 and a
            paper of 1948. In a field theory the sum runs over field configurations φ(x, t) throughout spacetime
            instead of paths x(t), and the same two difficulties appear: the measure has to be defined by a lattice or
            another cutoff, and an oscillating sum cannot be sampled. The second is the sign problem of panel 2, and
            the next demo shows the usual way round it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Imaginary Time"
          theme="violet"
          description={
            <p>
              Watch the lime points close in on the emerald curves as sweeps accumulate, then raise the quartic
              coupling and see the measured energy gap follow the exact one. Switch the number of time slices at fixed
              total time to see the answer shift with the lattice spacing.
            </p>
          }
        />
        <ImaginaryTime />
        <DeepDive title="From Quantum Amplitudes to Statistical Weights" accentColor="violet">
          <p>
            Put t = −iτ. The phase e<sup>iS</sup> becomes e<sup>−S<sub>E</sub></sup>, with the Euclidean action S
            <sub>E</sub> = ∫ (½ẋ<sup>2</sup> + V) dτ: the sign of the potential flips, and the weight is real and
            positive. A sum over paths with a positive weight is a probability distribution, the Boltzmann distribution
            of an elastic string lying in the potential V, and probability distributions can be sampled. The
            Feynman–Kac formula (Mark Kac, 1949) states the connection: Z = Tr e<sup>−HT</sup> = ∫ Dx e<sup>−S
            <sub>E</sub></sup>, summed over paths periodic in τ with period T.
          </p>
          <p>
            Expanding the trace in energy eigenstates gives Σ e<sup>−E<sub>n</sub>T</sup>, so a long lattice is
            dominated by the ground state: the positions visited are distributed as |ψ<sub>0</sub>|<sup>2</sup>, and
            ⟨x(0) x(τ)⟩ = Σ |⟨0|x|n⟩|<sup>2</sup> e<sup>−(E<sub>n</sub> − E<sub>0</sub>)τ</sup>, whose slowest term
            decays at the gap E<sub>1</sub> − E<sub>0</sub>. On a periodic lattice the decay from both directions adds
            to a cosh, which is what the fit uses. This is how masses are measured in lattice field theory (See also:
            The Vacuum Is Not Empty).
          </p>
          <p>
            The lattice is its own quantum system, with a transfer matrix in place of e<sup>−aH</sup>, and the demo
            solves it exactly to show what the simulation should converge to at each spacing. For the harmonic
            oscillator the result is closed: ⟨x<sup>2</sup>⟩ = 1/(2ω√(1 + a<sup>2</sup>ω<sup>2</sup>/4)), which tends
            to the continuum 1/(2ω) with an error of order a<sup>2</sup>. Statistical errors shrink with more sweeps;
            this one shrinks only with a finer lattice, and a finer lattice takes longer to decorrelate. Balancing the
            two is the daily work of a lattice calculation.
          </p>
          <p>
            The rotation to imaginary time is named after Gian Carlo Wick (1954). Michael Creutz and Barry Freedman
            published this simulation in 1981 as a warm-up for lattice gauge theory. In field theory the same rotation
            turns a quantum field in d − 1 dimensions of space into a statistical system in d dimensions, and almost
            everything known numerically about the strong interaction comes from it. What it does not give directly
            is evolution in real time, where the weights oscillate and sampling fails as in the first demo.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Tunnelling"
          theme="violet"
          description={
            <p>
              Watch the path jump between the two wells and count its kinks, then press Scan the barrier and see the
              kink rate and the level splitting fall together. Push the wells far apart and watch the simulation
              freeze.
            </p>
          }
        />
        <Tunnelling />
        <DeepDive title="Instantons: Classical Paths in Imaginary Time" accentColor="violet">
          <p>
            In the double well V = λ(x<sup>2</sup> − v<sup>2</sup>)<sup>2</sup> a classical particle at rest in one
            well stays there. In imaginary time the potential is turned upside down, the two wells become two hilltops,
            and there is a classical path that rolls off one hilltop and arrives at the other: x(τ) = v tanh(ω(τ − τ
            <sub>0</sub>)/2), with ω = √(8λ) v the frequency at the bottom of a well. This is the kink, or instanton.
            Its action is S<sub>0</sub> = ∫ √(2V) dx = (4/3)√(2λ) v<sup>3</sup>, and it is localised in τ, which is why
            it is called an instanton.
          </p>
          <p>
            A path with several well-separated kinks and anti-kinks is nearly a solution too. Summing over their
            number and positions, the dilute-instanton-gas approximation, gives the splitting of the two lowest levels:
            E<sub>1</sub> − E<sub>0</sub> ≈ 2ω √(6S<sub>0</sub>/π) e<sup>−S<sub>0</sub>/ħ</sup>, and a mean number of
            kinks per unit time equal to half of that. It is a semi-classical result, valid when S<sub>0</sub> is large
            compared with ħ, with corrections of relative order ħ/S<sub>0</sub>; the demo shows it overshooting at low
            barriers and closing on the exact curve as the barrier grows.
          </p>
          <p>
            The factor e<sup>−S<sub>0</sub>/ħ</sup> has a Taylor series in ħ that vanishes at every order. Tunnelling
            is therefore invisible to perturbation theory, however many terms are computed (See also: A Field Theory
            in One Integral). The same idea in more dimensions gives the instantons of gauge theory, found by Belavin,
            Polyakov, Schwartz and Tyupkin in 1975 and put to physical use by Gerard ’t Hooft in 1976, and Sidney
            Coleman’s 1977 calculation of the decay of a false vacuum.
          </p>
          <p>
            The freezing is real too. A simulation that changes the path a little at a time can only make a kink by
            pushing part of the path over the barrier, which costs a factor e<sup>−S<sub>0</sub></sup>, so the time
            between tunnelling events grows exponentially while the error bars, which know only about the fluctuations
            actually seen, stay small. Lattice QCD has the same disease: near the continuum limit its simulations get
            stuck in one sector of topological charge. It is called topological freezing, and it is an active area of
            algorithm research.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            The amplitude to go from A to B is the sum of e<sup>iS/ħ</sup> over every path; paths near stationary
            action add up and the rest cancel, which is why classical mechanics works.
          </li>
          <li>
            The sum is defined by slicing time and normalising each slice, and it cannot be sampled at random in real
            time because the arrows cancel: the sign problem.
          </li>
          <li>
            In imaginary time the weight e<sup>−S</sup> is a probability, and sampled paths give the ground state and
            the energy gaps, with a statistical error and a separate lattice-spacing error.
          </li>
          <li>
            Tunnelling comes from kinks of action S<sub>0</sub>; its rate goes as e<sup>−S<sub>0</sub>/ħ</sup>, which
            no order of perturbation theory can produce.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
