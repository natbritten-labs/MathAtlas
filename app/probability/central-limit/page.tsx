'use client';

import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DiceSumDemo } from '@/components/Probability/CentralLimit/DiceSumDemo';
import { SampleMeanDemo } from '@/components/Probability/CentralLimit/SampleMeanDemo';
import { CLTConvergenceDemo } from '@/components/Probability/CentralLimit/CLTConvergenceDemo';

export default function CentralLimitPage() {
  return (
    <ProbabilityPageLayout slug="central-limit">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Central Limit Theorem
        </h2>
        <p className="text-foreground/80">
          Average enough random things together and a bell curve appears, whatever you started with.
          Watch it happen with dice, lopsided distributions, and a side-by-side race.
        </p>
      </section>

      {/* Demo 1: Dice Sum */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Dice Sums: From Uniform to Bell Curve
        </h2>
        <p className="text-foreground/80 mb-4">
          Raise the number of dice from 1 to 10 and roll thousands of times. By 3 or 4 dice, the
          flat histogram is already a bell.
        </p>
        <DiceSumDemo />
        <DeepDive title="Dice Sums: From Uniform to Bell Curve" accentColor="amber">
          <p>
            The Central Limit Theorem (CLT) is one of the most remarkable results in all
            of mathematics. It says that if you take <strong>any</strong> distribution --
            no matter how skewed, lumpy, or strange -- and repeatedly draw samples of size
            n, then the distribution of sample means will approach a <strong>normal (bell)
            curve</strong> as n grows. You do not need to know the shape of the original
            distribution; the averaging process itself creates normality.
          </p>
          <p>
            This explains why the normal distribution appears so often in nature: heights,
            measurement errors, and test scores are all shaped by the sum of many small,
            independent random effects. Below, three interactive demos let you watch the
            CLT in action and build deep intuition for why it works.
          </p>
          <p>
            Rolling a single die gives a perfectly <strong>uniform</strong> distribution --
            each outcome from 1 to 6 is equally likely. But when you sum multiple dice,
            something magical happens: the histogram of sums begins to look like a bell
            curve. Try increasing the number of dice from 1 to 10 and rolling thousands of
            times to watch the transformation.
          </p>
          <p>
            <strong>Key insight:</strong> Even with just 3 or 4 dice, the histogram is
            already recognizably bell-shaped. The CLT is not just a theoretical limit --
            convergence happens surprisingly fast for symmetric distributions like the
            uniform.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Sample Means */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Sample Means from Any Distribution
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick an exponential, uniform, or bimodal source and increase the sample size n. The left
          panel is the source; on the right, the sample means close in on the normal curve and
          narrow as n grows.
        </p>
        <SampleMeanDemo />
        <DeepDive title="Sample Means from Any Distribution" accentColor="amber">
          <p>
            The CLT works for <strong>any</strong> source distribution with finite variance.
            Choose from exponential, uniform, or bimodal distributions and watch how the
            distribution of sample means evolves as you increase the sample size n. The left
            panel shows the raw source distribution; the right panel shows the distribution
            of sample means with a theoretical normal overlay.
          </p>
          <p>
            <strong>Key insight:</strong> The standard deviation of the sample mean shrinks
            as 1/&radic;n. This means doubling your sample size does not halve the spread --
            you need to quadruple it. The theoretical mean of the sample means equals the
            population mean, while the standard error equals &sigma;/&radic;n.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Convergence Rate */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Convergence Speed: Which Distributions Are Fastest?
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the single slider to raise n for all four distributions at once. The symmetric ones
          turn normal first; the skewed ones need around n = 30.
        </p>
        <CLTConvergenceDemo />
        <DeepDive title="Convergence Speed: Which Distributions Are Fastest?" accentColor="amber">
          <p>
            Not all distributions converge to normal at the same speed. Symmetric distributions
            like the uniform converge very quickly (n = 3 or 4 is often enough). Skewed
            distributions like the exponential need larger n. This 2&times;2 grid lets you
            drag a single slider and compare all four simultaneously.
          </p>
          <p>
            <strong>Key insight:</strong> The Berry-Esseen theorem quantifies this: the
            approximation error is at most C&rho;/(&sigma;&sup3;&radic;n), where &rho; is the
            third absolute moment E|X&minus;&mu;|&sup3; &mdash; a measure of how heavy-tailed
            and asymmetric the source distribution is. Light-tailed, near-symmetric
            distributions have small &rho;/&sigma;&sup3; and converge faster. By
            n &asymp; 30, even highly skewed distributions are approximately normal.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Universality</strong> -- sums and averages of any finite-variance distribution
            become normal.
          </li>
          <li>
            <strong>Standard error</strong> -- the spread of the mean is &sigma;/&radic;n, so
            precision grows with &radic;n.
          </li>
          <li>
            <strong>Convergence speed</strong> -- symmetric sources converge in a few samples;
            skewed ones may need n &ge; 30.
          </li>
          <li>
            <strong>Normality everywhere</strong> -- heights, errors, scores, and returns are sums
            of many small effects.
          </li>
        </ul>
      </section>
    </ProbabilityPageLayout>
  );
}
