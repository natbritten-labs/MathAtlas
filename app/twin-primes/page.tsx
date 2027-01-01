import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { TwinPrimesRoom } from '@/components/TwinPrimes/Room/TwinPrimesRoom';
import { TwinPrimesIcon } from '@/components/shared/ModuleIcons';
import { TWIN_PRIMES_PAGES } from '@/lib/twin-primes-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('twin-primes'),
  description:
    'Find prime pairs two apart, measure the gaps between consecutive primes and compare the number of twin primes with a prediction.',
  keywords: [
    'twin primes',
    'twin prime conjecture',
    'Hardy–Littlewood conjecture',
    'twin prime constant',
    'Brun’s constant',
    'Brun’s theorem',
    'Pentium FDIV bug',
    'sieve of Eratosthenes',
    'Brun sieve',
    'parity problem',
    'Chen’s theorem',
    'admissible tuples',
    'prime k-tuple conjecture',
    'de Polignac’s conjecture',
    'bounded gaps between primes',
    'Yitang Zhang',
    'Goldston–Pintz–Yıldırım',
    'James Maynard',
    'Polymath8',
    'Elliott–Halberstam conjecture',
    'prime gaps',
    'jumping champions',
    'Cramér model',
    'Sawin–Shusterman',
  ],
  ...moduleShareMetadata('twin-primes'),
};

export default function TwinPrimesOverview() {
  return (
    <ModuleOverviewLayout
      name="Twin Primes"
      route="/twin-primes"
      accentColor="purple"
      icon={<TwinPrimesIcon size={64} />}
      pages={TWIN_PRIMES_PAGES}
      room={<TwinPrimesRoom />}
    >
      <p className="text-lg text-foreground/80">
        3 and 5, 11 and 13, 101 and 103, 1,000,037 and 1,000,039: primes two apart. Primes thin out as numbers grow, and
        there is no obvious reason for pairs this close to keep turning up, yet there are 440,312 of them below a hundred
        million and 808,675,888,577,436 below 10¹⁸. The twin prime conjecture says they never run out. Alphonse de
        Polignac stated a general form in 1849, Hardy and Littlewood predicted in 1923 how many there should be, and in
        2013 Yitang Zhang proved for the first time that some fixed gap repeats forever. The bound now stands at 246, and
        the conjecture, which asks for 2, is still open. This module computes it through{' '}
        <strong>{demoCount(getModule('twin-primes'))} interactive demonstrations</strong>: count the twins yourself and
        compare them with the prediction, build the twin prime constant and Brun’s constant, run the sieves and watch the
        parity problem stop them, find Chen primes, check admissible tuples, solve a small version of Maynard’s
        variational problem, test record-sized candidates, count twin polynomials over finite fields, and see the claims
        made in 2026.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/number-theory">
          Number Theory
        </ModuleLink>{' '}
        for the distribution of primes and the prime number theorem,{' '}
        <ModuleLink href="/riemann-hypothesis">
          Riemann Hypothesis
        </ModuleLink>{' '}
        for the zeros that control the primes, whose proof was released in Lean and certified in November 2026,{' '}
        <ModuleLink href="/abc-conjecture">
          abc Conjecture
        </ModuleLink>{' '}
        for another problem where adding and multiplying collide,{' '}
        <ModuleLink href="/cryptography">
          Cryptography
        </ModuleLink>{' '}
        for the primality tests behind record searches,{' '}
        <ModuleLink href="/goldbach-conjecture">
          Goldbach’s Conjecture
        </ModuleLink>{' '}
        for sums of two primes, where the same barrier stands, and{' '}
        <ModuleLink href="/p-adic-numbers">
          p-adic Numbers
        </ModuleLink>{' '}
        for looking at numbers one prime at a time, as a sieve does.
      </p>
    </ModuleOverviewLayout>
  );
}
