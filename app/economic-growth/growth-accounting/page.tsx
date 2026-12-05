import React from 'react';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GrowthDecomposition } from '@/components/EconomicGrowth/Accounting/GrowthDecomposition';
import { ResidualAndAlpha } from '@/components/EconomicGrowth/Accounting/ResidualAndAlpha';
import { DevelopmentAccounting } from '@/components/EconomicGrowth/Accounting/DevelopmentAccounting';

export const metadata: Metadata = {
  title: 'Growth Accounting | Economic Growth | MathAtlas',
  description:
    'Split any country’s growth into capital, schooling and the Solow residual on the Penn World Table, see how the residual depends on capital’s share, and find that most of the income gap between countries is productivity.',
};

export default function GrowthAccountingPage() {
  return (
    <EconomicGrowthPageLayout slug="growth-accounting">
      <PageHeader title="Growth Accounting" theme="emerald">
        <p>
          An economy can grow richer in three ways: give each worker more machines, give each worker more skills, or get more out of the machines
          and skills it already has. Growth accounting measures the first two and calls whatever is left the third. That leftover, the Solow
          residual, turns out to be most of the story.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Where Did the Growth Come From?"
          theme="emerald"
          description={
            <p>
              Pick a country and a period. The wide bar splits growth of output per worker into capital (orange), schooling (violet) and the residual
              (green); the narrow bars do the same decade by decade. Compare South Korea with Singapore, and China before and after 2010.
            </p>
          }
        />
        <GrowthDecomposition />
        <DeepDive title="The Arithmetic of the Residual" accentColor="emerald">
          <p>
            Suppose output is Y = A K<sup>α</sup> (hL)<sup>1−α</sup>, where K is capital, L workers, h the skill of each worker and A everything
            else: technology, organisation, the efficiency with which resources are allocated. Divide by L and take growth rates: output per worker
            grows at g<sub>y</sub> = α g<sub>k</sub> + (1 − α) g<sub>h</sub> + g<sub>A</sub>. If markets pay capital its marginal product, α is
            capital’s share of national income, which national accounts measure. So everything on the right except g<sub>A</sub> can be counted,
            and g<sub>A</sub> is found by subtraction.
          </p>
          <p>
            Robert Solow did this in “Technical Change and the Aggregate Production Function” (Review of Economics and Statistics, 1957). For the
            United States from 1909 to 1949 he found that gross output per hour of work had doubled, and that seven-eighths of the increase was
            technical change in the broad sense; only one-eighth came from more capital per hour. Moses Abramovitz, who had found much the same a
            year earlier, called the residual “a measure of our ignorance”. Later work by Dale Jorgenson and Zvi Griliches (1967) shrank it by
            measuring the quality of capital and labour more carefully, and the human-capital term in this demo is part of that tradition.
          </p>
          <p>
            The Penn World Table, built at the University of Pennsylvania and now at Groningen, makes the exercise possible for most countries. The
            demo uses PWT 11.0 (October 2025): real GDP and the capital stock at constant national prices, persons engaged, a human-capital index
            built from years of schooling and estimated returns to education, and each country’s own labour share. PWT’s published TFP series uses
            “capital services”, which weight short-lived equipment more heavily than buildings, so it differs from this simpler calculation by a few
            tenths of a percentage point a year.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Residual Depends on the Weights"
          theme="emerald"
          description={
            <p>
              Slide capital’s share α and watch how much of growth since 1960 is left over for productivity. The gold line is the α implied by the
              country’s measured labour share; the pink one is Solow’s seven-eighths.
            </p>
          }
        />
        <ResidualAndAlpha />
        <DeepDive title="Perspiration or Inspiration?" accentColor="emerald">
          <p>
            In “The Tyranny of Numbers” (Quarterly Journal of Economics, 1995), Alwyn Young accounted carefully for the growth of Hong Kong,
            Singapore, South Korea and Taiwan from the 1960s to 1990. Once the rise in investment, the movement of women into paid work, and the
            leap in schooling were counted, their productivity growth was ordinary, and in Singapore close to zero. Paul Krugman popularised the
            result in “The Myth of Asia’s Miracle” (Foreign Affairs, 1994), comparing East Asian growth to Soviet growth: impressive, but driven by
            mobilising inputs, and bound to slow.
          </p>
          <p>
            The finding is sensitive to exactly the choice this demo lets you make. A larger α credits capital with more and productivity with less.
            Chang-Tai Hsieh (2002) redid Singapore’s accounts from factor prices rather than quantities and found much faster productivity growth,
            because the return to capital had not fallen as the quantity estimates implied. Growth accounting is bookkeeping: it says where growth
            showed up, not what caused it. If new technology raises the return to investment, the extra capital that follows is credited to capital,
            even though technology caused it.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Why Are Poor Countries Poor?"
          theme="emerald"
          description={
            <p>
              The same split works across countries. Each dot compares a country’s output per worker with the United States (across) against what its
              capital intensity and schooling alone would give it (up). Click a dot to break its gap into three factors, and vary α.
            </p>
          }
        />
        <DevelopmentAccounting />
        <DeepDive title="Development Accounting" accentColor="emerald">
          <p>
            Robert Hall and Charles Jones asked “Why Do Some Countries Produce So Much More Output per Worker than Others?” (Quarterly Journal of
            Economics, 1999). Their answer, from accounting for levels rather than growth rates, was that differences in capital and schooling
            explain only a small part; most of the gap is in productivity, which they traced to “social infrastructure”: institutions and government
            policies. Peter Klenow and Andrés Rodríguez-Clare (1997) reached the same conclusion with the capital–output form used here, which has
            the advantage that capital that accumulates because productivity is high is not credited to capital.
          </p>
          <p>
            Francesco Caselli’s survey (Handbook of Economic Growth, 2005) put the share of the variance of log income explained by factors at about
            40%, using an earlier version of the Penn World Table. With PWT 11.0 and its human-capital index the share comes out lower, as the demo
            shows. Either way the conclusion is the same, and it shapes the rest of this module: to understand why countries are poor, explain
            productivity. The Ideas, Institutions and Geography lessons are three attempts.
          </p>
          <p>
            The method has known weaknesses. Years of schooling are a crude measure of skill: a year of school in one country can teach far less
            than in another, and including measured test scores (Hanushek and Woessmann) raises the share explained by human capital. Health,
            the quality of capital and the share of workers in low-productivity farming all hide inside the residual.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Growth of output per worker = α × growth of capital per worker + (1 − α) × growth of skills + TFP growth.</li>
          <li>TFP is measured as a residual; Solow (1957) found it was seven-eighths of US growth from 1909 to 1949.</li>
          <li>The residual depends on the weight given to capital, and on how carefully inputs are measured.</li>
          <li>Some fast growers, Singapore above all, grew mainly by accumulating capital and schooling (Young 1995).</li>
          <li>Across countries, capital and schooling explain well under half of income differences: most of the gap is productivity.</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
