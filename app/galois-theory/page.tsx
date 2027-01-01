import type { Metadata } from 'next';
import { GaloisRoom } from '@/components/GaloisTheory/Room/GaloisRoom';
import { GaloisTheoryIcon } from '@/components/shared/ModuleIcons';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GALOIS_THEORY_PAGES } from '@/lib/galois-theory-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('galois-theory'),
  description:
    'Shuffle the solutions of an equation and find its hidden group. See why the quintic has no formula, draw the 17-gon, and type any equation to get its Galois group.',
  keywords: [
    'Galois theory',
    'Galois group',
    'unsolvable quintic',
    'Abel–Ruffini theorem',
    'fundamental theorem of Galois theory',
    'field extensions',
    'splitting field',
    'automorphism',
    'solvable group',
    'cubic formula',
    'quartic formula',
    'Lagrange resolvent',
    'monodromy',
    'Frobenius',
    'cyclotomic field',
    'regular 17-gon',
    'ruler and compass',
    'icosahedron and the quintic',
    'Bring radical',
    'inverse Galois problem',
    'dessins d’enfants',
    'Évariste Galois',
  ],
  ...moduleShareMetadata('galois-theory'),
};

export default function GaloisTheoryOverview() {
  return (
    <ModuleOverviewLayout name="Galois Theory" route="/galois-theory" accentColor="purple" icon={<GaloisTheoryIcon size={64} />} pages={GALOIS_THEORY_PAGES} room={<GaloisRoom />}>
      <p className="text-lg text-foreground/80">
        School teaches a formula for quadratic equations. There is one for degree three and one for degree four. For degree
        five nothing made of root signs will do, and it is not that nobody has found it. In 1830 a student of eighteen saw why. The solutions of an
        equation can trade places, and which trades are allowed decides everything. Here you can do the trading yourself:
        shuffle solutions, plait them into braids, take equations apart root by root, and catch every formula that claims to
        solve the quintic. Then you can solve it anyway, with the turns of an icosahedron.
        <strong className="mt-2 block text-base text-module">{demoCount(getModule('galois-theory'))} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/group-theory">Group Theory</ModuleLink> for groups of every kind,{' '}
        <ModuleLink href="/rings-and-fields">Rings and Fields</ModuleLink> for arithmetic by its laws alone,{' '}
        <ModuleLink href="/number-theory">Number Theory</ModuleLink> for the primes that give a group away,{' '}
        <ModuleLink href="/langlands-program">The Langlands Program</ModuleLink> for what the groups of equations have to do with
        waves, and <ModuleLink href="/schanuels-conjecture">Schanuel’s Conjecture</ModuleLink> for numbers that solve no equation
        at all.
      </p>
    </ModuleOverviewLayout>
  );
}
