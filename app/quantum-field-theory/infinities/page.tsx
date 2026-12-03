import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ALoopThatDiverges } from '@/components/QFT/Renormalisation/ALoopThatDiverges';
import { TuningTheBareCoupling } from '@/components/QFT/Renormalisation/TuningTheBareCoupling';
import { WhatCanBePredicted } from '@/components/QFT/Renormalisation/WhatCanBePredicted';

export const metadata: Metadata = {
  title: 'Infinities and Renormalisation | Quantum Field Theory | MathAtlas',
  description:
    'Loop diagrams diverge, and the cure is to admit what was never measured. Watch a loop integral grow with its cutoff in one to four dimensions and shift a mass on a lattice, tune the coupling of a delta-function potential until every prediction forgets the cutoff, then renormalise one-loop scattering and count which theories allow it.',
};

export default function InfinitiesPage() {
  return (
    <QFTPageLayout slug="infinities">
      <PageHeader title="Infinities and Renormalisation" theme="violet">
        <p>
          Go one step beyond the simplest diagrams and the integrals diverge. For twenty years that looked like the
          death of the theory. The way out is not a trick for hiding infinity. It is the observation that the numbers
          written in the equations were never the numbers anyone measured, and that once predictions are expressed in
          terms of measurements the cutoff drops out.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Loop That Diverges"
          theme="violet"
          description={
            <p>
              Step through the dimensions d = 1 to 4 and slide the cutoff: watch where the integral settles and where
              it runs away, and which momenta are to blame. Then raise the coupling in the lattice panel and watch the
              measured mass climb as the lattice is refined.
            </p>
          }
        />
        <ALoopThatDiverges />
        <DeepDive title="Counting Powers of Momentum" accentColor="violet">
          <p>
            A diagram with a closed loop has an internal momentum that nothing fixes, so the rules say to integrate
            over all of it (See also: Propagators and Forces). In φ<sup>4</sup> theory the first such diagram shifts
            the mass squared by (λ/2) I, with I = ∫ d<sup>d</sup>p/(2π)<sup>d</sup> · 1/(p<sup>2</sup> + m
            <sup>2</sup>) in Euclidean momenta. At large p the measure supplies p<sup>d−1</sup> dp and the propagator
            removes p<sup>2</sup>, so the integral behaves like Λ<sup>d−2</sup>: finite in one dimension, a logarithm
            in two, linear in three, quadratic in four. With two propagators the count is d − 4, which is why the
            scattering loop is finite below four dimensions and logarithmic in four. This number, the power of the
            cutoff a diagram grows with, is its superficial degree of divergence.
          </p>
          <p>
            The divergence comes from one assumption: that the theory holds unchanged down to arbitrarily short
            distances. Cutting the integral off at Λ, or putting the field on a lattice of spacing a ≈ π/Λ, withdraws
            that assumption. The lattice panel shows the same integral as a statement about a field: ⟨φ<sup>2</sup>⟩
            at one point grows as (1/2π) ln(1/a) in two dimensions (See also: The Vacuum Is Not Empty), and the
            simulated mass follows it. The comparison there is with first-order perturbation theory, so agreement is
            expected only at small λ, and higher orders matter more as the coupling grows.
          </p>
          <p>
            The problem is as old as the theory. In 1930 Robert Oppenheimer computed the shift an electron’s own
            field makes to its energy and found it infinite. Victor Weisskopf showed in 1939 that with positrons
            included the divergence is only logarithmic, but it was still a divergence, and through the 1930s many of
            the theory’s founders, Dirac and Heisenberg among them, expected quantum field theory to be replaced by
            something else at short distances.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Tuning the Bare Coupling"
          theme="violet"
          description={
            <p>
              With the coupling held fixed, slide the cutoff and watch the bound-state energy and the phase shifts
              run away. Then switch to holding the bound-state energy fixed and slide the cutoff again: the coupling
              moves, and everything else stays where it is.
            </p>
          }
        />
        <TuningTheBareCoupling />
        <DeepDive title="A Renormalisable Theory With One Particle in It" accentColor="violet">
          <p>
            A particle in two dimensions with H = p<sup>2</sup> − g δ<sup>2</sup>(x) has no scale: under x → sx both
            terms scale as 1/s<sup>2</sup>, so g is a pure number. Solving it in momentum space with |k| &lt; Λ gives
            a bound state when 1 = g ∫ d<sup>2</sup>k/(2π)<sup>2</sup> · 1/(k<sup>2</sup> + E<sub>b</sub>) = (g/4π)
            ln(1 + Λ<sup>2</sup>/E<sub>b</sub>), the same logarithm as the two-dimensional loop above. The scattering
            phase shift follows from the exact T matrix: cot δ = 4/g − (1/π) ln((Λ<sup>2</sup> − E)/E). Eliminating g
            between the two gives cot δ = (1/π) ln(E/E<sub>b</sub>) plus terms of order (E + E<sub>b</sub>)/Λ
            <sup>2</sup>. The model was analysed by Charles Thorn in 1979 and, as a teaching example of
            renormalisation, by Roman Jackiw in 1991.
          </p>
          <p>
            The lesson is in what changed status. The bare coupling g is a bookkeeping parameter attached to a
            particular cutoff, not an observable; it obeys Λ dg/dΛ = −(g<sup>2</sup>/2π)(1 − e<sup>−4π/g</sup>), which
            is −g<sup>2</sup>/2π once Λ<sup>2</sup> is far above E<sub>b</sub>, and it falls to zero as the cutoff is
            removed. A renormalised theory expresses observables in terms of other observables. The coupling that
            weakens at short distance makes this toy asymptotically free, as QCD is, and the scale E<sub>b</sub> that
            appears from a scale-free Hamiltonian is the toy’s version of the scale of the strong interaction.
          </p>
          <p>
            In quantum electrodynamics the first calculation of this kind was Hans Bethe’s, in 1947. Willis Lamb and
            Robert Retherford had just measured a small splitting between two levels of hydrogen that Dirac’s
            equation says are degenerate. Bethe absorbed the divergent part of the electron’s self-energy into its
            measured mass and obtained about 1040 MHz for the splitting, against a measured value near 1057 MHz. The
            systematic method was built by Sin-Itiro Tomonaga, Julian Schwinger and Richard Feynman, shown to be one
            method by Freeman Dyson in 1949, and recognised with the Nobel Prize of 1965.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Can Be Predicted"
          theme="violet"
          description={
            <p>
              Switch from fixing the bare coupling to fixing one measurement and watch four separated curves collapse
              onto one. Then click through the table to see which interactions allow this, and slide the energy in
              the last panel to see what the others cost.
            </p>
          }
        />
        <WhatCanBePredicted />
        <DeepDive title="Counterterms, Renormalisability and What Infinity Meant" accentColor="violet">
          <p>
            In practice the bare parameters are written as measured values plus counterterms, and the counterterms
            are chosen order by order so that a small set of renormalisation conditions holds: here, that the
            four-point amplitude at momentum μ equals −λ<sub>R</sub>. Panel 1 does this at one loop only. Each bubble
            grows as (1/16π<sup>2</sup>) ln(Λ<sup>2</sup>/m<sup>2</sup>), but the difference of two bubbles at
            different momenta converges, so the prediction for the amplitude at Q in terms of its value at μ has a
            limit. A theory is renormalisable when finitely many such measured inputs fix every prediction to every
            order.
          </p>
          <p>
            Power counting says when to expect that. If the coupling has negative mass dimension, each extra vertex
            must be compensated by more powers of the cutoff, amplitudes with ever more external lines diverge, and
            the list of needed inputs never ends. Fermi’s theory of beta decay and general relativity are both
            of this kind in four dimensions. Gerard ’t Hooft and Martinus Veltman proved in 1971–72 that gauge
            theories whose vector bosons get their masses from the Higgs mechanism are renormalisable, using
            dimensional regularisation, in which the integrals are done in d dimensions with d treated as a
            continuous variable; they shared the Nobel Prize of 1999. That result is what made the electroweak theory
            a theory one could calculate with.
          </p>
          <p>
            The bare coupling in panel 1 grows with the cutoff, and the summed one-loop formula sends it to infinity
            at a finite Λ, the Landau pole. That is a perturbative statement made where perturbation theory has
            stopped being reliable. For φ<sup>4</sup> theory in four dimensions there is independent evidence in the
            same direction, from lattice simulations and from a proof by Michael Aizenman and Hugo Duminil-Copin
            (2021) for the continuum limits of the lattice theory: with the cutoff removed entirely, the interaction
            goes away.
          </p>
          <p>
            Not everyone was content. Feynman called renormalisation “hocus-pocus” in his 1985 book <em>QED</em>, and
            Dirac never accepted it. The modern view, due above all to Kenneth Wilson, removes most of the unease:
            the cutoff stands for physics at short distances that is not yet known, bare parameters summarise it, and
            non-renormalisable terms are not forbidden but small at low energies, suppressed by powers of E/M (See
            also: The Renormalisation Group).
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            Loop integrals grow with the cutoff as a power set by counting momenta: Λ<sup>d−2</sup> for the mass shift
            in φ<sup>4</sup> theory, a logarithm for scattering in four dimensions.
          </li>
          <li>
            Parameters in the action are not observables; hold them fixed while the cutoff changes and every
            prediction drifts.
          </li>
          <li>
            Fix a few measured quantities instead and the bare parameters run with the cutoff while all other
            predictions converge.
          </li>
          <li>
            Couplings of zero or positive mass dimension need finitely many inputs; those of negative dimension need
            new ones at each order in E/M, and are still predictive far below M.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
