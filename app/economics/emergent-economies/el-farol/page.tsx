import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheBar } from '@/components/Economics/EmergentEconomies/ElFarol/TheBar';
import { PredictorScoreboard } from '@/components/Economics/EmergentEconomies/ElFarol/PredictorScoreboard';
import { MinorityGame } from '@/components/Economics/EmergentEconomies/ElFarol/MinorityGame';

export const metadata: Metadata = {
  title: 'The El Farol Bar Problem | Emergent Economies | Economics Atlas',
  description:
    'Brian Arthur’s El Farol bar: a hundred people with rules of thumb keep attendance near capacity with no one coordinating. Watch the crowd, the ecology of forecasts, and the minority game.',
};

export default function ElFarolPage() {
  return (
    <EconomicsPageLayout moduleId="emergent-economies" slug="el-farol">
      <PageHeader title="The El Farol Bar Problem" theme="cyan">
        <p>
          A bar in Santa Fe has live music on Thursday nights. A hundred people would each like to go, but only if it is not
          crowded: with more than sixty inside, staying home is better. Everyone decides at the same time, with no way to
          coordinate. There is no forecast that everyone could use and be right, because if everyone believed it, it would come
          out wrong. The economist Brian Arthur posed this puzzle in 1994 to ask how people reason when logic alone can’t
          settle the answer.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Night at El Farol"
          theme="cyan"
          description={
            <p>
              Press Play and follow the town week by week: figures walk to the bar if their best rule of thumb predicts room,
              and the sign shows whether it was a good night. Watch where the attendance bars hover. Then drag the capacity to
              40, or to 75.
            </p>
          }
        />
        <TheBar />
        <DeepDive title="Inductive Reasoning and Bounded Rationality" accentColor="cyan">
          <p>
            Standard economic models assume people reason deductively: they know the structure of the situation and work out
            what everyone else will rationally do. Arthur argued that in situations like this one deduction breaks down. Any
            model of attendance that everyone shares is self-defeating: expectations that most will stay home make everyone go,
            and expectations of a crush empty the bar.
          </p>
          <p>
            So people reason <em>inductively</em>, the way chess players and investors do: they keep several hypotheses, act on
            the one that has worked best recently, and drop those that fail. In Arthur’s paper, “Inductive Reasoning and Bounded
            Rationality,” each person held a handful of predictors, such as the same as last week, a mirror image of last week
            around 50, the average of the last four weeks, the trend of the last eight, or the same as two or five weeks ago.
            His striking result was that mean attendance converged to 60 while the attendance itself kept fluctuating, and that
            the active forecasts organised themselves so that on average about 40% predicted a crowd and 60% predicted room.
          </p>
          <p>
            The El Farol is a real bar on Canyon Road in Santa Fe, home of the Santa Fe Institute where Arthur worked, and it
            did have Irish music on Thursday nights.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="An Ecology of Forecasts"
          theme="cyan"
          description={
            <p>
              Look inside the crowd’s heads. The coloured band shows which kind of rule people are trusting each week, and the
              scoreboard ranks them. Press Play and watch the leaders change. Then press “Everyone holds the same rules,” or
              slide the variety down to zero, and see what happens to attendance.
            </p>
          }
        />
        <PredictorScoreboard />
        <DeepDive title="Why No Rule Can Win" accentColor="cyan">
          <p>
            A rule that forecasts well attracts followers. But followers act on it, and a hundred people acting on the same
            forecast change the outcome they are forecasting. If a rule says “room tonight” and many people trust it, they all
            go and it is crowded. Success breeds failure. That is why the mix of trusted rules keeps churning, like species in
            an ecosystem that are each kept in check by their own abundance.
          </p>
          <p>
            Diversity is what holds the system together. When everyone holds the same rules, everyone trusts the same one at
            the same time, and the bar is either empty or packed: the rule they follow is wrong every single week. With a wider
            variety of rules, the crowd’s decisions are spread out and attendance stays nearer capacity. The same lesson
            appears in markets, where a mix of trading strategies tends to be more stable than a herd.
          </p>
          <p>
            The El Farol crowd is not perfectly efficient. Game theory has a benchmark: if everyone went at random with just
            the right probability, about 60%, attendance would typically stray only about five people either way. Rules of
            thumb do worse than that, but they need no shared knowledge at all, whereas the random strategy requires everyone to
            know the right probability, which is exactly what the puzzle denies them.
          </p>
          <p>
            See also: <Link href="/game-theory/nash-equilibrium" className="text-module hover:underline">Nash Equilibrium</Link> in
            the Game Theory module, and <Link href="/economics/bubbles-and-panics" className="text-module hover:underline">Bubbles
            and Panics</Link>, where guessing what others will guess drives markets.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Minority Game"
          theme="cyan"
          description={
            <p>
              El Farol stripped to its core: 101 players pick side A or B each round, and the minority side wins. Watch the
              volatility curve fill in, then play the live game at memory 2, at 6 and at 12. Compare the cyan line to the green
              band where coin flippers would stay.
            </p>
          }
        />
        <MinorityGame />
        <DeepDive title="Herding, Coordination and a Phase Transition" accentColor="cyan">
          <p>
            In 1997 the physicists Damien Challet and Yi-Cheng Zhang turned El Farol into the <em>minority game</em>. Each player
            holds a couple of strategies, each a table that maps the winning sides of the last <em>m</em> rounds to a choice,
            and plays whichever strategy would have won most often so far. The minority always wins, so no strategy can be
            right for everyone.
          </p>
          <p>
            How well the crowd does depends on one number, α = 2<sup>m</sup> ÷ N: the number of possible histories per player. Robert
            Savit and colleagues showed in 1999 that when α is small, with short memories, many players hold strategies that
            give identical advice, they herd, and the swings are far wilder than coin flipping. As α grows toward a critical value
            near 0.34, the swings shrink, and around that point they fall well below the coin-flip level: the players are
            coordinating without any communication. For large α, strategies are effectively random and the game drifts back to coin flipping. Physicists recognised the
            transition at the critical point as a genuine phase transition and analysed it with the methods of spin glasses.
          </p>
          <p>
            The minority game has become a toy model of financial markets, where it pays to buy when most are selling, and it
            captures choices from picking a route through traffic to choosing a checkout queue. It is a model of competition for
            a limited resource, not a prediction of any real market, but it shows how much the outcome depends on how diverse
            and how informed the players are.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>When the best choice depends on what everyone else expects, no shared forecast can be right, so deduction fails.</li>
          <li>People reasoning inductively, trusting whichever rule of thumb has worked lately, keep average attendance near capacity.</li>
          <li>Successful forecasts attract followers and then fail because of them, so the mix of beliefs keeps changing.</li>
          <li>Diversity of rules stabilises the crowd; when everyone thinks alike, attendance swings between empty and packed.</li>
          <li>In the minority game, the crowd can beat coin flipping or herd far worse, depending on how memory compares with the number of players.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
