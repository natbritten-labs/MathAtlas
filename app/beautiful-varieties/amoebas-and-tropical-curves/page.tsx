import React from 'react';
import type { Metadata } from 'next';
import { BeautifulVarietiesPageLayout } from '@/components/BeautifulVarieties/BeautifulVarietiesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { AmoebaPlotter } from '@/components/BeautifulVarieties/TropicalCurves/AmoebaPlotter';
import { DequantizationMorph } from '@/components/BeautifulVarieties/TropicalCurves/DequantizationMorph';
import { TropicalCurveBuilder } from '@/components/BeautifulVarieties/TropicalCurves/TropicalCurveBuilder';

export const metadata: Metadata = {
  title: 'Amoebas & Tropical Curves | Beautiful Varieties | MathAtlas',
  description:
    'Take logarithms of an algebraic curve and it casts an amoeba-shaped shadow that crystallizes into the piecewise-linear bones of a tropical curve.',
};

export default function AmoebasAndTropicalCurvesPage() {
  return (
    <BeautifulVarietiesPageLayout slug="amoebas-and-tropical-curves">
      <PageHeader title="Amoebas & Tropical Curves" theme="fuchsia">
        <p>
          Send each point of a complex curve to <strong>(log|x|, log|y|)</strong> and it casts a
          shadow shaped like an <strong>amoeba</strong>. Squeeze the shadow and it crystallizes into
          a stick figure of straight segments: a <strong>tropical curve</strong>.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Log Shadow"
          theme="fuchsia"
          description={
            <p>
              Pick a line, a conic, or a cubic, and drag the coefficient sizes. Watch the body swell
              and the holes open and close. Outside the shaded region, one term outweighs the rest,
              so no solution can sit there.
            </p>
          }
        />
        <AmoebaPlotter />
        <DeepDive title="Why It Has Tentacles" accentColor="fuchsia">
          <p>
            It looks like an <strong>amoeba</strong>. A blobby body with tentacles reaching off to
            infinity, and often holes in the middle. The name was coined by Gelfand, Kapranov and
            Zelevinsky in 1994, and it is exactly right. The tentacles are not decorative: their
            directions are dictated by the Newton polygon of the polynomial you started with.
          </p>
          <p>
            Far from the origin of the log plane, one monomial of the polynomial usually dominates
            everything else, and a sum with one dominant term cannot vanish. So the amoeba can only
            reach out to infinity along the directions where <em>two</em> monomials stay comparable
            — and those directions are determined by the{' '}
            <strong>Newton polygon</strong>, the convex hull of the exponent vectors (i, j) of the
            monomials appearing in the polynomial.
          </p>
          <p>
            Precisely: each edge of the Newton polygon contributes tentacles pointing along its
            outward normal — at least one, and at most the number of lattice steps along the edge.
            A line 1 + x + y has a triangular Newton polygon whose three edges each have lattice
            length one, so its amoeba is exactly a three-tentacled blob. The <em>directions</em>{' '}
            are fixed by which monomials are present; how many parallel tentacles share a
            direction depends on the coefficients.
          </p>
          <p>
            The holes are subtler and depend on the actual coefficients. A theorem of Forsberg,
            Passare and Tsikh says the components of an amoeba&rsquo;s complement are indexed by
            lattice points of the Newton polygon — the unbounded ones by points on the boundary,
            and the holes by points in the interior. Push the coefficients around in the demo
            above and you can watch holes open and close, but never more of them than the polygon
            has interior lattice points.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Watching the Amoeba Crystallize"
          theme="fuchsia"
          description={
            <p>
              Let the base t grow and watch the amoeba narrow toward the overlaid tropical curve.
              This squeeze is called <strong>Maslov dequantization</strong>.
            </p>
          }
        />
        <DequantizationMorph />
        <DeepDive title="Arithmetic in the Limit: Why Plus Becomes Min" accentColor="fuchsia">
          <p>
            Watch what happens to arithmetic under the squeeze. Write numbers as powers of t, say
            t<sup>a</sup> and t<sup>b</sup>. Multiplying them gives t<sup>a+b</sup> — so{' '}
            <strong>multiplication turns into addition</strong> of exponents. Adding them gives
            roughly t<sup>max(a,b)</sup>, since the bigger power swamps the smaller — so{' '}
            <strong>addition turns into taking a maximum</strong> (or, with the opposite sign
            convention, a minimum).
          </p>
          <p>
            That is the whole of tropical arithmetic: a semiring in which &ldquo;plus&rdquo; means
            take the minimum and &ldquo;times&rdquo; means ordinary addition. A tropical polynomial
            is therefore a <em>minimum of affine functions</em>, which is a piecewise-linear
            function, and the tropical curve is its <strong>corner locus</strong> — the set of
            points where the minimum is achieved twice over and the function fails to be smooth.
          </p>
          <p>
            The name has nothing to do with the mathematics. It honours the Brazilian computer
            scientist <strong>Imre Simon</strong>, who pioneered min-plus algebra; French
            colleagues began calling it &ldquo;tropical&rdquo; in his honour, and the label stuck.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Build Your Own Tropical Curve"
          theme="fuchsia"
          description={
            <p>
              Choose a degree and push the coefficients. Hover either panel to match each edge of
              the curve with the perpendicular edge of the subdivided Newton polygon.
            </p>
          }
        />
        <TropicalCurveBuilder />
        <DeepDive title="Why Anyone Cares" accentColor="fuchsia">
          <p>
            Flattening a curve into a stick figure sounds like losing everything. The surprise is
            how much survives. Tropical curves obey their own version of B&eacute;zout&rsquo;s
            theorem: two tropical curves of degrees m and n meet in mn points, counted with the
            right multiplicities. They have a genus, given by the number of independent loops in
            the graph. They satisfy a balancing condition at every vertex that is the exact
            shadow of an algebraic identity.
          </p>
          <p>
            The payoff came in 2005, when <strong>Grigory Mikhalkin</strong> proved his
            correspondence theorem: counting complex algebraic curves through a set of points gives
            the same answer as counting tropical curves through the corresponding tropical points.
            A hard problem in complex geometry became a finite combinatorial search over graphs.
            Enumerative problems that had resisted classical attack fell to counting stick figures.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>The amoeba is the log shadow of a complex curve, drawn in the ordinary plane.</li>
          <li>Its tentacles point in directions set by the Newton polygon.</li>
          <li>Tropical arithmetic: &ldquo;plus&rdquo; is minimum and &ldquo;times&rdquo; is plus.</li>
          <li>Mikhalkin (2005): counting tropical curves counts complex curves.</li>
        </ul>
      </SummaryCard>
    </BeautifulVarietiesPageLayout>
  );
}
