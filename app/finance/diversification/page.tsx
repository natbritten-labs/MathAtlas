import type { Metadata } from 'next';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose } from '@/components/Finance/shared/DemoSection';
import { TwoAssetDemo } from '@/components/Finance/Diversification/TwoAssetDemo';
import { ManyStocksDemo } from '@/components/Finance/Diversification/ManyStocksDemo';
import { FrontierDemo } from '@/components/Finance/Diversification/FrontierDemo';
import { CorrelationDemo } from '@/components/Finance/Diversification/CorrelationDemo';

export const metadata: Metadata = {
  title: 'Diversification | Finance | MathAtlas',
  description: 'How correlation lets a mix be safer than its parts, the risk no number of shares removes, the efficient frontier of real funds, and correlations that change.',
};

export default function DiversificationPage() {
  return (
    <FinancePageLayout slug="diversification">
      <PageHeader title="Diversification" theme="purple">
        <p>
          “Don’t put all your eggs in one basket” is old advice. What Harry Markowitz added in 1952 was arithmetic. The return of a portfolio is the average of its parts, but the risk usually isn’t. It is lower, by an amount you can calculate,
          and what decides it is how the parts move together.
        </p>
      </PageHeader>

      <DemoSection
        title="Mixing Two Assets"
        intro="The purple curve is every possible mix of A and B. Slide the correlation from 1 down to −1 and watch the curve bow towards zero risk while the returns stay where they were."
        demo={<TwoAssetDemo />}
        minHeight={780}
      >
        <Formula>
          σ² = w²σ<sub>A</sub>² + (1 − w)²σ<sub>B</sub>² + 2 w (1 − w) ρ σ<sub>A</sub> σ<sub>B</sub>
        </Formula>
        <Prose>
          This is the rule for the variance of a sum, which <ModuleLink href="/probability">Probability</ModuleLink> derives, with w the share in A and ρ the correlation. At ρ = 1 the right side is a perfect square and the risk is exactly the
          average of the two. Below 1 it is always less.
        </Prose>
      </DemoSection>

      <DemoSection
        title="The Risk That Stays"
        intro="Hold n similar shares in equal amounts. The green part of the variance is each company’s own luck, and it fades as you add more. The rose part is shared."
        demo={<ManyStocksDemo />}
        minHeight={700}
      >
        <TheoremProof
          kind="Theorem"
          name="the floor"
          accent="purple"
          statement={<>For n shares of equal risk σ held in equal amounts, every pair with correlation ρ ≥ 0, the variance is ρσ² + (1 − ρ)σ²/n. However large n is, the risk stays above σ√ρ.</>}
        >
          <p>
            Each share has weight 1/n. There are n variance terms, each σ²/n², adding up to σ²/n. There are n(n − 1) covariance terms, each ρσ²/n², adding up to ρσ²(1 − 1/n). The total rearranges to the formula, and the second part vanishes as n
            grows.
          </p>
        </TheoremProof>
        <Prose>
          The risk you can spread away is called specific or idiosyncratic. The risk you can’t is called market or systematic. Because anyone can get rid of the first kind, nobody need be paid for bearing it, an idea{' '}
          <LessonLink to="the-market-portfolio">The Market Portfolio</LessonLink> takes further.
        </Prose>
      </DemoSection>

      <DemoSection
        title="The Efficient Frontier"
        intro="Four real index funds. The pale curve is the best you could have done: the highest return for each level of risk. Move your mix towards it, then change what you expect one fund to earn."
        demo={<FrontierDemo />}
        minHeight={980}
      >
        <Prose>
          Finding the curve is a problem of <ModuleLink href="/optimization">Optimization</ModuleLink>: minimise the variance, a quadratic, subject to weights that add to one and hit a target return. Every mix below the curve is wasteful, because
          another has the same return and less risk.
        </Prose>
        <DeepDive title="Why the frontier is hard to use" accentColor="purple">
          <p>
            The mathematics is exact, but its inputs are guesses. Average returns are very hard to estimate. With a volatility of 17% a year, twenty years of data pin down the average only to within about four points either way, one standard error,
            and the demo shows how far a change of one point moves the answer.
          </p>
          <p>
            An optimiser seeks out whatever looks best, and what looks best is often an asset whose past happened to be lucky. In practice people limit the weights, shrink the estimates towards a common value, or use simple rules. Markowitz’s paper
            has lasted because of the question it posed: judge an investment by what it adds to the whole, not on its own.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="Correlations Change"
        intro="Each point on the line is the correlation over the months just before it. Drag along it, and the scatter on the right shows the months behind that number."
        demo={<CorrelationDemo />}
        minHeight={760}
      >
        <Prose>
          In 2008 the bond fund gained 5% while US stocks lost 37%, and diversification did its job. In 2022 both fell, stocks by 18% and bonds by 13%, as inflation pushed interest rates up. A correlation measured in one period is a description of
          that period. It can change just when you are relying on it.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A portfolio’s return is the average of its parts. Its risk is lower than the average whenever correlations are below 1.</li>
          <li>Spreading money among shares removes each company’s own risk quickly, and never removes the risk they share.</li>
          <li>The efficient frontier is the best return for each level of risk, given estimates that are themselves uncertain.</li>
          <li>Correlations aren’t constants. The protection you measured in calm years may not be there in a crisis.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink to="risk-and-return">Risk and Return</LessonLink> for what volatility costs, and <ModuleLink href="/statistics">Statistics</ModuleLink> for correlation and how well a sample pins it down.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
