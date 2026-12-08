import Link from 'next/link';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { TwinPrimesIcon } from '@/components/shared/ModuleIcons';
import { TWIN_PRIMES_PAGES } from '@/lib/twin-primes-config';
import { demoCount, getModule } from '@/lib/modules';

export const metadata: Metadata = {
  title: 'Twin Primes | MathAtlas',
  description:
    'The twin prime conjecture computed live: twin pairs and 6n ± 1, π₂(x) against the Hardy–Littlewood prediction, the twin prime constant, Brun’s constant and the Pentium bug, sieves and the parity problem, Chen’s theorem, admissible tuples, Zhang’s 70 million, Maynard–Tao and Polymath’s 246, prime gaps, record twin primes, twin polynomials over finite fields, and the 2026 claims.',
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
  openGraph: {
    title: 'Twin Primes - Two Apart, Forever?',
    description:
      'Count twin primes live to a hundred million, build the twin prime constant, run the sieves that almost work, and follow the bound on prime gaps from 70 million to 246 and the claims of 2026.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Twin Primes - Two Apart, Forever?',
    description: 'The twin prime conjecture, computed live in the browser.',
  },
};

export default function TwinPrimesOverview() {
  return (
    <ModuleOverviewLayout
      name="Twin Primes"
      route="/twin-primes"
      accentColor="purple"
      icon={<TwinPrimesIcon size={64} />}
      pages={TWIN_PRIMES_PAGES}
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
        <Link href="/number-theory" className="text-module hover:underline">
          Number Theory
        </Link>{' '}
        for the distribution of primes and the prime number theorem,{' '}
        <Link href="/riemann-hypothesis" className="text-module hover:underline">
          Riemann Hypothesis
        </Link>{' '}
        for the zeros that control the primes, whose proof was released in Lean and certified in November 2026,{' '}
        <Link href="/abc-conjecture" className="text-module hover:underline">
          abc Conjecture
        </Link>{' '}
        for another problem where adding and multiplying collide,{' '}
        <Link href="/cryptography" className="text-module hover:underline">
          Cryptography
        </Link>{' '}
        for the primality tests behind record searches, and{' '}
        <Link href="/p-adic-numbers" className="text-module hover:underline">
          p-adic Numbers
        </Link>{' '}
        for looking at numbers one prime at a time, as a sieve does.
      </p>
    </ModuleOverviewLayout>
  );
}
