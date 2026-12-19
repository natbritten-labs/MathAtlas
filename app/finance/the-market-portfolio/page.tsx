import type { Metadata } from 'next';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose } from '@/components/Finance/shared/DemoSection';
import { BetaDemo } from '@/components/Finance/Market/BetaDemo';
import { CapitalLineDemo } from '@/components/Finance/Market/CapitalLineDemo';
import { BetaEvidenceDemo } from '@/components/Finance/Market/BetaEvidenceDemo';
import { IndexFundsDemo } from '@/components/Finance/Market/IndexFundsDemo';

export const metadata: Metadata = {
  title: 'The Market Portfolio | Finance | MathAtlas',
  description: 'Beta measured on real funds, the line through the safe asset, what the CAPM predicts and what eighty-six years of US stocks show, and the arithmetic of index funds.',
};

export default function MarketPage() {
  return (
    <FinancePageLayout slug="the-market-portfolio">
      <PageHeader title="The Market Portfolio" theme="purple">
        <p>
          If spreading your money removes every risk that belongs to a single company, the only risk left to be paid for is the one you can’t escape: moving with the market. In the 1960s that idea became a precise theory of what every asset
          should return. Its logic is elegant, its main prediction fails, and one of its consequences changed how the world invests.
        </p>
      </PageHeader>

      <DemoSection
        title="Beta: Moving with the Market"
        intro="Each dot is one month. Across is how far the market moved, up is how far your holding did. The slope of the pale line is beta. Switch funds, then move some of your money into cash."
        demo={<BetaDemo />}
        minHeight={760}
      >
        <Formula>
          β = Cov(r, r<sub>market</sub>) / Var(r<sub>market</sub>)
        </Formula>
        <Prose>
          Beta is the slope of a <ModuleLink href="/statistics/regression">regression</ModuleLink>. A share can swing wildly and still have a low beta, if its swings have nothing to do with everyone else’s. Those private swings average out in a
          large portfolio. Beta measures the part that doesn’t.
        </Prose>
      </DemoSection>

      <DemoSection
        title="One Portfolio for Everyone"
        intro="Add something safe, such as short-term government bills. Mixing it with any portfolio gives a straight line, and the steepest line just touches the frontier. Drag along it."
        demo={<CapitalLineDemo />}
        minHeight={780}
      >
        <TheoremProof
          kind="Theorem"
          name="the CAPM"
          accent="purple"
          statement={
            <>
              Suppose everyone cares only about the mean and variance of their return, agrees on the risks and returns, and can borrow and lend at the safe rate r<sub>f</sub>. Then the tangency portfolio is the whole market, and every asset’s expected return is r<sub>f</sub> + β (expected market
              return − r<sub>f</sub>).
            </>
          }
        >
          <p>
            Everyone wants the steepest line, so everyone holds the same risky portfolio. All assets are owned by someone, so that portfolio must be the market itself.
          </p>
          <p>
            Now take the market portfolio and borrow a little, ε, at the safe rate to buy more of asset i. Expected return rises by ε (E<sub>i</sub> − r<sub>f</sub>), and variance rises by about 2ε Cov(i, market). The market portfolio already has
            the best ratio of reward to risk, so this ratio of extra return to extra variance must be the same for every asset. If it weren’t, buying more of one and less of another would improve on the best. So E<sub>i</sub> − r<sub>f</sub> is
            proportional to the covariance, hence to β. For the market itself β = 1, which fixes the constant.
          </p>
        </TheoremProof>
        <Prose>
          This is the capital asset pricing model, published by William Sharpe in 1964, John Lintner in 1965 and Jan Mossin in 1966. Jack Treynor had reached it independently a few years earlier in papers he didn’t publish. Sharpe shared the 1990 prize in economic sciences with Harry Markowitz and Merton Miller.
        </Prose>
      </DemoSection>

      <DemoSection
        title="What the Evidence Says"
        intro="Sort US stocks into ten groups by beta and measure what each group earned from 1926 to 2012. The dashed line is the prediction. Drag across to compare any group with it."
        demo={<BetaEvidenceDemo />}
        minHeight={760}
      >
        <Prose>
          Shares with higher betas did earn a little more, but far less than the theory says. This has been known since the early 1970s. Fischer Black showed in 1972 that if investors can’t borrow freely, those who want more risk buy high-beta
          shares instead and bid up their prices, which flattens the line. In 1992 Eugene Fama and Kenneth French found that beta had little power to explain average returns, while a company’s size and the ratio of its book value to its price did
          better.
        </Prose>
        <DeepDive title="Can the CAPM be tested at all?" accentColor="purple">
          <p>
            Richard Roll raised an awkward point in 1977. The theory is about the portfolio of everything: every share, bond, building and even everyone’s future wages. Nobody can observe that. If a test using a stock index fails, perhaps the theory
            is wrong, or perhaps the index was a poor stand-in for the market.
          </p>
          <p>
            Beta remains useful without the theory. It is still the right measure of how much an asset adds to the risk of a diversified portfolio. What the evidence rejects is the claim that beta alone sets the reward.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="The Arithmetic of Index Funds"
        intro="Split all the money in a market between index funds, which hold everything, and active managers, who try to choose. Change the split, then change the costs."
        demo={<IndexFundsDemo />}
        minHeight={740}
      >
        <Prose>
          William Sharpe called this “the arithmetic of active management” in 1991. Index funds earn the market’s return, the market’s return is the average of everyone’s, so active money must earn the same average before costs and less after. No
          theory of prices is needed. Some managers win, but only at the expense of other active investors.
        </Prose>
        <DeepDive title="The record, and the fine print" accentColor="purple">
          <p>
            Vanguard opened the first index fund for the public in August 1976 and raised about $11 million, against a hoped-for $50 to $150 million. By the end of 2025 index funds held more than half of the money in US funds, according to
            Morningstar. Morningstar also counted the active funds in large US companies that survived and beat their average index rival over the ten years to June 2026. Among growth funds it was 5%, among value funds about a quarter.
          </p>
          <p>
            The arithmetic has fine print. Lasse Heje Pedersen pointed out in 2018 that the market changes as companies issue and buy back shares, so even index funds must trade, and active investors can gain at their expense. And if nobody were
            active, nothing would keep prices informative. <LessonLink to="efficient-markets">Efficient Markets</LessonLink> takes up that question.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Beta measures how much an asset moves with the market, which is the part of its risk that spreading can’t remove.</li>
          <li>With a safe asset available, the best choices lie on a straight line: one risky portfolio, more or less of it.</li>
          <li>The CAPM says expected return rises in proportion to beta. In the data the line is much too flat.</li>
          <li>Before costs the average active dollar earns the market’s return. After costs it earns less than an index fund.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink to="diversification">Diversification</LessonLink> for the frontier itself and why its inputs are so uncertain.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
