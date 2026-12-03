import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BeautifulVarietiesPageLayout } from '@/components/BeautifulVarieties/BeautifulVarietiesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LinesMeetingFourLines } from '@/components/BeautifulVarieties/EnumerativeConics/LinesMeetingFourLines';
import { ConicsThroughConstraints } from '@/components/BeautifulVarieties/EnumerativeConics/ConicsThroughConstraints';
import { SteinersMistake } from '@/components/BeautifulVarieties/EnumerativeConics/SteinersMistake';

export const metadata: Metadata = {
  title: 'The 3264 Conics | Beautiful Varieties | MathAtlas',
  description:
    'How many conics are tangent to five given conics? Steiner said 7776 and was wrong. The true answer is 3264 — and all of them can be real.',
};

export default function ConicsPage() {
  return (
    <BeautifulVarietiesPageLayout slug="3264-conics">
      <PageHeader title="The 3264 Conics" theme="fuchsia">
        <p>
          How many conics are tangent to five given conics? Jakob Steiner said 7776 in 1848.
          He was wrong: the answer, found by Chasles in 1864, is <strong>3264</strong>.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Warm-Up in Three Dimensions"
          theme="fuchsia"
          description={
            <p>
              Four lines float in space, no two meeting. Guess how many lines cross all four,
              rotate the scene, then reveal the answer &mdash; it never changes.
            </p>
          }
        />
        <LinesMeetingFourLines />
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="1, 2, 4, 4, 2, 1"
          theme="fuchsia"
          description={
            <p>
              Choose how many point and tangency conditions to impose, then drag the constraints
              around. The counts read 1, 2, 4, 4, 2, 1, and the panel shows how many solutions are
              real.
            </p>
          }
        />
        <ConicsThroughConstraints />
        <DeepDive title="The Space of All Conics" accentColor="fuchsia">
          <p>
            The trick that makes enumerative geometry work is to stop thinking about one curve at a
            time and think about the <em>space of all of them</em>. A conic is
            a x&sup2; + b xy + c y&sup2; + d x + e y + f = 0, six coefficients, and scaling all six
            gives the same curve — so the conics form a five-dimensional projective space
            P&#8309;. One conic, one point.
          </p>
          <p>
            Now geometric conditions become subvarieties. &ldquo;Passes through a fixed point&rdquo;
            is one linear equation in the coefficients, so it is a hyperplane. &ldquo;Tangent to a
            fixed line&rdquo; is a quadratic condition. &ldquo;Tangent to a fixed conic&rdquo; is a
            degree-6 condition. Counting solutions becomes intersecting subvarieties, and{' '}
            <Link
              href="/algebraic-geometry/bezouts-theorem"
              className="text-violet-600 dark:text-violet-400 hover:underline"
            >
              B&eacute;zout&rsquo;s theorem
            </Link>{' '}
            says to multiply the degrees.
          </p>
          <p>
            Five dimensions means five conditions give a finite answer. Mixing point and tangency
            conditions gives the six <strong>characteristic numbers</strong> of conics — and they
            read 1, 2, 4, 4, 2, 1, a palindrome. That symmetry is not a coincidence: projective
            duality swaps points with lines and takes conics to conics, so it reflects the list onto
            itself.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Steiner's Mistake, in Five Steps"
          theme="fuchsia"
          description={
            <p>
              Step through the story: the space of conics, Steiner&rsquo;s count, the doubled
              lines that spoiled it, Chasles&rsquo; repair, and all 3264 solutions made real.
            </p>
          }
        />
        <SteinersMistake />
        <DeepDive title="Why the Mistake Mattered" accentColor="fuchsia">
          <p>
            Steiner&rsquo;s error was not careless arithmetic; it was a subtle failure of
            B&eacute;zout&rsquo;s theorem. B&eacute;zout counts intersection points correctly only
            when the intersection is genuinely a finite set of points. Here the five hypersurfaces
            share an entire <strong>surface</strong> of double lines — the Veronese surface — and
            that shared component absorbs a great deal of the count. The number 7776 is the honest
            total of genuine solutions plus the excess contributed by that surface.
          </p>
          <p>
            Extracting the true count means separating the genuine solutions from the parasitic
            ones, and the modern tool for that is <strong>excess intersection theory</strong>: blow
            up along the offending surface and compute a correction term. Fulton and MacPherson put
            this on a rigorous footing in the 1970s, and the 3264 conics are its showcase example —
            the title of Eisenbud and Harris&rsquo;s standard textbook on the subject is simply{' '}
            <em>3264 and All That</em>.
          </p>
          <p>
            The same pattern recurs throughout enumerative geometry, and it is why the subject
            needed a century of foundations before its answers could be trusted. Hermann Schubert
            computed dozens of such numbers in the 1870s by a &ldquo;principle of conservation of
            number&rdquo; that worked but could not be justified; justifying it became{' '}
            <strong>Hilbert&rsquo;s fifteenth problem</strong>. The counting was right. The reasoning
            took a hundred years to catch up.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Conics form a five-dimensional space, so five conditions give a finite count.</li>
          <li>Steiner&rsquo;s 7776 counted doubled lines that fake tangency to every conic.</li>
          <li>Chasles got 3264 by tracking each conic together with its tangent lines.</li>
          <li>All 3264 conics can be real at once (Ronga, Tognoli and Vust, 1997).</li>
        </ul>
      </SummaryCard>
    </BeautifulVarietiesPageLayout>
  );
}
