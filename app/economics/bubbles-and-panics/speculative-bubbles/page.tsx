import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BoomAndBust } from '@/components/Economics/BubblesAndPanics/Bubbles/BoomAndBust';
import { FatTails } from '@/components/Economics/BubblesAndPanics/Bubbles/FatTails';
import { LabMarket } from '@/components/Economics/BubblesAndPanics/Bubbles/LabMarket';

export const metadata: Metadata = {
  title: 'Speculative Bubbles | Bubbles and Panics | Economics Atlas',
  description:
    'A live market of fundamentalists and chartists that produces bubbles, crashes and fat-tailed returns with no news at all, and the laboratory experiments where bubbles form around an asset whose value everyone knows.',
};

export default function SpeculativeBubblesPage() {
  return (
    <EconomicsPageLayout moduleId="bubbles-and-panics" slug="speculative-bubbles">
      <PageHeader title="Speculative Bubbles" theme="rose">
        <p>
          A bubble is a price that has risen far above what the thing is worth, held up mainly by the expectation that it will
          keep rising. Bubbles are hard to identify while they are happening, because nobody knows the true value for certain.
          So economists build markets where the value is known, in computers and in laboratories, and watch what traders do.
          The surprise is how little it takes: traders who follow simple, reasonable rules can produce booms and crashes on
          their own.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Boom and Bust"
          theme="rose"
          description={
            <p>
              The share’s value is fixed at 100. Press Play and watch the price, and the band beneath showing who is trading.
              When chartists take over, look for the price to take off; when it has strayed far enough, look for the turn.
              Then slide the trend chasing down to 0, and up to the top.
            </p>
          }
        />
        <BoomAndBust />
        <DeepDive title="Fundamentalists, Chartists and Switching" accentColor="rose">
          <p>
            In the 1990s several economists began building markets out of a few types of trader. In William Brock and Cars
            Hommes’s 1998 model, traders choose between forecasting rules according to how much money each rule has recently
            made. Fundamentalists expect prices to return to value. Chartists, or trend followers, expect recent moves to
            continue. Thomas Lux and Michele Marchesi’s 1999 model added contagious switching between optimists and
            pessimists, and Reiner Franke and Frank Westerhoff later estimated several such models on real stock market data.
          </p>
          <p>
            The mechanism is a feedback loop. A run of gains makes trend following profitable, so more traders adopt it. Their
            buying pushes the price up, which makes trend following more profitable still. Eventually the price is so far
            from value that betting on a return becomes compelling, traders switch, the trend breaks, and the chartists sell on
            the way down too. No news arrives at any point. The fundamental value in this demo never changes.
          </p>
          <p>
            These models do not say every boom is a bubble, or that markets are irrational. Each trader follows a rule that
            works some of the time. The point is that the market as a whole can generate large swings from its own internal
            dynamics.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Fat Tails"
          theme="rose"
          description={
            <p>
              Press Play to run the market for decades in fast-forward. Each day’s price change lands in the histogram, on a log
              scale so that rare days show. Compare the bars with the white bell curve, and watch the strip for storms that
              come in clusters. Then switch to fundamentalists only.
            </p>
          }
        />
        <FatTails />
        <DeepDive title="Wild Randomness" accentColor="rose">
          <p>
            If daily returns followed a bell curve, a move of five standard deviations would happen about once in seven
            thousand years of trading. Real markets have them every few years. On 19 October 1987 the Dow Jones Industrial
            Average fell 22.6% in a single day, a move of more than twenty standard deviations by the measure of ordinary days.
            Benoit Mandelbrot pointed out in 1963, studying cotton prices, that price changes have far fatter tails than the
            normal distribution allows, and Eugene Fama confirmed it for stocks soon after.
          </p>
          <p>
            Two features appear in almost every market: fat tails, measured by a kurtosis well above the bell curve’s 3, and
            volatility clustering, where large moves follow large moves and calm follows calm. The direction of tomorrow’s move
            is hard to predict, but its size is not. Models of interacting traders reproduce both. When chartists dominate the
            market is noisier, and because the mix of traders changes slowly, stormy periods last. The tails come from mixing
            calm periods with stormy ones.
          </p>
          <p>
            See also: <Link href="/probability/central-limit" className="text-module hover:underline">The Central Limit
            Theorem</Link>, which explains why bell curves are so common and which conditions fail when they don’t appear.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Bubble in the Laboratory"
          theme="rose"
          description={
            <p>
              Everyone in this market knows exactly what the share is worth: the gold staircase. Watch the price period by
              period in a first market. Then switch to traders who have played before, and compare all three.
            </p>
          }
        />
        <LabMarket />
        <DeepDive title="Smith, Suchanek and Williams, and the Trouble With Tulips" accentColor="rose">
          <p>
            In 1988 Vernon Smith, Gerry Suchanek and Arlington Williams published experiments with a remarkably simple asset. It
            lasted 15 periods, after each of which it paid a dividend of 0, 8, 28 or 60 cents with equal chance, an average of 24
            cents, and then it was worthless. Its expected value was easy to calculate and fell steadily, and subjects were told
            so. Yet in market after market, prices started below value, rose far above it, and crashed toward the end. Bubbles
            shrank when the same subjects played again, and with twice-experienced subjects prices often tracked value. The
            design has been repeated hundreds of times since; Smith shared the 2002 Nobel Memorial Prize for founding
            experimental economics.
          </p>
          <p>
            Why would anyone pay more than a share is worth? Partly confusion about the declining value, which later studies
            found matters a great deal. Partly speculation: buying in the hope of selling to someone else for more, which is
            rational if you think others will pay more, even if you think they are wrong. The beauty contest returns.
          </p>
          <p>
            The most famous historical bubble, the Dutch tulip mania of 1636–37, deserves some scepticism. Its popular image of
            a nation ruined by bulbs comes largely from Charles Mackay’s 1841 book, which drew on moralising pamphlets of the
            time. The historian Anne Goldgar found that trading was concentrated among a fairly small group of merchants and
            artisans, that many contracts were never settled, and that she could find no evidence of widespread bankruptcy.
            The economist Peter Garber argued that some high prices made sense for rare bulbs that could later be propagated.
            Prices for some bulbs really did soar and collapse within weeks; how much it mattered is another question.
          </p>
          <p>
            See also: <Link href="/economics/cycles-and-chaos" className="text-module hover:underline">Cycles and Chaos</Link>,
            for how simple feedback rules produce irregular booms and busts.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Markets of fundamentalists and trend followers who switch toward whatever has recently paid can produce bubbles and crashes with no news at all.</li>
          <li>Trend following feeds on itself: gains attract followers, whose buying brings more gains, until the gap from value grows large enough to turn the mood.</li>
          <li>Real returns have fat tails and volatility clustering; interacting traders reproduce both, while a market of fundamentalists alone does not.</li>
          <li>Laboratory markets bubble even when everyone knows the asset’s value, and the bubbles shrink as traders gain experience.</li>
          <li>Famous historical manias are often less dramatic than their legends, which is a reason to judge bubbles by evidence, not anecdote.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
