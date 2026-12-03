import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ThermoPageLayout } from '@/components/Thermo/ThermoPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { EnergyAgainstEntropy } from '@/components/Thermo/FreeEnergy/EnergyAgainstEntropy';
import { PullingTooFast } from '@/components/Thermo/FreeEnergy/PullingTooFast';
import { ReachingBalance } from '@/components/Thermo/FreeEnergy/ReachingBalance';

export const metadata: Metadata = {
  title: 'Free Energy | Thermodynamics | MathAtlas',
  description:
    'In contact with a warm world a system settles where energy minus temperature times entropy is least. Heat a rubber band, melt a hairpin, balance a reaction, and pull on a molecule too fast.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function FreeEnergyPage() {
  return (
    <ThermoPageLayout slug="free-energy">
      <PageHeader title="Free Energy" theme="rose">
        <p>
          Leave a system in contact with a warm world and it does not roll to its lowest energy, nor spread to its greatest
          entropy. It settles where energy minus temperature times entropy is least.
        </p>
        <p>That combination is the free energy, and it is also the most work you can get.</p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Energy against Entropy"
          theme="rose"
          description={
            <p>
              Heat the loaded chains and watch them shorten, then drag their ends and feel them pull. In the other tabs,
              count the shapes, melt a hairpin, and see where F comes from.
            </p>
          }
        />
        <EnergyAgainstEntropy />
        <DeepDive title="The Balance of F = U − TS" accentColor="rose">
          <p>
            Take any system that can trade energy with surroundings so large that their temperature T never changes. If the
            system ends with energy U, the surroundings have U less, and so U/T less entropy. The entropy of
            everything is therefore a constant plus
          </p>
          <p className={FORMULA}>
            S − U/T = −F/T, &nbsp;&nbsp; F = U − TS
          </p>
          <p>
            and to make the total entropy as great as possible is to make F as small as possible. Nothing has been added to
            the second law. F is a piece of book-keeping that lets you watch the system and forget its surroundings. Hermann
            von Helmholtz named it free energy in 1882, because of a second use. If the system passes from one state to
            another while it stays in touch with surroundings at T, its energy changes by ΔU but at least −TΔS of heat must go
            to the surroundings, and what is left, −ΔF, is the most that can come out as work. At constant pressure the surroundings also change
            volume, some of the work goes into pushing the atmosphere, and the useful part is the fall in Josiah Willard
            Gibbs’ G = H − TS, with H = U + pV. Each has its own natural variables: dF = −S dT − p dV and dG = −S dT + V dp, so
            the slopes of F against volume and temperature are −p and −S.
          </p>
          <p>
            A chain of N loose links of length b has no energy to speak of, and F = −TS. Under a pull f each link
            is a little compass needle with Boltzmann weight e<sup>fb cos θ/kT</sup>, so the average length is
          </p>
          <p className={FORMULA}>
            ⟨x⟩ = Nb (coth u − 1/u) in space, &nbsp;&nbsp; Nb I<sub>1</sub>(u)/I<sub>0</sub>(u) in the plane, &nbsp;&nbsp; u = fb/kT
          </p>
          <p>
            (I<sub>0</sub> and I<sub>1</sub> are Bessel functions). For a gentle pull both are straight lines, like a spring of stiffness 3kT/Nb<sup>2</sup> or 2kT/Nb<sup>2</sup>: a
            spring that gets stiffer when hot. It is the force that the slope of the entropy makes, f = −T dS/dx. John Gough
            noticed in 1805 that a strip of rubber warms when it is suddenly stretched and that a loaded one shortens when
            heated, and James Joule measured both in 1859. They go together, as the chain shows: stretched, it has given up
            entropy, and if no heat may leave, that entropy must turn up as warmth. Touch a rubber band to your lip and pull it.
          </p>
          <p>
            Energy wins when it is cold and entropy when it is warm because T is the rate at which entropy is priced in
            energy. A hairpin melts where the two are equal, at T = ΔE/ΔS. Crowding has no energies at all. What looks like an attraction between big
            discs is the pressure of the small ones, missing from the side where they do not fit. See also:{' '}
            <Link href="/thermodynamics/the-boltzmann-distribution" className={LINK}>
              The Boltzmann Distribution
            </Link>{' '}
            and the crowd in{' '}
            <Link href="/thermodynamics/counting-arrangements" className={LINK}>
              Counting Arrangements
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Reaching Balance"
          theme="rose"
          description={
            <p>
              Start a reaction from either end and watch it come to the same mixture; then squeeze it, heat it, or add more.
              The other tabs do the same for particles, oxygen, salt water, living cells and batteries.
            </p>
          }
        />
        <ReachingBalance />
        <DeepDive title="Where a Reaction Stops" accentColor="rose">
          <p>
            Molecules of A become B at some rate each, and B become A at another. The numbers settle when as many go one way
            as the other, which is not when the rates per molecule are equal, and not when anything stops. Cato Guldberg and Peter Waage put this in
            1864 as the law of mass action: at balance a fixed ratio of concentrations, whatever the start. Counting says what the
            ratio is. For A ⇌ B it is the ratio of the two Boltzmann sums, and for A + B ⇌ C
          </p>
          <p className={FORMULA}>
            [C] / [A][B] = K, &nbsp;&nbsp; K = e<sup>−ΔG°/kT</sup>
          </p>
          <p>
            with ΔG° counted per molecule at the standard concentrations. F of the whole mixture has its least value there: the energy of the product
            pulls one way, and the entropy of having some of everything, infinitely steep at both ends, forbids either pure state. A
            change with ΔG below zero (chemists say exergonic) can go of itself. How fast is another matter. A catalyst lowers
            the hill in between, for both directions by the same factor, and cannot move the balance; if it could, adding and
            removing it would drive an engine for nothing.
          </p>
          <p>
            In 1884 Jacobus van ’t Hoff found how K varies with temperature, d ln K/d(1/T) = −ΔH°/R, so that heating favours
            the side that takes heat in, and Henry Le Chatelier stated the general rule that a system in balance shifts so as to
            oppose what is done to it. Squeezing favours the side with fewer molecules.
          </p>
          <p>
            The free energy of adding one more particle is its chemical potential, μ. For an ideal gas it is kT ln(density) plus
            a constant, plus whatever energy the place itself costs. Particles move from high μ to low, just as heat flows from high T
            to low. That the oxygen in the lungs, in the blood and on the protein have one μ gives the binding curve (Irving
            Langmuir’s, for a single site). That the water on the two sides of a membrane has one μ gives osmotic pressure,
            nkT for n dissolved particles per volume. In a battery or a fuel cell the electrons are let down through a wire, n of them for
            each reaction, and −ΔG = nFV, where this F is Faraday’s constant, 96,485 coulombs per mole. Splitting ATP gives 30.5 kJ/mol under standard conditions and about 50 at the concentrations in a
            cell, and enzymes spend it by making one reaction out of two. See also:{' '}
            <Link href="/thermodynamics/random-motion" className={LINK}>
              Random Motion
            </Link>{' '}
            and{' '}
            <Link href="/thermodynamics/the-second-law" className={LINK}>
              Temperature and the Second Law
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Pulling Too Fast"
          theme="rose"
          description={
            <p>
              Drag the ring to pull a molecule open, slowly and then quickly, and compare the work. Then let the computer pull
              thousands, and find ΔF in the scatter.
            </p>
          }
        />
        <PullingTooFast />
        <DeepDive title="Equalities out of an Inequality" accentColor="rose">
          <p>
            Pull a small system from one state to another, always the same way, and the work W comes out different every time. The second law says only that
            the average is at least the change of free energy. The excess is heat, and it goes to zero as the pull gets slower, roughly as one over the time taken.
            In 1997 Christopher Jarzynski proved something sharper. However fast the pull, if each run begins at equilibrium,
          </p>
          <p className={FORMULA}>
            ⟨e<sup>−W/kT</sup>⟩ = e<sup>−ΔF/kT</sup>
          </p>
          <p>
            The average of an exponential is never less than the exponential of the average (Jensen’s inequality), so ⟨W⟩ ≥ ΔF
            follows: the second law is what is left of the equality if you keep only the mean. It also says how often the law may seem to be broken. Runs with W
            below ΔF − ζ can be no more than a fraction e<sup>−ζ/kT</sup> of the whole, so a pull that beats the odds by 20 kT turns up less than
            once in 400 million, and one by a joule, never.
          </p>
          <p>
            There is a catch. The exponential average is ruled by the rare cheap runs, the ones that look like the reverse process
            played backwards. When the waste is many kT you need exponentially many pulls before any of them appears, and
            until then the estimate is too high. Gavin Crooks gave the detailed statement in 1999. Compare the pull with its
            reverse:
          </p>
          <p className={FORMULA}>
            P<sub>out</sub>(W) / P<sub>back</sub>(−W) = e<sup>(W − ΔF)/kT</sup>
          </p>
          <p>
            Where the two histograms cross, W = ΔF. Multiplying across and adding up gives Jarzynski’s equality again. For a
            springy molecule the work is exactly Gaussian, and then the spread and the waste are tied together: variance =
            2kT(⟨W⟩ − ΔF), one more case of fluctuation and dissipation being the same thing.
          </p>
          <p>
            Jan Liphardt and colleagues tested Jarzynski’s equality in 2002 by unfolding a single molecule of RNA again and again with optical
            tweezers, slowly and quickly. Delphine Collin and colleagues confirmed Crooks’ relation in the same way in 2005. Free energies of
            folding are now measured so. See also:{' '}
            <Link href="/thermodynamics/maxwells-demon" className={LINK}>
              Maxwell’s Demon
            </Link>{' '}
            and{' '}
            <Link href="/thermodynamics/the-arrow-of-time" className={LINK}>
              The Arrow of Time
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-1 pl-5">
          <li>At a fixed temperature the least F = U − TS is the greatest total entropy, system and surroundings together.</li>
          <li>Energy wins in the cold and entropy in the warm; a rubber band pulls with entropy alone, and harder when hot.</li>
          <li>Balance is two equal flows, set by ΔG, where chemical potentials are level; a catalyst only hurries it.</li>
          <li>Work done too fast averages more than ΔF, yet the average of e<sup>−W/kT</sup> gives ΔF exactly at any speed.</li>
        </ul>
      </SummaryCard>
    </ThermoPageLayout>
  );
}
