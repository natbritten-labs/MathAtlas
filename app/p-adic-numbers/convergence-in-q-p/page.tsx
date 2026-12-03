'use client';

import { PAdicNumbersPageLayout } from '@/components/PAdicNumbers/PAdicNumbersPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DivergentRealsConvergentPAdics } from '@/components/PAdicNumbers/ConvergenceInQp/DivergentRealsConvergentPAdics';
import { PartialSumsRace } from '@/components/PAdicNumbers/ConvergenceInQp/PartialSumsRace';
import { RadiusOfConvergence } from '@/components/PAdicNumbers/ConvergenceInQp/RadiusOfConvergence';

export default function ConvergenceInQpPage() {
  return (
    <PAdicNumbersPageLayout slug="convergence-in-q-p">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Convergence in Q<sub>p</sub>
        </h2>
        <p className="text-foreground/80">
          In Q<sub>p</sub>, a series converges exactly when its terms shrink to 0 p-adically.
          Series that explode in the reals settle down here, and the exponential does the
          reverse.
        </p>
      </section>

      {/* Demo 1: Divergent Reals, Convergent p-adics */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Divergent Reals, Convergent p-adics
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a prime and add terms of 1 + p + p&sup2; + ... one at a time. Watch the real sums
          run off to infinity while the p-adic sums settle toward 1/(1 &minus; p).
        </p>
        <DivergentRealsConvergentPAdics />
        <DeepDive title="Convergence in Q&#8346;" accentColor="amber">
          <p>
            One of the most striking features of the p-adic world is that <strong>convergence
            follows completely different rules</strong> than in the real numbers. A series converges
            p-adically if and only if its terms approach 0 in the p-adic absolute value -- meaning
            the terms must be divisible by higher and higher powers of p.
          </p>
          <p>
            This turns familiar intuitions upside down. The geometric series 1 + p + p&sup2; + p&sup3; + ...
            diverges spectacularly in R (each term is bigger than the last!), but converges beautifully
            in Q<sub>p</sub> because |p<sup>n</sup>|<sub>p</sub> = p<sup>&minus;n</sup> shrinks to 0.
            Conversely, the exponential function exp(x), which converges for every real number,
            has a severely limited radius of convergence in Q<sub>p</sub>.
          </p>
          <p>
            The ultrametric inequality gives us a bonus: in Q<sub>p</sub>, a series converges if and
            only if its terms tend to 0. There is no need for delicate tests like the ratio or root
            test -- the &quot;divergence test&quot; becomes both necessary <em>and</em> sufficient.
          </p>
        </DeepDive>
        <DeepDive title="Divergent Reals, Convergent p-adics" accentColor="amber">
          <p>
            Watch the geometric series 1 + p + p&sup2; + ... diverge to infinity on the real number
            line while its p-adic terms shrink toward zero. The p-adic sum converges to
            1/(1 &minus; p), which is a negative rational number -- a surprising result that
            perfectly illustrates how p-adic convergence defies real intuition.
          </p>
          <p>
            <strong>Key insight:</strong> In the p-adic metric, powers of p are <em>small</em>,
            not large. The term p<sup>n</sup> has p-adic absolute value p<sup>&minus;n</sup>,
            which goes to 0 as n grows. This is exactly the opposite of real analysis, where
            p<sup>n</sup> goes to infinity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Partial Sums Race */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Partial Sums Race
        </h2>
        <p className="text-foreground/80 mb-4">
          Start the race on the factorial series 0! + 1! + 2! + 3! + .... The real bars shoot
          upward while the p-adic bars collapse toward 0.
        </p>
        <PartialSumsRace />
        <DeepDive title="Partial Sums Race" accentColor="amber">
          <p>
            Race real and p-adic partial sums of the factorial series 0! + 1! + 2! + 3! + ....
            Factorials grow explosively in R, but they contain more and more factors of p,
            so |n!|<sub>p</sub> = p<sup>&minus;v<sub>p</sub>(n!)</sup> shrinks toward 0.
            The p-adic valuation v<sub>p</sub>(n!) counts how many times p divides n!,
            computed by Legendre&apos;s formula: v<sub>p</sub>(n!) = &Sigma; &lfloor;n/p<sup>k</sup>&rfloor;.
          </p>
          <p>
            <strong>Key insight:</strong> The factorial n! is divisible by increasingly high
            powers of any prime p. By Legendre&apos;s formula,
            v<sub>p</sub>(n!) = &lfloor;n/p&rfloor; + &lfloor;n/p&sup2;&rfloor; + ...,
            which grows roughly like n/(p&minus;1). So |n!|<sub>p</sub> shrinks
            exponentially, and the factorial series converges in every Q<sub>p</sub>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Radius of Convergence */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Radius of Convergence
        </h2>
        <p className="text-foreground/80 mb-4">
          Enter values of x and see where the p-adic exponential series converges. Compare the
          term-by-term absolute values in R and in Q<sub>p</sub> to see why the radius is so
          small.
        </p>
        <RadiusOfConvergence />
        <DeepDive title="Radius of Convergence" accentColor="amber">
          <p>
            The exponential series exp(x) = &Sigma; x<sup>n</sup>/n! converges for all real x
            (infinite radius of convergence), but in Q<sub>p</sub> it converges only when
            |x|<sub>p</sub> &lt; p<sup>&minus;1/(p&minus;1)</sup>. The culprit is the
            denominator n!: while 1/n! shrinks in R (helping convergence), in Q<sub>p</sub> we
            have |1/n!|<sub>p</sub> = p<sup>v<sub>p</sub>(n!)</sup>, which <em>grows</em>.
            This growth fights against |x<sup>n</sup>|<sub>p</sub>, and x must be small
            enough p-adically to win.
          </p>
          <p>
            <strong>Key insight:</strong> Dividing by n! <em>helps</em> convergence in R
            (making terms smaller) but <em>hurts</em> convergence in Q<sub>p</sub> (making
            p-adic absolute values larger). This is why exp(x) has infinite radius in R but
            only radius p<sup>&minus;1/(p&minus;1)</sup> in Q<sub>p</sub>. For p = 2,
            this is just 0.5 -- a dramatically smaller domain.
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
            <strong>Convergence criterion</strong> -- a series converges in Q<sub>p</sub> exactly
            when its terms tend to 0
          </li>
          <li>
            <strong>Reversed intuitions</strong> -- 1 + p + p&sup2; + ... diverges in R but
            converges in Q<sub>p</sub>
          </li>
          <li>
            <strong>Factorials converge p-adically</strong> -- |n!|<sub>p</sub> tends to 0
          </li>
          <li>
            <strong>Radius reversal</strong> -- exp(x) converges only for |x|<sub>p</sub> &lt;
            p<sup>&minus;1/(p&minus;1)</sup>
          </li>
        </ul>
      </section>
    </PAdicNumbersPageLayout>
  );
}
