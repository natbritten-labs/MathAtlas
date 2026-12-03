'use client';

import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { NashEquilibriumVisualizer } from '@/components/GameTheory/NashEquilibriumVisualizer';
import { PayoffMatrixBuilder } from '@/components/GameTheory/PayoffMatrixBuilder';

export default function NashEquilibriumPage() {
  return (
    <GameTheoryPageLayout slug="nash-equilibrium">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          What Is a Nash Equilibrium?
        </h2>
        <p className="text-foreground/80">
          A Nash equilibrium is a standoff: neither player can do better by switching alone. Find
          it where the two players&apos; best responses cross.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Best Response Visualization
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a game and follow the green curve (Row&apos;s best response) and the blue curve
          (Col&apos;s). The yellow dots where they cross are the Nash equilibria.
        </p>
        <NashEquilibriumVisualizer />
        <DeepDive title="What Is a Nash Equilibrium?" accentColor="emerald">
          <p>
            A <strong>Nash equilibrium</strong> is a strategy profile where no player can
            improve their payoff by unilaterally changing their strategy. Named after John
            Nash, who proved in 1950 that every finite game has at least one Nash
            equilibrium (possibly in mixed strategies).
          </p>
          <p>
            In <strong>mixed strategies</strong>, players randomize between their options
            with specific probabilities. The key insight: at a mixed equilibrium, each
            player is <em>indifferent</em> between their strategies — their opponent&apos;s
            mix makes every option equally good.
          </p>
          <p>
            The green curve is Row&apos;s best response to Col&apos;s mixing probability q.
            The blue curve is Col&apos;s best response to Row&apos;s mixing probability p.
            Nash equilibria are the yellow dots where the curves intersect — neither player
            wants to deviate.
          </p>
          <p>
            <strong>Try this:</strong> Switch between games and notice how the best
            response structure changes. Matching Pennies has only a mixed equilibrium
            at (0.5, 0.5). The Coordination Game has two pure equilibria plus a third,
            interior mixed equilibrium at (0.5, 0.5), where each player&apos;s mix leaves
            the other indifferent between A and B.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Explore with Custom Payoffs
        </h2>
        <p className="text-foreground/80 mb-4">
          Edit the payoffs and watch equilibria appear and vanish. Can you build a game with
          exactly three Nash equilibria? (Hint: two pure and one mixed.)
        </p>
        <PayoffMatrixBuilder />
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Nash equilibrium</strong> — no player benefits from unilateral deviation</li>
          <li><strong>Mixed strategies</strong> — randomize to make the opponent indifferent</li>
          <li><strong>Existence</strong> — every finite game has at least one Nash equilibrium</li>
        </ul>
      </section>
    </GameTheoryPageLayout>
  );
}
