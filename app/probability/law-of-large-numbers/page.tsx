'use client';

import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CoinFlipDemo } from '@/components/Probability/LawOfLargeNumbers/CoinFlipDemo';
import { SampleMeanConvergenceDemo } from '@/components/Probability/LawOfLargeNumbers/SampleMeanConvergenceDemo';
import { GamblersRuinDemo } from '@/components/Probability/LawOfLargeNumbers/GamblersRuinDemo';

export default function LawOfLargeNumbersPage() {
  return (
    <ProbabilityPageLayout slug="law-of-large-numbers">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Law of Large Numbers
        </h2>
        <p className="text-foreground/80">
          Flip a coin ten times and anything can happen. Flip it ten thousand times and the average
          barely budges. That is the law of large numbers, and it is why the casino wins.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Coin Flip Convergence
        </h2>
        <p className="text-foreground/80 mb-4">
          Hit &quot;Run&quot; and track the running proportion of heads. Early on it swings wildly;
          after thousands of flips it hugs 0.5.
        </p>
        <CoinFlipDemo />
        <DeepDive title="Coin Flip Convergence" accentColor="amber">
          <p>
            The Law of Large Numbers (LLN) is one of the most fundamental theorems in
            probability. It says that as you take more and more independent samples from a
            distribution, the sample average <strong>converges</strong> to the true expected
            value. This is why casinos always win in the long run, why polls become more
            accurate with larger samples, and why insurance companies can predict costs.
          </p>
          <p>
            The <strong>weak</strong> LLN says convergence happens in probability; the{' '}
            <strong>strong</strong> LLN says it happens almost surely (with probability 1).
            Both versions require finite mean, but say nothing about the rate of convergence
            -- that&apos;s where the Central Limit Theorem comes in.
          </p>
          <p>
            The simplest illustration: flip a fair coin and track the running proportion of
            heads. After 10 flips, you might see 70% heads or 30% heads -- that&apos;s normal
            randomness. But after 10,000 flips, the proportion is almost certainly within 1%
            of 0.5. Hit &quot;Run&quot; and watch it happen in real time.
          </p>
          <p>
            <strong>Key insight:</strong> The proportion converges, but the absolute
            deviation |heads - n/2| actually <em>grows</em> like &radic;n. The LLN says the
            ratio converges, not that fluctuations disappear -- they just become negligible
            relative to the total.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Sample Mean Convergence
        </h2>
        <p className="text-foreground/80 mb-4">
          Each colored path is a running sample mean. Watch every path settle on the dashed true
          mean, then switch to the exponential and see how much rougher the start is.
        </p>
        <SampleMeanConvergenceDemo />
        <DeepDive title="Sample Mean Convergence" accentColor="amber">
          <p>
            The LLN works for <em>any</em> distribution with finite mean, not just coin
            flips. Each colored path represents an independent sequence of running sample
            means from the same distribution. Watch all paths converge to the true mean
            (dashed line), no matter how they start.
          </p>
          <p>
            <strong>Key insight:</strong> Try the exponential distribution -- early sample
            means are volatile because the distribution is skewed and has high variance. But
            convergence is guaranteed nonetheless. The speed of convergence depends on the
            variance: lower variance means faster convergence.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gambler&apos;s Ruin
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the win probability p and run the gamblers. Compare p = 0.49 with p = 0.51: a 2% edge
          decides who goes broke.
        </p>
        <GamblersRuinDemo />
        <DeepDive title="Gambler's Ruin" accentColor="amber">
          <p>
            A gambler starts with $N and bets $1 each round, winning with probability p. They
            stop when they reach a target or go broke. When p = 0.5 (fair game), the gambler
            is eventually ruined with probability (target - start)/target. Even a tiny edge
            (p = 0.49) dramatically increases the ruin probability -- the law of large numbers
            ensures the house edge accumulates relentlessly.
          </p>
          <p>
            <strong>Key insight:</strong> Try p = 0.49 vs p = 0.51. With p = 0.49, almost
            every gambler goes broke. With p = 0.51, most win! This tiny 2% difference
            becomes decisive over thousands of bets -- the very essence of the LLN applied
            to gambling.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Averages converge</strong> -- sample means approach the true mean for any
            finite-mean distribution.
          </li>
          <li>
            <strong>Rate matters</strong> -- error shrinks like 1/&radic;n, so quadrupling the
            samples halves it.
          </li>
          <li>
            <strong>Relative, not absolute</strong> -- the proportion settles while the raw
            deviation keeps growing.
          </li>
          <li>
            <strong>Small edges compound</strong> -- over many bets, a 1% edge becomes overwhelming.
          </li>
        </ul>
      </section>
    </ProbabilityPageLayout>
  );
}
