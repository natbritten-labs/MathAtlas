import type { Metadata } from 'next';
import { TheCubePageLayout } from '@/components/TheCube/TheCubePageLayout';
import { IdentityDemo } from '@/components/TheCube/IdentityDemo';
import { InverseDemo } from '@/components/TheCube/InverseDemo';
import { ClosureDemo } from '@/components/TheCube/ClosureDemo';
import { AssociativityDemo } from '@/components/TheCube/AssociativityDemo';
import { DemoErrorBoundary } from '@/components/TheCube/ErrorBoundary';

export const metadata: Metadata = {
  title: 'Group Theory Basics | MathAtlas',
  description:
    'Learn the four fundamental properties that make the Rubik\'s Cube a mathematical group: identity, inverse, closure, and associativity.',
  alternates: { canonical: '/the-cube/basics' },
};

export default function BasicsPage() {
  return (
    <TheCubePageLayout slug="basics">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
          What is a Group?
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          In mathematics, a <strong>group</strong> is a set of elements with an operation
          that combines any two elements to form a third element. For a set to be a
          group, it must satisfy four fundamental properties: identity, inverse, closure,
          and associativity.
        </p>
        <p className="text-gray-600 dark:text-gray-300">
          The Rubik&apos;s Cube perfectly demonstrates all four properties. Each section
          below lets you explore one interactively.
        </p>
      </section>

      {/* Demo 1: Identity Element */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          1. Identity Element
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          The identity element in the Rubik&apos;s Cube group is the solved state. No
          matter what state your cube is in, applying zero moves (the identity) leaves it
          unchanged.
        </p>
        <DemoErrorBoundary>
          <IdentityDemo />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Every group must have exactly one identity
            element. For the cube, this is the solved state -- combining any position
            with the identity returns that same position.
          </p>
        </div>
      </section>

      {/* Demo 2: Inverse */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          2. Inverse Property
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          Every move has an inverse that undoes its effect. For example, R (clockwise) is
          undone by R&apos; (counterclockwise). R2 is its own inverse.
        </p>
        <DemoErrorBoundary>
          <InverseDemo />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> The inverse property guarantees that every
            scramble can be undone. For any sequence of moves, there exists a reverse
            sequence that returns the cube to its original state.
          </p>
        </div>
      </section>

      {/* Demo 3: Closure */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          3. Closure Property
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          No matter how many moves you apply, you always end up with a valid cube state.
          You cannot &quot;break&quot; the cube by doing legal moves. The group is
          &quot;closed&quot; under the operation.
        </p>
        <DemoErrorBoundary>
          <ClosureDemo />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Closure means combining any two group elements
            always produces another element in the group. You can never reach an
            &quot;impossible&quot; cube state through legal moves alone.
          </p>
        </div>
      </section>

      {/* Demo 4: Associativity */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          4. Associativity Property
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          When combining multiple moves, it does not matter how you group them.
          (A · B) · C gives the same result as A · (B · C). The order of moves matters,
          but grouping does not.
        </p>
        <DemoErrorBoundary>
          <AssociativityDemo />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Associativity lets us write chains of moves
            without parentheses. Whether we compute R U F as (R U) F or R (U F), the
            final cube state is identical.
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
            <strong>Identity</strong> -- the solved state leaves every position unchanged
          </li>
          <li>
            <strong>Inverse</strong> -- every move sequence can be undone by its reverse
          </li>
          <li>
            <strong>Closure</strong> -- legal moves always produce valid cube states
          </li>
          <li>
            <strong>Associativity</strong> -- grouping of moves does not affect the result
          </li>
        </ul>
      </section>
    </TheCubePageLayout>
  );
}
