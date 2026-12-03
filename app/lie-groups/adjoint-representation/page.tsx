'use client';

import { LieGroupsPageLayout } from '@/components/LieGroups/LieGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { AdjointConjugation } from '@/components/LieGroups/AdjointRep/AdjointConjugation';
import { InfinitesimalAdjoint } from '@/components/LieGroups/AdjointRep/InfinitesimalAdjoint';
import { KillingFormVisualizer } from '@/components/LieGroups/AdjointRep/KillingFormVisualizer';
import { AdjointOrbits } from '@/components/LieGroups/AdjointRep/AdjointOrbits';

export default function AdjointRepresentationPage() {
  return (
    <LieGroupsPageLayout slug="adjoint-representation">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Group Acts on Its Own Algebra
        </h2>
        <p className="text-foreground/80">
          A Lie group can act on its own Lie algebra by conjugation. This is the <strong>adjoint
          representation</strong>, and for SO(3) it is simply rotation.
        </p>
      </section>

      {/* Demo 1: Adjoint Conjugation */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Ad(g): Conjugation on the Algebra
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a group element g and watch the whole grid of algebra arrows turn together. For
          SO(3), Ad(g) is just rotation by g.
        </p>
        <AdjointConjugation />
        <DeepDive title="The Group Acts on Its Own Algebra" accentColor="rose">
          <p>
            The <strong>adjoint representation</strong> is how a Lie group naturally acts on
            its own Lie algebra. For a group element g, the map Ad(g): X ↦
            gXg&sup;&#123;&minus;1&#125; conjugates algebra elements. This is a linear
            transformation on the Lie algebra — so Ad gives a homomorphism from the Lie
            group to GL(g), the invertible linear maps on the algebra.
          </p>
        </DeepDive>
        <DeepDive title="Ad(g): Conjugation on the Algebra" accentColor="rose">
          <p>
            Pick a group element g &isin; SO(3) and watch the entire Lie algebra (visualized
            as a grid of arrows) rotate by Ad(g). The smooth, collective motion of all
            algebra elements reveals how conjugation acts as a rotation of the algebra
            space itself — for SO(3), Ad(g) is simply rotation by g.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Infinitesimal Adjoint */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          ad(X): The Infinitesimal Adjoint
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a basis vector X. Particles circle the X axis, faster the farther they are from
          it: this flow is ad(X)(Y) = [X,Y].
        </p>
        <InfinitesimalAdjoint />
        <DeepDive title="ad(X): The Infinitesimal Adjoint" accentColor="rose">
          <p>
            Choose a basis vector X from the Lie algebra. The map ad(X)(Y) = [X,Y]
            acts on all other algebra elements simultaneously. For so(3), this creates
            circular flow lines — particles orbit around the X axis at speeds proportional
            to their distance from it. This is the infinitesimal version of the adjoint
            rotation.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Killing Form */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Killing Form
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between so(3), sl(2,ℝ), and the Heisenberg algebra and compare their heatmaps
          of B(e&#x1D62;, e&#x2C7C;). Only the Heisenberg algebra&apos;s form is degenerate.
        </p>
        <KillingFormVisualizer />
        <DeepDive title="The Killing Form" accentColor="rose">
          <p>
            The infinitesimal version ad(X)(Y) = [X,Y] gives the Lie bracket as a
            representation. The <strong>Killing form</strong> B(X,Y) = tr(ad(X) ad(Y))
            is a natural inner product on the algebra that detects semisimplicity: a Lie
            algebra is semisimple if and only if its Killing form is non-degenerate.
          </p>
          <p>
            The Killing form B(X,Y) = tr(ad(X) &middot; ad(Y)) is a bilinear form on the
            Lie algebra constructed purely from the bracket. It serves as a natural
            &ldquo;inner product&rdquo; (though it may not be positive definite). For so(3),
            the Killing form is proportional to the standard dot product. Explore the
            heatmap of B(e&#x1D62;, e&#x2C7C;) across different algebras and see how
            non-degeneracy detects semisimplicity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Adjoint Orbits */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Adjoint Orbits
        </h2>
        <p className="text-foreground/80 mb-4">
          Compare the orbits of SO(3), which are spheres, with those of SL(2,ℝ), which are
          hyperboloids.
        </p>
        <AdjointOrbits />
        <DeepDive title="Adjoint Orbits" accentColor="rose">
          <p>
            The adjoint orbit of an algebra element X is the set &#123;Ad(g)(X) : g &isin;
            G&#125;. For SO(3), adjoint orbits are spheres (centered at the origin in
            ℝ&sup3;). For SL(2,ℝ), the orbits are hyperboloids — reflecting the
            non-compact, indefinite nature of sl(2,ℝ). Compare the two to see how the
            group&apos;s topology shapes its adjoint action.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Ad(g) conjugates the algebra, giving a linear representation G &rarr; GL(g).</li>
          <li>Its infinitesimal version ad(X)(Y) = [X,Y] is the bracket itself.</li>
          <li>The Killing form B(X,Y) = tr(ad(X)ad(Y)) is non-degenerate exactly for semisimple algebras.</li>
          <li>Adjoint orbits are spheres for compact groups and hyperboloids for non-compact ones.</li>
        </ul>
      </section>
    </LieGroupsPageLayout>
  );
}
