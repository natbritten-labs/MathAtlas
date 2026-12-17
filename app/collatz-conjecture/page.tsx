import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { CollatzConjectureIcon } from '@/components/shared/ModuleIcons';
import { COLLATZ_CONJECTURE_PAGES } from '@/lib/collatz-conjecture-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'The Collatz Conjecture | MathAtlas',
  description:
    'Halve an even number, triple an odd one and add one: does every start reach 1? Fly hailstone orbits in BigInt, recompute the records, grow the tree of all numbers, test the 3/4 heuristic, check Terras’s parity vectors, hunt for cycles, run a live verifier, try 5n + 1 and FRACTRAN, extend the map to the 2-adic integers and the complex plane, and follow Tao’s almost-all theorem to the busy beaver cryptids.',
  keywords: [
    'Collatz conjecture',
    '3n + 1 problem',
    '3x + 1 problem',
    'hailstone numbers',
    'Syracuse problem',
    'Ulam conjecture',
    'Kakutani problem',
    'Hasse algorithm',
    'Lothar Collatz',
    'total stopping time',
    'delay records',
    'Collatz tree',
    'parity vector',
    'Terras',
    'Collatz cycles',
    'Steiner',
    'Simons de Weger',
    'Collatz verification',
    'Barina',
    '5n + 1',
    '3n − 1',
    'FRACTRAN',
    'PRIMEGAME',
    'Conway',
    'undecidability',
    '2-adic integers',
    'Collatz fractal',
    'Terence Tao',
    'almost all orbits',
    'Benford’s law',
    'busy beaver',
    'Antihydra',
    'Lagarias',
  ],
  ...moduleShareMetadata('collatz-conjecture'),
};

export default function CollatzConjectureOverview() {
  return (
    <ModuleOverviewLayout
      name="The Collatz Conjecture"
      route="/collatz-conjecture"
      accentColor="blue"
      icon={<CollatzConjectureIcon size={64} />}
      pages={COLLATZ_CONJECTURE_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Take a positive whole number. If it is even, halve it; if it is odd, triple it and add one. Repeat. Lothar Collatz asked in the 1930s whether every start
        eventually reaches 1, and nobody knows. Computers have checked every start below 2⁷¹, a heuristic says that orbits drift downwards, and Terence Tao proved
        in 2019 that almost every orbit gets almost as low as you like. Yet no proof covers every number, and Conway showed that rules of this kind can encode any
        computation at all. Here every orbit, record and statistic is computed live, across <strong>{demoCount(getModule('collatz-conjecture'))} interactive
        demonstrations</strong>: hailstone flights in exact arithmetic, the delay and peak records, the tree of every number that reaches 1, random walks against
        real orbits, Terras’s parity vectors, the hunt for cycles, a live verifier, other rules such as 5n + 1, FRACTRAN, the 2-adic integers and the Collatz
        fractal, Tao’s theorem, Benford’s law, busy beaver machines, and a dated status board.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/number-theory">Number Theory</ModuleLink> for divisibility and residues,{' '}
        <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink> for well-ordering and why termination needs a falling measure,{' '}
        <ModuleLink href="/diophantine-approximation">Diophantine Approximation</ModuleLink> for the continued fractions behind the cycle bounds,{' '}
        <ModuleLink href="/p-adic-numbers">p-adic Numbers</ModuleLink> for the 2-adic integers,{' '}
        <ModuleLink href="/fractals">Fractals</ModuleLink> for Julia sets and the Collatz fractal,{' '}
        <ModuleLink href="/probability">Probability</ModuleLink> for the random walks behind the heuristic,{' '}
        <ModuleLink href="/logic">Logic</ModuleLink> for undecidability,{' '}
        <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for Turing machines and the halting problem, and{' '}
        <ModuleLink href="/skolem-problem">The Skolem Problem</ModuleLink> for another simple iteration nobody can decide.
      </p>
    </ModuleOverviewLayout>
  );
}
