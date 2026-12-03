import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { YourGuess } from '@/components/Economics/BubblesAndPanics/BeautyContest/YourGuess';
import { ReasoningLadder } from '@/components/Economics/BubblesAndPanics/BeautyContest/ReasoningLadder';
import { RepeatedRounds } from '@/components/Economics/BubblesAndPanics/BeautyContest/RepeatedRounds';

export const metadata: Metadata = {
  title: 'Keynes’s Beauty Contest | Bubbles and Panics | Economics Atlas',
  description:
    'Guess two thirds of the average guess. Enter your own number against a crowd of simulated reasoners, climb the ladder of level-k thinking, and watch repeated play slide toward zero.',
};

export default function BeautyContestPage() {
  return (
    <EconomicsPageLayout moduleId="bubbles-and-panics" slug="beauty-contest">
      <PageHeader title="Keynes’s Beauty Contest" theme="rose">
        <p>
          In 1936 John Maynard Keynes compared professional investing to a newspaper competition in which readers pick the
          prettiest faces from a hundred photographs, and the prize goes to whoever picks the faces most popular with the
          other readers. To win you shouldn’t choose the faces you find prettiest, or even those you think others find
          prettiest, but those you think others think others will pick. Economists turned this into a game you can play in a
          minute: everyone picks a number from 0 to 100, and the winner is whoever comes closest to two thirds of the average.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Your Guess Against the Crowd"
          theme="rose"
          description={
            <p>
              Choose your number and press Submit. Two hundred simulated players drop their guesses onto the line, coloured by
              how many steps ahead they reasoned; then the average appears and the target slides to two thirds of it. Try
              again with a crowd that thinks further ahead.
            </p>
          }
        />
        <YourGuess />
        <DeepDive title="From Newspaper Faces to Numbers" accentColor="rose">
          <p>
            Keynes’s passage, in chapter 12 of <em>The General Theory of Employment, Interest and Money</em>, ends: “We have
            reached the third degree where we devote our intelligences to anticipating what average opinion expects the
            average opinion to be. And there are some, I believe, who practise the fourth, fifth and higher degrees.” His point
            was about stock markets: a share’s price next month depends on what other investors will then think it is worth,
            not only on the company.
          </p>
          <p>
            The number version, often called the <em>p-beauty contest</em>, has a clean logical answer. The average can be at
            most 100, so the target is at most 66.7, and any number above that does worse than 66.7 itself. If nobody picks
            above 66.7, the target is at most 44.4, so nobody should pick above that either, and so on. Each round of this
            reasoning removes more numbers, and only 0 survives. Everyone picking 0 is the unique Nash equilibrium for any
            fraction below 1.
          </p>
          <p>
            Yet 0 almost never wins. When Richard Thaler ran the game in the <em>Financial Times</em> in 1997, the winning
            number was 13. The logically perfect player loses to people who correctly judge that the crowd stops reasoning
            after a step or two. Being right about other people matters more than being right about logic.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Ladder of Reasoning"
          theme="rose"
          description={
            <p>
              Each rung is a level of thinking. Compare level-k, where every level assumes the rest are one step behind, with
              cognitive hierarchy, where every level responds to the whole mix below it. Slide the crowd’s average level and
              watch which rung wins.
            </p>
          }
        />
        <ReasoningLadder />
        <DeepDive title="Level-k and Cognitive Hierarchy" accentColor="rose">
          <p>
            In 1995 Rosemarie Nagel published the first systematic experiments on the game. The guesses were spread widely, but
            not randomly: there were clusters near 33 and 22, the answers of people who reason one or two steps from an
            average of 50. Almost nobody chose 0 in the first round.
          </p>
          <p>
            This led to <em>level-k</em> models, developed by Dale Stahl and Paul Wilson, Nagel, and Miguel Costa-Gomes and
            Vincent Crawford among others. A level-0 player acts without thinking about others; a level-1 player best-responds
            to level 0; a level-2 player to level 1. Most people in experiments behave like level 1 or 2, a few like level 3.
          </p>
          <p>
            Colin Camerer, Teck-Hua Ho and Juin-Kuan Chong’s <em>cognitive hierarchy</em> model, published in 2004, refines this:
            each player thinks everyone else reasons less than they do, and has the right idea of how those lower levels are
            mixed. Levels follow a Poisson distribution with a single parameter τ, the average level, and a value of τ around
            1.5 fits a remarkable range of games. A single number, how far people think ahead, predicts behaviour in games that
            look nothing alike.
          </p>
          <p>
            See also: <Link href="/game-theory/nash-equilibrium" className="text-module hover:underline">Nash Equilibrium</Link> in
            the Game Theory module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Round After Round"
          theme="rose"
          description={
            <p>
              The same crowd plays ten times, hearing the winning number after each round. Press Play and watch the histogram
              melt toward zero, and the averages fall in a straight line on the log scale. Turn on zoom to follow the crowd as
              it shrinks.
            </p>
          }
        />
        <RepeatedRounds />
        <DeepDive title="Learning Toward Equilibrium" accentColor="rose">
          <p>
            Nagel’s players played four rounds and saw the result after each one. In the sessions with a target of two thirds
            the first-round average was about 37, and averages fell round after round. Nobody needed to work out the
            equilibrium. Players kept reasoning a step or two beyond what they had just seen, and the crowd as a whole slid
            toward the answer that logic predicts.
          </p>
          <p>
            Equilibrium, in this view, is not where reasoning starts but where experience ends up. That is reassuring when the
            game is played again and again with clear feedback. Markets are not always like that: the “game” changes, feedback
            arrives late, and for a while it can pay to bet on what others will do rather than on what something is worth.
          </p>
          <p>
            Keynes’s worry was exactly that. If investors are rewarded for anticipating average opinion, prices can drift from
            any fundamental value for as long as average opinion does. The next lessons follow that thought: crowds that copy
            each other, banks that fail because depositors expect them to, and prices that rise because they have been rising.
            See also: <Link href="/economics/emergent-economies/el-farol" className="text-module hover:underline">The El Farol Bar
            Problem</Link>, another game where you must outguess everyone else.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>In the beauty contest the best choice depends on what you expect others to choose, and on what they expect you to choose.</li>
          <li>Logic alone leads all the way to 0, the unique Nash equilibrium, but that guess rarely wins against real people.</li>
          <li>People typically reason one or two steps ahead; level-k and cognitive hierarchy models capture this with a single depth of reasoning.</li>
          <li>The winning strategy is to be exactly one step cleverer than the crowd, not infinitely clever.</li>
          <li>With repeated play and feedback, ordinary step-by-step reasoning carries the crowd toward the equilibrium.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
