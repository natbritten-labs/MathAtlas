import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DNATopologyExplorer } from '@/components/Topology/DNATopologyExplorer';
import { QuantumComputingConnection } from '@/components/Topology/QuantumComputingConnection';
import { StatisticalMechanicsModels } from '@/components/Topology/StatisticalMechanicsModels';
import { MaterialsScienceApplications } from '@/components/Topology/MaterialsScienceApplications';

export const metadata: Metadata = {
  title: 'Applications | Topology & Knot Theory',
  description:
    'Discover real-world applications of knot theory: DNA biology, quantum computing, statistical mechanics, and materials science.',
};

export default function ApplicationsPage() {
  return (
    <TopologyPageLayout slug="applications">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Where Mathematics Meets Reality
        </h2>
        <p className="text-foreground/80">
          Knot theory turns up far from the blackboard: in tangled DNA, in quantum computers, in
          models of magnets, and in molecules chemists tie into knots.
        </p>
      </section>

      {/* Demo 1: DNA Topology Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          DNA Supercoiling and Topoisomerases
        </h2>
        <p className="text-foreground/80 mb-4">
          Change the linking number of a closed DNA circle and watch twist turn into writhe. Then
          send in topoisomerases to cut, pass and reseal strands, and use them to untie a knot and
          unlink two circles.
        </p>
        <DNATopologyExplorer />
        <DeepDive title="DNA Supercoiling and Topoisomerases" accentColor="purple">
          <p>
            The two strands of a closed DNA circle are two closed curves, so they have a{' '}
            <strong>linking number</strong> Lk: an integer that cannot change unless a strand is
            cut. The Călugăreanu–White–Fuller theorem (1959–1971) splits it into two
            geometric parts, Lk = Tw + Wr. <strong>Twist</strong> Tw counts how often the strands
            wind around the axis of the double helix. <strong>Writhe</strong> Wr measures how much
            the axis itself coils. Neither has to be a whole number, but their sum always is. In
            the demo, Wr is the Gauss double integral of the axis, computed numerically, and Tw is
            read from how the base pairs turn.
          </p>
          <p>
            Relaxed B-DNA has about 10.5 base pairs per turn, which fixes a preferred Lk₀. A circle
            sealed with fewer turns (ΔLk &lt; 0) is underwound. Its strands cannot unwind, so the
            elastic double helix trades some of the missing twist for writhe and coils into an
            interwound <strong>plectonemic supercoil</strong>. Bacterial plasmids are kept
            negatively supercoiled, with σ = ΔLk/Lk₀ around −0.06, which helps open the helix for
            replication and transcription.
          </p>
          <p>
            <strong>Topoisomerases</strong> change Lk by cutting. Type I enzymes cut one strand,
            let it rotate around the other and reseal it, so Lk changes in steps of 1. (Bacterial
            topoisomerase I relaxes only negative supercoils, human topoisomerase I relaxes both.)
            Type II enzymes use ATP to cut both strands of one double helix and pass another
            double helix through the gap. That switches a crossing, so the writhe jumps by 2 and
            Lk changes in steps of 2. Strand passage can also untie knots and pull apart linked
            circles: topoisomerase IV separates bacterial daughter chromosomes after replication,
            and DNA gyrase, a type II enzyme, actively adds negative supercoils.
          </p>
          <p>
            The ~2 meters of DNA in each human cell fit into a nucleus a few micrometers across,
            and its topology must be managed constantly. Topoisomerase inhibitors are front-line
            drugs. Camptothecins such as irinotecan target topoisomerase I, while etoposide and
            doxorubicin target topoisomerase II, and fluoroquinolone antibiotics such as
            ciprofloxacin target gyrase and topoisomerase IV.
          </p>
          <p>
            <strong>About the model:</strong> the DNA is an elastic rod made of beads, with bending
            and twisting stiffness in the DNA ratio C/A ≈ 1.5 and a hard-core width that stops it
            passing through itself. Its shape slides downhill in energy without thermal jiggling.
            The minicircle is only about 315 base pairs (Lk₀ = 30) so its turns can be seen, and
            its supercoiling is exaggerated. Real plasmids are thousands of base pairs long, and
            their supercoils are shaped by thermal motion and salt.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Quantum Computing Connection */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Quantum Computing Connection
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a concept to see how braiding anyons performs quantum gates that resist noise.
        </p>
        <QuantumComputingConnection />
        <DeepDive title="Quantum Computing Connection" accentColor="purple">
          <p>
            Knot theory and quantum computing are deeply connected.{' '}
            <strong>Topological quantum computation</strong> uses braiding of anyons (exotic 2D
            particles) to perform quantum gates. Computing the Jones polynomial is{' '}
            <strong>BQP-complete</strong> -- a natural problem that demonstrates quantum advantage.
          </p>
          <p>
            <strong>Key insight:</strong> Topological protection solves the decoherence problem --
            errors are exponentially suppressed because local perturbations cannot change
            topological properties. Microsoft, Google, and academic labs actively pursue anyonic
            systems for next-generation quantum computers.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Statistical Mechanics Models */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Statistical Mechanics &amp; Knot Theory
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a lattice model to see how its partition function turns into a knot polynomial.
        </p>
        <StatisticalMechanicsModels />
        <DeepDive title="Statistical Mechanics &amp; Knot Theory" accentColor="purple">
          <p>
            Knot polynomials emerge naturally from statistical mechanics. The partition function
            of certain lattice models equals knot polynomial evaluations. This deep connection was
            discovered through the <strong>Yang-Baxter equation</strong>, which ensures both model
            integrability and polynomial consistency.
          </p>
          <p>
            <strong>Key insight:</strong> The Yang-Baxter equation appears in three contexts:
            statistical mechanics (integrability), knot theory (Reidemeister move III), and quantum
            groups (braiding). Jones discovered his polynomial through this deep mathematical
            unity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Materials Science Applications */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Materials Science &amp; Molecular Knots
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a molecular knot or interlocked structure. None can be untied without breaking
          a chemical bond.
        </p>
        <MaterialsScienceApplications />
        <DeepDive title="Materials Science &amp; Molecular Knots" accentColor="purple">
          <p>
            Chemists can now synthesize <strong>molecular knots</strong> -- actual molecules tied in
            trefoil, figure-eight, and more complex topologies. The 2016 Nobel Prize in Chemistry was
            awarded to Sauvage, Stoddart, and Feringa for molecular machines including knotted
            structures and mechanically interlocked molecules.
          </p>
          <p>
            <strong>Key insight:</strong> Topology is preserved at the molecular scale -- knotted
            molecules cannot be unknotted without breaking chemical bonds. This gives materials
            unique mechanical properties and enables applications in nanotechnology, drug delivery,
            and catalysis.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            In closed DNA, Lk = Tw + Wr: twist and writhe can trade off, but their sum cannot
            change while both strands are intact.
          </li>
          <li>
            Topoisomerases cut DNA to change Lk (type I by 1, type II by 2), and type II enzymes
            can also untie knots and unlink circles.
          </li>
          <li>Braiding anyons gives quantum gates; computing the Jones polynomial is BQP-complete.</li>
          <li>Knot polynomials are partition functions of lattice models.</li>
          <li>Synthetic molecular knots keep their topology unless a bond breaks.</li>
        </ul>
      </section>
    </TopologyPageLayout>
  );
}
