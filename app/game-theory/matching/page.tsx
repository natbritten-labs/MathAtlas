'use client';

import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { GaleShapleyDemo } from '@/components/GameTheory/GaleShapleyDemo';

export default function MatchingPage() {
  return (
    <GameTheoryPageLayout slug="matching">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Stable Matching
        </h2>
        <p className="text-foreground/80">
          Two groups rank each other. Can you pair everyone up so that no two people would rather
          be with each other than with their partners? Always.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gale-Shapley Algorithm
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Step to make one proposal at a time, or Run All to finish. Green marks current
          matches and red strikethroughs mark rejections; New Instance deals fresh preferences.
        </p>
        <GaleShapleyDemo />
        <DeepDive title="Stable Matching" accentColor="emerald">
          <p>
            The <strong>stable matching problem</strong> asks: given two groups with
            ranked preferences over each other, can we find a matching where no pair
            would prefer to break their current matches to be together instead?
          </p>
          <p>
            In 1962, David Gale and Lloyd Shapley proved the answer is always <em>yes</em>,
            and gave an elegant algorithm to find such a matching. Their work earned
            Shapley the 2012 Nobel Prize in Economics (shared with Alvin Roth, who applied
            the theory to real-world markets like medical residency matching and school choice).
          </p>
          <p>
            Proposers (left) propose
            to their most preferred accepter who hasn&apos;t rejected them yet. Accepters
            hold the best proposal they&apos;ve received and reject the rest.
          </p>
          <p>
            <strong>Key insight:</strong> The algorithm always terminates with a stable
            matching. It is <em>proposer-optimal</em> — each proposer gets the best
            partner they could achieve in any stable matching.
          </p>
        </DeepDive>
        <DeepDive title="Properties of Stable Matching" accentColor="emerald">
          <ul className="space-y-2 text-sm">
            <li><strong>Stability</strong> — no blocking pair exists (no two people who would rather be matched to each other)</li>
            <li><strong>Proposer-optimal</strong> — the proposing side gets their best stable partner</li>
            <li><strong>Accepter-pessimal</strong> — the accepting side gets their worst stable partner</li>
            <li><strong>Strategy-proof for proposers</strong> — proposers can&apos;t benefit from misreporting their preferences</li>
            <li><strong>Polynomial time</strong> — at most n² proposals needed for n pairs</li>
          </ul>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Stable matching always exists</strong> — Gale-Shapley guarantees it</li>
          <li><strong>Side matters</strong> — the proposing side gets the better deal</li>
          <li><strong>Real-world impact</strong> — used for medical residencies, school choice, organ donation</li>
        </ul>
      </section>
    </GameTheoryPageLayout>
  );
}
