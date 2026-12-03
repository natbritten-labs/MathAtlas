import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { EffectiveTheories } from '@/components/QFT/StateOfPlay/EffectiveTheories';
import { TheoryAgainstExperiment } from '@/components/QFT/StateOfPlay/TheoryAgainstExperiment';
import { WhatNobodyHasProved } from '@/components/QFT/StateOfPlay/WhatNobodyHasProved';

export const metadata: Metadata = {
  title: 'What Is a Quantum Field Theory? | Quantum Field Theory | MathAtlas',
  description:
    'Quantum field theory makes the most accurate predictions in science, and nobody can say with mathematical precision what it is. See why approximately right theories work, check a sourced scoreboard of predictions against measurements, and explore the map of what has and has not been proved.',
};

export default function WhatIsAQuantumFieldTheoryPage() {
  return (
    <QFTPageLayout slug="what-is-a-quantum-field-theory">
      <PageHeader title="What Is a Quantum Field Theory?" theme="violet">
        <p>
          Quantum field theory makes the most accurate predictions in all of science, and nobody can say with
          mathematical precision what it is. This lesson takes stock: why theories that are only approximately right
          work so well, how the predictions stand against experiment today, and which of the things physicists do
          every day have never been proved to make sense.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Effective Theories"
          theme="violet"
          description={
            <p>
              Slide the energy until Fermi’s theory of the weak force parts company with W-boson exchange, then drag
              the marker up the ladder to see which description applies at each energy and what it has hidden. In
              the last panel, choose the scale where the Standard Model itself gives way.
            </p>
          }
        />
        <EffectiveTheories />
        <DeepDive title="Wilson’s Point of View" accentColor="violet">
          <p>
            Until the 1970s a quantum field theory was judged by whether it was renormalisable: whether its
            infinities could be absorbed into a finite list of parameters. Kenneth Wilson’s renormalisation group
            turned that round (See also: The Renormalisation Group). Every quantum field theory in use is an
            effective theory, a description of physics below some energy Λ in terms of the particles light enough to
            appear there. Whatever happens above Λ is not ignored. It is summarised in the values of the theory’s
            parameters, and in extra interaction terms suppressed by powers of E/Λ.
          </p>
          <p>
            Fermi’s theory is the model case. Expanding the W propagator g<sup>2</sup>/(q<sup>2</sup> − M<sub>W</sub>
            <sup>2</sup>) for small q gives a constant, −g<sup>2</sup>/M<sub>W</sub>
            <sup>2</sup>, with corrections of relative size q<sup>2</sup>/M<sub>W</sub>
            <sup>2</sup>. The constant is Fermi’s contact interaction, G<sub>F</sub>/√2 = g<sup>2</sup>/8M<sub>W</sub>
            <sup>2</sup>; its coupling has the dimensions of an inverse energy squared, which makes the theory
            non-renormalisable, and which is also a measurement of the scale where it must fail. The demo’s
            unitarity limit is a tree-level statement about one process, ν<sub>μ</sub>e → μν<sub>e</sub>, in one
            partial wave: the theory cannot be trusted beyond about 600 GeV, and the W boson appears well before
            that.
          </p>
          <p>
            Seen this way, non-renormalisable terms are not a disease. They are the expected small corrections, and
            at energies far below Λ only the renormalisable terms are large enough to notice. That explains why the
            theories found first were renormalisable ones: “renormalisable” turned from a criterion of truth into a
            statement about low energies. Applied to the Standard Model, the same logic predicts corrections from
            whatever lies beyond it. Steven Weinberg showed in 1979 that exactly one such term is suppressed by a
            single power of Λ, and its only effect is to give neutrinos small masses, which were established by
            oscillation experiments about twenty years later.
          </p>
          <p>
            Even gravity fits. General relativity, quantised as an effective field theory, makes well-defined
            predictions at low energy, including quantum corrections to Newton’s law that are far too small to
            measure (John Donoghue, 1994), and it fails only near the Planck scale. The two rose-coloured puzzles in
            the last panel are where the reasoning does not work: the estimates of what would be natural for the
            vacuum energy and for the Higgs mass are wrong by enormous factors, and nobody knows why. Those
            estimates are expectations, not theorems.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Theory Against Experiment"
          theme="violet"
          description={
            <p>
              Each row is one prediction set against one measurement, placed by how many standard deviations
              separate them. Tap a row for its numbers, history and sources, and use the filters to pick out the
              tensions and the discrepancies that went away.
            </p>
          }
        />
        <TheoryAgainstExperiment />
        <DeepDive title="What Five Sigma Means, and Why Tensions Come and Go" accentColor="violet">
          <p>
            The pull is the difference between measurement and prediction divided by their combined uncertainty. If
            both uncertainties are Gaussian and correctly estimated, a pull beyond five standard deviations in one
            direction happens by chance about once in 3.5 million tries, and particle physics uses that as its
            threshold for a discovery. The threshold is high for three reasons the scoreboard illustrates.
            Systematic errors are estimates, not measurements, and can be wrong: the 2021 value of R(K) moved when
            a background from misidentified hadrons was reassessed. Many quantities are measured, so some will
            fluctuate by three standard deviations (the look-elsewhere effect). And the prediction can be as hard
            as the experiment.
          </p>
          <p>
            The muon’s magnetic moment is the case study. Its prediction needs the hadronic vacuum polarisation,
            the effect of quarks and gluons on a virtual photon, which perturbation theory cannot reach. One route
            is a dispersion relation, an exact identity that converts measured rates of e<sup>+</sup>e<sup>−</sup> →
            hadrons into the number required; the other is lattice QCD, the method of the Confinement lesson at
            enormous scale. With the first route, the Fermilab measurements of 2021 and 2023 stood more than four
            standard deviations from the prediction. Lattice calculations and a new e<sup>+</sup>e<sup>−</sup> measurement then disagreed
            with the older data, and the Theory Initiative’s 2025 prediction, based on the lattice, agrees with the
            final Fermilab measurement. The measurement barely moved; what changed was a theoretical input
            that is itself a difficult measurement or simulation.
          </p>
          <p>
            Three kinds of calculation stand behind the “theory” column. Perturbation theory, to five loops for the
            electron’s magnetic moment, where the coupling is small. Lattice QCD, with statistical and systematic
            errors of its own, where it is not. And dispersion relations or fits, which lean on other measurements.
            The scoreboard says which was used for each row, because an agreement to twelve digits in QED and an
            agreement to a few per cent for the mass of the proton are different kinds of achievement.
          </p>
          <p>
            Some rows are not predictions at all. The Standard Model has about 19 parameters (26 with neutrino
            masses and mixings) that are measured, not derived: the Higgs mass is one, and so are the other masses,
            the couplings and the mixing angles. A test exists only where the theory relates one measurement to
            another, as it does for the W mass. The summary under the scoreboard is a statement about laboratory
            particle physics as of November 2026. The evidence that the Standard Model is incomplete comes from
            elsewhere: neutrino oscillations, astronomy and cosmology.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Nobody Has Proved"
          theme="violet"
          description={
            <p>
              Tap the squares of the map to see which field theories have been shown to exist, and read down the
              four-dimensional column. Then raise the bare coupling as far as it will go and push the cutoff away,
              and watch the interaction that survives shrink towards nothing.
            </p>
          }
        />
        <WhatNobodyHasProved />
        <DeepDive title="Constructive Field Theory and the Millennium Problem" accentColor="violet">
          <p>
            Constructive field theory is the programme, begun in the 1960s, of proving that the objects physicists
            calculate with exist: that there is a Hilbert space, a vacuum and field operators satisfying the axioms
            in the demo, with correlation functions that are those of the path integral. The usual strategy is the
            one this module has followed. Put the theory on a lattice, where the path integral is an ordinary
            integral in finitely many variables and everything is well defined; then prove that the limit of zero
            spacing and infinite volume exists and has the right properties. In two and three dimensions this was
            carried through for scalar, Yukawa and some gauge theories in the 1970s and 1980s.
          </p>
          <p>
            Four dimensions is hard for a reason the renormalisation group makes plain. In two and three dimensions
            the φ<sup>4</sup> coupling has the dimensions of a positive power of mass, so it fades at short
            distances and only a finite number of divergent diagrams need to be controlled. In four dimensions the
            interesting couplings are dimensionless, the marginal case, and whether the theory exists turns on the
            sign of a logarithm. For φ<sup>4</sup> and for QED the coupling grows at short distances; removing the
            cutoff at fixed low-energy coupling is then impossible, which is what the second panel computes at one
            loop and what Michael Aizenman and Hugo Duminil-Copin proved for one-component φ<sup>4</sup> with a
            lattice cutoff in 2021. For QED the same conclusion is an expectation, supported by lattice
            simulations and not proved.
          </p>
          <p>
            Yang–Mills theory is the exception, and the reason is asymptotic freedom (David Gross, Frank Wilczek
            and David Politzer, 1973): its coupling shrinks at short distances, so the limit of zero lattice
            spacing is approached at weak coupling, where there is some control. That is why it is expected to
            exist where φ<sup>4</sup> and QED do not. The Clay Mathematics Institute’s problem, in the official
            statement by Arthur Jaffe and Edward Witten, asks for a proof that for any compact simple gauge group a
            quantum Yang–Mills theory exists in four dimensions, satisfying axioms at least as strong as those
            listed here, and that it has a mass gap: no state other than the vacuum with energy below some positive
            Δ. Tadeusz Balaban’s work of the 1980s controls the ultraviolet side on the lattice. Nobody has
            controlled the long-distance side, where the coupling is strong and confinement happens. The recent
            results of Chandra, Chevyrev, Hairer and Shen construct a stochastic dynamics in two and three
            dimensions whose equilibrium should be the theory; in three dimensions the equilibrium itself has not
            been obtained, and four dimensions is beyond those methods at present.
          </p>
          <p>
            None of this stops anyone calculating. An effective theory with a cutoff is a perfectly well-defined
            object, and the Standard Model need not exist to arbitrarily short distances to describe every
            experiment so far. The plain summary: the theory works to twelve digits, is understood as an effective
            description, and its mathematical foundations in four dimensions remain open.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            Every quantum field theory in use is an effective theory: accurate below some energy, with the heavier
            physics hidden in a few measured parameters and in corrections suppressed by powers of E/Λ.
          </li>
          <li>
            As of November 2026 no laboratory measurement in particle physics is in confirmed disagreement with the
            Standard Model, and the famous muon discrepancy went away when its theoretical input was recalculated.
          </li>
          <li>
            The Standard Model is known to be incomplete all the same: it has no neutrino masses, no dark matter, no
            explanation of the matter–antimatter asymmetry and no gravity.
          </li>
          <li>
            No interacting quantum field theory in four dimensions has been proved to exist; φ<sup>4</sup> theory
            is proved trivial there, and Yang–Mills theory with its mass gap is an open Millennium Problem.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
