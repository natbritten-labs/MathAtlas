import type { Metadata } from 'next';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose } from '@/components/Finance/shared/DemoSection';
import { KellyCurveDemo } from '@/components/Finance/Kelly/KellyCurveDemo';
import { BetRaceDemo } from '@/components/Finance/Kelly/BetRaceDemo';
import { GuessDemo } from '@/components/Finance/Kelly/GuessDemo';

export const metadata: Metadata = {
  title: 'How Much to Bet | Finance | MathAtlas',
  description: 'The Kelly criterion: the stake that grows money fastest, why betting more can ruin you on a favourable bet, and why many people bet less.',
};

export default function KellyPage() {
  return (
    <FinancePageLayout slug="how-much-to-bet">
      <PageHeader title="How Much to Bet" theme="purple">
        <p>
          A coin lands your way 60% of the time and pays even money. You may bet as often as you like. Clearly you should play, but what share of your money should go on each toss? Bet it all and the first loss finishes you. Bet almost nothing and you
          waste the advantage. John Kelly, at Bell Labs, worked out the answer in 1956.
        </p>
      </PageHeader>

      <DemoSection
        title="Up the Hill and over It"
        intro="The curve shows long-run growth for every possible stake. Drag the orange dot up to the green line, then carry on to the right and watch a winning bet turn into a losing one."
        demo={<KellyCurveDemo />}
        minHeight={820}
      >
        <TheoremProof
          kind="Theorem"
          name="the Kelly criterion"
          accent="purple"
          statement={
            <>
              A bet wins with probability p and then pays b for each dollar staked; otherwise the stake is lost, with probability q = 1 − p. If it has an edge, staking the fraction f* = (b p − q) / b of your money every time gives the highest long-run growth. That is the edge divided by the odds.
            </>
          }
        >
          <p>
            A win multiplies your money by 1 + b f and a loss by 1 − f. After many bets, a share close to p are wins, so by the law of large numbers the average growth of log wealth per bet settles at G(f) = p ln(1 + b f) + q ln(1 − f). Its slope is
            b p / (1 + b f) − q / (1 − f), which is zero when b p (1 − f) = q (1 + b f), that is, when f = (b p − q) / b. The slope only ever falls as f grows, so this is the single peak.
          </p>
        </TheoremProof>
        <Prose>
          With the 60% coin, b is 1 and the edge is 0.6 − 0.4, so the answer is 20%. Staking more than that makes the ride wilder and the growth slower. Somewhere near twice the Kelly stake growth reaches zero, and past it you lose money over time on a
          bet that favours you. It is the same effect as in <LessonLink to="risk-and-return">Risk and Return</LessonLink>: what compounds is the geometric mean, and swings drag it down.
        </Prose>
        <DeepDive title="Kelly’s telephone line" accentColor="purple">
          <p>
            Kelly’s paper was about information. He imagined a gambler getting tips about races over a noisy telephone line, and showed that the fastest possible growth of the gambler’s money equals the rate at which the line carries information, as
            Claude Shannon had defined it. Leo Breiman proved in 1961 that, in the long run, the strategy beats any essentially different one. The mathematician Edward Thorp used it at blackjack tables and later in running a fund.
          </p>
          <p>
            For investments that change continuously, the same argument gives a holding of (μ − r) / σ²: the return above cash divided by the variance. It can be more than 100%, which means borrowing.{' '}
            <ModuleLink href="/information-theory">Information Theory</ModuleLink> covers the measure that Kelly borrowed from Shannon.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="Four Bettors, the Same Luck"
        intro="All four see identical wins and losses and differ only in how much they stake. Play several histories, then raise your own stake and compare the median with the race you saw."
        demo={<BetRaceDemo />}
        minHeight={860}
      >
        <Prose>
          The bettor with the largest stake has the highest average result over all possible histories. Raise your own stake to 80% and that average becomes astronomical, yet nearly every history leaves you with almost nothing. A handful of absurdly
          lucky ones hold the whole average up. The Kelly bettor gives up that average and
          gets the highest typical result instead.
        </Prose>
      </DemoSection>

      <DemoSection
        title="When You Have to Guess the Edge"
        intro="Casino odds can be worked out. Market odds can’t. Here, 300 investors each estimate the edge from past returns and hold what the formula tells them to. Slide the share they hold and look for the best one."
        demo={<GuessDemo />}
        minHeight={1000}
      >
        <TheoremProof
          kind="Result"
          name="half the stake, three quarters of the growth"
          accent="purple"
          statement={
            <>
              In the continuous version, holding a share s of the Kelly amount gives growth, above cash, of s(2 − s) times the maximum. At s = ½ that is ¾ of the growth, with half the volatility. At s = 2 it is zero.
            </>
          }
        >
          <p>
            Growth above cash is g(f) = f m − f²σ²/2, where m is the return above cash. The peak is at f* = m/σ², with g(f*) = m²/(2σ²). Put f = s f*: then g = s m²/σ² − s² m²/(2σ²) = s(2 − s) g(f*).
          </p>
        </TheoremProof>
        <Prose>
          Overshooting the peak costs as much growth as falling short by the same amount, with far more risk on the way. The error also grows with the stake, so holding a smaller share limits the harm a bad guess can do. That is why many people who use
          the rule bet a fraction of it, often half.
        </Prose>
        <DeepDive title="Samuelson’s objection, in words of one syllable" accentColor="purple">
          <p>
            Paul Samuelson argued for years that the rule was being oversold. Growing fastest in the long run is a fact about arithmetic. It doesn’t follow that everyone should want it. For any finite number of bets, a Kelly bettor can still end with very
            little, and someone who minds that more than Kelly’s logarithm does should stake less, however long they play. In 1979 he published a short paper on it, “Why we should not make mean log of wealth big though years to act are long”, in which
            every word but the last has one syllable.
          </p>
          <p>
            His mathematics is right, and so is Kelly’s. One describes what the stake does, and the other asks what you want. The slider for how much you dislike risk, in the first demo, moves between them. Only someone who minds risk less than the
            logarithm does would stake more than Kelly, and the price is more risk and, in the long run, less growth.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>The stake that grows money fastest is the edge divided by the odds. With no edge, it is zero.</li>
          <li>Staking about twice that gives no growth at all, and more than that shrinks your money even though each bet favours you.</li>
          <li>The highest average result and the best typical result come from very different stakes.</li>
          <li>Half the Kelly amount keeps about three quarters of the growth, which matters when the edge is only a guess.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/probability">Probability</ModuleLink> for the law of large numbers, and <LessonLink to="fat-tails-and-leverage">Fat Tails and Leverage</LessonLink> for what happened to some professionals who staked too much.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
