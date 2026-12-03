import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { FactorLatticeExplorer } from '@/components/NumberTheory/FactorLatticeExplorer';
import { PrimeFactorizationAnimator } from '@/components/NumberTheory/PrimeFactorizationAnimator';
import { SieveOfEratosthenes } from '@/components/NumberTheory/SieveOfEratosthenes';
import { UlamSpiralExplorer } from '@/components/NumberTheory/UlamSpiralExplorer';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/NumberTheory/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Divisibility & Prime Numbers | Number Theory',
  description:
    'Explore the building blocks of integers: divisibility, primes, and the Fundamental Theorem of Arithmetic through interactive visualizations.',
};

export default function DivisibilityPage() {
  return (
    <NumberTheoryPageLayout slug="divisibility">
      {/* Introduction */}
      <PageHeader title="The Building Blocks of Integers" theme="amber">
        <p>
          Every whole number above 1 is built from primes in exactly one way. Take numbers
          apart, sieve out the primes, and look for the odd patterns they leave behind.
        </p>
      </PageHeader>

      {/* Demo 1: Factor Lattice Explorer */}
      <section className="space-y-4">
        <SectionHeader
          title="Divisor Lattice Explorer"
          theme="amber"
          description={
            <p className="mb-0">
              Pick a number and click any node to see the divisors it connects to. Compare a
              prime&apos;s two-node lattice with a busy one like 60 or 120.
            </p>
          }
        />
        <FactorLatticeExplorer />
        <DeepDive title="Divisor Lattice Explorer" accentColor="amber">
          <p>
            Number theory begins with the simplest question: how do integers relate to each other
            through division? The <strong>prime numbers</strong> are the atoms of arithmetic &mdash;
            every integer greater than 1 can be written uniquely as a product of primes.
          </p>
          <p>
            This is the <strong>Fundamental Theorem of Arithmetic</strong>, and it underpins
            everything in number theory. In this section, you&apos;ll explore divisibility
            structures, watch prime factorization unfold step by step, and discover the mysterious
            patterns that primes create.
          </p>
          <p>
            Every integer has a structured hierarchy of divisors. The <strong>Hasse diagram</strong> shows
            this hierarchy as a graph: divisors are nodes, and edges connect each divisor to its
            immediate multiples. Click any node to see its relationships.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Prime Factorization Animator */}
      <section className="space-y-4">
        <SectionHeader
          title="Prime Factorization Step by Step"
          theme="amber"
          description={
            <p className="mb-0">
              Enter a number and step through trial division as it peels off the smallest prime
              each time. The same primes always come out.
            </p>
          }
        />
        <PrimeFactorizationAnimator />
        <DeepDive title="Prime Factorization Step by Step" accentColor="amber">
          <p>
            Watch <strong>trial division</strong> break any number into its prime building blocks.
            The algorithm divides by the smallest prime factor at each step until only 1 remains.
            The result is always unique &mdash; that&apos;s the Fundamental Theorem of Arithmetic in action.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Sieve of Eratosthenes */}
      <section className="space-y-4">
        <SectionHeader
          title="The Sieve of Eratosthenes"
          theme="amber"
          description={
            <p className="mb-0">
              Run the sieve and watch each prime cross off its multiples in waves. Whatever
              survives is prime.
            </p>
          }
        />
        <SieveOfEratosthenes />
        <DeepDive title="The Sieve of Eratosthenes" accentColor="amber">
          <p>
            One of the oldest algorithms in mathematics (circa 240 BC). Starting from 2, cross off all
            multiples of each prime. What remains are the primes. Watch the beautiful wave patterns
            emerge as composites are eliminated.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Ulam Spiral */}
      <section className="space-y-4">
        <SectionHeader
          title="The Ulam Spiral"
          theme="yellow"
          description={
            <p className="mb-0">
              The integers wind outward in a spiral with the primes lit up. Look for the diagonal
              lines where primes cluster.
            </p>
          }
        />
        <UlamSpiralExplorer />
        <DeepDive title="The Ulam Spiral" accentColor="amber">
          <p>
            Discovered by Stanislaw Ulam while doodling in a lecture: write integers in a spiral
            and highlight the primes. Unexpectedly, primes cluster along diagonal lines. This
            mystery &mdash; why diagonals? &mdash; hints at deep patterns in prime distribution
            that motivate the rest of this module.
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="green">
        <ul className="space-y-1 list-disc list-inside">
          <li>Divisibility forms a lattice structure on the integers</li>
          <li>Every integer has a unique prime factorization</li>
          <li>The Sieve of Eratosthenes efficiently identifies primes</li>
          <li>Primes exhibit mysterious geometric patterns like the Ulam spiral</li>
        </ul>
      </SummaryCard>
    </NumberTheoryPageLayout>
  );
}
