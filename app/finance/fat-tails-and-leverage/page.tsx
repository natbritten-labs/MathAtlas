import type { Metadata } from 'next';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose } from '@/components/Finance/shared/DemoSection';
import { TailHistogramDemo } from '@/components/Finance/Tails/TailHistogramDemo';
import { LeverageDemo } from '@/components/Finance/Tails/LeverageDemo';
import { LtcmDemo } from '@/components/Finance/Tails/LtcmDemo';

export const metadata: Metadata = {
  title: 'Fat Tails and Leverage | Finance | MathAtlas',
  description: 'How many extreme days markets really have, what borrowed money does in a crash, and how Long-Term Capital Management lost its capital in 1998.',
};

export default function TailsPage() {
  return (
    <FinancePageLayout slug="fat-tails-and-leverage">
      <PageHeader title="Fat Tails and Leverage" theme="purple">
        <p>
          A bell curve says that a day four standard deviations from average should come about once in sixty years. The US stock fund used in this lesson had thirty-seven of them in twenty. Days like that can be lived through, unless you are there on
          borrowed money.
        </p>
      </PageHeader>

      <DemoSection
        title="Counting the Extreme Days"
        intro="Each bar counts real days by how far prices moved, measured in standard deviations. The pale curve is what a bell curve expects. Drag the rose lines outwards and compare the counts."
        demo={<TailHistogramDemo />}
        minHeight={780}
      >
        <Prose>
          The vertical scale is logarithmic, so the gap at the edges is far bigger than it looks. Benoit Mandelbrot made the point about cotton prices in 1963, and nearly every market examined since shows the same shape: a tall middle, thin shoulders
          and fat tails. Part of the reason is that turbulent days come in clusters, as <LessonLink to="efficient-markets">Efficient Markets</LessonLink> shows. A calm stretch tells you little about what a bad week can do.
        </Prose>
        <DeepDive title="The day the franc jumped" accentColor="purple">
          <p>
            Choose the Swiss franc. From September 2011 the Swiss National Bank stopped its currency from rising past a limit: a euro would always cost at least 1.20 francs. Volatility was tiny and trading against the bank looked hopeless. On the morning of 15 January 2015 the bank
            gave up without warning. The franc rose by about 30% against the euro within minutes. By noon in New York it stood about 14% higher against the dollar than at noon the day before, in the Federal Reserve’s figures.
          </p>
          <p>
            That is more than twenty standard deviations. A bell curve gives such a day a probability too small to mean anything, and the right conclusion is that the bell curve was the wrong model. A promise by a central bank is safe until the day it
            isn’t.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection
        title="Buying with Borrowed Money"
        intro="Put in $10,000 of your own and borrow the rest. Rose dots are margin calls, when the broker sells your stock to protect its loan. Start with the crash, then try calmer years and let the same leverage look clever."
        demo={<LeverageDemo />}
        minHeight={800}
      >
        <TheoremProof
          kind="Theorem"
          name="leverage multiplies, then removes you"
          accent="purple"
          statement={
            <>
              With L dollars of assets for each dollar of your own, a return r on the assets is a return L r − (L − 1) i on your money, where i is the loan’s interest. A fall of 1/L wipes you out.
            </>
          }
        >
          <p>
            You hold L and owe L − 1. After a return r and interest i, you hold L(1 + r) and owe (L − 1)(1 + i). The difference is 1 + L r − (L − 1) i. Ignoring interest, this reaches zero at r = −1/L.
          </p>
        </TheoremProof>
        <Prose>
          An investor who borrows nothing can wait for prices to recover. One who borrows may not be allowed to. The loan turns a temporary fall into a permanent loss, because it forces a sale at the worst time. When many people are in the same position,
          their forced sales push prices down further, and one margin call causes the next. <ModuleLink href="/bubbles-and-panics/contagion">Contagion</ModuleLink> follows that process through a whole system.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Long-Term Capital Management"
        intro="At the end of August 1998 this fund had over $125 billion of assets on $2.3 billion of capital. Set its capital to each date, then drag along the line to see how small a fall in the assets was enough."
        demo={<LtcmDemo />}
        minHeight={780}
      >
        <Prose>
          The fund opened in February 1994. John Meriwether had gathered some of the best bond traders on Wall Street, and Robert Merton and Myron Scholes were among his partners. They looked for pairs of very similar bonds at slightly different prices,
          bought the cheap one, sold the dear one, and waited for the gap to close. Each gap was tiny, so they borrowed heavily to make it worth having. The returns after fees were 19.9% in what remained of 1994, then 42.8%, 40.8% and 17.1% in the next three years.
        </Prose>
        <Prose>
          On 17 August 1998 Russia devalued the rouble and stopped paying part of its debt. Frightened investors everywhere wanted the safest and easiest things to sell, so the dear bonds got dearer and the cheap ones cheaper, all over the world at once.
          Trades that had looked unrelated lost together. The fund lost $1.8 billion in August alone. That was about 1.4% of its assets and 44% of its capital.
        </Prose>
        <DeepDive title="The rescue, and what went wrong" accentColor="purple">
          <p>
            On 23 September 1998 a group of 14 banks and brokers, brought together at the Federal Reserve Bank of New York, put in about $3.6 billion and took 90% of the fund. The president of the New York Fed told Congress that “not one penny of public money
            was spent or committed”. The worry was that a sudden default would force everyone who had traded with the fund to sell at the same moment. Its contracts were huge: futures of over $500 billion, swaps of over $750 billion.
          </p>
          <p>
            It is often told as a story about clever people trusting a bell curve. That is only part of it. The positions may well have been sound if held long enough. But others had copied them, the fund was too large to sell without moving prices,
            and at such leverage it could not wait. Being right in the end is of no use to someone who has to sell before it.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>Market returns have fat tails. Moves a bell curve calls impossible arrive every few years.</li>
          <li>Leverage of L to 1 multiplies returns by about L, less interest, and a fall of 1/L takes everything.</li>
          <li>Margin calls force sales after prices have fallen, so a recovery may come too late to help.</li>
          <li>LTCM lost 44% of its capital in a month on losses of about 1.4% of its assets.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink to="how-much-to-bet">How Much to Bet</LessonLink>, which finds the point where more leverage starts to lower growth even when you have the odds on your side.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
