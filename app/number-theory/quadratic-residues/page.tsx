import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { QuadraticResidueGrid } from '@/components/NumberTheory/QuadraticResidueGrid';
import { LegendreSymbolCalculator } from '@/components/NumberTheory/LegendreSymbolCalculator';
import { QuadraticReciprocityVisualizer } from '@/components/NumberTheory/QuadraticReciprocityVisualizer';
import { GaussianIntegerPlotter } from '@/components/NumberTheory/GaussianIntegerPlotter';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/NumberTheory/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Quadratic Residues & Reciprocity | Number Theory',
  description:
    'Discover which numbers are perfect squares modulo a prime, the Legendre symbol, and Gauss\'s "Golden Theorem" of quadratic reciprocity.',
};

export default function QuadraticResiduesPage() {
  return (
    <NumberTheoryPageLayout slug="quadratic-residues">
      {/* Introduction */}
      <PageHeader title="Gauss's Golden Theorem" theme="amber">
        <p>
          Which numbers are perfect squares on a prime clock? The answer hides a symmetry
          between pairs of primes that Gauss called his golden theorem.
        </p>
      </PageHeader>

      {/* Demo 1: QR Grid */}
      <section className="space-y-4">
        <SectionHeader
          title="Quadratic Residue Grid"
          theme="amber"
          description={
            <p className="mb-0">
              Choose a prime p and watch each number get squared mod p. Exactly half the nonzero
              values light up, because a and p &minus; a give the same square.
            </p>
          }
        />
        <QuadraticResidueGrid />
        <DeepDive title="Quadratic Residue Grid" accentColor="amber">
          <p>
            Which numbers are perfect squares modulo a prime? The answer reveals deep structure:
            exactly half of the nonzero residues are <strong>quadratic residues</strong> (QRs),
            and the <strong>Legendre symbol</strong> (a/p) encodes this information elegantly.
          </p>
          <p>
            <strong>Quadratic reciprocity</strong>, which Gauss called the <em>theorema aureum</em>
            (golden theorem), relates the solvability of x&sup2; &equiv; p (mod q) to that of
            x&sup2; &equiv; q (mod p). It is one of the most beautiful results in all of
            mathematics, connecting to <em>Galois Theory</em> through cyclotomic fields and
            Artin reciprocity.
          </p>
          <p>
            For a prime p, square each element 1, 2, ..., p-1 modulo p. The values that
            appear are the quadratic residues; those that don&apos;t are the non-residues.
            Notice: there are always exactly (p-1)/2 quadratic residues.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Legendre Symbol */}
      <section className="space-y-4">
        <SectionHeader
          title="Legendre Symbol Calculator"
          theme="amber"
          description={
            <p className="mb-0">
              Enter a and p and step through Euler&apos;s criterion: (a/p) is +1 for a square,
              &minus;1 for a non-square, and 0 if p divides a.
            </p>
          }
        />
        <LegendreSymbolCalculator />
        <DeepDive title="Legendre Symbol Calculator" accentColor="amber">
          <p>
            The Legendre symbol (a/p) equals +1 if a is a QR, -1 if a is an NR, and 0 if
            p divides a. <strong>Euler&apos;s criterion</strong> computes it efficiently:
            (a/p) = a<sup>(p-1)/2</sup> mod p. This connects directly back to Fermat&apos;s
            Little Theorem.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Quadratic Reciprocity */}
      <section className="space-y-4">
        <SectionHeader
          title="Quadratic Reciprocity"
          theme="yellow"
          description={
            <p className="mb-0">
              Pick two odd primes p and q and count the lattice points below (amber) and above
              (blue) the diagonal. Those counts decide the sign linking (p/q) and (q/p).
            </p>
          }
        />
        <QuadraticReciprocityVisualizer />
        <DeepDive title="Quadratic Reciprocity" accentColor="amber">
          <p>
            For odd primes p and q: (p/q)(q/p) = (-1)<sup>((p-1)/2)((q-1)/2)</sup>.
            The Eisenstein proof counts lattice points in a rectangle split by a diagonal &mdash;
            the points below (amber) and above (blue) determine the Legendre symbols.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Gaussian Integers */}
      <section className="space-y-4">
        <SectionHeader
          title="Gaussian Integers"
          theme="yellow"
          description={
            <p className="mb-0">
              Explore the Gaussian primes in the complex plane. Notice which ordinary primes
              split: those &equiv; 1 (mod 4) do, those &equiv; 3 (mod 4) stay prime.
            </p>
          }
        />
        <GaussianIntegerPlotter />
        <DeepDive title="Gaussian Integers" accentColor="amber">
          <p>
            The ring Z[i] of <strong>Gaussian integers</strong> (a + bi with a, b integers)
            extends number theory to the complex plane. Which Gaussian integers are prime?
            The answer depends on ordinary primes: primes p &equiv; 1 (mod 4)
            split in Z[i], primes p &equiv; 3 (mod 4) remain prime, and
            p = 2 = &minus;i(1 + i)&sup2; ramifies.
            This connects to <em>Galois Theory</em> via the number field Q(i).
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="green">
        <ul className="space-y-1 list-disc list-inside">
          <li>Quadratic residues and their symmetric distribution mod p</li>
          <li>The Legendre symbol and Euler&apos;s criterion</li>
          <li>Gauss&apos;s Golden Theorem via lattice-point counting</li>
          <li>Gaussian integers and the splitting of primes in Z[i]</li>
        </ul>
      </SummaryCard>
    </NumberTheoryPageLayout>
  );
}
