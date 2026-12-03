import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BeautifulVarietiesPageLayout } from '@/components/BeautifulVarieties/BeautifulVarietiesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RealCubicInflections } from '@/components/BeautifulVarieties/HesseConfiguration/RealCubicInflections';
import { HessePencilMorph } from '@/components/BeautifulVarieties/HesseConfiguration/HessePencilMorph';
import { ConfigurationExplorer } from '@/components/BeautifulVarieties/HesseConfiguration/ConfigurationExplorer';

export const metadata: Metadata = {
  title: 'The Hesse Configuration | Beautiful Varieties | MathAtlas',
  description:
    'Nine inflection points on twelve lines — a configuration so symmetric that it cannot be drawn with real points and real straight lines.',
};

export default function HesseConfigurationPage() {
  return (
    <BeautifulVarietiesPageLayout slug="hesse-configuration">
      <PageHeader title="The Hesse Configuration" theme="fuchsia">
        <p>
          Every smooth cubic has nine inflection points, and a line through any two of them hits a
          third. The pattern is perfectly symmetric &mdash; and <strong>impossible to draw</strong>
          with real points and lines.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Three of the Nine"
          theme="fuchsia"
          description={
            <p>
              Push the coefficients around. You will always find exactly three real inflection
              points, always on one line, as Newton noticed. The other six are complex.
            </p>
          }
        />
        <RealCubicInflections />
        <DeepDive title="Why Nine, and Why Only Three Are Real" accentColor="fuchsia">
          <p>
            Those nine points are arranged with an almost unreasonable amount of symmetry. Take any
            two of them and draw the line through them: that line always hits a{' '}
            <em>third</em> inflection point. Never zero, never two — always exactly one more.
            Counting up, the nine points lie on twelve such lines, with three points on each line
            and four lines through each point. This is the{' '}
            <strong>Hesse configuration</strong>, written (9<sub>4</sub>, 12<sub>3</sub>).
          </p>
          <p>
            An inflection point of a plane curve F = 0 is a point where the curve meets its own
            tangent line three times over. The condition is that the{' '}
            <strong>Hessian</strong> — the determinant of the 3&times;3 matrix of second partial
            derivatives of F — also vanishes there. For a cubic, that Hessian is itself a cubic
            curve, so we are intersecting two cubics. By{' '}
            <Link
              href="/algebraic-geometry/bezouts-theorem"
              className="text-violet-600 dark:text-violet-400 hover:underline"
            >
              B&eacute;zout&rsquo;s theorem
            </Link>{' '}
            they meet in 3 &times; 3 = 9 points. That is where the nine comes from, and it is
            why the count never varies.
          </p>
          <p>
            The nine inflection points also form a group. Fix one of them as the identity and the
            other eight become the 3-torsion points of the elliptic curve: the points P with
            P + P + P = 0. That group is Z/3 &times; Z/3 — nine elements — and three inflection
            points are collinear precisely when they add up to zero in it. The collinearity rule
            is not geometric happenstance; it is addition.
          </p>
          <p>
            Complex conjugation permutes the nine points, and a real cubic&rsquo;s real
            inflections are the ones fixed by it. The fixed points form a subgroup of
            Z/3 &times; Z/3, so there are 1, 3, or 9 of them. All nine is impossible — nine real
            points with three on every line through two of them would violate the
            Sylvester&ndash;Gallai theorem — and just one is ruled out on the curve itself: the
            real points of a smooth cubic form a group whose identity component is a circle, and
            P + P + P = 0 has exactly three solutions on a circle (an odd multiple of a point on
            a second oval stays off the identity component, so the extra oval contributes none).
            So exactly three inflection points are real, and being a subgroup summing to zero,
            they are collinear.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Hesse Pencil"
          theme="fuchsia"
          description={
            <p>
              Sweep through the cubics x&sup3; + y&sup3; + z&sup3; + t&#183;xyz = 0 and watch the
              nine base points stay put. Snap to a degenerate member to see it collapse into a
              triangle of lines.
            </p>
          }
        />
        <HessePencilMorph />
        <DeepDive title="Twelve Lines from Four Triangles" accentColor="fuchsia">
          <p>
            The <strong>Hesse pencil</strong> is the one-parameter family of cubics
            &lambda;(x&sup3; + y&sup3; + z&sup3;) + &mu;&#183;xyz = 0. Every member passes through
            the same nine points — the base points of the pencil — and those nine points are
            exactly the inflection points of every smooth member. One family, one set of nine
            points, shared by all of its curves.
          </p>
          <p>
            Almost every member is a smooth elliptic curve, but exactly{' '}
            <strong>four members degenerate</strong> into a triangle of three lines: the member
            xyz = 0 (the three coordinate axes), and the three members at t&sup3; = &minus;27, of
            which only t = &minus;3 is real. Four triangles, three lines each, gives{' '}
            <strong>4 &times; 3 = 12 lines</strong> — precisely the twelve lines of the Hesse
            configuration. The configuration is not imposed from outside; it falls out of the
            pencil.
          </p>
          <p>
            At t = &minus;3 the cubic factors as (x + y + z)(x + &omega;y + &omega;&sup2;z)(x +
            &omega;&sup2;y + &omega;z), where &omega; is a primitive cube root of unity. Only the
            first factor is a real line; the other two are complex conjugates, and they meet the
            real plane in a single isolated point. Watch for it in the demo — a lone dot with no
            curve attached, which is exactly what a pair of complex lines looks like from inside
            the real world.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Configuration Itself"
          theme="fuchsia"
          description={
            <p>
              Hover to trace the twelve lines through the nine points. Then tick &ldquo;try to
              straighten&rdquo; and watch four of the lines refuse.
            </p>
          }
        />
        <ConfigurationExplorer />
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Every smooth cubic has exactly nine inflection points over the complex numbers.</li>
          <li>They lie on twelve lines, three points per line and four lines per point.</li>
          <li>Only three are ever real, and those three are always collinear.</li>
          <li>No real drawing exists: Sylvester&ndash;Gallai demands an ordinary line, and Hesse has none.</li>
        </ul>
      </SummaryCard>
    </BeautifulVarietiesPageLayout>
  );
}
