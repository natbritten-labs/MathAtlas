'use client';

import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { NimGame } from '@/components/GameTheory/NimGame';

export default function CombinatorialGamesPage() {
  return (
    <GameTheoryPageLayout slug="combinatorial-games">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Perfect Information Games
        </h2>
        <p className="text-foreground/80">
          Take turns removing stones from heaps; whoever takes the last one wins. A single binary
          trick tells you who wins from any position.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Play Nim Against the AI
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a stone to remove it and everything to its right in that heap. Turn on the
          Sprague-Grundy panel to see the heap sizes in binary, their XOR, and why the AI moves
          as it does.
        </p>
        <NimGame />
        <DeepDive title="Perfect Information Games" accentColor="emerald">
          <p>
            <strong>Combinatorial game theory</strong> studies two-player games with
            perfect information, no chance moves, and a guaranteed winner. The central
            example is <strong>Nim</strong>: players take turns removing objects from
            heaps, and the player who takes the last object wins (or loses, depending
            on the variant).
          </p>
          <p>
            Charles Bouton solved Nim completely in 1901 with a beautiful result:
            a position is a winning position if and only if the XOR (binary exclusive-or)
            of all heap sizes is non-zero. This is the foundation of the
            <strong> Sprague-Grundy theorem</strong>, which extends the analysis to
            every impartial game (both players always have the same moves available)
            under the last-move-wins convention.
          </p>
          <p>
            The AI uses the XOR strategy — it plays optimally when possible.
          </p>
          <p>
            <strong>The XOR strategy:</strong> Compute the XOR of all heap sizes.
            If it&apos;s non-zero, you can always find a move that makes it zero — leaving
            your opponent in a losing position. If it&apos;s already zero, any move you
            make will leave it non-zero, giving your opponent a winning position.
          </p>
        </DeepDive>
        <DeepDive title="The Sprague-Grundy Theorem" accentColor="emerald">
          <p>
            Every position in an impartial game (under normal play, where the last
            move wins) can be assigned a non-negative integer
            called its <strong>Grundy number</strong> (or nimber). The key result:
          </p>
          <ul className="space-y-2 text-sm">
            <li><strong>A position with Grundy number 0 is losing</strong> (for the player about to move)</li>
            <li><strong>A position with Grundy number &gt; 0 is winning</strong></li>
            <li><strong>Combined games:</strong> the Grundy number of a sum of games is the XOR of their individual Grundy numbers</li>
          </ul>
          <p>
            For standard Nim, the Grundy number of a single heap of size n is simply n.
            The XOR of all heap sizes gives the Grundy number of the full position —
            which is exactly Bouton&apos;s 1901 result, now seen as a special case of a
            far more general theory.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Nim = XOR</strong> — a position is winning iff the heap XOR is non-zero</li>
          <li><strong>Sprague-Grundy</strong> — every impartial game (normal play) is equivalent to a Nim heap</li>
          <li><strong>Game sums</strong> — XOR the Grundy values to analyze composite games</li>
        </ul>
      </section>
    </GameTheoryPageLayout>
  );
}
