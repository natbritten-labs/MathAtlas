import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SentenceGame } from '@/components/Logic/Games/SentenceGame';
import { TwoLines } from '@/components/Logic/Games/TwoLines';
import { TellApart } from '@/components/Logic/Games/TellApart';

export const metadata: Metadata = {
  title: 'Quantifiers as Games: Ehrenfeucht–Fraïssé Games You Can Play | Mathematical Logic | MathAtlas',
  description: 'Play the truth of a sentence against the computer, try to tell two rows of beads apart, and get the shortest-depth sentence that separates two graphs.',
};

export default function QuantifierGamesPage() {
  return (
    <LogicPageLayout slug="quantifier-games">
      <Opening title="Quantifiers as Games">
        “For every number you name, I can name a larger one.” That already sounds like a game. Take the idea seriously and you can measure how much a sentence is able to see.
      </Opening>

      <Part
        title="Play for the Truth"
        intro={<>Pick a sentence and a side. At each “there is” or “for all”, somebody has to point at something.</>}
        demo={<SentenceGame />}
        minHeight={1000}
      >
        <Fact kind="Fact">
          A sentence is true exactly when the player who says so has a winning strategy.
        </Fact>
        <Prose>Leon Henkin and Jaakko Hintikka developed this view of quantifiers in the 1960s. It explains why ∀<em>x</em> ∃<em>y</em> is weaker than ∃<em>y</em> ∀<em>x</em>: in the first, you see your opponent’s choice before you make your own.</Prose>
      </Part>

      <Part
        title="Can You Tell Them Apart?"
        intro={<>A different game, now about two worlds. The spoiler tries to show a difference within a few rounds, and the copier tries to hide it.</>}
        demo={<TwoLines />}
        minHeight={760}
      >
        <Fact name="Ehrenfeucht and Fraïssé">
          The copier can always survive <em>k</em> rounds exactly when no sentence with at most <em>k</em> nested quantifiers is true of one world and false of the other.
        </Fact>
        <Drawer title="Why evenness is out of reach">
          <p>For rows of beads, <em>k</em> rounds cannot tell two lengths apart once both have at least 2<sup>k</sup> − 1 beads. The spoiler’s best move is to cut in the middle, and each cut halves what is left to look at.</p>
          <p>So take any sentence at all about “comes before”. It has some number <em>k</em> of nested quantifiers. Then it cannot tell a row of 2<sup>k</sup> beads from one of 2<sup>k</sup> + 1, though one is even and the other is odd. No sentence of first-order logic says “the number of beads is even”. For the same reason, a basic database query without counting cannot ask it. Roland Fraïssé found the method in the 1950s, and Andrzej Ehrenfeucht put it as a game in 1961.</p>
        </Drawer>
      </Part>

      <Part
        title="A Sentence That Separates"
        intro={<>Draw two graphs. If they differ, the computer finds the spoiler’s fastest plan and turns it into a sentence.</>}
        demo={<TellApart />}
        minHeight={820}
      >
        <Prose>For finite graphs a sentence always exists if they are really different. You could simply describe one of them completely. The question is how few quantifiers will do.</Prose>
      </Part>

      <Closing
        points={[
          <>“There is” is a move for the player who defends the sentence, and “for all” is a move for the one who attacks it.</>,
          <>Truth means having a winning strategy.</>,
          <>A sentence with few nested quantifiers is short-sighted: it cannot tell a long row from a slightly longer one.</>,
        ]}
      >
        <ModuleLink href="/logic/predicate-logic">For All and There Exists</ModuleLink>, <ModuleLink href="/model-theory">Model Theory</ModuleLink>, <ModuleLink href="/game-theory">Game Theory</ModuleLink>, and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
