import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { SchanuelsConjectureRoom } from '@/components/SchanuelsConjecture/Room/SchanuelsConjectureRoom';
import { SchanuelIcon } from '@/components/shared/ModuleIcons';
import { SCHANUEL_PAGES } from '@/lib/schanuels-conjecture-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('schanuels-conjecture'),
  description:
    'How free are e, π and their relatives? Run the classic transcendence proofs, count free numbers with exact arithmetic, and see what the 2026 Lean proof says.',
  keywords: [
    'Schanuel’s conjecture',
    'Stephen Schanuel',
    'transcendental numbers',
    'algebraic independence',
    'transcendence degree',
    'e and pi',
    'is e + pi irrational',
    'Hermite',
    'Lindemann–Weierstrass theorem',
    'squaring the circle',
    'Gelfond–Schneider theorem',
    'Hilbert’s seventh problem',
    'Baker’s theorem',
    'four exponentials conjecture',
    'six exponentials theorem',
    'Ax–Schanuel theorem',
    'Zilber exponential field',
    'exponential algebraic closedness',
    'Macintyre–Wilkie',
    'Tarski’s exponential function problem',
    'Nesterenko',
    'periods',
    'p-adic Schanuel conjecture',
    'PSLQ',
    'LLL lattice reduction',
    'Lean proof',
  ],
  ...moduleShareMetadata('schanuels-conjecture'),
};

export default function SchanuelsConjectureOverview() {
  return (
    <ModuleOverviewLayout
      name="Schanuel’s Conjecture"
      route="/schanuels-conjecture"
      accentColor="violet"
      icon={<SchanuelIcon size={64} />}
      pages={SCHANUEL_PAGES}
      room={<SchanuelsConjectureRoom />}
    >
      <p className="text-lg text-foreground/80">
        The numbers <i>e</i> and π meet in one famous equation, <i>e</i><sup>π<i>i</i></sup> = −1. Are there other hidden links between numbers made with the exponential function? In the 1960s Stephen Schanuel proposed a single inequality that would answer almost every question of this kind, and a Lean proof released in December 2026, re-checked independently and not yet refereed, says that it is true. Across <strong>{demoCount(getModule('schanuels-conjecture'))} interactive demonstrations</strong> you can fly among the algebraic numbers, run the classic proofs about <i>e</i> and π, count how many numbers in a list are truly free, and see exactly what is known today.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also:{' '}
        <ModuleLink href="/diophantine-approximation">Diophantine Approximation</ModuleLink> for how closely fractions can approach a number,{' '}
        <ModuleLink href="/skolem-problem">The Skolem Problem</ModuleLink> for a question about sequences that uses the same conjecture,{' '}
        <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for the complex exponential,{' '}
        <ModuleLink href="/p-adic-numbers">p-adic Numbers</ModuleLink> for another kind of closeness,{' '}
        <ModuleLink href="/galois-theory">Galois Theory</ModuleLink> for the symmetries of algebraic numbers,{' '}
        <ModuleLink href="/number-systems">Number Systems</ModuleLink> for where algebraic and transcendental numbers sit among the rest,{' '}
        <ModuleLink href="/model-theory">Model Theory</ModuleLink> and{' '}
        <ModuleLink href="/logic">Logic</ModuleLink> for what can be decided, and{' '}
        <ModuleLink href="/algebraic-geometry">Algebraic Geometry</ModuleLink> for curves and surfaces cut out by polynomials.
      </p>
    </ModuleOverviewLayout>
  );
}
