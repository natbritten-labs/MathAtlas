import React from 'react';
import type { Metadata } from 'next';
import { LoopQuantumGravityPageLayout } from '@/components/LoopQuantumGravity/LoopQuantumGravityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formalism } from '@/components/LoopQuantumGravity/shared/Formalism';
import { PhotonRace } from '@/components/LoopQuantumGravity/PlanckSignals/PhotonRace';
import { ConstraintLadder } from '@/components/LoopQuantumGravity/PlanckSignals/ConstraintLadder';
import { Scorecard } from '@/components/LoopQuantumGravity/PlanckSignals/Scorecard';
import { PLANCK_ENERGY_GEV, PLANCK_LENGTH } from '@/lib/loop-quantum-gravity/constants';
import { areaGap } from '@/lib/loop-quantum-gravity/spectra';
import {
  GAMMA_RAY_BURSTS,
  HUBBLE_TIME_SECONDS,
  dispersionDistanceIntegral,
  energyScaleBound,
} from '@/lib/loop-quantum-gravity/phenomenology';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'Signals from the Planck Scale | Loop Quantum Gravity | MathAtlas',
  description:
    'What a granular spacetime could do to a photon, what gamma-ray burst timing has already ruled out, why that constrains a phenomenological hypothesis rather than the theory, and an honest audit of what loop quantum gravity has and has not achieved.',
};

/** Every number quoted on this page is computed from the module's physics library. */
const BENCHMARK = GAMMA_RAY_BURSTS[0];
const BOUND_N1 = energyScaleBound(
  BENCHMARK.photonEnergyGeV,
  BENCHMARK.z,
  BENCHMARK.toleranceSeconds,
  1
);
const BOUND_N2 = energyScaleBound(
  BENCHMARK.photonEnergyGeV,
  BENCHMARK.z,
  BENCHMARK.toleranceSeconds,
  2
);
const KAPPA_1 = dispersionDistanceIntegral(BENCHMARK.z, 1);
const TRAVEL_SECONDS = dispersionDistanceIntegral(BENCHMARK.z, -1) * HUBBLE_TIME_SECONDS;
const TRAVEL_GYR = TRAVEL_SECONDS / 3.1557e16;
/** Highest centre-of-mass energy the LHC has run at, in GeV. */
const LHC_ENERGY_GEV = 1.36e4;
const LHC_RATIO = PLANCK_ENERGY_GEV / LHC_ENERGY_GEV;
const GAP = areaGap();

