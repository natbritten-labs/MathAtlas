import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { GameTheoryPageLayout } from '@/components/GameTheory/GameTheoryPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/GameTheory/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PayoffMatrixBuilder } from '@/components/GameTheory/Payoffs/PayoffMatrixBuilder';
import { EliminationLadder } from '@/components/GameTheory/Payoffs/EliminationLadder';
import { MapOfGames } from '@/components/GameTheory/Payoffs/MapOfGames';

export const metadata: Metadata = {
  title: 'Payoff Matrix and the Prisoner’s Dilemma | Game Theory | MathAtlas',
  description: 'Type the payoffs of a two-player game and see which choices dominate, which cells are stable and when both players could have done better.',
};

export default function PayoffMatricesPage() {
  return (
    <GameTheoryPageLayout slug="payoff-matrices">
      <Opening title="Payoffs and Dominance">
        You choose a row. Somebody else chooses a column at the same moment. The cell where the choices cross says what each of you gets. That small table is enough to hold a price war, an arms race or two people trying to meet, because the only thing that matters is how each choice compares with the others.
      </Opening>

      <Part
        title="One Table, Two People"
        intro={<>Start with the prisoner’s dilemma. Look at your own numbers column by column: whatever the other player does, defecting gives you more. Then look at the cell where you both cooperate.</>}
        demo={<PayoffMatrixBuilder />}
        minHeight={760}
      >
        <Prose>
          Merrill Flood and Melvin Dresher devised this game at the RAND Corporation in 1950 and had two colleagues play it 100 times. They cooperated far more often than the theory says. Albert Tucker added the story of two prisoners soon afterwards, for a talk to psychologists at Stanford.
        </Prose>
        <Fact kind="Definition">
          A strategy is <strong>dominated</strong> if some other strategy gives its owner strictly more, whatever the other player does. If <em>u</em>(<em>s</em>, <em>t</em>) is what you get, <em>s</em> is dominated by <em>r</em> when <em>u</em>(<em>r</em>, <em>t</em>) &gt; <em>u</em>(<em>s</em>, <em>t</em>) for every <em>t</em>.
        </Fact>
      </Part>

      <Part
        title="Striking Out the Hopeless Choices"
        intro={<>Nobody needs to play a dominated strategy. If you know that the other player reasons this way too, you can strike out their hopeless choices, and that may make some of yours hopeless.</>}
        demo={<EliminationLadder />}
        minHeight={820}
      >
        <Drawer title="How much does this argument assume?">
          <p>The first step needs only that a player prefers more to less. The second needs each player to know that about the other. Each further step adds another layer: I know that you know that I know.</p>
          <p>Experiments suggest that people rarely go beyond two or three layers. A famous test asks a crowd to guess two thirds of the average guess. Repeated elimination leads all the way to zero, and in practice zero almost never wins. <ModuleLink href="/bubbles-and-panics/beauty-contest">The Beauty Contest</ModuleLink> lets you play it against such a crowd.</p>
        </Drawer>
      </Part>

      <Part
        title="A Map of Small Games"
        intro={<>Fix what you both get for cooperating at 1 and for defecting at 0. Only two numbers are left to choose, so every game of this kind is a point on a map. Drag the point across a border and watch the character of the game change.</>}
        demo={<MapOfGames />}
        minHeight={820}
      >
        <Prose>
          Stories make these games sound different from one another, but the arithmetic draws the borders. A climate treaty and a messy shared kitchen can sit at the same point.
        </Prose>
      </Part>

      <Closing
        points={[
          'A payoff table lists what each player gets for every pair of choices.',
          'A strictly dominated strategy is worse than another whatever happens, so it can be struck out, and this can be repeated.',
          'In the prisoner’s dilemma both players have a dominant strategy, and following it leaves both worse off.',
          'Only comparisons between a player’s own payoffs matter for what that player should do.',
        ]}
      >
        <Link href="/game-theory/nash-equilibrium" className={LINK}>Nash Equilibrium</Link> for tables where nothing is dominated, <Link href="/game-theory/repeated-games" className={LINK}>Playing Again Tomorrow</Link> for how meeting often changes the prisoner’s dilemma, and <ModuleLink href="/firms-and-markets/oligopoly">Oligopoly</ModuleLink> for firms caught in one.
      </Closing>
    </GameTheoryPageLayout>
  );
}
