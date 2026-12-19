import React from 'react';
import type { Metadata } from 'next';
import { QFTPageLayout } from '@/components/QFT/QFTPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { AGaugeTheoryYouCanRun } from '@/components/QFT/Confinement/AGaugeTheoryYouCanRun';
import { TheStringBetweenQuarks } from '@/components/QFT/Confinement/TheStringBetweenQuarks';
import { MeltingTheString } from '@/components/QFT/Confinement/MeltingTheString';

export const metadata: Metadata = {
  title: 'Confinement on a Lattice | Quantum Field Theory | MathAtlas',
  description:
    'Quarks are never seen alone. Run a gauge theory on a lattice in your browser: check Wilson loops against the exact area law, simulate SU(2) in four dimensions until the energy of a separated pair rises with distance, heat it until the string melts, and meet the unproved Yang–Mills mass gap.',
};

export default function ConfinementPage() {
  return (
    <QFTPageLayout slug="confinement">
      <PageHeader title="Confinement on a Lattice" theme="violet">
        <p>
          Nobody has ever seen a quark on its own. The equations of the strong force are easy to write down, and
          nobody can solve them on paper; but put them on a lattice of points and a computer can sample them. Out
          comes a force between quarks that does not weaken with distance, and a million-dollar question about why.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Gauge Theory You Can Run"
          theme="violet"
          description={
            <p>
              Choose the gauge-transform tool and tap a site, then the flip tool and tap a link, and see which of
              the two the amber plaquettes notice. Drag a loop and compare its average with the exact line, then
              switch to three dimensions and press Scan.
            </p>
          }
        />
        <AGaugeTheoryYouCanRun />
        <DeepDive title="Links, Plaquettes and the Area Law" accentColor="violet">
          <p>
            Franz Wegner invented this model in 1971 as an example of something then thought impossible: a phase
            transition with no local order parameter. Each link of the lattice carries a sign, and the action is −β
            times the sum over plaquettes of the product of their four links. Flipping every link that touches one
            site changes two links of each plaquette there, so no plaquette changes: that is a gauge transformation,
            and there is an independent one for every site. The value of a single link can be flipped at will, so it
            means nothing. What survives is the product of the links round a closed curve, the Wilson loop, which
            equals the product of the plaquettes it encloses.
          </p>
          <p>
            In two dimensions the plaquettes are statistically independent, each with average tanh β, so a loop of
            area A has ⟨W⟩ = (tanh β)<sup>A</sup> exactly: an area law at every coupling. (On the periodic lattice of
            the demo the N plaquettes must multiply to +1, which changes this to (t<sup>A</sup> + t<sup>N − A</sup>)
            / (1 + t<sup>N</sup>) with t = tanh β; the library’s tests see that correction on a 4 × 4 lattice.) A
            loop R wide and T long describes a pair of static charges held a distance R apart for a time T, and its
            average is e<sup>−V(R)·T</sup>. An area law therefore means V(R) = σR, an energy that grows in proportion
            to the separation. Kenneth Wilson formulated lattice gauge theory for the strong force in 1974 and
            proposed exactly this as the criterion for confinement. A perimeter law means V(R) levels off, and the
            charges can be pulled apart.
          </p>
          <p>
            In three dimensions the model has both behaviours, separated by a transition at β ≈ 0.7614. That number
            is not measured here: the three-dimensional Z<sub>2</sub> gauge theory is dual to the three-dimensional
            Ising model, with e<sup>−2β</sup> = tanh K, and the Ising critical coupling is known from simulations to
            high precision. The scan’s two emerald curves are the first terms of the expansions on either side,
            ⟨plaquette⟩ = t + 2t<sup>5</sup>(1 − t<sup>2</sup>) + … for small β and 1 − 8e<sup>−8β</sup> + … for
            large β, and its second plot is numerical evidence on a 12<sup>3</sup> lattice that small loops change
            from area-law to perimeter-law decay across the transition.
          </p>
          <p>
            No link ever acquires an average value, in either phase. That is Elitzur’s theorem (Shmuel Elitzur,
            1975): a local gauge symmetry cannot break spontaneously, so only gauge-invariant quantities can have
            expectation values. The two phases are told apart by how loops decay, not by any local measurement. The
            group here is a toy. The question that matters is about SU(3) in four dimensions, where no exact
            solution and no duality is known.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The String Between Quarks"
          theme="violet"
          description={
            <p>
              Watch the ordered and the random lattice forget how they started, then watch the potential between two
              static charges rise with their separation. Move β to change the lattice spacing, and press Scan to
              follow the string tension from strong coupling towards asymptotic freedom.
            </p>
          }
        />
        <TheStringBetweenQuarks />
        <DeepDive title="Wilson Loops, the Static Potential and Creutz’s Crossover" accentColor="violet">
          <p>
            This is the real kind of theory, with one colour fewer than nature. Each link carries a matrix U in SU(2),
            a gauge transformation multiplies it by group elements at its two ends, and Wilson’s action is S = β Σ (1
            − ½ Tr U<sub>p</sub>), summed over plaquettes, with β = 4/g<sup>2</sup>. For smooth fields and small
            spacing it becomes the Yang–Mills action, ¼ ∫ F<sup>a</sup>
            <sub>μν</sub>F<sup>a</sup>
            <sub>μν</sub> d<sup>4</sup>x, with the coupling g absorbed into the field. A Wilson loop R wide and T tall behaves as e<sup>−V(R)·T</sup> for large T,
            where V(R) is the energy of a static quark and antiquark a distance R apart. So an area law is a linear
            potential V = σR, and σ, the string tension, is the force between them: constant, however far apart they
            are.
          </p>
          <p>
            At small β the theory can be expanded on paper. The cheapest way to make a loop non-zero is to tile it
            with plaquettes, each costing a factor β/4, so ⟨W⟩ ≈ (β/4)<sup>RT</sup> and a<sup>2</sup>σ ≈ −ln(β/4):
            confinement is automatic at strong coupling, in any lattice gauge theory. But the continuum is at the
            other end. Asymptotic freedom says that the bare coupling must go to zero as the spacing does, with a
            <sup>2</sup>σ falling as exp(−(6π<sup>2</sup>/11)β) times a power of β. That is a perturbative result,
            from the two-loop beta function. The question was whether one theory joins the two regimes with no phase
            transition between them. Michael Creutz ran this simulation in 1980 and saw the crossover: ratios of
            loops, chosen so that perimeter and corner terms cancel, follow the strong-coupling curve and then bend
            onto the asymptotic-freedom slope. That was numerical evidence, from small lattices, that the
            confining theory and the asymptotically free one are the same theory.
          </p>
          <p>
            In everyday units the measured string tension is about (440 MeV)<sup>2</sup>, which is close to 1 GeV per
            femtometre: 1.6 × 10<sup>−10</sup> J over 10<sup>−15</sup> m, or 1.6 × 10<sup>5</sup> newtons, the weight
            of roughly 16 tonnes, between two particles, at any distance. In the real world the string does not
            stretch for ever. With dynamical quarks, once enough energy is stored the string breaks by creating a
            quark–antiquark pair, and what comes out is two mesons, never a free quark. The demo has no quark fields,
            so its string cannot break.
          </p>
          <p>
            Lattice QCD today is the same calculation at vastly greater scale: SU(3), dynamical quarks, several
            lattice spacings and an extrapolation to the continuum. In 2008 Stephan Dürr and colleagues published in{' '}
            <em>Science</em> a calculation of the masses of the proton, the neutron and other light hadrons from
            first principles, agreeing with experiment to within a few per cent. See also the Particle Physics
            module, which pictures the flux tube this demo measures.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Melting the String"
          theme="violet"
          description={
            <p>
              Slide β down until the picture breaks into balanced patches of both colours, and back up until one
              colour takes over; the histogram goes from one peak to two. Then press Scan to locate the transition.
            </p>
          }
        />
        <MeltingTheString />
        <DeepDive title="Deconfinement, Centre Symmetry and the Mass Gap" accentColor="violet">
          <p>
            A Euclidean lattice that is periodic and only N<sub>t</sub> sites long in the time direction describes
            the theory in equilibrium at temperature T = 1/(N<sub>t</sub>a). Alexander Polyakov (1978) and Leonard
            Susskind (1979) showed that a gauge theory heated far enough stops confining. The quantity that shows it
            is the Polyakov loop, the product of the time-like links along a line that winds once round the short
            direction: its average is e<sup>−F/T</sup>, with F the free energy of a single static quark. Zero means
            an isolated quark costs infinite free energy.
          </p>
          <p>
            The action has a symmetry that the Polyakov loop does not: multiply every time-like link on one time
            slice by −1, an element of the centre Z<sub>2</sub> of SU(2). Every plaquette is unchanged, and every
            Polyakov loop changes sign. In the confined phase the symmetry is intact and ⟨P⟩ = 0. In the deconfined
            phase it is spontaneously broken, and the loop settles at one of two opposite values, like the
            magnetisation of a magnet. (This is a global symmetry, so Elitzur’s theorem does not forbid it from
            breaking.) Benjamin Svetitsky and Laurence Yaffe argued in 1982 that the SU(2) transition in three space
            dimensions therefore belongs to the universality class of the three-dimensional Ising model, which
            later simulations support (See also: The Renormalisation Group).
          </p>
          <p>
            In this demo’s own scans the susceptibility peaks near β = 1.88 for N<sub>t</sub> = 2, near 2.18 for N
            <sub>t</sub> = 3 and between 2.30 and 2.35 for N<sub>t</sub> = 4, on 8<sup>3</sup> and 12<sup>3</sup>{' '}
            lattices with a grid step of 0.05. A larger N<sub>t</sub> needs a larger β because the same physical
            temperature is being reached with a finer lattice. With quarks, the centre symmetry is broken from the
            start and the transition becomes a smooth crossover. The matter above it is the quark–gluon plasma; the
            RHIC experiments announced in 2005 that what they had made behaves as a nearly perfect fluid, not as a
            gas of free quarks and gluons.
          </p>
          <p>
            The classical Yang–Mills equations have only massless waves, like light. The quantum theory appears to
            have none: its lightest excitation, a glueball, is massive, and that mass gap is why the strong force
            has a short range even though the gluon has no mass term. Simulations show it, and
            no proof has been accepted. That is the Clay problem stated in the card above. For the progress of 2026 on the
            existence of the continuum theory, see{' '}
            <ModuleLink href="/yang-mills/the-state-of-the-problem">Yang–Mills and the Mass Gap: The State of the Problem</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>
            In a gauge theory the links mean nothing on their own; the observables are Wilson loops, products of
            links round closed curves.
          </li>
          <li>
            An area law for Wilson loops means the energy of a separated pair grows in proportion to its separation,
            which is Wilson’s criterion for confinement.
          </li>
          <li>
            Simulations of SU(2) in four dimensions join confinement at strong coupling to asymptotic freedom at weak
            coupling with no transition between them.
          </li>
          <li>
            Heated far enough, the string melts; and that pure Yang–Mills theory exists and has a mass gap is
            supported by simulation and remains unproved.
          </li>
        </ul>
      </SummaryCard>
    </QFTPageLayout>
  );
}
