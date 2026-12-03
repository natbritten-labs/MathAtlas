import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SamplingTheVacuum } from '@/components/QFT/Vacuum/SamplingTheVacuum';
import { VacuumCorrelations } from '@/components/QFT/Vacuum/VacuumCorrelations';
import { CasimirEffect } from '@/components/QFT/Vacuum/CasimirEffect';

export const metadata: Metadata = {
  title: 'The Vacuum Is Not Empty | Quantum Field Theory | MathAtlas',
  description:
    'The lowest-energy state of a quantum field still fluctuates everywhere. Draw samples of the vacuum and see why only averages over regions are meaningful, measure a particle’s mass from how fast vacuum correlations die away, and compute the Casimir force by subtracting one infinite energy from another with four different cutoffs.',
};

export default function TheVacuumPage() {
  return (
    <QFTPageLayout slug="the-vacuum">
      <PageHeader title="The Vacuum Is Not Empty" theme="violet">
        <p>
          The state of lowest energy is not a field sitting quietly at zero. Every mode keeps its zero-point motion,
          so the value of the field at any place is uncertain, and uncertain in a correlated way: what it does here
          says something about what it does over there. Those correlations carry the mass of the particle, and they
          are real enough to push two metal plates together.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Sampling the Vacuum"
          theme="violet"
          description={
            <p>
              Press New sample a few times, then move the disc over the picture and shrink its radius: the smaller the
              region, the more wildly its average swings. Slide the mass to change the size of the blobs.
            </p>
          }
        />
        <SamplingTheVacuum />
        <DeepDive title="A Gaussian in Every Mode, and Why a Point Is Too Small" accentColor="violet">
          <p>
            A free field is a set of independent oscillators, one per Fourier mode (See also: From Oscillators to
            Fields). The ground state of an oscillator of frequency ω is a Gaussian of variance 1/(2ω), so the vacuum
            is a Gaussian wavefunctional of the whole field with a different width for each mode: Ψ[φ] ∝ exp(−½ Σ
            <sub>k</sub> ω<sub>k</sub> |φ<sub>k</sub>|<sup>2</sup>). Long waves are loose, short waves are stiff, and
            nothing in the state changes with time. In imaginary time the same statistics become those of a Gaussian
            random field whose covariance in momentum space is 1/(p<sup>2</sup> + m<sup>2</sup>); that is the
            distribution the demo draws from, on a lattice where p<sup>2</sup> becomes 4 sin<sup>2</sup>(p/2) in each
            direction.
          </p>
          <p>
            The variance at a single point is the sum of 1/(p<sup>2</sup> + m<sup>2</sup>) over every mode, and there
            are too many short-wavelength modes for it to converge. With lattice spacing a it grows as (1/2π) ln(1/a)
            in two dimensions, as 1/a in three and as 1/a<sup>2</sup> in four. This is the first ultraviolet
            divergence of field theory, and it is harmless once the question is put properly. A field averaged over a
            region does not respond to waves much shorter than the region, so its variance is finite and has a
            continuum limit. The exact curve in the demo is that statement: a sum over modes weighted by the Fourier
            transform of the disc.
          </p>
          <p>
            Mathematically, a quantum field is not an operator at each point but an operator-valued distribution:
            something that gives an operator only after it has been integrated against a smooth function. That is how
            Arthur Wightman’s axioms of the 1950s define a field. The demo is a toy, a free scalar in two Euclidean
            dimensions; in an interacting theory in four dimensions the same short-distance behaviour is where
            renormalisation begins (See also: Infinities and Renormalisation).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Vacuum Correlations"
          theme="violet"
          description={
            <p>
              Press Run and watch the measured points close in on the exact curve as samples accumulate. Slide the
              mass and see the mass read from the decay follow it, then drag disc B away from disc A and watch their
              correlation fade.
            </p>
          }
        />
        <VacuumCorrelations />
        <DeepDive title="A Mass Is a Correlation Length" accentColor="violet">
          <p>
            The two-point function ⟨φ(0) φ(x)⟩ is the most important object in the theory: it is the propagator of
            the lessons that follow (See also: Propagators and Forces). For the free field in two Euclidean dimensions
            it is K<sub>0</sub>(mr)/(2π), which behaves like −ln(mr)/(2π) at short distance and like
            e<sup>−mr</sup>/√(8πmr) at long distance. Summing the field over a whole slice of space removes the prefactor and leaves
            a pure exponential e<sup>−Et</sup>, which is why lattice calculations measure masses from slices.
          </p>
          <p>
            The exponential decay is general. The spectral representation of Gunnar Källén (1952) and Harry Lehmann
            (1954) writes the two-point function of any field theory satisfying the standard assumptions as a sum of
            free propagators over the masses of the states the field can create, so at long distance it falls as e
            <sup>−mr</sup> with m the mass of the lightest of them. A massless field has no such scale and its
            correlations fall only as a power of the distance. In everyday units the correlation length is ξ = ħ/(mc),
            the particle’s reduced Compton wavelength: about 1.4 femtometres for the pion.
          </p>
          <p>
            In lattice QCD this is the method by which hadron masses are computed: sample gauge and quark fields on a
            four-dimensional lattice, measure a slice correlator, and read the mass from the plateau of the effective
            mass, with jackknife or bootstrap errors as here. What the demo leaves out is everything that makes the
            real calculation hard: interacting fields that must be sampled by Markov chains, signals that sink into
            the noise at large times, and extrapolations in the lattice spacing and volume.
          </p>
          <p>
            The correlation between the two discs is a statement about Euclidean samples. In the real-time theory the
            corresponding fact is that the vacuum is an entangled state of the field in any region and the field
            outside it; this holds across every boundary and is tied to a general result, the Reeh–Schlieder theorem
            (1961).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Casimir Effect"
          theme="violet"
          description={
            <p>
              Slide the cutoff up and watch the energy between the plates grow without limit while the difference
              between two plate positions stops moving. Switch regulators to see which numbers change, then drag the
              pinned site of the chain.
            </p>
          }
        />
        <CasimirEffect />
        <DeepDive title="Infinity Minus Infinity, Done Carefully" accentColor="violet">
          <p>
            With weight g(ω/Λ) the regulated energy between the plates is ½ Σ ω<sub>n</sub> g(ω<sub>n</sub>/Λ), and
            the Euler–Maclaurin formula expands it for large Λ as (Λ<sup>2</sup>L/2π) ∫ u g(u) du − π/(24L) + terms
            that vanish as Λ → ∞. The first term depends on the regulator (the integral is 1 for the exponential, ½
            for the Gaussian, √π/4 for the quartic) but it is proportional to L, so it is the same energy per unit
            length inside and outside the plates and cancels from any question about where a plate sits. The second
            term comes from the −1/12 in the Euler–Maclaurin formula, the same number as the zeta-function value
            ζ(−1) = −1/12, and it does not know which regulator was used. The force is −π/(24L<sup>2</sup>). The
            formula needs a smooth weight: for a sharp cut it fails, and the demo shows the consequence. That one
            number survives every reasonable way of cutting off the sum is the first example of renormalisation (See
            also: Infinities and Renormalisation).
          </p>
          <p>
            Hendrik Casimir predicted the effect in 1948 for the electromagnetic field between two uncharged
            conducting plates. The first precise measurements were made by Steve Lamoreaux (1997), with a torsion
            pendulum, and by Umar Mohideen and Anushree Roy (1998), with an atomic force microscope; both used a
            sphere and a plate, since two plates are hard to keep parallel. Real plates are not perfect conductors,
            and corrections for finite conductivity, roughness and temperature matter in comparing theory with
            experiment.
          </p>
          <p>
            A caution about what the effect shows. The same force can be derived as the relativistic van der Waals
            attraction between the charges and currents in the two plates, with no mention of vacuum energy: Evgeny
            Lifshitz’s theory of 1956 does this for real materials, and Robert Jaffe emphasised the point in 2005. The
            force vanishes if the coupling of matter to the electromagnetic field is switched off. So the Casimir
            effect confirms that the theory’s correlations are right; it does not by itself show that zero-point
            energy is real in isolation, or that it gravitates.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            The vacuum is a stationary state in which every mode keeps its zero-point spread; samples of it are draws
            from a distribution, not frames of a film.
          </li>
          <li>
            The field at a single point has infinite variance in the continuum; only averages over regions are
            observables.
          </li>
          <li>
            Vacuum correlations fall as e<sup>−mr</sup>, so a particle’s mass can be measured from how fast they die,
            as lattice QCD does.
          </li>
          <li>
            The zero-point energy between two plates is infinite, but its dependence on their separation is finite
            and the same for every smooth cutoff: −π/(24L) on a line.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
