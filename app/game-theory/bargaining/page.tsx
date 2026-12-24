import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { WhereToSettle } from '@/components/GameTheory/Bargaining/WhereToSettle';
import { TakingTurnsToOffer } from '@/components/GameTheory/Bargaining/TakingTurnsToOffer';
import { TakeItOrLeaveIt } from '@/components/GameTheory/Bargaining/TakeItOrLeaveIt';

export const metadata: Metadata = {
  title: 'Bargaining: Nash, Rubinstein and the Ultimatum Game | Game Theory | MathAtlas',
  description: 'Drag the fallback point in a negotiation, take turns making offers over a shrinking pie, and see why people turn down insulting offers.',
};

export default function BargainingPage() {
  return (
    <GameTheoryPageLayout slug="bargaining">
      <Opening title="Bargaining">
        Two people can make something together that neither can make alone, if they agree on how to share it. Every split that beats walking away would do. So what decides? The answers come from different directions: from principles, from patience, and from what people will not put up with.
      </Opening>

      <Part
        title="What Would Be Reasonable?"
        intro={<>Every point under the curve is a possible deal. The ring marks what each of you gets if talks fail. Drag it and see how the suggested deals follow.</>}
        demo={<WhereToSettle />}
        minHeight={860}
      >
        <Fact kind="Theorem" name="Nash, 1950">
          The only rule that is efficient, symmetric, independent of units and independent of irrelevant alternatives picks the deal (<em>u</em>, <em>v</em>) with the largest value of (<em>u</em> − <em>d</em><sub>1</sub>)(<em>v</em> − <em>d</em><sub>2</sub>), where (<em>d</em><sub>1</sub>, <em>d</em><sub>2</sub>) is what they get without a deal.
        </Fact>
        <Drawer title="The condition people argue about">
          <p>Suppose you agree on a deal, and then learn that some other deals, which you did not choose, were never possible. Nash’s fourth condition says that your agreement should stand.</p>
          <p>That sounds harmless. But imagine that the lost options were all the ones in which your partner did splendidly. Many people feel that your partner’s claim is now weaker. Kalai and Smorodinsky replaced the condition with one that listens to such changes, and reached the violet dot.</p>
        </Drawer>
      </Part>

      <Part
        title="Offers in Turn"
        intro={<>Now forget principles and write down the haggling itself. You offer, they accept or refuse, they offer, and all the while the pie shrinks.</>}
        demo={<TakingTurnsToOffer />}
        minHeight={820}
      >
        <Prose>
          Ariel Rubinstein solved this game in 1982. It looks unrelated to Nash’s rule. Yet as offers follow one another faster and faster, the outcome of the haggling approaches Nash’s deal, with each side weighted by its patience. Ken Binmore, Ariel Rubinstein and Asher Wolinsky worked out the connection in 1986.
        </Prose>
      </Part>

      <Part
        title="Take It or Leave It"
        intro={<>One offer, one answer. If it is refused, both get nothing. Anybody who cares only for money would accept a penny. Set your offer.</>}
        demo={<TakeItOrLeaveIt />}
        minHeight={780}
      >
        <Prose>
          Offers and refusals vary between societies. Joseph Henrich and a team of anthropologists ran the game in fifteen small-scale societies and reported in 2001 that average offers ranged from about a quarter to more than half.
        </Prose>
      </Part>

      <Closing
        points={[
          'What each side gets without a deal shapes the deal.',
          'Nash’s rule follows from four conditions and maximises the product of the gains.',
          'When offers alternate, the more patient side does better, and delay is a threat that need never be used.',
          'People refuse unfair offers at a cost to themselves, and proposers allow for it.',
        ]}
      >
        <Link href="/game-theory/games-that-unfold" className={LINK}>Games That Unfold</Link> for working back from the last offer, <Link href="/game-theory/coalitions-and-fair-shares" className={LINK}>Coalitions and Fair Shares</Link> for more than two sides, and <ModuleLink href="/auctions-and-market-design/mechanism-design">Mechanism Design</ModuleLink> for bargaining when values are secret.
      </Closing>
    </GameTheoryPageLayout>
  );
}
