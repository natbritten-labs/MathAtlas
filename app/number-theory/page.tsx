import type { Metadata } from 'next';
import { NumberTheoryRoom } from '@/components/NumberTheory/Room/NumberTheoryRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { NumberTheoryIcon } from '@/components/shared/ModuleIcons';
import { NUMBER_THEORY_PAGES } from '@/lib/number-theory-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('number-theory'),
  description:
    'Fly over the primes, test numbers of sixty digits, explore the zeta function in colour, prove quadratic reciprocity with cards and solve Archimedes’ cattle problem.',
  keywords: [
    'number theory',
    'prime numbers',
    'Ulam spiral',
    'sieve of Eratosthenes',
    'fundamental theorem of arithmetic',
    'Euclidean algorithm',
    'Bézout’s identity',
    'modular arithmetic',
    'Chinese remainder theorem',
    'Fermat’s little theorem',
    'primitive root',
    'repeating decimals',
    'Miller–Rabin primality test',
    'Pollard’s rho algorithm',
    'prime certificate',
    'Euler’s totient function',
    'Möbius inversion',
    'perfect numbers',
    'Mersenne primes',
    'amicable numbers',
    'aliquot sequence',
    'prime number theorem',
    'Bertrand’s postulate',
    'Dirichlet’s theorem',
    'prime race',
    'Riemann zeta function',
    'quadratic reciprocity',
    'quadratic residues',
    'Gaussian integers',
    'Gaussian moat',
    'sum of two squares',
    'Lagrange’s four-square theorem',
    'Gauss circle problem',
    'Pythagorean triples',
    'continued fractions',
    'Pell’s equation',
    'chakravala method',
    'Archimedes’ cattle problem',
  ],
  ...moduleShareMetadata('number-theory'),
};

export default function NumberTheoryOverview() {
  return (
    <ModuleOverviewLayout name="Number Theory" route="/number-theory" accentColor="amber" icon={<NumberTheoryIcon size={64} />} pages={NUMBER_THEORY_PAGES} room={<NumberTheoryRoom />}>
      <p className="text-lg text-foreground/80">
        Everybody can count, and nobody understands the whole numbers completely. Number theory is full of questions a child can ask, with answers that took centuries or have not been found yet. Here you can put your hands on them, in{' '}
        <strong>{demoCount(getModule('number-theory'))} interactive demonstrations</strong> that compute as you play. Fly over forty million numbers on a spiral. Cross-examine a number of sixty digits until it admits that it is not prime. Wind a thread round a doughnut, turn windmills into squares, and
        rebuild the primes from waves. Then count a herd of cattle whose number has more than two hundred thousand digits.
      </p>
      <p className="mt-3 text-foreground/80">
        Most demos take numbers of your own. Where a proof can be seen, it is drawn: necklaces for Fermat’s little theorem, dealt cards for quadratic reciprocity. Where a question is open, the page says so and gives the date.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also:{' '}
        <ModuleLink href="/rings-and-fields">Rings and Fields</ModuleLink> for number systems in general,{' '}
        <ModuleLink href="/cryptography">Cryptography</ModuleLink> for primes and clocks put to work,{' '}
        <ModuleLink href="/riemann-hypothesis">The Riemann Hypothesis</ModuleLink> for the zeros of the zeta function,{' '}
        <ModuleLink href="/fermats-last-theorem">Fermat’s Last Theorem</ModuleLink> for the most famous equation of all,{' '}
        <ModuleLink href="/diophantine-approximation">Diophantine Approximation</ModuleLink> for how close fractions can come,{' '}
        <ModuleLink href="/p-adic-numbers">p-adic Numbers</ModuleLink> for numbers measured by divisibility,{' '}
        <ModuleLink href="/galois-theory">Galois Theory</ModuleLink> for the symmetries of equations,{' '}
        <ModuleLink href="/number-systems">Number Systems</ModuleLink> for how each kind of number is built from the last. Simple questions with hard answers:{' '}
        <ModuleLink href="/goldbach-conjecture">Goldbach’s Conjecture</ModuleLink> on sums of two primes,{' '}
        <ModuleLink href="/twin-primes">Twin Primes</ModuleLink> on primes two apart,{' '}
        <ModuleLink href="/collatz-conjecture">The Collatz Conjecture</ModuleLink> on halving and tripling,{' '}
        <ModuleLink href="/abc-conjecture">The abc Conjecture</ModuleLink> on adding and multiplying, and{' '}
        <ModuleLink href="/birch-swinnerton-dyer">The Birch and Swinnerton-Dyer Conjecture</ModuleLink> on fractions along a curve.
      </p>
    </ModuleOverviewLayout>
  );
}