export default function SignalsFromThePlanckScalePage() {
  return (
    <LoopQuantumGravityPageLayout slug="signals-from-the-planck-scale">
      <PageHeader title="Signals from the Planck Scale" theme="emerald">
        <p>
          Loop quantum gravity has made no confirmed prediction, and neither has any other
          approach to quantum gravity. This lesson shows what the data can reach, what it has
          ruled out, and what is still broken.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Two Photons and Ten Billion Years"
          theme="emerald"
          description={
            <p>
              A high-energy and a low-energy photon leave the same burst together. Choose the
              burst, the photon energy, the scale E<sub>QG</sub>, and whether the effect is
              linear or quadratic in the energy, then slide E<sub>QG</sub> downward and watch
              the model die.
            </p>
          }
        />
        <PhotonRace />
        <DeepDive title="Amplification Is the Only Strategy" accentColor="emerald">
          <p>
            Loop quantum gravity has made no confirmed prediction. No experiment has tested it, and
            none currently planned would decisively confirm or refute it. That sentence should be
            read without softening, and it should also be read without triumph, because it is true
            of every approach to quantum gravity that anyone is working on. The reason is
            arithmetic rather than sociology: the Planck energy is about{' '}
            {LHC_RATIO.toExponential(1)} times the energy the LHC collides protons at, which is
            fifteen orders of magnitude, and no accelerator anyone can imagine closes that gap.
          </p>
          <p>
            What can be done instead is amplification. Take an effect whose relative size is some
            power of E/E<sub>P</sub>, a number around 10<sup>-19</sup> for the most energetic
            photons we ever see, and give it billions of years to accumulate. That is the entire
            strategy, and there are only two places it has been carried out with real data: the
            arrival times of gamma-ray burst photons that have crossed a cosmological distance, and
            the primordial power spectrum, where the largest angular scales carry modes that left
            the horizon closest to the beginning.
          </p>
          <p>
            Suppose granularity leaves a mark on how light propagates. The standard way to
            parametrise it is to let the vacuum dispersion relation pick up a correction
            suppressed by some power of the ratio of the photon energy to an unknown scale
            E<sub>QG</sub>. Differentiate and you get a group velocity that depends on energy:
            colours travel at slightly different speeds, and the vacuum behaves faintly like a
            dispersive medium. For a 31 GeV photon and E<sub>QG</sub> at the Planck energy the
            fractional speed difference is about 10<sup>-18</sup>, which is not a number any
            laboratory will measure.
          </p>
          <p>
            Distance is what rescues it. Over a cosmological baseline the tiny velocity difference
            integrates into a time difference, and the integral is not merely the light-travel
            time: because the photon was blueshifted in the past, the effect accumulates
            preferentially at high redshift, and the weighting carries a factor of (1+z)
            <sup>n</sup>. Jacob and Piran wrote the correct expression down in 2008. For{' '}
            {BENCHMARK.name} at z = {BENCHMARK.z} the linear-order integral comes to{' '}
            {KAPPA_1.toFixed(3)} in units of the Hubble time, so the lever arm is roughly the age
            of the universe.
          </p>
          <p>
            The catch is the same one that limits every timing measurement: you are comparing the
            arrival of a high-energy photon with the arrival of the low-energy emission, and the
            source itself may not have emitted them simultaneously. Nobody has a first-principles
            model of when a gamma-ray burst releases its hardest photons. That intrinsic emission
            lag, not the timing precision of the detector, is the dominant systematic, and the
            second demo lets you see how much the answer depends on it.
          </p>
          <Formalism>
            <MathText>{`Modified dispersion relation, to leading order in the suppression:

  E² = p²c² [ 1 ∓ (E/E_QG)^n ]        n = 1 or 2, sign = subluminal/superluminal

  ⟹ v(E) = ∂E/∂p ≈ c [ 1 ∓ (n+1)/2 (E/E_QG)^n ]

The relative speed defect for a 31 GeV photon at E_QG = E_P, n = 1:

  (n+1)/2 · E/E_P = 1 · 31/${PLANCK_ENERGY_GEV.toExponential(3)} ≈ ${(31 / PLANCK_ENERGY_GEV).toExponential(2)}

Jacob-Piran (2008): the delay accumulated over a cosmological baseline

  Δt = (n+1)/2 · (E/E_QG)^n · (1/H₀) ∫₀^z (1+z')^n dz' / E(z')
       with E(z) = √(Ω_m(1+z)³ + Ω_Λ),  Ω_m = 0.315, Ω_Λ = 0.685

  the (1+z')^n weight is the whole trick: the effect piles up where the
  photon was blueshifted, so it beats the plain light-travel distance.

For ${BENCHMARK.name}:   z = ${BENCHMARK.z}
  κ₁ = ∫₀^z (1+z')dz'/E(z') = ${KAPPA_1.toFixed(4)}
  1/H₀ = ${HUBBLE_TIME_SECONDS.toExponential(3)} s
  light travel time = ${TRAVEL_GYR.toFixed(2)} Gyr

Inverting an observed arrival window Δt_obs into a floor on the scale:

  E_QG > E [ (n+1)/2 · κ_n/(H₀ Δt_obs) ]^(1/n)`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What the Bursts Actually Bound"
          theme="emerald"
          description={
            <p>
              Each burst that has been seen puts a floor under E<sub>QG</sub>: the linear bars
              cross the Planck line, the quadratic ones are eight decades short. Drag the
              arrival window to see how much rests on an astrophysical assumption.
            </p>
          }
        />
        <ConstraintLadder />
        <DeepDive title="What the Null Result Does and Does Not Say" accentColor="emerald">
          <p>
            The first of those has produced a genuine, publishable constraint. Fermi saw a{' '}
            {BENCHMARK.photonEnergyGeV} GeV photon from {BENCHMARK.name}, a short burst at redshift{' '}
            {BENCHMARK.z}, arrive within about {BENCHMARK.toleranceSeconds} seconds of the trigger
            after {TRAVEL_GYR.toFixed(1)} billion years of travel. That pushes the energy scale of
            any linear-in-energy vacuum dispersion above{' '}
            {(BOUND_N1 / PLANCK_ENERGY_GEV).toPrecision(3)} times the Planck energy. It is a
            beautiful measurement. It is also, and this is the point of the first half of this
            lesson, not a test of loop quantum gravity, because loop quantum gravity does not
            unambiguously predict the effect being constrained.
          </p>
          <p>
            The bound is real and it matters. Linear-in-energy Lorentz violation at the Planck
            scale was, for about fifteen years, the standard thing people said quantum gravity
            might do, and the standard reason for saying it was that a minimum length ought to
            behave like a lattice spacing and a lattice spacing picks a frame. The data have
            closed that off. From {BENCHMARK.name} alone the linear-order scale is above{' '}
            {BOUND_N1.toExponential(2)} GeV, or {(BOUND_N1 / PLANCK_ENERGY_GEV).toPrecision(3)}{' '}
            Planck energies. A null result that excludes a whole class of models is informative,
            and it is the only place where quantum gravity phenomenology has actually bitten.
          </p>
          <p>
            What it does not do is test the theory in this module. Loop quantum gravity has no
            derivation of a linear vacuum dispersion. Some model calculations, particularly in
            the semiclassical weave states studied in the late 1990s, produced such terms; others
            argue that local Lorentz invariance survives quantum geometry entirely. The reason to
            take the second view seriously is the argument made three lessons ago: the
            discreteness in this theory is discreteness of the spectrum of an operator, not a
            fixed length built into a background. The area gap of {GAP.toFixed(2)} Planck areas is
            an eigenvalue, and a boosted observer measures a different operator rather than a
            contracted version of the same one, exactly as the eigenvalues of angular momentum
            are the same integers in every frame with the rotation group entirely unbroken. So
            what the gamma-ray bursts rule out is a hypothesis quantum gravity might have
            produced, and did not have to.
          </p>
          <p>
            The quadratic case is a different story and is worth stating plainly. Suppression by
            two powers of the energy ratio throws away almost the entire lever arm: the same
            burst bounds E<sub>QG</sub> at only {BOUND_N2.toExponential(2)} GeV, about{' '}
            {(BOUND_N2 / PLANCK_ENERGY_GEV).toExponential(1)} of the Planck energy. Eight decades
            of room remain, and gamma-ray bursts will not close them, because the bound improves
            only as the square root of the observing time and the arrival windows cannot be
            tightened without understanding the sources.
          </p>
          <p>
            The other handle is cosmological. Loop quantum cosmology replaces the initial
            singularity with a bounce, and modes that left the horizon nearest the bounce carry
            the imprint of the quantum-corrected background. Those are the largest scales in the
            sky today, so the predicted signature is a modification of the primordial power
            spectrum at low multipoles, together with the non-Gaussianity and tensor-to-scalar
            behaviour that come with it. Current data neither confirm nor exclude it. Two things
            make it hard. The largest angular scales are exactly where cosmic variance is worst,
            because there are only a handful of independent modes to measure, so the error bars
            cannot be shrunk by building a better telescope. And the size of the predicted effect
            depends on how much expansion happened between the bounce and the start of inflation,
            which the theory does not fix, so a null result constrains a corner of a parameter
            space rather than the framework.
          </p>
          <Formalism label="Show the numbers">
            <MathText>{`The benchmark constraint, recomputed from the burst data:

  ${BENCHMARK.name}:  z = ${BENCHMARK.z},  E_γ = ${BENCHMARK.photonEnergyGeV} GeV,  |Δt| ≲ ${BENCHMARK.toleranceSeconds} s

  n = 1:  E_QG > ${BOUND_N1.toExponential(3)} GeV = ${(BOUND_N1 / PLANCK_ENERGY_GEV).toFixed(3)} E_P
  n = 2:  E_QG > ${BOUND_N2.toExponential(3)} GeV = ${(BOUND_N2 / PLANCK_ENERGY_GEV).toExponential(2)} E_P

  E_P = ${PLANCK_ENERGY_GEV.toExponential(4)} GeV,  ℓ_P = ${PLANCK_LENGTH.toExponential(4)} m
  LHC:  ${LHC_ENERGY_GEV.toExponential(2)} GeV  ⟹  E_P/E_LHC ≈ ${LHC_RATIO.toExponential(1)}

What is being bounded, stated precisely:

  hypothesis H(n, E_QG):  v(E) = c[1 − (n+1)/2 (E/E_QG)^n] in a preferred frame
  observation:            excludes H(1, E_QG) for E_QG ≲ E_P
  loop quantum gravity:   does not entail H(n, E_QG) for any n

  So: H is falsifiable and partly falsified. LQG is neither.

Why discreteness need not mean a preferred frame:

  spec(Â) is the spectrum of an operator, and a boost changes which
  operator you measure, not the spectrum of the one you did — compare
  spec(Ĵ_z) = {−j,…,j} in every frame, rotation group unbroken.
  Area gap = 4√3πγ ℓ_P² = ${GAP.toFixed(4)} ℓ_P², an eigenvalue, not a length in a lattice.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Scorecard"
          theme="emerald"
          description={
            <p>
              Filter fourteen claims by status to see the shape of the programme, and open the
              comparison panel for the trade against string theory.
            </p>
          }
        />
        <Scorecard />
        <DeepDive title="What Is Broken, and What Would Fix It" accentColor="emerald">
          <p>
            The second half of the lesson is the audit. This is the last page of the module, and the
            right way to end it is not with a flourish but with a list: what has been proved, what
            has been partly shown, what is genuinely open, and what critics have pressed hardest on.
            The programme has real results and real holes, and a reader who has come this far
            deserves to know exactly which is which.
          </p>
          <p>
            The most serious problem is the semiclassical limit. Nobody has shown, in a controlled
            way, that this theory contains general relativity at low energies. There is real
            progress to weigh against that: the large-spin asymptotics of the spin foam vertex
            reproduce the Regge action, which is the correct discrete form of the
            Einstein-Hilbert action, and the graviton two-point function computed from a boundary
            amplitude has the expected falloff. But asymptotics of one vertex is not a continuum
            limit, refining the triangulation is uncontrolled, and there are results suggesting
            the amplitude may be dominated by flat configurations in the regime that matters. Any
            claim that the theory reduces to general relativity is currently a well-supported
            hope.
          </p>
          <p>
            Next to it sits the Hamiltonian constraint. Thiemann&rsquo;s operator exists and is
            finite, which was a genuine achievement after thirty years of the Wheeler-DeWitt
            equation resisting definition. It is also not unique: the attachment of the new loop,
            the spin it carries, the operator ordering and the regularisation of the inverse triad
            are all choices that no principle fixes, and different choices give different
            theories. The criticism that the resulting dynamics may fail to propagate has been
            pressed since the early 2000s and has not been answered. The dynamics of loop quantum
            gravity is not pinned down.
          </p>
          <p>
            Then the shorter list. Whether the canonical and covariant formulations are the same
            theory is unproven; their boundary states match, which is suggestive and no more.
            Matter can be coupled but is entirely unconstrained, so the theory explains nothing
            about the particle content. The Barbero-Immirzi parameter is fixed by the black hole
            entropy calculation rather than predicted, which makes that celebrated result a
            calibration in part. And Freidel and Speziale showed that generic states are twisted
            geometries, in which glued faces agree on area but not on shape, so the picture of
            space as a tidy packing of polyhedra is the special case rather than the rule.
          </p>
          <p>
            Against that, what the programme delivers is not small. Background independence is
            maintained from the first line to the last, with no metric ever fixed. The kinematical
            theory is finite and its representation is essentially unique, which is a theorem with
            no counterpart in ordinary quantum field theory. Area and volume come out discrete
            because the operators say so, not because anyone put a lattice in. The Big Bang
            singularity is replaced by a bounce in every model that can actually be solved.
            Horizon entropy proportional to area falls out of an explicit state count. And it
            achieves all of this in four dimensions, with no supersymmetry, no extra dimensions
            and no landscape of vacua.
          </p>
          <p>
            The comparison with string theory is a comparison of bets, not of evidence. String
            theory bet on unification and accepted a fixed background, and has extraordinary
            mathematical results and a landscape problem to show for it. Loop quantum gravity bet
            on background independence and gave up unification, and has a rigorous kinematics and
            an unsolved dynamics to show for it. Neither has been tested. Anyone declaring a
            winner is expressing a preference about which bet is more likely to pay, and that is
            worth saying out loud rather than dressing up as a result.
          </p>
          <p><strong>What would settle it.</strong> A controlled continuum limit that produces the graviton and the Einstein equations; a principle that fixes the Hamiltonian constraint; a derivation of loop quantum cosmology from the full theory; or, on the experimental side, a low-multipole feature in the primordial spectrum matching a bounce, or a robust quadratic-order dispersion signal. Until one of those lands, this is a serious research programme with a rigorous kinematics, an unfinished dynamics, and no data.</p>
          <Formalism label="Show the open problems">
            <MathText>{`Stated as precisely as they can honestly be stated:

  1. Semiclassical / continuum limit.  OPEN, and the worst one.
     Have:  lim_{j→∞} A_vertex ~ cos(S_Regge) + ...   (Barrett et al 2009,
            extending Ponzano-Regge 1968)
     Want:  a controlled refinement limit of Σ_{foams} A[foam] reproducing
            the Einstein-Hilbert action on smooth geometries.
     Obstruction: flatness problem — the amplitude may be dominated by
            flat configurations as the triangulation is refined.

  2. Hamiltonian constraint.  OPEN.
     Have:  Ĥ finite and well defined on the diffeo-invariant space
            (Thiemann 1996), with [Ĥ, Ĥ] → 0 in a weak sense.
     Want:  a principle that fixes the regularisation, and a proof that
            the classical limit is the ADM Hamiltonian.
     Ambiguities: loop attachment, spin of the added loop, ordering,
            the inverse-triad regularisation (Thiemann's trick).

  3. Canonical ≟ covariant.  OPEN.
     Have:  spin networks as spin foam boundary states; EPRL 2008 built
            to match the canonical kinematics.
     Want:  Σ_{foams} A[foam] derived from exp(iĤ) or from a projector
            onto ker Ĥ.

  4. Matter.  UNCONSTRAINED.
     Fermions, Yang-Mills and scalars couple, and the coupled constraints
     stay finite. Nothing selects the Standard Model.

  5. Barbero-Immirzi.  CALIBRATED, NOT PREDICTED.
     γ drops out of the classical vacuum equations; every geometric
     eigenvalue scales with γ; γ ≈ 0.2375 is fixed by S = A/4.

  6. Twisted geometries.  OPEN (Freidel-Speziale 2010).
     Generic states: shared faces match in area but not in shape, so
     they are not Regge geometries. Whether this washes out in the
     continuum limit is unknown.

  7. Experiment.  NO PREDICTION CURRENTLY TESTABLE.
     Dispersion bounds constrain H(n, E_QG), which LQG does not entail.
     LQC power-spectrum effects sit at multipoles where cosmic variance
     dominates.`}</MathText>
          </Formalism>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>No experiment has tested loop quantum gravity, and none currently planned would settle it.</li>
          <li>Gamma-ray bursts bound linear-order dispersion above the Planck energy, but the theory does not unambiguously predict that effect.</li>
          <li>The quadratic case is wide open: its bound sits eight decades below the Planck energy.</li>
          <li>The kinematics is rigorous; the dynamics and the semiclassical limit are unfinished.</li>
        </ul>
      </SummaryCard>
    </LoopQuantumGravityPageLayout>
  );
}
