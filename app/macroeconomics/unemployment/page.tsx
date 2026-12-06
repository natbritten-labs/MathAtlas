import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LabourFlows } from '@/components/Macroeconomics/Unemployment/LabourFlows';
import { MeasuresOverTime } from '@/components/Macroeconomics/Unemployment/MeasuresOverTime';
import { CountingTown } from '@/components/Macroeconomics/Unemployment/CountingTown';

export const metadata: Metadata = {
  title: 'Unemployment | Macroeconomics | MathAtlas',
  description:
    'Labour-market flows between employment, unemployment and inactivity from BLS data, the steady-state unemployment rate, U-3 versus U-6, participation, and what the headline rate misses.',
};

export default function UnemploymentPage() {
  return (
    <MacroeconomicsPageLayout slug="unemployment">
      <PageHeader title="Unemployment" theme="blue">
        <p>
          Each month the unemployment rate is announced to a tenth of a point, and markets move on it. Behind that single number
          are about sixty thousand households interviewed by the Census Bureau, a set of definitions that decide who counts, and
          millions of people moving in and out of work. The rate is a stock; to understand it, watch the flows.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Labour Market in Motion"
          theme="blue"
          description={
            <p>
              Three pools and six flows, with real monthly rates from the BLS. Pick a year, or scale how fast people find and lose
              jobs, and see where unemployment would settle. Click the lower chart to choose a year.
            </p>
          }
        />
        <LabourFlows />
        <DeepDive title="Stocks, Flows and the Steady State" accentColor="blue">
          <p>
            With only two states, employed and unemployed, each month a fraction s of workers lose their jobs and a fraction f of
            the unemployed find one. Unemployment stops changing when inflows equal outflows: s·E = f·U, which gives the
            steady-state rate u* = s/(s + f). With s ≈ 1% and f ≈ 27%, as in 2019, u* ≈ 3.6%. Because f is large, the rate
            converges within a few months, which is why the steady state of each year’s flows tracks the actual rate so closely.
          </p>
          <p>
            The demo uses all three states, adding flows to and from “not in the labour force”, and solves the balance equations
            exactly. Robert Shimer (2012) used these flows to ask what drives
            recessions and found mostly a collapse in the job-finding rate; Michael Elsby, Bart Hobijn and Ayşegül Şahin, among
            others, find a larger role for the spike in job losses at the start.
          </p>
          <p>
            Some unemployment never goes away. <em>Frictional</em> unemployment is the time it takes to match workers to jobs;
            <em> structural</em> unemployment comes from mismatches of skills or places. Together they set the natural rate,
            which the Congressional Budget Office estimates at a little over 4%. <em>Cyclical</em> unemployment is the rest, the
            part recessions add. For their search-and-matching models of these frictions, Peter Diamond, Dale Mortensen and
            Christopher Pissarides shared the 2010 Nobel Prize.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Six Decades of Measures"
          theme="blue"
          description={
            <p>
              The headline rate against CBO’s natural rate and the broad U-6 measure, then switch to the share of adults in the
              labour force and in work. Click a month to read off its values.
            </p>
          }
        />
        <MeasuresOverTime />
        <DeepDive title="Who Counts as Unemployed" accentColor="blue">
          <p>
            The Current Population Survey asks about the week containing the 12th of the month. You are <em>employed</em> if you
            did any paid work at all, even one hour. You are <em>unemployed</em> only if you had no job, were available to work,
            and actively looked in the past four weeks. Everyone else aged 16 or over and not in an institution is{' '}
            <em>not in the labour force</em>. The headline U-3 rate is unemployed divided by employed plus unemployed.
          </p>
          <p>
            The BLS publishes six rates, U-1 to U-6. U-6 adds the <em>marginally attached</em>, people who want a job and looked in
            the past year but not the past month (including “discouraged workers” who think no job is available), and people
            working part time who want full-time work. It is roughly double U-3 and falls more slowly after recessions.
          </p>
          <p>
            Participation tells a separate story. It rose from about 59% in the 1950s to 67% in 2000 as women joined the paid
            labour force, then fell as the baby boomers began retiring in 2008. Economists often watch the employment rate of
            25-to-54-year-olds, the “prime-age” ratio, to strip out ageing.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What the Rate Misses"
          theme="blue"
          description={
            <p>
              A town of 200 adults sorted as the survey sorts them. Each button moves one person. Watch which measures respond:
              some bad news lowers the unemployment rate.
            </p>
          }
        />
        <CountingTown />
        <DeepDive title="Good News That Looks Bad, and Bad News That Looks Good" accentColor="blue">
          <p>
            Because the rate divides by the labour force, people leaving or joining it move the rate without anyone gaining or
            losing a job. Early in a recovery, unemployment can rise as discouraged workers start looking again; late in a long
            slump, it can fall as people give up. That is why economists check the rate against the employment ratio, payroll
            counts from the separate establishment survey, and the flows themselves.
          </p>
          <p>
            The survey has its own uncertainty: a monthly change in the rate has a 90% confidence interval of about ±0.2 points,
            so a move of 0.1 is statistically indistinguishable from none. And response rates to the survey have fallen from over
            90% to around 70% in recent years, a worry the BLS has flagged.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>The unemployment rate is a stock that balances huge monthly flows into and out of work.</li>
          <li>The steady-state rate s/(s + f) is reached within months, and recessions act mainly through the job-finding rate f.</li>
          <li>To be unemployed you must be jobless, available and actively looking; U-6 adds discouraged and involuntary part-time workers.</li>
          <li>Participation and the employment ratio catch people who leave the labour force, which the headline rate misses.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/macroeconomics/business-cycles" className="text-module hover:underline">
            Business Cycles
          </Link>{' '}
          for the Sahm rule and Okun’s law, and{' '}
          <Link href="/probability" className="text-module hover:underline">
            Probability
          </Link>{' '}
          for Markov chains like the three-state labour market.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
