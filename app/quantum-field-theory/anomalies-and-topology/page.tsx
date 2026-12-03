import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WindingOnALattice } from '@/components/QFT/Anomalies/WindingOnALattice';
import { LevelsCrossingZero } from '@/components/QFT/Anomalies/LevelsCrossingZero';
import { WhatAnomaliesDecide } from '@/components/QFT/Anomalies/WhatAnomaliesDecide';

export const metadata: Metadata = {
  title: 'Anomalies and Topology | Quantum Field Theory | MathAtlas',
  description:
    'Some symmetries of the classical equations cannot survive quantisation, and the amount by which they fail is a whole number fixed by the topology of the gauge field. Wind a lattice gauge field and try to unwind it, watch energy levels cross zero as a flux is threaded, check the index theorem by diagonalising a Dirac operator, and see how anomalies fix the pion’s lifetime and the charges of the quarks.',
};

export default function AnomaliesAndTopologyPage() {
  return (
    <QFTPageLayout slug="anomalies-and-topology">
      <PageHeader title="Anomalies and Topology" theme="violet">
        <p>
          Some conservation laws are too good to survive. A symmetry of the classical equations can be impossible to
          keep once the field is quantised, and the amount by which it fails is not a small correction but a whole
          number, fixed by the topology of the gauge field. Those integers set the rate at which the neutral pion
          decays, and they are why the electron’s charge exactly balances the proton’s.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Winding Number on a Lattice"
          theme="violet"
          description={
            <p>
              Set the uniform flux and add smooth noise: Q does not move. Raise the rough noise until it jumps, paint
              gauge transformations over the lattice, then slide β up and watch the simulated charge freeze.
            </p>
          }
        />
        <WindingOnALattice />
        <DeepDive title="An Integer That Small Changes Cannot Alter" accentColor="violet">
          <p>
            In the continuum the quantity the demo computes is Q = (1/2π) ∫ F d<sup>2</sup>x, the total flux of the
            gauge field through the torus in units of the flux quantum (the charge is absorbed into the field). It is
            the first Chern number of the gauge field, and it is an integer for every field on a closed surface, for
            the same reason as on the lattice: the field must match itself round each cycle of the torus up to a gauge
            transformation, and a phase can only wind a whole number of times. No continuous change of the field can
            alter an integer, so the fields fall into sectors labelled by Q.
          </p>
          <p>
            In four dimensions the analogue for the gauge fields of the strong and weak forces is Q = (1/32π
            <sup>2</sup>) ∫ F<sub>μν</sub>
            <sup>a</sup> F̃<sub>μν</sub>
            <sup>a</sup> d<sup>4</sup>x, with the coupling absorbed into the field. Alexander Belavin, Alexander
            Polyakov, Albert Schwartz and Yuri Tyupkin found the field of Q = 1 with the least action in 1975, the
            instanton. Because the sectors cannot be joined by small deformations, the path integral is a sum over
            them, and nothing forbids weighting sector Q by a phase e<sup>iθQ</sup>. The angle θ is a parameter of the
            theory that no diagram of perturbation theory can see (Callan, Dashen and Gross; Jackiw and Rebbi, 1976);
            the third demo returns to it.
          </p>
          <p>
            On a lattice there is no topology in the strict sense, because any set of link phases can be turned
            continuously into any other. Martin Lüscher showed in 1982 how to define the charge geometrically, as
            here, and that it is well defined and stable for fields whose plaquettes are all close enough to the
            identity. The demo’s bound is the two-dimensional U(1) version of that statement. The exact distribution
            of Q that the simulation is checked against is special to two dimensions, where the plaquettes are
            independent; it is a theorem about this toy model, not a property of QCD.
          </p>
          <p>
            Topological freezing is a practical obstacle rather than a matter of principle. An algorithm that changes
            the field a little at a time can change Q only by passing through rough fields, which the weight
            suppresses more and more strongly as the lattice becomes finer. In lattice QCD the autocorrelation time of
            the topological charge is observed to grow steeply as the spacing is reduced; one remedy in use is to give
            the lattice open boundaries in time, so that charge can flow in and out (Lüscher and Schaefer, 2011).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Levels Crossing Zero"
          theme="violet"
          description={
            <p>
              Thread a flux through the ring and count the levels that cross zero energy, first with Wilson fermions
              and then with naive ones. In the second panel, choose a winding number and compare it with the number of
              eigenvalues that cross.
            </p>
          }
        />
        <LevelsCrossingZero />
        <DeepDive title="The Anomaly, the Index Theorem and the Lattice" accentColor="violet">
          <p>
            For a massless fermion the classical equations conserve the numbers of right-handed and left-handed
            particles separately. In 1969 Stephen Adler, and John Bell with Roman Jackiw, found that the quantum theory
            does not: in a background field the axial current obeys ∂<sub>μ</sub>j<sub>5</sub>
            <sup>μ</sup> = (e/π) E in one space dimension, and (e<sup>2</sup>/2π<sup>2</sup>) E·B per flavour in three.
            The first of these is what the ring shows: one flux quantum is ∫ E dx dt = 2π/e, and the chiral charge
            changes by exactly 2. The result is exact, not the first term of a series (the Adler–Bardeen theorem,
            1969). The levels are not created at zero energy; they arrive from the bottom of the filled sea, so the
            effect is tied to how the theory is defined at the shortest distances, and yet its size does not depend on
            the details.
          </p>
          <p>
            Kazuo Fujikawa gave the cleanest explanation in 1979. The classical action is symmetric under chiral
            rotations, but the path integral also contains the measure over the fermion field, and no definition of
            the measure is invariant under both gauge and chiral transformations. The mismatch is governed by the zero
            modes of the Dirac operator, and the index theorem of Michael Atiyah and Isadore Singer (1963) says that
            the number of right-handed minus left-handed zero modes equals the topological charge of the gauge field,
            up to a sign convention. That is the equality checked in the second panel, where the zero modes appear as
            eigenvalues of H(m) crossing zero.
          </p>
          <p>
            Holger Nielsen and Masao Ninomiya proved in 1981 that the ring’s first lesson is general: a lattice
            fermion action that is local, translation invariant and exactly chirally symmetric in the usual sense
            always describes equal numbers of right-handed and left-handed species. The doublers are not a flaw in a
            particular discretisation. Any regulator that removes them must break the symmetry, which is the anomaly
            seen from the lattice’s side. Wilson’s term does it by brute force and the price is paid in simulations,
            where the quark mass must be tuned.
          </p>
          <p>
            The way round came from an old paper. Paul Ginsparg and Kenneth Wilson (1982) wrote down the mildest
            possible breaking of chiral symmetry on a lattice; Herbert Neuberger’s overlap operator (1998) satisfies
            their relation, and Lüscher showed the same year that it has an exact, modified chiral symmetry with the
            correct anomaly. The overlap operator is 1 + γ<sub>5</sub> sign(H(m)), built from the sign of exactly the
            matrix diagonalised here, and its index is, up to sign, the spectral flow the panel counts. The demo is a toy in two
            dimensions with the group U(1), the setting of Julian Schwinger’s model of 1962; in lattice QCD the same
            matrices have hundreds of millions of rows.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Anomalies Decide"
          theme="violet"
          description={
            <p>
              Change the number of colours and watch the pion’s predicted decay rate leave the measured band. Edit a
              hypercharge until the anomaly sums fail, press Solve, then slide θ down until the neutron is allowed.
            </p>
          }
        />
        <WhatAnomaliesDecide />
        <DeepDive title="Anomalies That Must Cancel and Anomalies That Are Seen" accentColor="violet">
          <p>
            There are two kinds of anomaly and they have opposite meanings. If the broken symmetry is a global one,
            the anomaly is a physical effect. The neutral pion is the example: by a result of David Sutherland and
            Martinus Veltman (1967) its decay to two photons would be strongly suppressed if the axial current were
            conserved, and the anomaly supplies the rate that is observed. The prediction in the demo has no free
            parameters, and it agrees with the measurement of the PrimEx experiment (2020) to within its error of about
            1.5 per cent. The same anomaly, in the strong interaction’s own gauge field, explains why the η′ meson is
            so much heavier than the pion (’t Hooft, 1976; Witten and Veneziano, 1979).
          </p>
          <p>
            If the symmetry is a gauge symmetry, an anomaly is fatal: the gauge field couples to a current that is not
            conserved, and the theory loses unitarity or renormalisability. So the anomalies of the Standard Model’s
            gauge symmetries must cancel, and they do, generation by generation, between quarks and leptons (Bouchiat,
            Iliopoulos and Meyer; Gross and Jackiw, 1972). The cancellation ties the quark charges to the lepton
            charges and to the number of colours. It is a consistency condition that the theory satisfies, not an
            explanation of why nature chose this set of fields; grand unified theories offer one, and are unconfirmed.
          </p>
          <p>
            Anomalies are also one of the few exact tools for strongly coupled theories. Gerard ’t Hooft argued in
            1980 that the anomalies of global symmetries computed with the fundamental fields must be reproduced by
            whatever particles appear at low energy, whether or not anyone can calculate how those particles form.
            For QCD the condition is met by the pions themselves, through a term in their effective action written
            down by Julius Wess and Bruno Zumino (1971) and understood topologically by Edward Witten (1983).
          </p>
          <p>
            The theta angle is the anomaly’s unsolved problem. The value of θ is not predicted, a chiral rotation of
            the quarks shifts it by the anomaly, and the physical combination would give the neutron an electric
            dipole moment. None has been seen: the limit of Abel and colleagues (2020) is 1.8 × 10<sup>−26</sup> e cm.
            Roberto Peccei and Helen Quinn proposed in 1977 a new symmetry that relaxes θ to zero, and Steven Weinberg
            and Frank Wilczek pointed out the next year that it implies a new light particle, the axion. Searches
            continue; none has found it.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            A gauge field on a closed surface has an integer winding number that no smooth deformation or gauge
            transformation can change.
          </li>
          <li>
            Threading one flux quantum carries one right-mover out of the filled sea and one left-mover into it:
            chiral charge is not conserved, by exactly 2.
          </li>
          <li>
            The number of Dirac eigenvalues crossing zero equals the winding number, and a lattice can keep chiral
            symmetry only by doubling its fermions.
          </li>
          <li>
            Anomalies fix the neutral pion’s lifetime, force the quark and lepton charges to balance, and leave the
            smallness of θ unexplained.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
