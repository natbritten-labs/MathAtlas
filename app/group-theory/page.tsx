import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GroupRoom } from '@/components/GroupTheory/Room/GroupRoom';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { GroupTheoryIcon } from '@/components/shared/ModuleIcons';
import { GROUP_THEORY_PAGES } from '@/lib/group-theory-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('group-theory'),
  description:
    'Turn solids onto themselves, pull Cayley diagrams about, collapse a table to its quotient, solve a cube puzzle and build every group of order up to sixty-three.',
  keywords: [
    'group theory',
    'visual group theory',
    'symmetry group',
    'dihedral group',
    'symmetric group',
    'permutation cycles',
    'perfect shuffle',
    'fifteen puzzle',
    'Cayley diagram',
    'Cayley graph',
    'Cayley table',
    'quaternion group',
    'belt trick',
    'subgroup lattice',
    'cosets',
    'Lagrange’s theorem',
    'conjugacy classes',
    'normal subgroup',
    'quotient group',
    'semidirect product',
    'homomorphism',
    'isomorphism theorem',
    'group action',
    'orbit-stabiliser theorem',
    'Burnside’s lemma',
    'Rubik’s Cube group',
    'commutator',
    'group presentation',
    'Todd–Coxeter algorithm',
    'word problem',
    'triangle groups',
    'small groups',
    'number of groups of order n',
    'Sylow theorems',
    'simple group',
    'Jordan–Hölder theorem',
    'solvable group',
    'abstract algebra',
  ],
  ...moduleShareMetadata('group-theory'),
};

export default function GroupTheoryOverview() {
  return (
    <ModuleOverviewLayout name="Group Theory" route="/group-theory" accentColor="teal" icon={<GroupTheoryIcon size={64} />} pages={GROUP_THEORY_PAGES} room={<GroupRoom />}>
      <p className="text-lg text-foreground/80">
        A cube can be turned onto itself in twenty-four ways. Those turns can be combined, undone and compared with each other, and with the shuffles of a pack of cards, long after the cube has been put away. Group theory is the study of what they have in common. Here it is something to handle, across{' '}
        <strong>{demoCount(getModule('group-theory'))} interactive demonstrations</strong> that compute real groups as you go. Choose some moves and pull the diagram they make about in space. Drag the cosets of a table together and see a smaller group appear, or fail to. Scramble a cube puzzle and have
        it solved, write rules and find out which group they force, and see every group of any order up to sixty-three.
      </p>
      <p className="mt-3 text-foreground/80">
        Products are read from left to right throughout, so ab means do a, then b. Some books do the opposite, and their formulas then look reversed beside these. Two modules start from questions raised here: <ModuleLink href="/galois-theory">Galois Theory</ModuleLink> about the groups of equations, and <ModuleLink href="/simple-groups">Simple Groups</ModuleLink> about the pieces that finite groups
        are made of.
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        See also:{' '}
        <ModuleLink href="/symmetry">Symmetry</ModuleLink> for patterns, tilings and kaleidoscopes,{' '}
        <ModuleLink href="/representation-theory">Representation Theory</ModuleLink> for groups at work on vector spaces,{' '}
        <ModuleLink href="/convexity-and-polytopes">Convexity and Polytopes</ModuleLink> for the solids whose symmetries form groups,{' '}
        and <ModuleLink href="/lie-groups">Lie Groups</ModuleLink> for groups that vary smoothly.
      </p>
    </ModuleOverviewLayout>
  );
}
