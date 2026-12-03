import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BeautifulVarietiesPageLayout } from '@/components/BeautifulVarieties/BeautifulVarietiesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LatticeToTorus } from '@/components/BeautifulVarieties/CurvesAreDoughnuts/LatticeToTorus';
import { WeierstrassMap } from '@/components/BeautifulVarieties/CurvesAreDoughnuts/WeierstrassMap';
import { ModuliExplorer } from '@/components/BeautifulVarieties/CurvesAreDoughnuts/ModuliExplorer';

export const metadata: Metadata = {
  title: 'Elliptic Curves Are Doughnuts | Beautiful Varieties | MathAtlas',
  description:
    'A lattice in the complex plane rolls up into a torus, and the Weierstrass function reveals that the torus was secretly a cubic curve all along.',
};

export default function CurvesAreDoughnutsPage() {
  return (
    <BeautifulVarietiesPageLayout slug="curves-are-doughnuts">
      <PageHeader title="Elliptic Curves Are Doughnuts" theme="fuchsia">
        <p>
          The cubic y&sup2; = x&sup3; + ax + b comes with a strange chord-and-tangent rule for
          adding points. The secret: the curve <strong>is a doughnut</strong>, and that rule is
          ordinary addition, wrapped around.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Rolling Up the Plane"
          theme="fuchsia"
          description={
            <p>
              The plane, a lattice of points m + n&tau;, and a rule: points that differ by a
              lattice vector count as the same. Press play and watch the plane roll up into a
              torus.
            </p>
          }
        />
        <LatticeToTorus />
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Weierstrass Map"
          theme="fuchsia"
          description={
            <p>
              Drag a point around the torus on the left and watch its image travel along the cubic
              on the right. The yellow circles land on the curve&rsquo;s two real branches.
            </p>
          }
        />
        <WeierstrassMap />
        <DeepDive title="From a Doughnut to an Equation" accentColor="fuchsia">
          <p>
            The torus C/&Lambda; is a lovely object but it comes with no polynomial. To find one we
            need functions on it — that is, functions on C that are unchanged when you shift by any
            lattice vector. Such <em>doubly periodic</em> functions are hard to come by: a
            non-constant one must have poles, because a holomorphic function that is bounded on the
            whole plane is constant.
          </p>
          <p>
            Weierstrass&rsquo;s solution was to build one by brute force. Sum 1/(z &minus;
            &omega;)&sup2; over every lattice vector &omega;, with a correction term to make the sum
            converge:
          </p>
          <p className="text-center font-mono text-sm text-module my-4">
            ℘(z) = 1/z&sup2; + &Sigma; [ 1/(z &minus; &omega;)&sup2; &minus; 1/&omega;&sup2; ]
          </p>
          <p>
            The result is doubly periodic by construction, with a double pole at each lattice
            point. And now the miracle: ℘ and its derivative ℘&prime; are not independent. They
            satisfy
          </p>
          <p className="text-center font-mono text-sm text-module my-4">
            (℘&prime;)&sup2; = 4℘&sup3; &minus; g&#8322;℘ &minus; g&#8323;
          </p>
          <p>
            where g&#8322; and g&#8323; are numbers computed from the lattice alone. That is a
            cubic equation. Setting x = ℘(z) and y = ℘&prime;(z) sends every point of the torus
            onto the curve y&sup2; = 4x&sup3; &minus; g&#8322;x &minus; g&#8323;, and the map is a
            perfect one-to-one correspondence once z = 0 is sent to the point at infinity. The
            equation was not chosen; it was forced by the lattice.
          </p>
        </DeepDive>
        <DeepDive title="Why Chords and Tangents Compute Addition" accentColor="fuchsia">
          <p>
            On the torus, addition is unambiguous: z&#8321; and z&#8322; are complex numbers, so
            add them and wrap the result back into the tile. The claim is that this matches the
            geometric rule on the cubic — draw the line through two points, find the third
            intersection, reflect it.
          </p>
          <p>
            The reason is a counting theorem about doubly periodic functions: the zeros minus the
            poles of such a function, counted with multiplicity over one tile, always sum to a
            lattice vector. A straight line ax + by + c = 0 pulls back to the function
            a℘(z) + b℘&prime;(z) + c on the torus, which has exactly three zeros and a pole of
            order three at the origin. Subtracting the triple pole at z = 0 costs nothing, so the
            three zeros z&#8321;, z&#8322;, z&#8323; must satisfy
            z&#8321; + z&#8322; + z&#8323; = 0.
          </p>
          <p>
            In other words: <strong>three points of the cubic are collinear exactly when they sum
            to zero on the torus.</strong> That is the whole group law, and it is a statement about
            addition of complex numbers. The chord-and-tangent construction is explored in its own
            right in the Algebraic Geometry module&rsquo;s{' '}
            <Link
              href="/algebraic-geometry/elliptic-curves"
              className="text-violet-600 dark:text-violet-400 hover:underline"
            >
              Elliptic Curves &amp; the Group Law
            </Link>{' '}
            lesson.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Space of All Doughnuts"
          theme="fuchsia"
          description={
            <p>
              Drag &tau; around the upper half-plane. Outside the shaded region, a cyan marker
              shows the equivalent &tau; inside it; the j-invariant says which curve you are on.
            </p>
          }
        />
        <ModuliExplorer />
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A complex elliptic curve is a torus: the plane modulo a lattice.</li>
          <li>The Weierstrass ℘-function turns the torus into a cubic equation.</li>
          <li>Three points on the cubic are collinear exactly when they sum to zero on the torus.</li>
          <li>The j-invariant tells curves apart: same j, same curve.</li>
        </ul>
      </SummaryCard>
    </BeautifulVarietiesPageLayout>
  );
}
