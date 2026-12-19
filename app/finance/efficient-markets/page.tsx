import type { Metadata } from 'next';
import { FinancePageLayout } from '@/components/Finance/FinancePageLayout';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DemoSection, LessonLink, Prose } from '@/components/Finance/shared/DemoSection';
import { RandomWalkDemo } from '@/components/Finance/Efficient/RandomWalkDemo';
import { PredictDemo } from '@/components/Finance/Efficient/PredictDemo';
import { LuckDemo } from '@/components/Finance/Efficient/LuckDemo';
import { ForesightDemo } from '@/components/Finance/Efficient/ForesightDemo';

export const metadata: Metadata = {
  title: 'Efficient Markets | Finance | MathAtlas',
  description: 'Real prices against coin tosses, what past returns can and can’t predict, how luck imitates skill, and Shiller’s case that prices move too much.',
};

export default function EfficientPage() {
  return (
    <FinancePageLayout slug="efficient-markets">
      <PageHeader title="Efficient Markets" theme="purple">
        <p>
          Suppose everyone knew a share would rise tomorrow. They would buy today, and it would rise today instead. Follow that thought to its end and price changes that could have been predicted have already happened. What is left is surprise.
        </p>
      </PageHeader>

      <DemoSection
        title="Which One Is Real?"
        intro="Three price charts. One is a real fund, one uses its own days in a random order, and one is built from coin tosses. Look at them closely before you show the names."
        demo={<RandomWalkDemo />}
        minHeight={640}
      >
        <Prose>
          The idea is older than modern economics. On 29 March 1900 Louis Bachelier defended a thesis in Paris, <em>Théorie de la spéculation</em>, with Henri Poincaré on the jury. It treated prices on the Paris exchange as what we now call Brownian
          motion, five years before Einstein’s paper on the subject. Economists hardly noticed for half a century. <ModuleLink href="/probability/random-walks">Random Walks</ModuleLink> covers the mathematics.
        </Prose>
      </DemoSection>

      <DemoSection
        title="What Yesterday Says About Today"
        intro="Each bar is the correlation between two days a given distance apart. Bars inside the grey band are what chance would give. Start with returns, then switch to the size of the moves."
        demo={<PredictDemo />}
        minHeight={740}
      >
        <TheoremProof
          kind="Theorem"
          name="Samuelson, 1965, in its simplest form"
          accent="purple"
          statement={<>If today’s price is the best estimate of a future value, given everything known today, then nothing known today can predict the next change in the price.</>}
        >
          <p>
            Let today’s price be P<sub>0</sub> = E[V | what is known today], and tomorrow’s P<sub>1</sub> = E[V | what is known tomorrow]. Average P<sub>1</sub> over everything that could be learned overnight. Averaging an updated estimate over
            the possible updates gives back the original estimate, so E[P<sub>1</sub> | today] = P<sub>0</sub>, and the expected change is zero.
          </p>
        </TheoremProof>
        <Prose>
          In a real market add a small upward drift, the pay for waiting and for bearing risk. The theorem is about the direction of prices. It allows the size of the moves to be predictable, and in the data it is.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Luck Looks Like Skill"
        intro="Fill an industry with managers who choose by tossing a coin, and count how many beat the market year after year."
        demo={<LuckDemo />}
        minHeight={740}
      >
        <Prose>
          Some real managers may well have skill. But the count of winners has to be compared with what luck alone would produce, and the losers who closed their funds have to be counted too. <ModuleLink href="/statistics/when-tests-mislead">When Tests
          Mislead</ModuleLink> is about the same trap in science.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Do Prices Move Too Much?"
        intro="Now the case against. The pale line is what shares were worth to someone who knew every dividend to come. The purple line is the price people paid."
        demo={<ForesightDemo />}
        minHeight={760}
      >
        <Prose>
          Robert Shiller made this comparison in 1981. A forecast should vary less than the thing it forecasts. If prices are forecasts of the pale line they should be smoother than it, and they are far rougher. Critics replied that the test leans on
          assumptions about how dividends behave and on one long sample. Later work that met many of those objections still found prices too variable for a constant discount rate.
        </Prose>
        <DeepDive title="One prize, two sides" accentColor="purple">
          <p>
            Does this mean markets are irrational? Not necessarily. Perhaps the return people ask for changes: in a recession they want more pay for holding risk, so prices fall even if dividends won’t. Every test of whether prices are right needs a
            theory of what returns people should want, and if the test fails, either one could be at fault. Eugene Fama called this the joint-hypothesis problem.
          </p>
          <p>
            The 2013 prize in economic sciences went to Fama, Shiller and Lars Peter Hansen together, “for their empirical analysis of asset prices”. Fama’s work found that prices absorb news very quickly and are hard to predict over days and weeks.
            Shiller’s found that over years, high prices relative to dividends tend to be followed by low returns. The two findings describe the same markets, and the argument over why continues.
          </p>
        </DeepDive>
        <DeepDive title="If prices were perfect, who would check them?" accentColor="purple">
          <p>
            Sanford Grossman and Joseph Stiglitz pointed out a paradox in 1980. Finding information costs money. If prices already contained all of it, nobody would be paid for finding it, so nobody would, and then prices could not contain it. A
            market can only be efficient enough: wrong often enough to pay for the work that keeps it nearly right.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>If prices already reflect what is known, only news can move them, and news can’t be predicted.</li>
          <li>Daily returns are very hard to predict. The size of the moves is not: turbulence clusters.</li>
          <li>With enough players, luck alone produces spectacular records.</li>
          <li>Prices swing far more than later dividends justify at any constant rate. Whether that is error or a changing taste for risk can’t be settled without a theory of returns.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/bubbles-and-panics">Bubbles and Panics</ModuleLink> for how prices can run away from value, and <LessonLink to="the-market-portfolio">The Market Portfolio</LessonLink> for what index funds take from the idea.
        </p>
      </SummaryCard>
    </FinancePageLayout>
  );
}
