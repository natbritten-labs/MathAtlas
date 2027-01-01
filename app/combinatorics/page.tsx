import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CombinatoricsRoom } from '@/components/Combinatorics/Room/CombinatoricsRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { CombinatoricsIcon } from '@/components/shared/ModuleIcons';
import { COMBINATORICS_PAGES } from '@/lib/combinatorics-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('combinatorics'),
  description:
    'Shuffle an Aztec diamond, juggle a pattern you typed, untangle permutations and see one Catalan object in seven costumes. Exact counts of things you could never list.',
  keywords: [
    'combinatorics',
    'counting',
    'permutations',
    'combinations',
    'Pascal triangle',
    'binomial theorem',
    'pigeonhole principle',
    'inclusion-exclusion',
    'derangements',
    'Catalan numbers',
    'integer partitions',
    'generating functions',
    'recurrence relations',
    'stars and bars',
    'Vandermonde identity',
    'domino tilings',
    'Aztec diamond',
    'arctic circle theorem',
    'plane partitions',
    'Lindström–Gessel–Viennot lemma',
    'Young tableaux',
    'Robinson–Schensted',
    'hook length formula',
    'siteswap',
    'mathematics of juggling',
    'Pólya enumeration',
    'Burnside lemma',
    'finite projective plane',
    'Fano plane',
    'Latin squares',
    '36 officers problem',
    'sudoku count',
    'riffle shuffle',
    'change ringing',
    'Sperner theorem',
  ],
  ...moduleShareMetadata('combinatorics'),
};

export default function CombinatoricsOverview() {
  return (
    <ModuleOverviewLayout name="Combinatorics &amp; Counting" route="/combinatorics" accentColor="orange" icon={<CombinatoricsIcon size={64} />} pages={COMBINATORICS_PAGES} room={<CombinatoricsRoom />}>
      <p className="text-lg text-foreground/80">
        A deck of cards has more orders than you could deal in the lifetime of the universe, and still we know exactly how many. Combinatorics counts what nobody could list, usually by noticing that two collections which look nothing alike must have the same size. Here
        both sides of such matches are on screen, in <strong>{demoCount(getModule('combinatorics'))} interactive demonstrations</strong>. Edit a path and a triangulated polygon changes with it, shuffle a tiling until its corners freeze, type a juggling pattern
        and see it thrown, seat Euler’s officers, and describe an object of your own to a machine that finds its formula. Every count is worked out exactly, however long it gets.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for counting on networks,{' '}
        <ModuleLink href="/convexity-and-polytopes">Convexity and Polytopes</ModuleLink> for solids built from orders and brackets,{' '}
        <ModuleLink href="/probability">Probability</ModuleLink> for counts turned into chances, and{' '}
        <ModuleLink href="/algorithms">Algorithms</ModuleLink> for the recurrences that measure how long programs take.
      </p>
    </ModuleOverviewLayout>
  );
}
