import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BeautifulVarietiesPageLayout } from '@/components/BeautifulVarieties/BeautifulVarietiesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CurveZooBrowser } from '@/components/BeautifulVarieties/RealCurveZoo/CurveZooBrowser';
import { HarnackBound } from '@/components/BeautifulVarieties/RealCurveZoo/HarnackBound';
import { NestingSchemes } from '@/components/BeautifulVarieties/RealCurveZoo/NestingSchemes';

export const metadata: Metadata = {
  title: "The Real Curve Zoo & Hilbert's 16th | Beautiful Varieties | MathAtlas",
  description:
    'How many ovals can a real plane curve have, and how can they nest? A zoo of classical curves ending at a Hilbert problem that is still open.',
};

export default function RealCurveZooPage() {
  return (
    <BeautifulVarietiesPageLayout slug="real-curve-zoo">
      <PageHeader title="The Real Curve Zoo & Hilbert's 16th" theme="fuchsia">
        <p>
          Draw the real solutions of a polynomial and you get a curve, often with closed loops
          called <strong>ovals</strong>. How many ovals is settled. How they can nest is
          Hilbert&rsquo;s sixteenth problem, and it is still open.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Zoo"
          theme="fuchsia"
          description={
            <p>
              Browse eight classical curves. On the Cassini ovals, slide the parameter and watch
              two ovals fuse into one, passing through the lemniscate.
            </p>
          }
        />
        <CurveZooBrowser />
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Watching Ovals Be Born"
          theme="fuchsia"
          description={
            <p>
              Multiply a few ellipses together, then add a small constant &epsilon; to burst every
              crossing open. Sweep &epsilon; through zero and watch the arrangement and oval count
              flip.
            </p>
          }
        />
        <HarnackBound />
        <DeepDive title="Harnack&rsquo;s Bound, and Why Ovals Are the Right Thing to Count" accentColor="fuchsia">
          <p>
            A smooth real projective curve breaks into finitely many connected pieces. In the
            projective plane, a piece either bounds a disc — an <strong>oval</strong> — or it does
            not, and there can be at most one of the latter kind. So counting pieces is essentially
            counting ovals, and it is a genuine topological invariant of the curve.
          </p>
          <p>
            <strong>Harnack&rsquo;s theorem (1876):</strong> a smooth curve of degree d has at most
            (d&minus;1)(d&minus;2)/2 + 1 components. The expression is not arbitrary — it is the{' '}
            <em>genus</em> of a smooth plane curve of degree d, plus one. The complex curve is a
            surface with g handles, complex conjugation acts on it, and the real curve is the fixed
            set; a theorem about how an involution can act on a genus-g surface caps the number of
            fixed circles at g + 1.
          </p>
          <p>
            Harnack also proved the bound is <em>sharp</em> at every degree, by constructing curves
            that reach it. Those are the <strong>M-curves</strong> — maximal curves. His method is
            the perturbation trick in the next demo: build a deliberately singular curve as a
            product of simpler ones, then nudge it so every singular point bursts open.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Three Ways to Arrange Eleven Ovals"
          theme="fuchsia"
          description={
            <p>
              Compare the three ways to arrange eleven ovals on a sextic, found over seventy-eight
              years, then see how far the classification has got.
            </p>
          }
        />
        <NestingSchemes />
        <DeepDive title="The Hard Half: Arrangement" accentColor="fuchsia">
          <p>
            Knowing a sextic can have 11 ovals says nothing about how they sit relative to one
            another. Ovals can nest — one enclosing another — and the pattern of nesting is what
            Hilbert asked about. For degree 6 with the maximal 11 ovals there turn out to be
            exactly three possibilities, and getting to that answer took nearly a century.
          </p>
          <p>
            Harnack exhibited one arrangement in 1876. Hilbert found a second in 1891 and believed
            that was the end of it. He was wrong: <strong>Gudkov</strong> constructed a third in
            1969 and proved the list complete. Gudkov also spotted a startling pattern in the data
            — for an M-curve of even degree d = 2k, the number of ovals of one nesting parity
            satisfies a congruence mod 8 — and that observation, later proved by Arnold and Rokhlin,
            opened up the whole modern approach via topology of four-manifolds.
          </p>
          <p>
            The other great surprise was a demolition. In 1906 <strong>Ragsdale</strong> conjectured
            bounds on how ovals of each parity could be distributed. It stood for most of a century
            before <strong>Itenberg</strong> produced counterexamples in the 1990s, built with{' '}
            <strong>Viro&rsquo;s patchworking</strong> — a technique for assembling curves out of
            combinatorial pieces that is a close cousin of the tropical geometry in this
            module&rsquo;s{' '}
            <Link
              href="/beautiful-varieties/amoebas-and-tropical-curves"
              className="text-module hover:underline"
            >
              amoebas lesson
            </Link>
            . The stick figures turned out to be strong enough to break a ninety-year-old
            conjecture.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A degree-d curve has at most (d&minus;1)(d&minus;2)/2 + 1 ovals (Harnack, 1876).</li>
          <li>Perturbing a product of simple curves bursts each crossing into an arc.</li>
          <li>Degree 6 allows exactly three maximal arrangements; Gudkov found the third in 1969.</li>
          <li>From degree 8 up, the possible arrangements are unknown.</li>
        </ul>
      </SummaryCard>
    </BeautifulVarietiesPageLayout>
  );
}
