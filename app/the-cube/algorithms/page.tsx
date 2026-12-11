import type { Metadata } from 'next';
import { TheCubePageLayout } from '@/components/TheCube/TheCubePageLayout';
import { CommutatorBuilder } from '@/components/TheCube/CommutatorBuilder';
import { ConjugateBuilder } from '@/components/TheCube/ConjugateBuilder';
import { DemoErrorBoundary } from '@/components/TheCube/ErrorBoundary';

export const metadata: Metadata = {
  title: 'Algorithmic Tools | MathAtlas',
  description:
    'Master commutators and conjugates - the powerful building blocks of speedcubing algorithms and cube solving.',
  alternates: { canonical: '/the-cube/algorithms' },
};

export default function AlgorithmsPage() {
  return (
    <TheCubePageLayout slug="algorithms">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
          The Power Tools of Cubing
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          Two of the most powerful concepts in group theory (and speedcubing) are{' '}
          <strong>commutators</strong> and <strong>conjugates</strong>. These are the
          foundation of how expert cubers create algorithms to solve specific cases.
        </p>
        <p className="text-gray-600 dark:text-gray-300">
          A commutator [A, B] = A B A&apos; B&apos; measures how much two moves fail to
          commute, creating localized changes. A conjugate A B A&apos; applies an
          algorithm B in a different position by setting up with A first.
        </p>
      </section>

      {/* Demo 1: Commutators */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          1. Commutators: [A, B] = A B A&apos; B&apos;
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          A commutator measures how much two moves &quot;fail to commute.&quot; The
          formula [A, B] means: do A, do B, undo A, undo B. This creates localized
          effects -- often cycling just 3 pieces while leaving most of the cube
          unchanged.
        </p>
        <DemoErrorBoundary>
          <CommutatorBuilder />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Commutators produce localized effects because
            the &quot;undo&quot; steps nearly cancel the &quot;do&quot; steps. The
            residual effect is concentrated on the few pieces where A and B interact.
          </p>
        </div>
      </section>

      {/* Demo 2: Conjugates */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          2. Conjugates: A B A&apos;
        </h2>
        <p className="text-gray-600 dark:text-gray-300 mb-4">
          A conjugate applies an algorithm B in a different position by first setting up
          with move A, then undoing the setup. This is like moving furniture: you might
          know how to flip a couch, but first you need to rotate it to the doorway
          (setup), flip it (algorithm), then rotate back (undo setup).
        </p>
        <DemoErrorBoundary>
          <ConjugateBuilder />
        </DemoErrorBoundary>
        <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>Key insight:</strong> Conjugation preserves the cycle structure of a
            permutation. The same 3-cycle, applied via different setups, can target any
            three corners or any three edges on the cube.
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
            <strong>Commutators</strong> -- [A, B] = A B A&apos; B&apos; creates
            localized effects, often 3-cycles of pieces
          </li>
          <li>
            <strong>Conjugates</strong> -- A B A&apos; moves an algorithm&apos;s effect
            to a different location on the cube
          </li>
          <li>
            <strong>Algorithm generation</strong> -- most speedcubing algorithms are
            built from commutators and conjugates
          </li>
          <li>
            <strong>Blindfolded solving</strong> -- advanced methods use commutators to
            solve one piece at a time
          </li>
        </ul>
      </section>
    </TheCubePageLayout>
  );
}
