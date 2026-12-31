import type { Metadata } from 'next';
import { GoldbachRoom } from '@/components/Goldbach/Room/GoldbachRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GoldbachIcon } from '@/components/shared/ModuleIcons';
import { GOLDBACH_CONJECTURE_PAGES } from '@/lib/goldbach-conjecture-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('goldbach-conjecture'),
  description:
    'Split even numbers into two primes, zoom into Goldbach’s comet, run the circle method and Chen’s weights, and see what is proved and what blocks the last step.',
  keywords: [
    'Goldbach’s conjecture',
    'Goldbach conjecture proof',
    'strong Goldbach conjecture',
    'weak Goldbach conjecture',
    'ternary Goldbach',
    'sum of two primes',
    'sum of three primes',
    'Goldbach’s comet',
    'Goldbach partitions',
    'Christian Goldbach',
    'Leonhard Euler',
    'Hardy–Littlewood conjecture',
    'singular series',
    'circle method',
    'major arcs',
    'minor arcs',
    'Vinogradov’s theorem',
    'Helfgott',
    'Chen’s theorem',
    'Chen Jingrun',
    'almost primes',
    'parity problem',
    'Schnirelmann density',
    'Goldbach exceptional set',
    'Montgomery and Vaughan',
    'Oliveira e Silva',
    'Lemoine’s conjecture',
    'Gaussian primes',
    'polynomials over finite fields',
    'generalised Riemann hypothesis',
  ],
  ...moduleShareMetadata('goldbach-conjecture'),
};

export default function GoldbachConjectureOverview() {
  return (
    <ModuleOverviewLayout
      name="Goldbach’s Conjecture"
      route="/goldbach-conjecture"
      accentColor="orange"
      icon={<GoldbachIcon size={64} />}
      pages={GOLDBACH_CONJECTURE_PAGES}
      room={<GoldbachRoom />}
    >
      <p className="text-lg text-foreground/80">
        Is every even number above 2 a sum of two primes? In 1742 Euler called it a completely certain theorem that he could not prove, and nobody has proved it since. Computers have checked every even number up to 4 × 10<sup>18</sup>. The version with three primes is a theorem, and exceptions, if there are any, are known to be rare. Across <strong>{demoCount(getModule('goldbach-conjecture'))} interactive demonstrations</strong> you can count the ways for yourself, see why almost everyone believes the conjecture, run the methods that came closest, and find exactly where each of them stops.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also:{' '}
        <ModuleLink href="/twin-primes">Twin Primes</ModuleLink> for primes two apart and the same barrier,{' '}
        <ModuleLink href="/number-theory">Number Theory</ModuleLink> for primes and remainders,{' '}
        <ModuleLink href="/riemann-hypothesis">Riemann Hypothesis</ModuleLink> for the zeros that govern the primes,{' '}
        <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> for convolution and waves,{' '}
        <ModuleLink href="/probability">Probability</ModuleLink> for random models,{' '}
        <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink> for what counts as a proof, and{' '}
        <ModuleLink href="/collatz-conjecture">The Collatz Conjecture</ModuleLink> for another question a child can test.
      </p>
    </ModuleOverviewLayout>
  );
}
