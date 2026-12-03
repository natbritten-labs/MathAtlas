'use client';

import { LieGroupsPageLayout } from '@/components/LieGroups/LieGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { TangentSpaceAtIdentity } from '@/components/LieGroups/LieAlgebras/TangentSpaceAtIdentity';
import { LieBracketDemo } from '@/components/LieGroups/LieAlgebras/LieBracketDemo';
import { StructureConstantsExplorer } from '@/components/LieGroups/LieAlgebras/StructureConstantsExplorer';
import { LieAlgebraClassificationPreview } from '@/components/LieGroups/LieAlgebras/LieAlgebraClassificationPreview';

export default function LieAlgebrasPage() {
  return (
    <LieGroupsPageLayout slug="lie-algebras">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Infinitesimal Structure
        </h2>
        <p className="text-foreground/80">
          Zoom in on a Lie group at the identity and it flattens into a vector space, the
          <strong>Lie algebra</strong>. One operation, the bracket, remembers how the group twists.
        </p>
      </section>

      {/* Demo 1: Tangent Space at Identity */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Tangent Space at the Identity
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag vectors in the tangent plane and watch the curves they cast onto the group: each
          vector generates its own one-parameter subgroup.
        </p>
        <TangentSpaceAtIdentity />
        <DeepDive title="The Infinitesimal Structure" accentColor="rose">
          <p>
            The <strong>Lie algebra</strong> of a Lie group is its tangent space at the
            identity element, equipped with the <em>Lie bracket</em> [X,Y]. For matrix
            groups, the bracket is simply the matrix commutator [X,Y] = XY &minus; YX.
            The Lie algebra captures the infinitesimal structure of the group — it&apos;s
            a linearization that&apos;s much easier to work with than the curved group
            manifold.
          </p>
        </DeepDive>
        <DeepDive title="Tangent Space at the Identity" accentColor="rose">
          <p>
            The Lie algebra of SO(3) is the space of 3&times;3 skew-symmetric matrices,
            which can be identified with ℝ&sup3;. Each vector in this tangent space
            generates a one-parameter subgroup via the exponential map. Drag vectors in the
            tangent plane and watch the &ldquo;shadow curves&rdquo; (one-parameter subgroups)
            they cast onto the group manifold.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: The Lie Bracket */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Lie Bracket [X, Y]
        </h2>
        <p className="text-foreground/80 mb-4">
          Follow the loop: flow by &epsilon;X, &epsilon;Y, &minus;&epsilon;X, &minus;&epsilon;Y. It
          does not close. Shrink &epsilon; and notice the gap shrinks but keeps its direction, [X,Y].
        </p>
        <LieBracketDemo />
        <DeepDive title="The Lie Bracket [X, Y]" accentColor="rose">
          <p>
            The Lie bracket measures the failure of two flows to commute. Follow the
            sequence: flow by &epsilon;X, then &epsilon;Y, then &minus;&epsilon;X, then
            &minus;&epsilon;Y. If the flows commuted, you&apos;d return to the starting point.
            The gap — proportional to &epsilon;&sup2;[X,Y] — shows the bracket in action.
            The gap direction stays constant as &epsilon; shrinks, confirming it&apos;s a
            well-defined infinitesimal quantity.
          </p>
          <p>
            <strong>Key insight:</strong> The Lie bracket satisfies two fundamental properties:
            antisymmetry ([X,Y] = &minus;[Y,X]) and the Jacobi identity
            ([X,[Y,Z]] + [Y,[Z,X]] + [Z,[X,Y]] = 0). These axioms define what it means
            to be a Lie algebra.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Structure Constants */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Structure Constants Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between so(3), su(2), and sl(2,ℝ). Hover over entries to see each bracket
          computed, and check that the Jacobi identity holds.
        </p>
        <StructureConstantsExplorer />
        <DeepDive title="Structure Constants Explorer" accentColor="rose">
          <p>
            Remarkably, the Lie algebra determines the local structure of the group
            completely. Groups with the same Lie algebra are locally isomorphic (though
            they may differ globally). The <strong>structure constants</strong> encode
            all the bracket relations in a chosen basis.
          </p>
          <p>
            Given a basis &#123;e&#x2081;, e&#x2082;, e&#x2083;&#125; for a Lie algebra,
            the structure constants c&#x1D4F;&#x2C7C;&#x1D62; are defined by
            [e&#x2C7C;, e&#x1D62;] = &Sigma;&#x1D4F; c&#x1D4F;&#x2C7C;&#x1D62;
            e&#x1D4F;. Explore the structure constants for so(3), su(2), and sl(2,ℝ) —
            hover to see individual bracket computations, and verify the Jacobi identity
            is satisfied.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Classification Preview */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Preview: The Classification of Simple Lie Algebras
        </h2>
        <p className="text-foreground/80 mb-4">
          Explore the constellation of simple Lie algebras: four infinite families and five
          exceptional ones, which twinkle brighter.
        </p>
        <LieAlgebraClassificationPreview />
        <DeepDive title="Preview: The Classification of Simple Lie Algebras" accentColor="rose">
          <p>
            One of the crown jewels of mathematics is the classification of simple Lie
            algebras into four infinite families (A&#x2099;, B&#x2099;, C&#x2099;,
            D&#x2099;) and five exceptional cases (G&#x2082;, F&#x2084;, E&#x2086;,
            E&#x2087;, E&#x2088;). This constellation map gives a preview — the
            exceptional algebras, which have no analog in the classical families, twinkle
            brighter. We&apos;ll explore the classification machinery (root systems and
            Dynkin diagrams) in detail later.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A Lie algebra is the tangent space at the identity, with the bracket [X,Y].</li>
          <li>The bracket measures how far small flows fail to commute.</li>
          <li>Structure constants pin down the algebra, and with it the group near the identity.</li>
          <li>Simple Lie algebras come in four infinite families plus five exceptions.</li>
        </ul>
      </section>
    </LieGroupsPageLayout>
  );
}
