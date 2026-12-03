import type { Metadata } from 'next';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { VIDictionary } from '@/components/AlgebraicGeometry/Nullstellensatz/VIDictionary';

export const metadata: Metadata = {
  title: 'The Nullstellensatz & Ideal-Variety Correspondence | Algebraic Geometry | MathAtlas',
  description:
    'Explore Hilbert\u2019s Nullstellensatz, the V and I functors, radical ideals, and the correspondence between algebra and geometry.',
};

export default function NullstellensatzPage() {
  return (
    <AlgebraicGeometryPageLayout slug="nullstellensatz">
      <PageHeader title="The Nullstellensatz & Ideal-Variety Correspondence" theme="violet">
        <p>
          Hilbert&apos;s <strong>Nullstellensatz</strong> says that sets of equations and the shapes
          they cut out are, up to radicals, two descriptions of the same thing.
        </p>
      </PageHeader>

      {/* Demo: V-I Dictionary */}
      <section className="space-y-4">
        <SectionHeader
          title="The V&ndash;I Dictionary"
          theme="violet"
          description={
            <p>
              Click through the presets: the left panel lists the generators of an ideal I, the right
              draws V(I). Notice that adding a generator shrinks the variety.
            </p>
          }
        />
        <VIDictionary />
        <DeepDive title="The Three Forms of the Nullstellensatz" accentColor="violet">
          <p>
            Hilbert&apos;s <strong>Nullstellensatz</strong> (&quot;zero locus theorem&quot;) is
            the fundamental bridge between commutative algebra and algebraic geometry. In its
            strongest form, it states that over an algebraically closed field k, the functors
            V (ideals &rarr; varieties) and I (varieties &rarr; ideals) set up a
            bijection between <strong>radical ideals</strong> of k[x<sub>1</sub>, &hellip;,
            x<sub>n</sub>] and <strong>affine varieties</strong> in k<sup>n</sup>.
          </p>
          <p>
            The <strong>weak Nullstellensatz</strong> says that if k is algebraically closed,
            every maximal ideal of k[x<sub>1</sub>, &hellip;, x<sub>n</sub>] has the form
            (x<sub>1</sub> - a<sub>1</sub>, &hellip;, x<sub>n</sub> - a<sub>n</sub>) for some
            point (a<sub>1</sub>, &hellip;, a<sub>n</sub>) &isin; k<sup>n</sup>. Equivalently,
            the only proper ideal J with V(J) = &empty; is J = k[x<sub>1</sub>, &hellip;,
            x<sub>n</sub>] itself (i.e., J contains 1). If your polynomials have no common zero,
            then 1 can be written as a polynomial combination of them.
          </p>
          <p>
            The <strong>strong Nullstellensatz</strong> says I(V(J)) = &radic;J: a polynomial
            f vanishes on V(J) if and only if some power f<sup>m</sup> lies in J. This is
            deeper than the weak version — it tells you not just about maximal ideals but about
            all radical ideals. The <strong>combinatorial Nullstellensatz</strong> (Alon, 1999)
            is a different result, used in combinatorics, that provides a sufficient condition
            for a polynomial to be nonzero on a grid.
          </p>
        </DeepDive>
        <DeepDive title="The Algebra-Geometry Dictionary" accentColor="violet">
          <p>
            The precise statement is I(V(J)) = &radic;J — the ideal of polynomials vanishing
            on V(J) is the radical of J. This means that the geometry of zero sets perfectly
            encodes the algebra of radical ideals, and vice versa. Maximal ideals correspond to
            points, prime ideals to irreducible varieties, and the inclusion-reversing nature
            of the correspondence gives the Zariski topology its distinctive character. The
            Nullstellensatz connects directly to the Rings &amp; Fields module.
          </p>
          <p>
            The Nullstellensatz establishes a dictionary: <strong>radical ideals</strong> &harr;
            varieties, <strong>prime ideals</strong> &harr; irreducible varieties,
            <strong> maximal ideals</strong> &harr; points. The inclusion ordering reverses:
            J<sub>1</sub> &sube; J<sub>2</sub> implies V(J<sub>2</sub>) &sube; V(J<sub>1</sub>).
            The Zariski topology on Spec(R) — the set of all prime ideals — generalizes this
            to arbitrary commutative rings, leading to Grothendieck&apos;s scheme theory.
          </p>
          <p>
            This correspondence is not merely formal. It allows geometric reasoning to solve
            algebraic problems and algebraic computation (Gr&ouml;bner bases, primary
            decomposition) to answer geometric questions. The ring-theoretic notion of
            &quot;localization&quot; corresponds to &quot;zooming in&quot; on a point, and
            the algebraic notion of &quot;integral closure&quot; corresponds to
            &quot;resolving singularities.&quot;
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>If polynomials share no common zero, 1 is a combination of them.</li>
          <li>I(V(J)) = &radic;J: a polynomial vanishes on V(J) exactly when a power of it lies in J.</li>
          <li>Radical ideals match varieties, prime ideals irreducible ones, maximal ideals points.</li>
          <li>Bigger ideals give smaller varieties.</li>
        </ul>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
