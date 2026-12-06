import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PhaseDiagram } from '@/components/EconomicGrowth/Solow/PhaseDiagram';
import { TimePaths } from '@/components/EconomicGrowth/Solow/TimePaths';
import { SolowMeetsData } from '@/components/EconomicGrowth/Solow/SolowMeetsData';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'The Solow Model | Economic Growth | MathAtlas',
  description:
    'The Solow growth model live: a phase diagram you can drag to the steady state, the golden rule, the temporary growth spurt from higher saving, and Mankiw, Romer and Weil’s test on the Penn World Table.',
};

export default function SolowModelPage() {
  return (
    <EconomicGrowthPageLayout slug="solow-model">
      <PageHeader title="The Solow Model" theme="emerald">
        <p>
          In 1956 Robert Solow wrote down a model of growth so simple that it fits on one line, and it is still where every course on the subject begins.
          Workers use machines; some output is saved and becomes new machines; old machines wear out. From those three facts come a steady state, a reason
          poor countries might grow faster than rich ones, and a surprising conclusion: saving alone cannot make an economy grow forever.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Phase Diagram"
          theme="emerald"
          description={
            <p>
              Drag the white dot along the bottom to choose how much capital each worker has, then let go. The orange curve is investment, the blue line
              is the investment needed just to stand still. Change the saving rate and the other parameters and watch the steady state move.
            </p>
          }
        />
        <PhaseDiagram />
        <DeepDive title="Solow’s One Equation" accentColor="emerald">
          <p>
            Robert Solow’s “A Contribution to the Theory of Economic Growth” (Quarterly Journal of Economics, 1956), published the same year as a
            similar model by Trevor Swan, assumes output Y = K<sup>α</sup>(AL)<sup>1−α</sup>, with capital K, labour L growing at n, and technology A
            growing at g. A fixed share s of output is invested and capital depreciates at δ. Measured per effective worker, k = K/(AL), everything
            collapses to one differential equation: k′ = s·k<sup>α</sup> − (n + g + δ)·k.
          </p>
          <p>
            The first term is new capital per effective worker; the second is what is needed to equip new workers, keep up with technology and replace
            worn-out machines. Because of diminishing returns (α &lt; 1), the investment curve flattens while the break-even line does not, so they cross
            exactly once, at k* = (s / (n + g + δ))<sup>1/(1−α)</sup>. Below k* capital grows, above it shrinks: a stable rest point on a phase line,
            exactly the picture studied in the{' '}
            <Link href="/diff-equations" className="text-module hover:underline">
              Differential Equations
            </Link>{' '}
            module.
          </p>
          <p>
            Edmund Phelps (1961) asked which saving rate gives the most consumption in the steady state. Consumption is output minus break-even
            investment, maximised where the slope of k<sup>α</sup> equals n + g + δ, which happens when s = α: the golden rule. An economy saving more than
            that is dynamically inefficient, since it could consume more today and in every future year by saving less.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Levels, Not Growth"
          theme="emerald"
          description={
            <p>
              An economy on its steady path changes policy in year 20. Raise or lower the saving rate, or population growth, and compare the white path with
              the old one. Watch the green growth rate below, then switch to consumption.
            </p>
          }
        />
        <TimePaths />
        <DeepDive title="Why Saving Cannot Buy Growth" accentColor="emerald">
          <p>
            A higher saving rate moves k* up, so for a while capital and output grow faster than technology. But every additional machine adds less than the
            last, while depreciation grows in proportion to the capital stock, so the spurt dies away. In the long run output per worker grows at g whatever
            the saving rate: policy changes the level of the path, not its slope. This is the Solow model’s most important and most uncomfortable
            implication, since it puts the engine of growth, technology, outside the model. The Ideas Are Different and Where Ideas Come From lessons bring it
            inside.
          </p>
          <p>
            How long does the spurt last? Linearising around k*, a gap closes at rate λ = (1 − α)(n + g + δ). With α = 1/3, n = 1%, g = 2% and δ = 5%, λ ≈
            5.3% a year: half of any gap gone in about 13 years. Empirical estimates are closer to 2% a year (see the Convergence lesson), which is one more
            hint that capital in the broad sense, including skills, has a larger share than one third.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Solow Meets the Data"
          theme="emerald"
          description={
            <p>
              Each dot is a country. Its horizontal position is the income the Solow model predicts from its investment rate and workforce growth; its vertical
              position is what it actually produced per worker in 2019, both relative to the United States. Choose the capital share α and see whether the dots
              line up on the gold diagonal.
            </p>
          }
        />
        <SolowMeetsData />
        <DeepDive title="Mankiw, Romer and Weil (1992)" accentColor="emerald">
          <p>
            In the steady state, ln y = ln A + α/(1−α)·[ln s − ln(n + g + δ)]. Gregory Mankiw, David Romer and David Weil (“A Contribution to the Empirics of
            Economic Growth”, Quarterly Journal of Economics, 1992) regressed log output per working-age person in 1985 on these two variables across 98
            countries. Saving and population growth had the predicted signs and explained over half the variation, but the coefficients implied a capital share
            of about 0.6, roughly twice capital’s share in national income.
          </p>
          <p>
            Their fix was human capital: if skills accumulate like machines, the effective share of all reproducible capital is larger, and the model with
            physical capital, schooling and raw labour each taking about a third fitted nearly 80% of the variation. On the Penn World Table 11.0 the same
            exercise gives a best-fitting α close to their 0.6, falling somewhat once schooling is included. Later work (Klenow and Rodríguez-Clare 1997, Hall
            and Jones 1999) measured schooling more carefully and concluded that much of the gap is left for productivity, the subject of the Growth Accounting
            lesson. The regression mechanics are covered in the{' '}
            <Link href="/statistics" className="text-module hover:underline">
              Statistics
            </Link>{' '}
            module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Capital per effective worker obeys <MathText>{'k′ = s·k^α − (n + g + δ)·k'}</MathText> and settles at <MathText>{'k* = (s / (n + g + δ))^(1/(1−α))'}</MathText>.</li>
          <li>Consumption in the steady state is highest at the golden-rule saving rate s = α.</li>
          <li>Higher saving raises the level of income but gives only a temporary growth spurt; long-run growth equals technological progress.</li>
          <li>Saving and population growth predict income gaps in the right direction, but only with a capital share near 0.6, which points to human capital and productivity.</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
