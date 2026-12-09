import type { Metadata } from 'next';
import Link from 'next/link';
import { TheCubePageLayout } from '@/components/TheCube/TheCubePageLayout';
import { NormalSubgroupsDemo } from '@/components/TheCube/NormalSubgroupsDemo';
import { CosetsVisualization } from '@/components/TheCube/CosetsVisualization';
import { CayleyGraphViewer } from '@/components/TheCube/CayleyGraphViewer';
import { DemoErrorBoundary } from '@/components/TheCube/ErrorBoundary';

export const metadata: Metadata = {
  title: 'Advanced Group Theory | MathAtlas',
  description:
    'Explore graduate-level concepts: normal subgroups, cosets, quotient groups, and 3D Cayley graph visualizations.',
  alternates: { canonical: '/the-cube/advanced' },
};

export default function AdvancedPage() {
  return (
    <TheCubePageLayout slug="advanced">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
          Advanced Group Theory
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          These concepts are typically taught in graduate-level abstract algebra courses.
          We visualize everything with the cube to make the abstract concrete: normal
          subgroups and conjugation, cosets and quotient groups, and Cayley graphs for
          3D group visualization.
        </p>
        <p className="text-gray-600 dark:text-gray-300">
          See also: <Link href="/group-theory" className="underline">Group Theory</Link> for
          these ideas beyond the cube.
        </p>
      </section>

      {/* Demo 1: Normal Subgroups */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          1. Normal Subgroups and Conjugation
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          A normal subgroup is one that is &quot;invariant under conjugation&quot; --
          meaning if you take any element h from the subgroup and any element g from the
          full group, then g * h * g inverse is still in the subgroup. Normal subgroups
          are special because they let us construct quotient groups.
        </p>
        <DemoErrorBoundary>
          <NormalSubgroupsDemo />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Conjugation can be thought of as
            &quot;applying h in a different reference frame.&quot; Normal subgroups are
            precisely those where the reference frame does not matter.
          </p>
        </div>
      </section>

      {/* Demo 2: Cosets & Quotient Groups */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          2. Cosets and Quotient Groups
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          Given a subgroup H, we can partition the entire group into &quot;cosets&quot; --
          sets of elements that are all related by a fixed transformation. If H is normal,
          these cosets form a new group called a quotient group (G/H). This lets us study
          the group&apos;s structure at a higher level of abstraction.
        </p>
        <DemoErrorBoundary>
          <CosetsVisualization />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Quotient groups let us classify cube states by
            equivalence classes, simplifying analysis. For example, quotienting by the
            subgroup of positions with an even corner permutation yields a group of just 2 elements.
          </p>
        </div>
      </section>

      {/* Demo 3: Cayley Graphs */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          3. Cayley Graphs: 3D Group Visualization
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          A Cayley graph is a visual representation of a group&apos;s structure. Each
          node is a group element (cube state), and edges represent generators (moves).
          The graph shows how elements relate to each other through the group operation.
          For small subgroups, we can visualize the entire structure in 3D.
        </p>
        <DemoErrorBoundary>
          <CayleyGraphViewer />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Cayley graphs reveal optimal solving paths and
            help find shortest solutions. The distance between two nodes equals the
            minimum number of moves to get from one state to the other.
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
            <strong>Normal subgroups</strong> -- subgroups invariant under conjugation,
            enabling the construction of quotient groups
          </li>
          <li>
            <strong>Cosets</strong> -- partitions of the group by a subgroup, grouping
            related elements together
          </li>
          <li>
            <strong>Quotient groups</strong> -- higher-level views of group structure,
            collapsing equivalence classes into single elements
          </li>
          <li>
            <strong>Cayley graphs</strong> -- geometric representations that reveal
            distances, symmetries, and optimal paths between group elements
          </li>
        </ul>
      </section>
    </TheCubePageLayout>
  );
}
