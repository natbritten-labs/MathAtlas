import type { Metadata } from 'next';
import { SchemesPageLayout } from '@/components/Schemes/SchemesPageLayout';
import { PageHeader, SummaryCard, SectionHeader } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SpecZExplorer } from '@/components/Schemes/TheSpectrum/SpecZExplorer';
import { SpecBuilder } from '@/components/Schemes/TheSpectrum/SpecBuilder';

export const metadata: Metadata = {
  title: 'The Spectrum of a Ring | Schemes & Modern Algebraic Geometry | MathAtlas',
  description:
    'Understand Spec(R) as the set of prime ideals of a ring, with examples from Spec(Z) and classical varieties.',
};

export default function TheSpectrumPage() {
  return (
    <SchemesPageLayout slug="the-spectrum">
      <PageHeader title="The Spectrum of a Ring" theme="rose">
        <p>
          Take a ring, collect its prime ideals, and you have a space: the
          <strong>spectrum</strong> Spec(R). For the integers, that space has one point for
          every prime number, plus one mysterious extra point.
        </p>
      </PageHeader>

      <section className="mt-12">
        <SectionHeader
          title="Spec(Z) Explorer"
          description={
            <p>
              Move the slider or press a button to pick n. The primes dividing n light up as the
              closed set V(n), and everything else is the open set D(n). Switch on the generic point
              (0) and notice that it sits in every open set D(n) for n &ne; 0.
            </p>
          }
          theme="rose"
        />
        <SpecZExplorer />
        <DeepDive title="The Spectrum of a Ring" accentColor="rose">
          <p>
            In classical algebraic geometry, the points of a variety correspond to maximal ideals
            of a coordinate ring. Grothendieck&apos;s key insight was to enlarge this: instead of
            using only maximal ideals, we use <strong>all prime ideals</strong>. The resulting
            space, Spec(R), is called the <strong>spectrum</strong> of the ring R. This seemingly
            small change — including primes that aren&apos;t maximal — unlocks an enormous amount
            of geometric structure and makes algebraic geometry work over any commutative ring, not
            just polynomial rings over a field.
          </p>
          <p>
            The simplest and most illuminating example is Spec(ℤ), the spectrum of the
            integers. Its points are the prime ideals (2), (3), (5), (7), &hellip; — one for each
            prime number — plus a mysterious <strong>generic point</strong> (0). The generic point
            belongs to every nonempty open set and &quot;spreads out&quot; over the entire space.
            If you&apos;ve worked through the Algebraic Geometry module, think of Spec as the
            upgrade that lets geometry talk to number theory.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12">
        <SectionHeader
          title="Spec Builder"
          description={
            <p>
              Pick a ring and compare the pictures: one point per prime for ℤ, just two points
              for ℤ/6ℤ, three levels of points for k[x, y], and a single fat point for
              k[x]/(x&sup2;).
            </p>
          }
          theme="rose"
        />
        <SpecBuilder />
        <DeepDive title="Points of Spec(R)" accentColor="rose">
          <p>
            A point of Spec(R) is a prime ideal 𝔭 &sube; R. When R = k[x<sub>1</sub>,
            &hellip;, x<sub>n</sub>]/I is the coordinate ring of a variety, the maximal ideals
            of R correspond to the classical points of the variety (over an algebraically closed
            field). But Spec(R) also contains non-maximal primes — these correspond to
            irreducible subvarieties. For instance, in Spec(k[x, y]), the prime (y) is a point
            representing the entire x-axis, not a single location.
          </p>
          <p>
            The <strong>closed points</strong> of Spec(R) are precisely the maximal ideals.
            These are the &quot;ordinary&quot; points that behave like classical variety points.
            Every other prime ideal corresponds to a &quot;thicker&quot; piece of geometry — a
            generic point of an irreducible closed subset. In Spec(ℤ), the closed points
            are (2), (3), (5), &hellip; while the generic point (0) sits underneath them all,
            belonging to every open set.
          </p>
        </DeepDive>
        <DeepDive title="From Classical Varieties to Spectra" accentColor="rose">
          <p>
            In the classical setting, you start with an algebraically closed field k, form
            polynomial rings, and study zero sets. The Nullstellensatz guarantees a bijection
            between points of a variety and maximal ideals of its coordinate ring. Spec
            generalizes this in two directions: it works over <em>any</em> commutative ring
            (not just k-algebras), and it sees <em>all</em> prime ideals (not just maximal ones).
          </p>
          <p>
            This generalization is essential for arithmetic geometry (studying varieties over
            ℤ or ℤ<sub>p</sub>) and for seeing families of varieties as single
            geometric objects. A morphism Spec(ℤ[x]/(x&sup2; + 1)) &rarr; Spec(ℤ)
            encodes the arithmetic of the Gaussian integers over all primes simultaneously —
            something impossible in the classical framework.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>The points of Spec(R) are the prime ideals of R.</li>
          <li>Spec(ℤ) has a closed point for each prime number, plus the generic point (0).</li>
          <li>The generic point lies in every nonempty open set.</li>
          <li>Closed points are maximal ideals; other primes stand for whole irreducible pieces.</li>
        </ul>
      </SummaryCard>
    </SchemesPageLayout>
  );
}
