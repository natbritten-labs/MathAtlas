import type { Metadata } from 'next';
import { GeometricFlowsPageLayout } from '@/components/GeometricFlows/GeometricFlowsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { NeckpinchDemo } from '@/components/GeometricFlows/Singularities/NeckpinchDemo';
import { SurgeryDemo } from '@/components/GeometricFlows/Singularities/SurgeryDemo';
import { AncientSolutionsDemo } from '@/components/GeometricFlows/Singularities/AncientSolutionsDemo';

export const metadata: Metadata = {
  title: 'Singularities & Surgery | Geometric Flows | MathAtlas',
  description:
    'Explore how geometric flows develop singularities, the classification into Type I and Type II, ancient solutions, and Perelman\'s surgery procedure.',
};

export default function SingularitiesPage() {
  return (
    <GeometricFlowsPageLayout slug="singularities">
      <PageHeader title="Singularities & Surgery" theme="orange">
        <p>
          Sometimes a flow breaks: curvature shoots to infinity in finite time. Perelman&apos;s
          answer was to cut out the trouble spot, cap the ends, and keep flowing.
        </p>
      </PageHeader>

      {/* Demo 1: Neckpinch Singularity */}
      <section className="space-y-4">
        <SectionHeader
          title="Neckpinch Singularity"
          theme="orange"
          description={
            <p>
              Pick a neck shape and press play. Watch the thinnest part shrink toward zero while
              its curvature blows up; the asymmetric neck pinches off-center.
            </p>
          }
        />
        <NeckpinchDemo />
        <DeepDive title="Singularities" accentColor="orange">
          <p>
            When geometric flows evolve a manifold, they don&apos;t always run smoothly forever.
            The curvature can <strong>blow up in finite time</strong>, forming a{' '}
            <strong>singularity</strong>. Understanding these singularities — classifying them,
            modeling them, and surgically removing them — is the heart of Perelman&apos;s proof of
            the Poincar&eacute; conjecture.
          </p>
          <p>
            The key insight: singularities are not obstacles but <strong>information</strong>. By
            analyzing the blowup, we learn the topology of the manifold. And by performing{' '}
            <strong>surgery</strong> — cutting out singularities and capping the ends — we can
            continue the flow and eventually classify the entire space.
          </p>
          <p>
            The neck — the thinnest region — shrinks toward zero as curvature blows up. This is
            the most common type of singularity in three-dimensional flows.
          </p>
        </DeepDive>
        <DeepDive title="Classifying Singularities" accentColor="orange">
          <p>
            Not all singularities are the same. The rate at which curvature blows up determines
            the type and governs what the singularity looks like under rescaling:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center space-y-2">
            <div>max |Rm|(t) &le; C / (T - t) &nbsp;&nbsp; (Type I)</div>
            <div>max |Rm|(t) &gt;&gt; 1 / (T - t) &nbsp;&nbsp; (Type II)</div>
          </div>
          <p>
            <strong>Type I</strong> singularities blow up at the &ldquo;natural&rdquo; rate — like a
            shrinking sphere or cylinder. <strong>Type II</strong> singularities blow up faster,
            producing more exotic limits like the degenerate neckpinch or Bryant soliton.
          </p>
        </DeepDive>
        <DeepDive title="Type I: Self-Similar Blowup" accentColor="orange">
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            max K(t) ~ C / (T - t)
          </div>
          <ul className="space-y-2 text-sm">
            <li><strong>Shrinking sphere:</strong> S&sup3; collapses to a point, curvature ~ 1/(T-t)</li>
            <li><strong>Shrinking cylinder:</strong> S&sup2; &times; R pinches uniformly</li>
            <li><strong>Blowup limits:</strong> Gradient shrinking solitons</li>
            <li><strong>Most common:</strong> Generic singularities in Ricci flow</li>
          </ul>
        </DeepDive>
        <DeepDive title="Type II: Faster-than-Expected Blowup" accentColor="orange">
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            sup (T - t) &middot; max K(t) = &infin;
          </div>
          <ul className="space-y-2 text-sm">
            <li><strong>Degenerate neckpinch:</strong> Curvature concentrates at a point</li>
            <li><strong>Bryant soliton:</strong> Steady Ricci soliton appears as blowup limit</li>
            <li><strong>Blowup limits:</strong> Ancient solutions with special geometry</li>
            <li><strong>Harder to analyze:</strong> Requires more sophisticated tools</li>
          </ul>
        </DeepDive>
      </section>

      {/* Demo 2: Surgery */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Surgery Procedure"
          theme="orange"
          description={
            <p>
              Press Next Step to walk through surgery: find the thin neck, cut it, cap each end
              with a smooth hemisphere, and restart the flow on each piece.
            </p>
          }
        />
        <SurgeryDemo />
        <DeepDive title="Why Surgery Works" accentColor="orange">
          <p>
            When a neckpinch singularity forms, Hamilton and Perelman&apos;s idea is
            radical: <strong>cut out the thin neck, cap off each end</strong> with a smooth
            hemisphere, and continue the flow on each piece.
          </p>
          <p>
            Perelman proved that surgery can always be performed consistently: the regions that
            develop singularities always look like <strong>necks</strong> (nearly cylindrical regions
            S&sup2; &times; I). After cutting and capping:
          </p>
          <ul className="space-y-2 text-sm">
            <li>Each resulting piece is a valid Riemannian manifold with controlled geometry</li>
            <li>The flow can be restarted on each piece independently</li>
            <li>Only finitely many surgeries are needed before the flow becomes extinct or stabilizes</li>
            <li>The topological type is preserved: surgery on necks is equivalent to connected-sum decomposition</li>
          </ul>
        </DeepDive>
      </section>

      {/* Demo 3: Ancient Solutions */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Ancient Solutions"
          theme="orange"
          description={
            <p>
              Switch between the shrinking sphere, the Angenent oval, and the ancient pancake,
              and press play to see how each shape evolves before it vanishes.
            </p>
          }
        />
        <AncientSolutionsDemo />
        <DeepDive title="Blowup Analysis: From Singularity to Ancient Solution" accentColor="orange">
          <p>
            Ancient solutions exist for all past time t &lt; T. They arise as blowup limits near
            singularities and serve as the <strong>building blocks</strong> for understanding every
            singularity.
          </p>
          <p>
            The key technique for studying singularities is <strong>parabolic rescaling</strong>.
            Near a singularity at time T, we zoom in by rescaling:
          </p>
          <div className="bg-muted/50 rounded-md p-4 font-mono text-center space-y-2">
            <div>g&#x0303;(s) = K(t) &middot; g(t), &nbsp;&nbsp; s = &int; K(t) dt</div>
          </div>
          <p>
            As we zoom in (K &rarr; &infin;), the rescaled flow converges to an <strong>ancient
            solution</strong> — a flow defined for all s ∈ (-&infin;, 0]. These limits classify the
            singularity and determine the correct surgery parameters.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>A singularity forms when curvature blows up in finite time.</li>
          <li>Type I blows up at rate 1/(T&minus;t); Type II blows up faster.</li>
          <li>Zooming in on a singularity yields an ancient solution, a basic building block.</li>
          <li>Surgery cuts out thin necks, caps the ends, and lets the flow continue.</li>
        </ul>
      </SummaryCard>
    </GeometricFlowsPageLayout>
  );
}
