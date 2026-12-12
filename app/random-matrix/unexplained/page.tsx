'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { RandomMatrixPageLayout } from '@/components/RandomMatrix/RandomMatrixPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { HilbertPolya } from '@/components/RandomMatrix/Unexplained/HilbertPolya';
import { OpenQuestions } from '@/components/RandomMatrix/Unexplained/OpenQuestions';
import { EvidenceLedger } from '@/components/RandomMatrix/Unexplained/EvidenceLedger';

const QuantumChaos = dynamic(
  () => import('@/components/RandomMatrix/Unexplained/QuantumChaos').then((m) => m.QuantumChaos),
  { ssr: false },
);

export default function UnexplainedPage() {
  return (
    <RandomMatrixPageLayout slug="unexplained">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          A Coincidence With Overwhelming Evidence
        </h2>
        <p className="text-foreground/80">
          Everything in this module can be measured, including the match between
          zeta zeros and random matrices. What nobody has is an explanation.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What Would Explain It
        </h2>
        <p className="text-foreground/80 mb-4">
          Open each step of the Hilbert–Pólya chain and note which are marked
          established. The chain breaks exactly where an operator would have to
          be produced.
        </p>
        <HilbertPolya />
        <DeepDive title="A Coincidence With Overwhelming Evidence" accentColor="cyan">
          <p>
            Most of this module has been about things that can be measured. Fill a
            matrix with noise and its eigenvalues form a semicircle: measurable.
            They repel with an exponent set by symmetry: measurable. The largest
            one fluctuates according to a skewed universal law: measurable. The
            zeros of the zeta function share the spacing statistics of random
            Hermitian eigenvalues: measurable, and measured to a precision that
            leaves no room for doubt about the fact.
          </p>
          <p>
            None of that amounts to an explanation. There is no argument anywhere
            that starts from the distribution of prime numbers and arrives at the
            spectral statistics of random matrices. Fifty years after Dyson
            recognised Montgomery&rsquo;s formula, the connection is exactly as
            well established and exactly as unexplained as it was that afternoon.
          </p>
        </DeepDive>
        <DeepDive title="What Would Explain It" accentColor="cyan">
          <p>
            There is a shape a solution might take, and it has been sitting there
            since long before anyone noticed the statistics. It is usually called
            the <strong>Hilbert–Pólya idea</strong>, and it is less a conjecture
            than a wish with a precise form: find the right operator and the
            Riemann hypothesis would have fallen out as a triviality. The
            hypothesis was proved in November 2026 without one, and the operator
            is still unknown.
          </p>
          <p>
            <strong>Try it:</strong> Note which lines are marked established. The
            two theorems are the easy ones; the chain breaks precisely where an
            object would have to be produced. The statistics measured in this
            module are the evidence that it exists, and no guide at all to where.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What the Statistics Are Telling Us
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the regular and chaotic worlds. Regular spectra pile up
          at zero spacing; chaotic ones push levels apart. The zeta zeros sit on
          the chaotic side.
        </p>
        <QuantumChaos />
        <DeepDive title="What the Statistics Are Telling Us" accentColor="cyan">
          <p>
            There is a reason the agreement feels like a clue rather than a fluke.
            Random matrix statistics are not merely one distribution among many —
            they appear to be the signature of a particular kind of dynamics.
            Quantum systems whose classical behaviour is chaotic show them; systems
            whose classical behaviour is regular show Poisson statistics instead.
            The spacing distribution acts as a detector for what lies underneath.
          </p>
          <p>
            <strong>Try it:</strong> Switch between the two worlds. The regular
            spectrum piles up at zero spacing — levels coincide freely. The
            chaotic one pushes them apart. The zeta zeros sit unambiguously on the
            second side, which is a strange thing to learn about a question in
            arithmetic.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What Is Still Open
        </h2>
        <p className="text-foreground/80 mb-4">
          Open each question to see what is known and what is not.
        </p>
        <OpenQuestions />
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Sorting the Claims
        </h2>
        <p className="text-foreground/80 mb-4">
          Filter the claims by standing &mdash; theorem, numerical agreement or
          conjecture &mdash; and open any one for details.
        </p>
        <EvidenceLedger />
        <DeepDive title="Sorting the Claims" accentColor="cyan">
          <p>
            It is worth laying out what this module has actually established, and
            under what standard. A theorem, a numerical agreement and a conjecture
            with heavy empirical support are three different things, and the
            interesting feature of this subject is how much of its most famous
            content sits in the weakest category.
          </p>
        </DeepDive>
        <DeepDive title="Noise In, Structure Out" accentColor="cyan">
          <p>
            The through-line of this module is that randomness is not the absence
            of structure. Fill a matrix with numbers chosen carelessly and you do
            not get chaos; you get a semicircle, a precise repulsion law, and a
            skewed distribution at the edge — none of which depend on what you put
            in, only on the symmetry of how you put it in. That is what
            universality means, and it is why a random matrix can stand in for a
            nucleus nobody can solve.
          </p>
          <p>
            The same indifference to detail is what makes the zeta result so hard
            to dismiss and so hard to explain. If the spacing law only cared about
            symmetry, then something about the zeros has the symmetry of a chaotic
            quantum system without time-reversal invariance — and the prime
            numbers, of all things, are what produced it. There is a fair chance
            that the eventual explanation, whenever it arrives, will make the
            question look obvious in hindsight. For now the honest summary is that
            two subjects agree to many decimal places and nobody can say why. If
            you want the arithmetic side of it, the{' '}
            <Link
              href="/number-theory/zeta-function"
              className="text-amber-600 dark:text-amber-400 hover:underline"
            >
              zeta function
            </Link>{' '}
            is where the zeros come from, and the{' '}
            <Link
              href="/random-matrix/riemannium"
              className="text-module hover:underline"
            >
              comparison itself
            </Link>{' '}
            is worth running again once you know what you are looking at.
          </p>
        </DeepDive>
      </section>

      <p className="text-foreground/80 mb-12">
        See also:{' '}
        <Link
          href="/number-theory/zeta-function"
          className="text-amber-600 dark:text-amber-400 hover:underline"
        >
          Number Theory
        </Link>
        .
      </p>

      <section className="bg-gradient-to-r from-cyan-50 to-sky-50 dark:from-cyan-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Zeta zeros and random matrix eigenvalues share statistics, with no derivation connecting them.</li>
          <li>An operator whose eigenvalues were the zeros would have proved the Riemann hypothesis; it was proved in November 2026 without one.</li>
          <li>Chaotic quantum systems show random matrix statistics, and so do the zeros.</li>
          <li>Universality: local statistics depend on symmetry, not details.</li>
        </ul>
      </section>
    </RandomMatrixPageLayout>
  );
}
