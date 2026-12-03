import React from 'react';
import type { Metadata } from 'next';
import { RLPageLayout } from '@/components/ReinforcementLearning/RLPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DynaMaze } from '@/components/ReinforcementLearning/Planning/DynaMaze';
import { TreeSearch } from '@/components/ReinforcementLearning/Planning/TreeSearch';
import { SelfPlay } from '@/components/ReinforcementLearning/Planning/SelfPlay';

export const metadata: Metadata = {
  title: 'Planning and Search | Reinforcement Learning | MathAtlas',
  description:
    'Learn a model, then plan with it. Watch Dyna-Q spread value with imagined experience and find a shortcut, play Connect Four against Monte Carlo tree search while its tree grows, and see self-play teach noughts and crosses from nothing.',
};

export default function PlanningAndSearchPage() {
  return (
    <RLPageLayout slug="planning-and-search">
      <PageHeader title="Planning and Search" theme="orange">
        <p>
          Learning from real experience is slow and often expensive. An agent with a model of the world — learned from
          what it has seen, or simply given as the rules of a game — can rehearse in its head instead: replay imagined
          experience, or search ahead through possible futures before it moves.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Dyna-Q and the Shortcut"
          theme="orange"
          description={
            <p>
              Press Play and watch the orange sparks: imagined steps that carry value back from the goal far faster than
              the agents walk. Then switch to the shortcut maze and see which agent notices when a new gap opens.
            </p>
          }
        />
        <DynaMaze />
        <DeepDive title="Dyna: Learning, Planning and Acting at Once" accentColor="orange">
          <p>
            Richard Sutton’s Dyna architecture (1990) treats planning as learning from imagined experience. After each
            real step the agent does three things: it applies the ordinary Q-learning update, Q(s, a) ← Q(s, a) + α[r +
            γ maxₐ′ Q(s′, a′) − Q(s, a)]; it records the transition in a model, here a table that remembers that a in s
            led to s′ with reward r; and it then performs n further updates, each on a state–action pair picked at random
            from those it has tried, using the model’s answer in place of the world’s. Real and simulated transitions go
            through exactly the same update. With n = 0 it is plain Q-learning.
          </p>
          <p>
            In the maze the only reward is at the goal. One-step Q-learning carries that news back one cell per visit, so
            it needs many episodes before the start knows which way to go. Once the goal has been reached even once,
            planning replays the final steps again and again, and value spreads back along the whole route within a
            single episode. Sutton and Barto’s Example 8.1 uses this 6 × 9 maze with γ = 0.95, α = 0.1 and ε = 0.1, and
            reports that n = 50 reaches near-optimal behaviour in about three episodes against about 25 for n = 0; the
            demo reproduces that (an empirical result for this maze, not a theorem). This is the <em>model-based</em>{' '}
            side of reinforcement learning: the agent spends computation to save experience.
          </p>
          <p>
            The catch is that a model can be wrong. In the blocking maze (Example 8.2) the familiar route closes; the
            agent finds out the hard way, by walking into the new wall, and planning then spreads the bad news quickly.
            The shortcut maze (Example 8.3) is worse: a new, shorter route opens, but nothing ever tells the agent, and
            its model keeps insisting that the right end of the wall is solid. Plain Dyna-Q almost never finds the
            shortcut. <em>Dyna-Q+</em> adds a bonus κ√τ to the imagined reward of any move last tried τ real steps ago
            (and lets planning try moves never taken, imagined as leaving the agent where it was with reward 0), so long-neglected moves
            start to look attractive and the agent goes back to check. A little reward is spent on curiosity before the
            change; much more is gained after it.
          </p>
          <p>
            The demo’s changing worlds use α = 1, since the maze is deterministic, and n = 10 by default, so that both
            changes play out within the 3,000 and 6,000 steps shown; Sutton and Barto’s figures use their own settings,
            and κ here is simply a value that works. The panels step all agents in lockstep, so the comparison is per real
            step: Dyna’s advantage is in experience, paid for in computation.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Monte Carlo Tree Search"
          theme="orange"
          description={
            <p>
              Play Connect Four against MCTS and watch the bars and the tree as it thinks. You should be able to beat it
              at 100 simulations a move and struggle at 10,000; or set two searches against each other.
            </p>
          }
        />
        <TreeSearch />
        <DeepDive title="Selection, Expansion, Simulation, Backpropagation" accentColor="orange">
          <p>
            Monte Carlo tree search builds a game tree a little at a time, guided by random games. Each simulation has four
            phases. <em>Selection</em>: from the root, repeatedly step to the child with the highest score wᵢ/nᵢ + c
            √(ln N / nᵢ), where wᵢ/nᵢ is that move’s average result so far, nᵢ its visit count and N the parent’s.{' '}
            <em>Expansion</em>: on reaching a node with an untried move, add one child for it. <em>Simulation</em>: play
            uniformly random moves from there to the end of the game. <em>Backpropagation</em>: credit the result (win
            1, draw ½, loss 0) to every node on the path, each from the point of view of the player who made that move.
            After the budget is spent the program plays the most visited move.
          </p>
          <p>
            The selection rule is UCB1, the bandit algorithm from the first lesson of this module, applied at every node of
            the tree; Levente Kocsis and Csaba Szepesvári called this UCT (UCB applied to trees) in 2006 and showed that,
            given enough simulations, its estimates converge to the minimax values. The name Monte Carlo tree search was
            coined the same year by Rémi Coulom, whose Go program Crazy Stone used the idea. The demo uses pure random
            playouts and no knowledge of Connect Four beyond the rules, so its strength comes entirely from search.
          </p>
          <p>
            Connect Four itself was solved in 1988, by James D. Allen and, independently, by Victor Allis: with perfect play
            the first player wins, and must start in the centre column. MCTS with a modest budget is nowhere near perfect,
            but it improves steadily with more simulations, as the match mode shows.
          </p>
          <p>
            The same loop powers far stronger programs. DeepMind’s AlphaGo (Silver et al., 2016) guided MCTS with a policy
            network, which suggests promising moves, and a value network, which judges positions without playing them out,
            and beat Lee Sedol 4–1 in March 2016. AlphaGo Zero (2017) learned from self-play alone, with no human games;
            AlphaZero (2018) applied the same recipe to chess, shogi and Go; and MuZero (2020) learned its own model of the
            game instead of being given the rules.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Self-Play"
          theme="orange"
          description={
            <p>
              Press Train and watch two agents learn noughts and crosses from nothing, one playing itself and one playing
              only a random opponent. Then play against either, or load an opening and read the values on the squares.
            </p>
          }
        />
        <SelfPlay />
        <DeepDive title="Learning a Game by Playing Yourself" accentColor="orange">
          <p>
            This is the example that opens Sutton and Barto’s book. The agent keeps a table with one number for each
            position that can arise — 5,478 reachable positions in all, counting the empty board — estimating the final
            score for the player who has just moved there. To move, it looks at the position each legal move would
            produce and picks the one with the highest value, except that with probability ε it moves at random. After a
            greedy move it nudges the value of its previous position toward the value of its new one: V(a) ← V(a) +
            α[V(a′) − V(a)], a TD(0) update. Winning positions are fixed at 1 and full boards at ½; a loss teaches the
            loser’s last position 0. The book’s example leaves the step size to be reduced over time; here it shrinks
            linearly from 0.3 to 0.015 over 100,000 games, without which the values keep jittering and the greedy policy
            can slip in and out of perfect play.
          </p>
          <p>
            Noughts and crosses is a draw with perfect play (an exhaustive minimax search proves it, and the demo’s perfect
            player is exactly that search). An agent that never loses to it has learned perfect play, at least along every
            line the perfect player can choose. In our runs the self-play agent reaches that within the default
            100,000 games for every seed we tried; the agent trained only against a random opponent usually does not. A
            random opponent rarely punishes a mistake, so the mistakes survive: what an agent learns depends on whom it
            plays. Self-play supplies an opponent that improves exactly as fast as the learner does.
          </p>
          <p>
            The idea is old. Arthur Samuel’s checkers program (1959) improved by playing against itself. Donald Michie’s
            MENACE (1961) learned noughts and crosses with matchboxes, one per position, holding coloured beads for the
            possible moves: beads were added after wins and removed after losses. Gerald Tesauro’s TD-Gammon (1992–1995)
            learned backgammon by self-play with TD(λ) and a neural network, reaching near the level of the best human
            players. The AlphaZero recipe is self-play plus Monte Carlo tree search plus a network that learns to predict
            both good moves and the eventual winner — the three ideas of this page combined.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Dyna applies the same update to real and imagined transitions, trading computation for experience.</li>
          <li>A model can go stale; Dyna-Q+’s bonus for long-untried moves keeps it checking and finds the shortcut.</li>
          <li>MCTS grows a game tree with random playouts, choosing where to look with UCB applied at every node.</li>
          <li>Self-play gives a learner an opponent that improves with it; a weak sparring partner leaves holes.</li>
        </ul>
      </SummaryCard>
    </RLPageLayout>
  );
}
