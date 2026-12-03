import type { Metadata } from 'next';
import { SchemesPageLayout } from '@/components/Schemes/SchemesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CechEngine } from '@/components/Schemes/SheafCohomology/CechEngine';

export const metadata: Metadata = {
  title: 'Sheaf Cohomology & Riemann-Roch | Schemes & Modern Algebraic Geometry | MathAtlas',
  description:
    'Run the Čech differential for O(n) on the projective line: watch Laurent monomials from two charts meet on the overlap, read off h⁰ and h¹, and check Riemann-Roch and Serre duality live.',
};

export default function SheafCohomologyPage() {
  return (
    <SchemesPageLayout slug="sheaf-cohomology">
      <PageHeader title="Sheaf Cohomology &amp; Riemann-Roch" theme="rose">
        <p>
          Sheaf cohomology measures what you can do locally but not globally. On the projective
          line you can watch it happen: two charts, one overlap, and a row of monomials that either
          glue, or don&rsquo;t.
        </p>
      </PageHeader>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Čech Engine for O(n) on P¹"
          theme="rose"
          description={
            <p>
              Slide n and run the differential. Sections over U₀ fall from above and sections over
              U₁ rise from below onto the overlap. Gold tiles are hit by both: global sections. Violet
              tiles are hit by neither: H¹. Click a tile to see it in each chart.
            </p>
          }
        />
        <CechEngine />
        <DeepDive title="What the Engine Computes" accentColor="rose">
          <p>
            Cover P¹ by U₀ = &#123;x₀ &ne; 0&#125; and U₁ = &#123;x₁ &ne; 0&#125;. Each is an affine
            line and their overlap is Spec k[t, t<sup>&minus;1</sup>], with t = x₁/x₀. A section of
            the line bundle O(n) over the overlap is a Laurent polynomial, a finite sum of the
            monomials x₀<sup>n&minus;j</sup>x₁<sup>j</sup>, one tile for each j. Such a monomial
            extends over U₀, where x₀ may be inverted but x₁ may not, exactly when j &ge; 0. It
            extends over U₁ exactly when n &minus; j &ge; 0. That is the whole of the input.
          </p>
          <p>
            <strong>Čech cohomology</strong> packages the gluing question as a complex. The
            0-cochains are pairs (&sigma;₀, &sigma;₁) of sections over U₀ and U₁; the 1-cochains are
            sections over the overlap; and the differential is d(&sigma;₀, &sigma;₁) = &sigma;₁
            &minus; &sigma;₀, which compares the two on the overlap. The animation is this map
            acting on a basis. Its kernel is the pairs that agree, which glue into a global section:
            that is H⁰, the gold tiles with 0 &le; j &le; n, the homogeneous polynomials of degree
            n. Its cokernel is everything on the overlap that is not a difference of chart sections:
            that is H¹, the violet tiles with n &lt; j &lt; 0.
          </p>
          <p>
            So h⁰ = max(n + 1, 0) and h¹ = max(&minus;n &minus; 1, 0). For n &ge; &minus;1 the two rows
            together cover every tile and H¹ vanishes. For n &le; &minus;2 they are pulled apart and
            leave a gap of &minus;n &minus; 1 monomials that no chart can reach. Those are genuine
            obstructions: data on the overlap that cannot be split into a piece from each side.
            Two charts suffice because every affine scheme has no higher cohomology, and the library
            checks the closed formulas against an explicit rank computation of the differential.
          </p>
        </DeepDive>
        <DeepDive title="Riemann–Roch and Serre Duality, Read Off the Tiles" accentColor="rose">
          <p>
            For a line bundle L on a smooth projective curve of genus g, the{' '}
            <strong>Riemann–Roch theorem</strong> says h⁰(L) &minus; h¹(L) = deg L + 1 &minus; g. P¹
            has genus 0 and O(n) has degree n, so the prediction is h⁰ &minus; h¹ = n + 1, and the
            third readout confirms it for every n on the slider. In the tiles the reason is simple
            counting: shifting n by one adds a tile to the gold run or removes one from the violet
            gap, never both.
          </p>
          <p>
            <strong>Serre duality</strong> pairs H¹(L) with H⁰(&omega; &otimes; L<sup>&or;</sup>),
            where &omega; is the canonical bundle. On P¹, &omega; = O(&minus;2), so h¹(O(n)) =
            h⁰(O(&minus;n &minus; 2)). Switch on the dual and the engine names the partners: the H¹
            class x₀<sup>a</sup>x₁<sup>b</sup> (both exponents negative) pairs with the global
            section x₀<sup>&minus;a&minus;1</sup>x₁<sup>&minus;b&minus;1</sup> of O(&minus;n &minus; 2).
            Their product is x₀<sup>&minus;1</sup>x₁<sup>&minus;1</sup>, which up to the
            differential dt is dt/t, the form whose residue is 1. That residue pairing is Serre
            duality on P¹, one monomial at a time.
          </p>
          <p>
            The same two statements hold on any smooth projective curve, where no row of tiles is
            available and the cohomology is much harder to see. P¹ is the one case where you can
            watch every class being born.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>H⁰ is the kernel of the Čech differential: sections that agree on the overlap.</li>
          <li>H¹ is its cokernel: overlap data no pair of chart sections can produce.</li>
          <li>For O(n) on P¹, h⁰ = max(n+1, 0) and h¹ = max(−n−1, 0).</li>
          <li>Riemann–Roch gives h⁰ − h¹ = n + 1; Serre duality gives h¹(O(n)) = h⁰(O(−n−2)).</li>
        </ul>
      </SummaryCard>
    </SchemesPageLayout>
  );
}
