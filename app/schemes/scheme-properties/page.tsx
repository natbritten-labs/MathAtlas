import type { Metadata } from 'next';
import { SchemesPageLayout } from '@/components/Schemes/SchemesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ValuativeCriterionTheatre } from '@/components/Schemes/SchemeProperties/ValuativeCriterionTheatre';

export const metadata: Metadata = {
  title: 'Properties of Schemes | Schemes & Modern Algebraic Geometry | MathAtlas',
  description:
    'A gallery of schemes that each break one property (reduced, irreducible, separated, proper, smooth), with the valuative criteria animated: a punctured disc maps in and its point slides toward a limit.',
};

export default function SchemePropertiesPage() {
  return (
    <SchemesPageLayout slug="scheme-properties">
      <PageHeader title="Properties of Schemes" theme="rose">
        <p>
          Algebraic geometers describe schemes with adjectives: reduced, irreducible, separated,
          proper, smooth. Each one rules out a particular kind of bad behavior, and each has a
          small example that shows exactly what goes wrong without it.
        </p>
      </PageHeader>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Valuative Criterion Theatre"
          theme="rose"
          description={
            <p>
              Pick a scheme and read its checklist. Then run the valuative criterion: a punctured
              disc maps in and its point slides toward t = 0. On the doubled origin it finds two
              limits, on A¹ it escapes with none, and on P¹ it lands at exactly one.
            </p>
          }
        />
        <ValuativeCriterionTheatre />
        <DeepDive title="Reduced, Irreducible, Integral, Smooth" accentColor="rose">
          <p>
            A scheme X is <strong>reduced</strong> if its rings of functions have no non-zero
            nilpotents. The fat point Spec k[x]/(x²) is the smallest scheme that is not: it has one
            point, but the function x is not zero even though x² is. Geometrically the fat point is
            a point together with a tangent direction, which is why the demo draws it with an arrow.
            Nilpotents record infinitesimal information that the points alone cannot see.
          </p>
          <p>
            X is <strong>irreducible</strong> if it is not the union of two smaller closed sets,
            equivalently if it has a single generic point. The crossing lines Spec k[x,y]/(xy) are
            V(x) &cup; V(y), so they are not, and in algebra this shows up as zero divisors: x &middot; y = 0 with
            neither factor zero. A scheme that is both reduced and irreducible is{' '}
            <strong>integral</strong>, which on each affine piece means the ring is a domain. The
            fat point fails one half and the crossing lines fail the other. The line with doubled
            origin, surprisingly, is integral: its two charts overlap, and two overlapping
            irreducible open sets make an irreducible space.
          </p>
          <p>
            <strong>Smooth</strong> over a field k is checked by the Jacobian criterion: a plane
            curve f = 0 is smooth at a point unless f and both partial derivatives vanish there.
            For the cusp y² = x³ the partials are &minus;3x² and 2y, so the origin is singular. For
            xy = 0 they are y and x, so the crossing point is singular too. The demo&rsquo;s library
            searches for such points and its tests confirm the origin is the only one. Smooth
            schemes over a field are always reduced, which is why the fat point fails as well: its
            tangent space is one-dimensional at a zero-dimensional point.
          </p>
        </DeepDive>
        <DeepDive title="The Valuative Criteria" accentColor="rose">
          <p>
            A morphism X &rarr; S is <strong>separated</strong> if the diagonal X &rarr; X
            &times;<sub>S</sub> X is a closed immersion, the scheme version of Hausdorff. It is{' '}
            <strong>proper</strong> if it is separated, of finite type, and universally closed, the
            scheme version of compact. Both definitions are hard to check directly. The valuative
            criteria turn them into a question about limits.
          </p>
          <p>
            Let R = k[[t]], power series, with fraction field K = k((t)). Spec R has two points: a
            closed point (t = 0) and a generic point, Spec K. This is the disc in the demo: think of
            Spec K as a punctured disc and Spec R as the disc with its centre filled in. A map
            Spec K &rarr; X is a point of X moving as t approaches 0, and extending it to Spec R
            &rarr; X means choosing its limit. For noetherian X of finite type over k, X is
            separated exactly when every such curve has <em>at most one</em> limit, and proper
            exactly when it has <em>exactly one</em>.
          </p>
          <p>
            Now the animations read directly. On the line with doubled origin, t ↦ t
            approaches the gap and both origins are limits, so uniqueness fails and it is not
            separated. On A¹, t ↦ 1/t runs off to infinity, so existence fails and A¹ is not
            proper; the crossing lines and the cusp fail the same way. On P¹ the same curve is
            [1 : 1/t] = [t : 1], and setting t = 0 gives [0 : 1], the point at infinity, a single
            limit. That rescaling, clearing the most negative power of t, is the whole proof that
            P¹ is proper, and the library&rsquo;s projectiveLimit function does precisely that.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Reduced means no nilpotents; integral means reduced and irreducible.</li>
          <li>Smoothness over a field is the Jacobian criterion; the cusp and the node fail it at the origin.</li>
          <li>Separated: every punctured disc has at most one limit. The doubled origin has two.</li>
          <li>Proper: every punctured disc has exactly one limit. A¹ loses it to infinity; P¹ catches it.</li>
        </ul>
      </SummaryCard>
    </SchemesPageLayout>
  );
}
