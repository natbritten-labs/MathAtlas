'use client';

import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ContradictionLogicDemo } from '@/components/ProofTechniques/ProofByContradiction/ContradictionLogicDemo';
import { Sqrt2IrrationalDemo } from '@/components/ProofTechniques/ProofByContradiction/Sqrt2IrrationalDemo';
import { InfinitePrimesDemo } from '@/components/ProofTechniques/ProofByContradiction/InfinitePrimesDemo';

export default function ProofByContradictionPage() {
  return (
    <ProofTechniquesPageLayout slug="proof-by-contradiction">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Proof by Contradiction
        </h2>
        <p className="text-foreground/80">
          Assume the opposite of what you want, follow the consequences, and watch them collapse
          into nonsense. The thing you assumed false must have been true all along.
        </p>
      </section>

      {/* Demo 1: Logic Flow Visualizer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Contradiction Logic Flow
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick an example and play or step through the flow: assume &not;P, derive consequences,
          reach an impossibility, conclude P.
        </p>
        <ContradictionLogicDemo />
        <DeepDive title="Proof by Contradiction" accentColor="teal">
          <p>
            <strong>Proof by contradiction</strong> (also called <em>reductio ad absurdum</em>)
            is a powerful indirect technique. Instead of proving P directly, assume &not;P and
            show this leads to a logical impossibility. Since mathematics cannot tolerate
            contradictions, &not;P must be false, so P is true.
          </p>
          <p>
            This technique is especially useful for non-existence, irrationality, and
            infinitude statements where a direct proof would have no natural starting point.
          </p>
          <p>
            <strong>Key insight:</strong> By assuming the opposite of what we want to prove,
            we often gain concrete information to work with. The negation gives us an object
            (a rational representation, a finite list, etc.) that we can manipulate until it
            self-destructs.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Square Root of 2 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          &radic;2 is Irrational
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the argument that &radic;2 = a/b in lowest terms forces both a and b to
          be even, which can&rsquo;t happen.
        </p>
        <Sqrt2IrrationalDemo />
        <DeepDive title="&radic;2 is Irrational" accentColor="teal">
          <p>
            The most famous contradiction proof: assume &radic;2 = a/b in lowest terms, then
            show both a and b must be even -- contradicting &quot;lowest terms.&quot;
          </p>
          <p>
            <strong>Key insight:</strong> The assumption &quot;&radic;2 is rational&quot; gives
            us integers a and b to manipulate. Squaring both sides and chasing parity
            produces two contradictory facts: the fraction is in lowest terms AND both
            numerator and denominator are even.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Infinite Primes */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Infinitely Many Primes
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a list of primes, calculate N, and check divisibility. No prime on your list
          divides N.
        </p>
        <InfinitePrimesDemo />
        <DeepDive title="Infinitely Many Primes" accentColor="teal">
          <p>
            Euclid&apos;s classic proof: assume finitely many primes p1, p2, ..., pk. Then
            consider N = p1 · p2 · ... · pk + 1. No prime on the list divides N -- contradiction.
          </p>
          <p>
            <strong>Key insight:</strong> The number N = p1*p2*...*pk + 1 is not necessarily
            prime itself -- but it must have a prime factor not on the list, since dividing by
            any listed prime leaves remainder 1.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Assume &not;P, derive impossibility</strong> -- the core pattern of contradiction proofs
          </li>
          <li>
            <strong>Genuine contradiction required</strong> -- something logically impossible like X and &not;X, not just surprising
          </li>
          <li>
            <strong>Best for negative statements</strong> -- irrationality, infinitude, non-existence
          </li>
          <li>
            <strong>Classic examples</strong> -- &radic;2 irrational and infinitely many primes are the two canonical proofs
          </li>
        </ul>
      </section>
    </ProofTechniquesPageLayout>
  );
}
