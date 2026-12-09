import type { Metadata } from 'next';
import { TheCubePageLayout } from '@/components/TheCube/TheCubePageLayout';
import { NonCommutativityDemo } from '@/components/TheCube/NonCommutativityDemo';
import { OrderDemo } from '@/components/TheCube/OrderDemo';
import { MoveCancellationDemo } from '@/components/TheCube/MoveCancellationDemo';
import { DemoErrorBoundary } from '@/components/TheCube/ErrorBoundary';

export const metadata: Metadata = {
  title: 'Group Properties | MathAtlas',
  description:
    'Discover how the Rubik\'s Cube group behaves: non-commutativity, element order, and move cancellation.',
  alternates: { canonical: '/the-cube/properties' },
};

export default function PropertiesPage() {
  return (
    <TheCubePageLayout slug="properties">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
          How Does the Cube Group Behave?
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          Now that we know the Rubik&apos;s Cube forms a group, let&apos;s explore some
          important properties of this specific group: non-commutativity (order matters),
          element order (repeating moves), and move cancellation (simplifying sequences).
        </p>
        <p className="text-gray-600 dark:text-gray-300">
          These properties help us understand how the cube group behaves and give us
          powerful tools for creating and analyzing algorithms.
        </p>
      </section>

      {/* Demo 1: Non-Commutativity */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          1. Non-Commutativity (Order Matters)
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          In most cases, doing move A then move B gives a different result than doing B
          then A. This means the cube group is non-commutative. Try different move
          combinations to see when they commute (rare) and when they do not (common).
        </p>
        <DemoErrorBoundary>
          <NonCommutativityDemo />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Non-commutativity is what makes the cube
            challenging. If all moves commuted, solving would be trivial -- you could
            apply corrections in any order.
          </p>
        </div>
      </section>

      {/* Demo 2: Order of Elements */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          2. Order of Elements
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          Every move sequence has an &quot;order&quot; -- the number of times you must
          repeat it to return to the solved state. For example, R has order 4 (R to the
          fourth equals identity), while the Sexy Move has order 6.
        </p>
        <DemoErrorBoundary>
          <OrderDemo />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Every element in a finite group has finite
            order. No matter how complex a move sequence is, repeating it enough times
            always returns the cube to its starting state.
          </p>
        </div>
      </section>

      {/* Demo 3: Move Cancellation */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          3. Move Cancellation and Simplification
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          When analyzing or creating algorithms, we can simplify sequences by canceling
          opposite moves (like R R&apos;) and combining consecutive moves (like R R R
          into R&apos;). This helps create more efficient solutions.
        </p>
        <DemoErrorBoundary>
          <MoveCancellationDemo />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Move cancellation is an application of the
            inverse and closure properties. Recognizing cancellations is essential for
            optimizing algorithms and reducing move counts.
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
            <strong>Order matters</strong> -- R U is not the same as U R in most cases
            (non-commutativity)
          </li>
          <li>
            <strong>Everything has finite order</strong> -- repeat any sequence enough
            times and you return to the start
          </li>
          <li>
            <strong>Moves can cancel</strong> -- R R&apos; equals identity, R R R equals
            R&apos;
          </li>
          <li>
            <strong>Understanding these properties</strong> helps you create better
            algorithms and understand why certain sequences work
          </li>
        </ul>
      </section>
    </TheCubePageLayout>
  );
}
