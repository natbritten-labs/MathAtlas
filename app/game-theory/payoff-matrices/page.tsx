'use client';

import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PayoffMatrixBuilder } from '@/components/GameTheory/PayoffMatrixBuilder';

export default function PayoffMatricesPage() {
  return (
    <GameTheoryPageLayout slug="payoff-matrices">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Strategic Form Games
        </h2>
        <p className="text-foreground/80">
          Two players, two choices each, and one small table of payoffs. Change the numbers and
          watch what each player should do.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Payoff Matrix
        </h2>
        <p className="text-foreground/80 mb-4">
          Edit the payoffs or load a classic game. Nash equilibria light up green and dominated
          strategies are struck through in red; change the Prisoner&apos;s Dilemma payoffs and
          watch the equilibrium shift.
        </p>
        <PayoffMatrixBuilder />
        <DeepDive title="Strategic Form Games" accentColor="emerald">
          <p>
            Game theory studies strategic interactions — situations where your best choice
            depends on what others choose. The simplest model is the <strong>2-player
            normal-form game</strong>, represented as a payoff matrix. Each cell shows
            the payoffs to both players for a given combination of strategies.
          </p>
          <p>
            A strategy is <strong>dominant</strong> if it gives a higher payoff than any
            alternative regardless of what the opponent does. When both players have
            dominant strategies, the outcome is determined — but it may not be optimal
            for either player.
          </p>
          <p>
            <strong>Key insight:</strong> In the Prisoner&apos;s Dilemma, both players
            have a dominant strategy (Defect), leading to an outcome worse for both
            than mutual cooperation. This tension between individual and collective
            rationality is the heart of game theory.
          </p>
        </DeepDive>
        <DeepDive title="Classic Games Gallery" accentColor="emerald">
          <p>
            Try loading each preset game and notice the differences:
          </p>
          <ul className="space-y-2 text-sm">
            <li><strong>Prisoner&apos;s Dilemma</strong> — one Nash equilibrium (Defect, Defect), both would prefer (Cooperate, Cooperate)</li>
            <li><strong>Chicken</strong> — two pure Nash equilibria and one mixed; no dominant strategies</li>
            <li><strong>Stag Hunt</strong> — two pure Nash equilibria, one risk-dominant and one payoff-dominant</li>
            <li><strong>Battle of the Sexes</strong> — coordination problem with two asymmetric equilibria</li>
            <li><strong>Matching Pennies</strong> — zero-sum; only a mixed-strategy Nash equilibrium</li>
          </ul>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Payoff matrix</strong> — encodes the strategic structure of a game in one table</li>
          <li><strong>Dominant strategy</strong> — best regardless of opponent&apos;s choice</li>
          <li><strong>The Dilemma</strong> — individual rationality can lead to collectively bad outcomes</li>
        </ul>
      </section>
    </GameTheoryPageLayout>
  );
}
