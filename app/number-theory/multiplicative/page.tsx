import type { Metadata } from 'next';
import { NumberTheoryPageLayout } from '@/components/NumberTheory/NumberTheoryPageLayout';
import { FermatLittleTheoremVerifier } from '@/components/NumberTheory/FermatLittleTheoremVerifier';
import { EulerTotientExplorer } from '@/components/NumberTheory/EulerTotientExplorer';
import { MultiplicativeFunctionPlotter } from '@/components/NumberTheory/MultiplicativeFunctionPlotter';
import { MobiusInversionDemo } from '@/components/NumberTheory/MobiusInversionDemo';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/NumberTheory/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export const metadata: Metadata = {
  title: 'Fermat, Euler & Multiplicative Functions | Number Theory',
  description:
    'Discover Fermat\'s Little Theorem, Euler\'s totient function, and the beautiful world of multiplicative arithmetic functions.',
};

export default function MultiplicativePage() {
  return (
    <NumberTheoryPageLayout slug="multiplicative">
      {/* Introduction */}
      <PageHeader title="The Power of Multiplicative Structure" theme="amber">
        <p>
          Raise any number to a high enough power mod a prime and it comes back to 1. Follow
          that fact from Fermat to Euler to a whole family of number-counting functions.
        </p>
      </PageHeader>

      {/* Demo 1: Fermat's Little Theorem */}
      <section className="space-y-4">
        <SectionHeader
          title="Fermat's Little Theorem"
          theme="amber"
          description={
            <p className="mb-0">
              Choose a prime p and a base a, and watch the powers of a cycle back to 1 at
              a<sup>p-1</sup>. Then try 561 to see a composite fool the test.
            </p>
          }
        />
        <FermatLittleTheoremVerifier />
        <DeepDive title="Fermat's Little Theorem" accentColor="amber">
          <p>
            <strong>Fermat&apos;s Little Theorem</strong> (1640) states that if p is prime and a is
            not divisible by p, then a<sup>p-1</sup> &equiv; 1 (mod p). <strong>Euler</strong> generalized
            this using his <strong>totient function</strong> &phi;(n), which counts integers coprime to n.
          </p>
          <p>
            These results belong to a broader family of <strong>multiplicative functions</strong> &mdash;
            functions f where f(mn) = f(m)f(n) whenever gcd(m,n) = 1. The M&ouml;bius function &mu;
            provides an elegant inversion formula that ties them all together.
          </p>
          <p>
            For any prime p and base a not divisible by p, the powers a, a², a³, ...
            cycle mod p with period dividing p-1, always returning to 1 at a<sup>p-1</sup>.
            Try a composite number like 561 (a Carmichael number) to see how the theorem can
            be &quot;fooled.&quot;
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Euler's Totient */}
      <section className="space-y-4">
        <SectionHeader
          title="Euler's Totient Function"
          theme="amber"
          description={
            <p className="mb-0">
              Slide n and see which numbers from 1 to n share no factor with it. &phi;(n) counts
              them.
            </p>
          }
        />
        <EulerTotientExplorer />
        <DeepDive title="Euler's Totient Function" accentColor="amber">
          <p>
            &phi;(n) counts how many integers from 1 to n are coprime to n. These are
            exactly the <strong>units</strong> in Z/nZ &mdash; the elements with multiplicative
            inverses. Euler&apos;s product formula expresses &phi;(n) in terms of n&apos;s prime factors.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Multiplicative Functions */}
      <section className="space-y-4">
        <SectionHeader
          title="Arithmetic Functions Gallery"
          theme="yellow"
          description={
            <p className="mb-0">
              Toggle the five functions &phi;, &sigma;, &tau;, &mu;, and &lambda; and compare their
              plots. Primes and prime powers stand out in each.
            </p>
          }
        />
        <MultiplicativeFunctionPlotter />
        <DeepDive title="Arithmetic Functions Gallery" accentColor="amber">
          <p>
            Compare five fundamental arithmetic functions: the totient &phi;, divisor sum &sigma;,
            divisor count &tau;, M&ouml;bius &mu;, and Liouville &lambda;. Each reveals different
            aspects of integer structure, yet they share the key property of multiplicativity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Möbius Inversion */}
      <section className="space-y-4">
        <SectionHeader
          title="Möbius Inversion"
          theme="yellow"
          description={
            <p className="mb-0">
              Pick a function f, sum it over divisors to get g, then watch M&ouml;bius inversion
              rebuild f from g row by row.
            </p>
          }
        />
        <MobiusInversionDemo />
        <DeepDive title="Möbius Inversion" accentColor="amber">
          <p>
            If g(n) = &Sigma;<sub>d|n</sub> f(d), then the M&ouml;bius inversion formula
            recovers f from g: f(n) = &Sigma;<sub>d|n</sub> &mu;(n/d) g(d). Watch the
            inversion perfectly reconstruct the original function, row by row.
          </p>
        </DeepDive>
      </section>

      {/* Key takeaways */}
      <SummaryCard title="Key Takeaways" theme="green">
        <ul className="space-y-1 list-disc list-inside">
          <li>Fermat&apos;s Little Theorem and its limitations (Carmichael numbers)</li>
          <li>Euler&apos;s totient function and its product formula</li>
          <li>The landscape of multiplicative functions (&phi;, &sigma;, &tau;, &mu;, &lambda;)</li>
          <li>M&ouml;bius inversion as the key tool connecting multiplicative functions</li>
        </ul>
      </SummaryCard>
    </NumberTheoryPageLayout>
  );
}
