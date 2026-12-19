import type { Metadata } from 'next';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose } from '@/components/Finance/shared/DemoSection';
import { DividendModelDemo } from '@/components/Finance/Stocks/DividendModelDemo';
import { GrowthStoryDemo } from '@/components/Finance/Stocks/GrowthStoryDemo';
import { PayoutDemo } from '@/components/Finance/Stocks/PayoutDemo';

export const metadata: Metadata = {
  title: 'Stocks | Finance | MathAtlas',
  description: 'What a share is, the growing-dividend formula and how sensitive it is, why fast growers swing so much, and what dividends and buybacks really change.',
};

export default function StocksPage() {
  return (
    <FinancePageLayout slug="stocks">
      <PageHeader title="Stocks" theme="purple">
        <p>
          A share is a slice of a company. Unlike a bond it promises nothing. Its owner gets whatever is left after workers, suppliers, lenders and the tax office have been paid, and that residue might be large, or nothing, for as long as the
          company lasts. What is a claim like that worth?
        </p>
      </PageHeader>

      <DemoSection
        title="Adding Up Every Dividend"
        intro="Choose next year’s dividend, how fast dividends will grow, and the return you want for the risk. Drag along the purple curve towards the rose line and watch the value take off."
        demo={<DividendModelDemo />}
        minHeight={900}
      >
        <TheoremProof
          kind="Formula"
          name="growing dividends"
          accent="purple"
          statement={<>If next year’s dividend is D and dividends grow at g for ever, then at a required return r above g the share is worth D / (r − g).</>}
        >
          <p>
            The dividend paid in year t is D (1 + g)<sup>t−1</sup>, worth D (1 + g)<sup>t−1</sup> / (1 + r)<sup>t</sup> today. Each term is the one before times (1 + g) / (1 + r), so this is a geometric series with a ratio below 1. Its sum is the
            first term, D / (1 + r), divided by 1 − (1 + g) / (1 + r), which simplifies to D / (r − g).
          </p>
        </TheoremProof>
        <Prose>
          The formula is simple and touchy. The value depends on the gap between two numbers nobody knows, and when the gap is small, a slight change in either one moves the answer a lot. Turned around it is more useful: r = D / P + g says the
          return you can expect at a price P is the dividend yield plus growth.
        </Prose>
        <DeepDive title="But I will sell the share, not hold it for ever" accentColor="purple">
          <p>
            Suppose you plan to sell in five years. Your payments are five dividends and a sale price. The sale price is what the next owner thinks the share is worth, and that is the value of the dividends after year five. Follow the chain of
            owners and the sale prices cancel, leaving only dividends.
          </p>
          <p>
            John Burr Williams set this out in <em>The Theory of Investment Value</em> (1938). The growing version carries the name of Myron Gordon, who wrote about it with Eli Shapiro in 1956. The chain can fail in one way: if people buy only because
            they expect to sell for more, a price can float above its dividends for a while. That is the subject of <ModuleLink href="/bubbles-and-panics">Bubbles and Panics</ModuleLink>.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="How Long Will the Boom Last?"
        intro="A company grows fast for some years and then settles down. Each column is its value if the boom lasts that long: green is the dividends paid during it, purple is everything after. Drag across to change the length."
        demo={<GrowthStoryDemo />}
        minHeight={760}
      >
        <Prose>
          Many fast-growing companies pay no dividend at all, because they can invest the cash at a better return than their owners could. The logic survives. What they earn now has value only because it can be paid out one day, so even more of
          the price rests on the purple part.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Dividends and Buybacks"
        intro="You own ten of a company’s hundred shares, and it has spare cash. It can pay a dividend, or buy some of its own shares. Compare what you have afterwards, then make the company overpay."
        demo={<PayoutDemo />}
        minHeight={740}
      >
        <Prose>
          Paying out cash does not create value. It moves value you already owned from one pocket to the other. Merton Miller and Franco Modigliani made the argument in 1961, for a world with no taxes and everyone equally informed. It is a useful
          baseline, because it says where to look when a payout does change a price: taxes, a buyback at the wrong price, or what the decision tells people about the company.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>A share is worth the present value of the cash its owners will receive, however many owners it passes through.</li>
          <li>With steady growth the sum is D / (r − g), which explodes as growth approaches the required return.</li>
          <li>Most of a growing company’s value lies decades ahead, so news about the far future moves its price today.</li>
          <li>A dividend, or a buyback at a fair price, leaves shareholders exactly as rich as before.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink to="efficient-markets">Efficient Markets</LessonLink>, which asks whether prices move more than dividends can explain.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
