'use client';

import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import {
  EpsilonNDefinition,
  ConvergentSequenceExplorer,
  DivergentSequenceGallery,
  BoundedMonotoneDemo,
  BolzanoWeierstrassDemo,
} from '@/components/RealAnalysis/sequences';

export default function SequencesPage() {
  return (
    <RealAnalysisPageLayout slug="sequences">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Language of Limits
        </h2>
        <p className="text-foreground/80">
          A sequence converges when its terms close in on a limit and stay there. Set the
          tolerance, watch sequences settle or fail to, and find order hiding inside
          chaos.
        </p>
      </section>

      {/* Demo 1: Epsilon-N Definition */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Epsilon-N Definition of Convergence
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a sequence, drag the epsilon slider, and press Find N. The smaller the
          tolerance, the further out N has to go.
        </p>
        <EpsilonNDefinition />
        <DeepDive title="The Epsilon-N Definition of Convergence" accentColor="emerald">
          <p>
            The heart of rigorous analysis: for a sequence to converge to L, we must be able to
            trap all sufficiently late terms within any tolerance epsilon of L. Drag the epsilon slider
            to see how the required N changes -- smaller tolerance demands going further into the
            sequence.
          </p>
          <p>
            <strong>Key insight:</strong> Convergence means that for <em>every</em> epsilon {'>'} 0,
            no matter how small, there exists an N such that all terms beyond index N lie within
            ε of the limit. The universal quantifier on ε is what gives this definition
            its power.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Convergent Sequence Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Convergent Sequence Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a sequence and press Play to watch its terms settle toward the limit.
          Compare how quickly different sequences get there.
        </p>
        <ConvergentSequenceExplorer />
        <DeepDive title="Convergent Sequence Explorer" accentColor="emerald">
          <p>
            Watch sequences approach their limits in real-time. Observe how different sequences
            converge at different rates -- some approach quickly, others more gradually. The
            animation reveals the &quot;settling down&quot; behavior that defines convergence.
          </p>
          <p>
            <strong>Key insight:</strong> The rate of convergence varies widely. Geometric
            sequences like (1/2)<sup>n</sup> converge exponentially, while 1/n converges much more slowly.
            Both satisfy the ε-N definition, but the required N differs dramatically.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Divergent Sequence Gallery */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why Sequences Fail to Converge
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick an unbounded, oscillating, or chaotic sequence, then switch on the
          comparison with 1/n to see how it differs from one that converges.
        </p>
        <DivergentSequenceGallery />
        <DeepDive title="Why Sequences Fail to Converge" accentColor="emerald">
          <p>
            Not all sequences converge. Explore the three main ways a sequence can diverge:
            growing without bound (unbounded), oscillating between values without settling,
            or behaving chaotically within bounds. Compare with convergent sequences to see
            the difference.
          </p>
          <p>
            <strong>Key insight:</strong> A sequence can be bounded yet still diverge (like
            (-1)<sup>n</sup>), showing that boundedness alone does not guarantee convergence. Monotonicity
            plus boundedness does -- that is the Monotone Convergence Theorem.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Bounded Monotone Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Monotone Convergence Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose increasing or decreasing and press Animate. The terms are squeezed toward
          the supremum or infimum and never pass it.
        </p>
        <BoundedMonotoneDemo />
        <DeepDive title="The Monotone Convergence Theorem" accentColor="emerald">
          <p>
            A powerful result: every bounded monotone sequence must converge. An increasing
            sequence bounded above is &quot;squeezed&quot; toward its supremum; a decreasing
            sequence bounded below approaches its infimum. This theorem is fundamental for
            proving convergence without knowing the limit in advance.
          </p>
          <p>
            <strong>Key insight:</strong> The Monotone Convergence Theorem relies crucially on
            the completeness of the real numbers. In the rationals, a bounded increasing sequence
            can &quot;converge&quot; to an irrational gap.
          </p>
        </DeepDive>
      </section>

      {/* Demo 5: Bolzano-Weierstrass Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Bolzano-Weierstrass Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Generate a bounded sequence, then press Step to halve the interval, keeping the
          half with more terms. The terms you keep form a convergent subsequence.
        </p>
        <BolzanoWeierstrassDemo />
        <DeepDive title="The Bolzano-Weierstrass Theorem" accentColor="emerald">
          <p>
            Every bounded sequence has a convergent subsequence. This demo visualizes the bisection
            proof: repeatedly halving the interval and selecting terms from the more populated half
            extracts a subsequence that must converge. This theorem connects boundedness to convergence
            in a deep way.
          </p>
          <p>
            <strong>Key insight:</strong> Bolzano-Weierstrass is equivalent to the completeness
            of R. It says that bounded sequences, even chaotic ones, always contain hidden
            convergent patterns.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Converging means every epsilon-band around the limit eventually holds all the terms.</li>
          <li>Sequences diverge by growing without bound, oscillating, or wandering chaotically.</li>
          <li>Every bounded monotone sequence converges.</li>
          <li>Every bounded sequence has a convergent subsequence.</li>
        </ul>
      </section>
    </RealAnalysisPageLayout>
  );
}
