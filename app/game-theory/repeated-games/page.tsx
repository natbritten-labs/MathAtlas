'use client';

import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { TournamentArena } from '@/components/GameTheory/TournamentArena';

export default function RepeatedGamesPage() {
  return (
    <GameTheoryPageLayout slug="repeated-games">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          When Games Repeat
        </h2>
        <p className="text-foreground/80">
          Play the Prisoner&apos;s Dilemma once and defection wins. Play it again and again, and
          cooperation can start to pay.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Axelrod-Style Tournament
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick strategies, set the number of rounds, and press Run Tournament; every strategy
          plays every other. Click any matchup to see its round-by-round cooperation and defection.
        </p>
        <TournamentArena />
        <DeepDive title="When Games Repeat" accentColor="emerald">
          <p>
            In a one-shot Prisoner&apos;s Dilemma, defection is the dominant strategy.
            But when the game is played <strong>repeatedly</strong>, cooperation can emerge.
            The <em>shadow of the future</em> changes the calculus — being nice today
            can pay off in future rounds.
          </p>
          <p>
            Around 1980, political scientist Robert Axelrod ran a famous computer tournament,
            inviting experts to submit strategies for the iterated Prisoner&apos;s Dilemma.
            The winner? <strong>Tit-for-Tat</strong> — the simplest strategy of all:
            cooperate on the first move, then copy whatever the opponent did last round.
          </p>
          <p>
            <strong>Key insight:</strong> Tit-for-Tat succeeds because it is <em>nice</em>
            (starts with cooperation), <em>retaliatory</em> (punishes defection immediately),
            <em>forgiving</em> (returns to cooperation if opponent does), and <em>clear</em>
            (opponent can easily understand its behavior).
          </p>
        </DeepDive>
        <DeepDive title="Strategy Profiles" accentColor="emerald">
          <ul className="space-y-2 text-sm">
            <li><strong>Tit-for-Tat</strong> — Cooperate first, then mirror opponent. Simple and effective.</li>
            <li><strong>Grim Trigger</strong> — Cooperate until opponent defects once, then defect forever. Unforgiving.</li>
            <li><strong>Pavlov</strong> — Win-stay, lose-shift: cooperate if both players made the same move last round, defect otherwise.</li>
            <li><strong>Suspicious Tit-for-Tat</strong> — Like TfT but starts with defection. Struggles against itself.</li>
            <li><strong>Tit-for-Two-Tats</strong> — Only retaliates after two consecutive defections. Very forgiving.</li>
            <li><strong>Always Defect</strong> — Exploits cooperators but scores poorly against itself.</li>
            <li><strong>Random</strong> — 50/50 coin flip each round. The baseline.</li>
          </ul>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Repetition enables cooperation</strong> — the threat of future punishment sustains it</li>
          <li><strong>Tit-for-Tat wins</strong> — nice, retaliatory, forgiving, and clear</li>
          <li><strong>Environment matters</strong> — the best strategy depends on the population it faces</li>
        </ul>
      </section>
    </GameTheoryPageLayout>
  );
}
