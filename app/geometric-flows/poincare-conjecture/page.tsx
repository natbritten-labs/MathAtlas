import type { Metadata } from 'next';
import { GeometricFlowsPageLayout } from '@/components/GeometricFlows/GeometricFlowsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SimplyConnectedDemo } from '@/components/GeometricFlows/PoincareConjecture/SimplyConnectedDemo';
import { RicciFlowSurgeryTimelineDemo } from '@/components/GeometricFlows/PoincareConjecture/RicciFlowSurgeryTimelineDemo';
import { PerelmanEntropyDemo } from '@/components/GeometricFlows/PoincareConjecture/PerelmanEntropyDemo';

export const metadata: Metadata = {
  title: 'The Poincaré Conjecture | Geometric Flows | MathAtlas',
  description:
    "Explore the Poincaré Conjecture, Hamilton's Ricci flow program, and Perelman's proof through interactive visualizations of simple connectedness, surgery, and entropy monotonicity.",
};

export default function PoincareConjecturePage() {
  return (
    <GeometricFlowsPageLayout slug="poincare-conjecture">
      <PageHeader title="The Poincaré Conjecture" theme="orange">
        <p>
          If every loop on a closed 3D space can shrink to a point, must the space be a 3-sphere?
          The question stood for a century until Ricci flow answered it.
        </p>
      </PageHeader>

      {/* Demo 1: Simple Connectedness */}
      <section className="space-y-4">
        <SectionHeader
          title="Simple Connectedness"
          theme="orange"
          description={
            <p>
              Add a few loops, then press Contract All. On the sphere every loop shrinks to a
              point; switch to the torus and see which loops get stuck around the hole.
            </p>
          }
        />
        <SimplyConnectedDemo />
        <DeepDive title="The Question" accentColor="orange">
          <p>
            In 1904, Henri Poincar&eacute; posed a deceptively simple question: <em>Is every simply
            connected, closed 3-manifold homeomorphic to the 3-sphere S&sup3;?</em> In other words, if a
            closed 3-dimensional shape has no &ldquo;holes&rdquo; &mdash; every loop on it can be
            continuously shrunk to a point &mdash; must it be a 3-sphere?
          </p>
          <p>
            This question remained open for nearly a century and became one of the seven
            Millennium Prize Problems. It was finally resolved by Grigori Perelman in 2002&ndash;2003
            using Richard Hamilton&apos;s Ricci flow, combined with revolutionary new ideas about
            entropy, non-collapsing, and geometric surgery.
          </p>
        </DeepDive>
        <DeepDive title="Historical Timeline" accentColor="orange">
          <p>
            The Poincar&eacute; Conjecture was proved in higher dimensions first, with the hardest case
            &mdash; dimension 3 &mdash; solved last:
          </p>
          <div className="space-y-3">
            <div className="flex gap-4 items-start">
              <span className="font-mono text-module font-bold whitespace-nowrap">1904</span>
              <p className="text-sm">
                <strong>Poincar&eacute;</strong> poses the conjecture for 3-manifolds.
              </p>
            </div>
            <div className="flex gap-4 items-start">
              <span className="font-mono text-module font-bold whitespace-nowrap">1961</span>
              <p className="text-sm">
                <strong>Stephen Smale</strong> proves the generalized conjecture for dimensions &ge; 5
                using h-cobordism theory (Fields Medal, 1966).
              </p>
            </div>
            <div className="flex gap-4 items-start">
              <span className="font-mono text-module font-bold whitespace-nowrap">1982</span>
              <p className="text-sm">
                <strong>Michael Freedman</strong> proves the 4-dimensional case using intricate
                topological techniques (Fields Medal, 1986).
              </p>
            </div>
            <div className="flex gap-4 items-start">
              <span className="font-mono text-module font-bold whitespace-nowrap">1982</span>
              <p className="text-sm">
                <strong>Richard Hamilton</strong> introduces Ricci flow and proves the conjecture for
                manifolds with positive Ricci curvature.
              </p>
            </div>
            <div className="flex gap-4 items-start">
              <span className="font-mono text-module font-bold whitespace-nowrap">2003</span>
              <p className="text-sm">
                <strong>Grigori Perelman</strong> completes the proof for dimension 3 using Ricci flow
                with surgery. Awarded the Fields Medal (2006) and Millennium Prize (2010) &mdash; he
                declined both.
              </p>
            </div>
          </div>
        </DeepDive>
        <DeepDive title="The Millennium Prize" accentColor="orange">
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md text-sm">
            $1,000,000 &mdash; Declined
          </div>
          <ul className="space-y-2 text-sm">
            <li><strong>One of seven:</strong> Clay Mathematics Institute Millennium Problems</li>
            <li><strong>First solved:</strong> The first Millennium Problem to be resolved, and so far the only one for which Clay has awarded the prize</li>
            <li><strong>Declined:</strong> Perelman refused both the Fields Medal and the prize</li>
          </ul>
        </DeepDive>
      </section>

      {/* Demo 2: Ricci Flow with Surgery Timeline */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Ricci Flow with Surgery"
          theme="orange"
          description={
            <p>
              Step through, or auto-play, a sketch of Perelman&apos;s proof: the flow hits a
              singularity, surgery splits the space, and each piece either becomes a round
              S&sup3; or goes extinct.
            </p>
          }
        />
        <RicciFlowSurgeryTimelineDemo />
        <DeepDive title="Hamilton&apos;s Program (1982)" accentColor="orange">
          <p>
            Richard Hamilton introduced <strong>Ricci flow</strong> to attack the conjecture. The idea:
            start with any Riemannian metric on the 3-manifold and evolve it by
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center space-y-2">
            <div>&part;g/&part;t = &minus;2 Ric(g)</div>
          </div>
          <p>
            This flow smooths out the geometry, analogous to how the heat equation smooths temperature.
            Hamilton proved that on manifolds with positive Ricci curvature, the flow converges (after
            rescaling) to a metric of constant positive curvature &mdash; proving the conjecture in that
            special case. The challenge: in general, <strong>singularities can form before the flow
            reaches constant curvature</strong>. Neckpinches and other degeneracies can develop at
            finite time, blocking the flow from completing its work.
          </p>
        </DeepDive>
        <DeepDive title="Perelman&apos;s Breakthrough (2002&ndash;2003)" accentColor="orange">
          <p>
            Grigori Perelman posted three papers to arXiv that resolved the conjecture by introducing
            several revolutionary ideas:
          </p>
          <ul className="space-y-2 text-sm">
            <li>
              <strong>Entropy monotonicity:</strong> A functional W(g, f, &tau;) that is monotonically
              non-decreasing under Ricci flow, providing a deep analytic control over the flow.
            </li>
            <li>
              <strong>No local collapsing:</strong> The entropy monotonicity prevents the geometry from
              degenerating (collapsing) at small scales near singularities.
            </li>
            <li>
              <strong>Canonical neighborhoods:</strong> Near any singularity, the geometry must look like
              one of a small list of standard models (necks, caps, or quotients).
            </li>
            <li>
              <strong>Surgery:</strong> At each singularity, cut the manifold along a neck, cap off the
              pieces, and restart the Ricci flow on each piece.
            </li>
          </ul>
          <p>
            The proof proceeds: run Ricci flow until a singularity forms, perform surgery, continue the
            flow on each piece. After finitely many surgeries, every remaining piece either becomes round
            (homeomorphic to S&sup3;) or goes extinct. If the original manifold was simply connected,
            only S&sup3; pieces remain &mdash; proving the conjecture.
          </p>
        </DeepDive>
        <DeepDive title="The Surgery Process" accentColor="orange">
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md text-sm">
            Singularity &rarr; Cut neck &rarr; Cap off &rarr; Restart flow
          </div>
          <ul className="space-y-2 text-sm">
            <li><strong>Neckpinch:</strong> Geometry narrows to a thin neck before singularity</li>
            <li><strong>Surgery:</strong> Cut along the neck and glue standard caps</li>
            <li><strong>Finitely many:</strong> Only finitely many surgeries needed</li>
          </ul>
        </DeepDive>
      </section>

      {/* Demo 3: Perelman's Entropy */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Perelman's W-Entropy"
          theme="orange"
          description={
            <p>
              Press play, or drag the time slider, and watch Perelman&apos;s entropy
              W(g, f, &tau;) climb as the flow moves through the landscape. It never goes down.
            </p>
          }
        />
        <PerelmanEntropyDemo />
        <DeepDive title="Perelman&apos;s W-Entropy" accentColor="orange">
          <p>
            Perelman&apos;s key innovation was a monotonic entropy functional
            <code className="mx-1 px-1 bg-secondary rounded">W(g, f, &tau;)</code>
            that never decreases under Ricci flow. This prevents &ldquo;local collapsing&rdquo; and
            gives fine control over singularity formation.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>The conjecture: every simply connected, closed 3-manifold is a 3-sphere.</li>
          <li>Hamilton&apos;s Ricci flow smooths geometry, but singularities can block it.</li>
          <li>Perelman&apos;s entropy never decreases, which keeps the singularities under control.</li>
          <li>Ricci flow with surgery finished the proof in 2003; Perelman declined the prizes.</li>
        </ul>
      </SummaryCard>
    </GeometricFlowsPageLayout>
  );
}
