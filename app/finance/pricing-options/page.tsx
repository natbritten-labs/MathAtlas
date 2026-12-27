import type { Metadata } from 'next';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose } from '@/components/Finance/shared/DemoSection';
import { OneStepDemo } from '@/components/Finance/Pricing/OneStepDemo';
import { TreeDemo } from '@/components/Finance/Pricing/TreeDemo';
import { BlackScholesDemo } from '@/components/Finance/Pricing/BlackScholesDemo';
import { HedgeDemo } from '@/components/Finance/Pricing/HedgeDemo';

export const metadata: Metadata = {
  title: 'Pricing Options | Finance | MathAtlas',
  description: 'Why an option has a definite price when nobody knows where the share is going: replication, the binomial tree, Black–Scholes, and a hedge simulated day by day.',
};

export default function PricingPage() {
  return (
    <FinancePageLayout slug="pricing-options">
      <PageHeader title="Pricing Options" theme="purple">
        <p>
          Two people disagree completely about a share. One is sure it will rise, the other sure it will fall. They must still agree on the price of a call on it, or one of them can be made to hand over money for nothing. The reason is that you can
          make a copy of the call out of things whose prices are already known.
        </p>
      </PageHeader>

      <DemoSection
        title="Copying an Option"
        intro="Start with a share that can only do two things. Find how many shares to hold and how much to borrow so that you end up with what the call pays, whichever happens. Then change your opinion about the chances."
        demo={<OneStepDemo />}
        minHeight={860}
      >
        <TheoremProof
          kind="Theorem"
          name="one step of replication"
          accent="purple"
          statement={
            <>
              If a share at S can only move to uS or dS, and $1 of cash becomes R, with d &lt; R &lt; u, then any payoff (V<sub>u</sub>, V<sub>d</sub>) has exactly one price: [q V<sub>u</sub> + (1 − q) V<sub>d</sub>] / R, where q = (R − d) / (u
              − d).
            </>
          }
        >
          <p>
            Hold Δ shares and B in cash. We need Δ uS + BR = V<sub>u</sub> and Δ dS + BR = V<sub>d</sub>. Subtract: Δ = (V<sub>u</sub> − V<sub>d</sub>) / (uS − dS). Then B follows from either equation. This holding pays the same as the option in both
            cases, so it must cost the same, ΔS + B. Substitute and collect terms to get the formula.
          </p>
        </TheoremProof>
        <Prose>
          The number q looks like a probability and behaves like one, but nobody believes in it. It is the chance of a rise that would make the share itself earn the interest rate. The real chance never entered the argument. It matters, of course, but
          it has already done its work, in the price of the share.
        </Prose>
      </DemoSection>

      <DemoSection
        title="The Binomial Tree"
        intro="Chain many small steps together. Work back from the last day, applying the one-step argument at every node. Add steps and watch the price on the right settle."
        demo={<TreeDemo />}
        minHeight={820}
      >
        <Prose>
          The copy has to be adjusted at each node, but it never needs money added or taken out. John Cox, Stephen Ross and Mark Rubinstein published this method in 1979, as a simpler route to a result that already existed. As the steps shrink, the sums
          of small random moves approach a bell curve, for the reason given in <ModuleLink href="/probability/central-limit">the central limit theorem</ModuleLink>, and the tree’s price approaches a formula.
        </Prose>
      </DemoSection>

      <DemoSection
        title="The Black–Scholes Formula"
        intro="The bold orange curve is what the option is worth now, at any share price. The green line is its slope. Raise the volatility, let time pass, then type a price at the bottom and run the formula backwards."
        demo={<BlackScholesDemo />}
        minHeight={860}
      >
        <Formula>
          C = S N(d<sub>1</sub>) − K e<sup>−rT</sup> N(d<sub>2</sub>)
        </Formula>
        <Prose>
          Here d<sub>1</sub> = [ln(S/K) + (r + σ²/2)T] / (σ√T), d<sub>2</sub> = d<sub>1</sub> − σ√T, and N is the area under the bell curve. Read it as a recipe for the copy: hold N(d<sub>1</sub>) shares and owe K e<sup>−rT</sup> N(d<sub>2</sub>).
          Five numbers go in. Four can be looked up, and only the volatility has to be judged, so traders often quote an option by the volatility its price implies.
        </Prose>
        <DeepDive title="1973" accentColor="purple">
          <p>
            Fischer Black and Myron Scholes published the formula in the <em>Journal of Political Economy</em> in 1973, and Robert Merton published a more general treatment the same year. The Chicago Board Options Exchange had opened on 26 April 1973,
            trading calls on 16 stocks. A market and the theory of its prices arrived together.
          </p>
          <p>
            Merton and Scholes received the 1997 prize in economic sciences. Black had died in 1995, and the prize isn’t awarded after death, though the announcement named his part in the work.
          </p>
        </DeepDive>
        <DeepDive title="The equation behind it" accentColor="purple">
          <p>
            Let V(S, t) be the option’s value. Hold the option, sell ∂V/∂S shares against it, and over a short time the random parts cancel. What remains is free of risk, so it must earn the interest rate. Written out, that says ∂V/∂t + ½σ²S² ∂²V/∂S² +
            rS ∂V/∂S − rV = 0.
          </p>
          <p>
            A change of variables turns this into the heat equation, with time running back from the last day. The corner in the payoff is like a sharp edge in temperature, and the curve above it is that edge smoothed out.{' '}
            <ModuleLink href="/partial-differential-equations">Partial Differential Equations</ModuleLink> covers equations of this family.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="Does It Work? Hedge a Call Day by Day"
        intro="You have sold a call, and you hold shares against it. The green line is your hedge and the orange line is what you owe. Choose how often to adjust, then let the share be wilder than you assumed."
        demo={<HedgeDemo />}
        minHeight={1080}
      >
        <Prose>
          The proof of the formula assumes you can trade continuously and for free, that volatility is known and constant, and that prices never jump. None of that is true. Adjusting more often brings the error down, but costs eat the gain, and a wrong
          volatility can’t be fixed by adjusting at all. A sudden jump is worse, because there is no time to trade through it. <LessonLink to="fat-tails-and-leverage">Fat Tails and Leverage</LessonLink> shows how often real prices do that.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>If shares and a loan can copy an option exactly, the option must cost what the copy costs.</li>
          <li>The price doesn’t depend on anyone’s view of whether the share will rise.</li>
          <li>It does depend on volatility, which raises the value of calls and puts alike.</li>
          <li>The copy has to be adjusted constantly. Trading costs, jumps and unknown volatility are where the theory and the market part ways.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink to="options">Options</LessonLink> for payoffs and put–call parity, which is the same no-arbitrage argument without any model at all.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
