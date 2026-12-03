import type { Metadata } from 'next';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TwentySevenLinesExplorer } from '@/components/AlgebraicGeometry/TwentySevenLines/TwentySevenLinesExplorer';

export const metadata: Metadata = {
  title: 'The 27 Lines on a Cubic Surface | Algebraic Geometry | MathAtlas',
  description:
    'Explore the Cayley\u2013Salmon theorem: every smooth cubic surface contains exactly 27 lines, with rich combinatorial structure.',
};

export default function TwentySevenLinesPage() {
  return (
    <AlgebraicGeometryPageLayout slug="27-lines">
      <PageHeader title="The 27 Lines on a Cubic Surface" theme="violet">
        <p>
          Every smooth cubic surface holds exactly 27 straight lines &mdash; no more, no fewer.
          On the Clebsch surface you can see all of them at once.
        </p>
      </PageHeader>

      {/* Demo: 27 Lines Explorer */}
      <section className="space-y-4">
        <SectionHeader
          title="The 27 Lines on the Clebsch Surface"
          theme="violet"
          description={
            <p>
              Rotate the surface and filter the lines by group. Make the surface transparent to see
              every line, or hide the lines to see the surface&rsquo;s shape.
            </p>
          }
        />
        <TwentySevenLinesExplorer />
        <DeepDive title="Why Exactly 27?" accentColor="violet">
          <p>
            One of the jewels of 19th-century algebraic geometry is the <strong>Cayley&ndash;Salmon
            theorem</strong> (1849): every smooth cubic surface in CP<sup>3</sup> contains
            exactly <strong>27 lines</strong>. Not &quot;at most&quot; or &quot;generically&quot;
            — exactly 27, on every smooth cubic, over any algebraically closed field. These
            lines form a rigid combinatorial structure with deep connections to root systems,
            exceptional Lie algebras, and the topology of del Pezzo surfaces.
          </p>
          <p>
            A smooth cubic surface S in CP<sup>3</sup> is isomorphic to the blow-up of
            CP<sup>2</sup> at six points p<sub>1</sub>, &hellip;, p<sub>6</sub> in general
            position. The 27 lines arise as: the 6 exceptional divisors E<sub>i</sub> (one
            for each blown-up point), the 15 strict transforms of lines p<sub>i</sub>p<sub>j</sub>{' '}
            through pairs of points, and the 6 strict transforms of conics through five of
            the six points. That gives 6 + 15 + 6 = 27.
          </p>
          <p>
            The count is invariant because the configuration of 27 lines is determined by the
            intersection form on the Picard group of S, the unimodular lattice I<sub>1,6</sub>;
            inside it, the sublattice orthogonal to the canonical class is the E<sub>6</sub>{' '}
            root lattice. The Weyl group W(E<sub>6</sub>),
            of order 51840, acts on the 27 lines and preserves the incidence structure. This
            is why the number 27 is rigid — it comes from a lattice, not a parameter count.
          </p>
        </DeepDive>
        <DeepDive title="Schl&auml;fli Double-Sixes and Tritangent Planes" accentColor="violet">
          <p>
            The 27 lines are not randomly arranged. Each line meets exactly 10 others, and the
            incidence structure is governed by the Weyl group of the exceptional root system
            E<sub>6</sub>. The lines can be organized into <strong>Schl&auml;fli double-sixes</strong>{' '}
            — pairs of six mutually skew lines where each line of one set meets exactly five
            lines of the other. On the Clebsch diagonal surface, all 27 lines are real and can
            be seen simultaneously.
          </p>
          <p>
            A <strong>Schl&auml;fli double-six</strong> is a pair of sets of 6 lines
            &#123;a<sub>1</sub>, &hellip;, a<sub>6</sub>&#125; and &#123;b<sub>1</sub>, &hellip;,
            b<sub>6</sub>&#125; where: each a<sub>i</sub> is skew to all other a<sub>j</sub>,
            each b<sub>i</sub> is skew to all other b<sub>j</sub>, and a<sub>i</sub> meets
            b<sub>j</sub> if and only if i &ne; j. There are 36 double-sixes on any smooth
            cubic surface, and each determines the remaining 15 lines uniquely.
          </p>
          <p>
            A <strong>tritangent plane</strong> is a plane that meets S in three lines (since
            a plane section of a cubic is a cubic curve, which can split into three lines).
            There are exactly <strong>45 tritangent planes</strong>, and the combinatorics of
            how they intersect encodes the full E<sub>6</sub> structure. The intersection graph of
            the 27 lines is a strongly regular graph with parameters (27, 10, 1, 5) — its
            complement is the <strong>Schl&auml;fli graph</strong>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Every smooth cubic surface contains exactly 27 lines.</li>
          <li>The lines come from blowing up the plane at 6 points: 6 + 15 + 6 = 27.</li>
          <li>They form 36 Schl&auml;fli double-sixes and 45 tritangent planes.</li>
          <li>Their symmetry group is W(E<sub>6</sub>), of order 51840.</li>
        </ul>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
