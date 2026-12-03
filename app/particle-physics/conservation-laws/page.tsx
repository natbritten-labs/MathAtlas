'use client';

import { ParticlePhysicsPageLayout } from '@/components/ParticlePhysics/ParticlePhysicsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ConservationChecker } from '@/components/ParticlePhysics/ConservationLaws/ConservationChecker';
import { AllowedReactionPuzzle } from '@/components/ParticlePhysics/ConservationLaws/AllowedReactionPuzzle';
import { QuantumNumberTable } from '@/components/ParticlePhysics/ConservationLaws/QuantumNumberTable';
import { ReactionBalancer } from '@/components/ParticlePhysics/ConservationLaws/ReactionBalancer';

export default function ConservationLawsPage() {
  return (
    <ParticlePhysicsPageLayout slug="conservation-laws">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          What Makes a Reaction Allowed?
        </h2>
        <p className="text-foreground/80 mb-4">
          Not every particle reaction can happen. A few strict bookkeeping rules decide which are
          allowed. Test them by building, judging, and balancing reactions.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Conservation Checker
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag particles into the reactant and product zones, then check whether the
          reaction conserves all quantum numbers. See exactly which conservation laws
          are satisfied and which are violated.
        </p>
        <ConservationChecker />
        <DeepDive title="What Makes a Reaction Allowed?" accentColor="rose">
          <p>
            Not every particle reaction is possible. Conservation laws act as gatekeepers:
            electric charge, baryon number, and lepton number must be conserved in every
            interaction. Additional quantum numbers (strangeness, charm, etc.) are conserved
            by the strong and electromagnetic forces but can change in weak interactions.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Allowed or Forbidden?
        </h2>
        <p className="text-foreground/80 mb-4">
          Test your understanding: for each reaction, decide whether it is allowed or
          forbidden by conservation laws. Can you identify which law is violated?
        </p>
        <AllowedReactionPuzzle />
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Quantum Number Reference
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a column heading to sort the table. Use it as a cheat sheet for the puzzles on this
          page.
        </p>
        <QuantumNumberTable />
        <DeepDive title="Quantum Number Reference" accentColor="rose">
          <p>
            Every particle carries a unique set of quantum numbers. This table lists them
            all — use it as a reference when solving reaction puzzles.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Reaction Balancer
        </h2>
        <p className="text-foreground/80 mb-4">
          Fill in the missing particle! Given an incomplete reaction equation, use
          conservation laws to determine what the missing particle must be.
        </p>
        <ReactionBalancer />
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Always conserved</strong> — electric charge, baryon number, lepton number, energy-momentum</li>
          <li><strong>Conserved by strong/EM</strong> — strangeness, charm, bottomness, topness, isospin</li>
          <li><strong>Weak force exception</strong> — flavor quantum numbers can change by ±1</li>
          <li><strong>Conservation = selection rules</strong> — they determine which reactions are possible</li>
        </ul>
      </section>
    </ParticlePhysicsPageLayout>
  );
}
