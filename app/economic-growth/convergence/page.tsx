import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BaumolDeLong } from '@/components/EconomicGrowth/Convergence/BaumolDeLong';
import { WorldScatter } from '@/components/EconomicGrowth/Convergence/WorldScatter';
import { ConditionalConvergence } from '@/components/EconomicGrowth/Convergence/ConditionalConvergence';

export const metadata: Metadata = {
  title: 'Do Poor Countries Catch Up? | Economic Growth | MathAtlas',
  description:
    'Convergence on real data: Baumol’s rich club and De Long’s selection-bias rebuttal, growth against initial income for every country in the Penn World Table, and conditional convergence regressions you can switch on control by control.',
};

export default function ConvergencePage() {
  return (
    <EconomicGrowthPageLayout slug="convergence">
      <PageHeader title="Do Poor Countries Catch Up?" theme="emerald">
        <p>
          If capital earns more where it is scarce, poor countries should grow faster than rich ones and the gaps should close. Whether they do is one of
          the most studied questions in economics. The answer depends on which countries you look at, which years, and above all on what you hold fixed.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Rich Club and Its Critic"
          theme="emerald"
          description={
            <p>
              Each dot is a country: its income in 1870 across, its average growth over the next 110 years up. Compare Baumol’s sample with De Long’s and watch
              what happens to the gold line.
            </p>
          }
        />
        <BaumolDeLong />
        <DeepDive title="Selection Bias in Plain Sight" accentColor="emerald">
          <p>
            William Baumol’s “Productivity Growth, Convergence, and Welfare” (American Economic Review, 1986) plotted Angus Maddison’s figures for sixteen
            industrial countries and found an almost perfect negative relationship between their 1870 productivity and their growth to 1979. He saw it as
            evidence that technology spreads, so that laggards catch up.
          </p>
          <p>
            J. Bradford De Long’s comment (American Economic Review, 1988) pointed out the flaw. The sixteen were chosen because they were rich in 1979.
            Any country that was poor in 1870 and is in the sample must have grown fast, and any rich-in-1870 country that grew slowly was left out. Choosing
            instead the countries that were richest in 1870, before anyone knew the outcome, the relationship nearly vanished. The lesson applies to any
            sample chosen by its outcome, from successful companies to long-lived people, and is covered more generally in the{' '}
            <Link href="/statistics" className="text-module hover:underline">
              Statistics
            </Link>{' '}
            module.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Whole World"
          theme="emerald"
          description={
            <p>
              Now every country in the Penn World Table, coloured by region. Choose a period and see whether the gold regression line slopes down. Hover a dot
              to see which country it is.
            </p>
          }
        />
        <WorldScatter />
        <DeepDive title="Absent, Then Arriving" accentColor="emerald">
          <p>
            Through the 1990s the standard finding, from Robert Barro’s “Economic Growth in a Cross Section of Countries” (Quarterly Journal of Economics,
            1991) onwards, was that across the whole world there was no unconditional convergence: initial income on its own predicted nothing about later
            growth. Lant Pritchett’s “Divergence, Big Time” (1997) argued that over the longer run the gaps had widened enormously.
          </p>
          <p>
            That changed around the turn of the century. Dev Patel, Justin Sandefur and Arvind Subramanian (“The New Era of Unconditional Convergence”,
            Journal of Development Economics, 2021) and Michael Kremer, Jack Willis and Yang You (“Converging to Convergence”, NBER Macroeconomics Annual,
            2022) showed that since the late 1990s poorer countries have grown faster on average. Kremer, Willis and You also found that schooling,
            policies and institutions have themselves converged, while their link with growth has weakened. The data here run to 2023; whether the new era lasts is an open question that the most recent years,
            with slower growth in many poor countries after 2014 and the pandemic, may yet answer.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Conditional Convergence"
          theme="emerald"
          description={
            <p>
              The Solow model predicts convergence only among countries heading for the same steady state. Switch on controls for investment, population growth
              and schooling. The chart shows what is left of growth and initial income after the controls are removed, so the slope of the gold line is the
              regression coefficient itself.
            </p>
          }
        />
        <ConditionalConvergence />
        <DeepDive title="The Two Percent Rule and Its Limits" accentColor="emerald">
          <p>
            Near the steady state the Solow model implies that log income closes its gap at rate λ: ln y(T) − ln y(0) = (1 − e<sup>−λT</sup>)·[ln y* − ln y(0)].
            Regressing growth on initial income while holding the determinants of y* fixed estimates β = −(1 − e<sup>−λT</sup>)/T, from which λ follows.
            Barro (1991), Barro and Xavier Sala-i-Martin (1992) and Mankiw, Romer and Weil (1992) all found λ near 2% a year, across countries, US states,
            Japanese prefectures and European regions: a gap halves in about 35 years.
          </p>
          <p>
            Conditioning answers one question by raising another. If countries converge to different steady states, what sets those steady states? Investment
            and schooling are themselves outcomes, chosen by people responding to institutions, geography and history (see the Institutions and Geography, Disease and Culture lessons). Estimates
            of λ also vary with method: Nazrul Islam (1995) used panel data with country fixed effects and found much faster convergence, of 4–10% a year, to
            very different steady states. The regression machinery, including the Frisch–Waugh–Lovell partialling shown in the chart, is explained in the{' '}
            <Link href="/statistics" className="text-module hover:underline">
              Statistics
            </Link>{' '}
            module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Baumol’s convergence among today’s rich countries is largely selection bias, as De Long showed by choosing countries in advance.</li>
          <li>Across the world, initial income alone predicted nothing about growth from 1960 to 2000; since 2000 poorer countries have grown somewhat faster.</li>
          <li>Holding investment, population growth and schooling fixed, poorer countries do grow faster: conditional convergence.</li>
          <li>The implied speed is a few percent a year, so half of a gap to a country’s own steady state closes in a few decades.</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
