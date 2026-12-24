import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TwoLinesMeet } from '@/components/GameTheory/ZeroSum/TwoLinesMeet';
import { WhatEachCanGuarantee } from '@/components/GameTheory/ZeroSum/WhatEachCanGuarantee';
import { PenaltyKicks } from '@/components/GameTheory/ZeroSum/PenaltyKicks';
import { ShrinkingGap } from '@/components/GameTheory/ZeroSum/ShrinkingGap';

export const metadata: Metadata = {
  title: 'Zero-Sum Games and the Minimax Theorem | Game Theory | MathAtlas',
  description: 'See the minimax theorem as two lines that meet, solve larger games by linear programming, and test the theory on thousands of penalty kicks.',
};

export default function ZeroSumGamesPage() {
  return (
    <GameTheoryPageLayout slug="zero-sum-games">
      <Opening title="One Side’s Gain Is the Other’s Loss">
        When whatever you win is exactly what somebody else loses, you can protect yourself without guessing what they will do. Pick the mix whose worst case is best. The other player can do the same from their side. The remarkable fact is that the two guarantees are equal.
      </Opening>

      <Part
        title="The Peak of the Roof"
        intro={<>You mix two rows. Each of the other player’s columns gives a line, and your worst case is the lowest of them. Slide to where the worst case is highest.</>}
        demo={<TwoLinesMeet />}
        minHeight={820}
      >
        <Fact kind="Theorem" name="Minimax theorem, von Neumann, 1928">
          For every table of payoffs <em>A</em> in which one player pays the other, max<sub><em>x</em></sub> min<sub><em>y</em></sub> <em>x</em><sup>T</sup><em>Ay</em> = min<sub><em>y</em></sub> max<sub><em>x</em></sub> <em>x</em><sup>T</sup><em>Ay</em>. The common number is the <strong>value</strong> of the game.
        </Fact>
        <Prose>
          Émile Borel had studied such games in the 1920s and at first doubted that the two sides would always agree. John von Neumann proved that they do. In 1944 he and Oskar Morgenstern built a whole book on it, Theory of Games and Economic Behavior.
        </Prose>
      </Part>

      <Part
        title="Too Big for a Picture"
        intro={<>With more rows the picture needs more dimensions, but the question stays the same. Set weights by hand and see what a well-informed rival would do. Then ask the solver.</>}
        demo={<WhatEachCanGuarantee />}
        minHeight={1000}
      >
        <Drawer title="Why a linear program proves its own answer">
          <p>Your problem is to make a number <em>v</em> as large as possible, while your mix earns at least <em>v</em> against every column. Every condition is a straight-line one, so this is a linear program.</p>
          <p>The rival’s problem is the dual of the same program. Any mix of yours gives a floor and any mix of theirs gives a ceiling, and the floor can never be above the ceiling. When the two meet, both must be the best possible, and nobody has to trust the solver. <ModuleLink href="/optimization/linear-programming">Linear Programming</ModuleLink> shows how the search moves from corner to corner.</p>
        </Drawer>
      </Part>

      <Part
        title="Eleven Metres"
        intro={<>A penalty kick is over in less than half a second, so kicker and goalkeeper choose almost together. Researchers counted thousands of them, and their published scoring rates make a payoff table.</>}
        demo={<PenaltyKicks />}
        minHeight={860}
      >
        <Prose>
          The kicker’s natural side is easier, yet kickers cannot use it all the time, since the keeper would wait there. Pierre-André Chiappori, Steven Levitt and Tim Groseclose published their study in 2002, and Ignacio Palacios-Huerta followed individual players in 2003. Both found play close to the theory. Professionals with years of practice and a lot at stake do better than students in a laboratory.
        </Prose>
      </Part>

      <Part
        title="Learning the Value"
        intro={<>Suppose neither player knows any theory. Each only remembers what the other has done, and answers that record. The value comes out anyway.</>}
        demo={<ShrinkingGap />}
        minHeight={760}
      >

      </Part>

      <Closing
        points={[
          'In a zero-sum game each player has a mix that guarantees them the value, whatever the other does.',
          'The best floor and the best ceiling meet. Von Neumann proved it in 1928.',
          'Linear programming finds both mixes at once, and each one proves the other right.',
          'Professional penalty kicks come close to the calculated mix.',
        ]}
      >
        <Link href="/game-theory/how-machines-learned-poker" className={LINK}>How Machines Learned Poker</Link> for zero-sum games with billions of positions, <Link href="/game-theory/mixing-it-up" className={LINK}>Mixing It Up</Link> for where the chances come from, and <ModuleLink href="/optimization/linear-programming">Linear Programming</ModuleLink> for the method.
      </Closing>
    </GameTheoryPageLayout>
  );
}
