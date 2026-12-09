import type { Metadata } from 'next';
import { TheCubePageLayout } from '@/components/TheCube/TheCubePageLayout';
import { SubgroupExplorer } from '@/components/TheCube/SubgroupExplorer';
import { CycleNotation } from '@/components/TheCube/CycleNotation';
import { GroupSizeCalculation } from '@/components/TheCube/GroupSizeCalculation';
import { PatternGallery } from '@/components/TheCube/PatternGallery';
import { DemoErrorBoundary } from '@/components/TheCube/ErrorBoundary';

export const metadata: Metadata = {
  title: 'Group Structure | MathAtlas',
  description:
    'Explore subgroups, patterns, cycle notation, and discover why there are 43 quintillion possible cube positions.',
  alternates: { canonical: '/the-cube/structure' },
};

export default function StructurePage() {
  return (
    <TheCubePageLayout slug="structure">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
          The Mathematical Structure of the Cube
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          The Rubik&apos;s Cube group has a rich internal structure. Within the massive
          group of 43 quintillion positions, there are smaller groups (subgroups),
          beautiful patterns, and fascinating mathematical relationships.
        </p>
        <p className="text-gray-600 dark:text-gray-300">
          In this section, we explore how smaller groups exist within the full cube group,
          famous patterns and their group-theoretic significance, cycle notation as the
          language of permutations, and why there are exactly
          43,252,003,274,489,856,000 positions.
        </p>
      </section>

      {/* Demo 1: Subgroups */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          1. Subgroups: Groups Within Groups
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          A subgroup is a subset of group elements that forms a group on its own. For
          example, if you only use R moves, you create a cyclic subgroup of size 4. If
          you use R and U moves, you create a much larger 2-generator subgroup. Explore
          different subgroups and see how they relate to the full cube group.
        </p>
        <DemoErrorBoundary>
          <SubgroupExplorer />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Subgroups reveal the internal organization of
            the cube group. By Lagrange&apos;s theorem, the size of every subgroup must
            divide the size of the full group.
          </p>
        </div>
      </section>

      {/* Demo 2: Cycle Notation */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          2. Cycle Notation: The Language of Permutations
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          Every cube move is a permutation of pieces. Cycle notation is a concise way to
          describe these permutations. For example, R moves pieces in two cycles: a
          4-cycle of corners and a 4-cycle of edges. Understanding cycle notation helps
          you analyze algorithms and predict their effects.
        </p>
        <DemoErrorBoundary>
          <CycleNotation />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Every move decomposes into disjoint cycles.
            Understanding these cycles helps predict algorithm behavior and design new
            sequences.
          </p>
        </div>
      </section>

      {/* Demo 3: Group Size */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          3. How Many Positions? 43 Quintillion
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          The Rubik&apos;s Cube has exactly 43,252,003,274,489,856,000 possible
          positions. This number comes from combinatorics: 8 corners with 3 orientations
          each, 12 edges with 2 orientations each, minus parity constraints. Let&apos;s
          break down exactly how we calculate this number.
        </p>
        <DemoErrorBoundary>
          <GroupSizeCalculation />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Parity constraints reduce the total by a factor
            of 12. Not all seemingly valid configurations are reachable through legal
            moves -- you cannot flip a single edge or swap two corners in isolation.
          </p>
        </div>
      </section>

      {/* Demo 4: Pattern Gallery */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          4. Famous Patterns and Their Symmetries
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          Certain cube positions create beautiful visual patterns with special
          group-theoretic properties. The Superflip (all edges flipped, order 2),
          checkerboard patterns (high symmetry), and many others demonstrate the artistic
          side of group theory.
        </p>
        <DemoErrorBoundary>
          <PatternGallery />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Beautiful patterns often have rotational or
            reflective symmetry, corresponding to special positions in the group&apos;s
            algebraic structure. These patterns frequently belong to interesting
            subgroups.
          </p>
        </div>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100 mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-gray-600 dark:text-gray-300">
          <li>
            <strong>Subgroups</strong> -- smaller groups within the full cube group reveal
            its internal organization
          </li>
          <li>
            <strong>Cycle notation</strong> -- a precise language for describing how moves
            permute pieces
          </li>
          <li>
            <strong>43 quintillion positions</strong> -- computed from combinatorics with
            parity constraints
          </li>
          <li>
            <strong>Patterns and symmetry</strong> -- beautiful cube patterns correspond
            to algebraically special group elements
          </li>
        </ul>
      </section>
    </TheCubePageLayout>
  );
}
