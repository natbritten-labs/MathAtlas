import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ReserveMarket } from '@/components/Macroeconomics/CentralBanks/ReserveMarket';
import { TaylorRuleExplorer } from '@/components/Macroeconomics/CentralBanks/TaylorRuleExplorer';
import { CounterfactualFed } from '@/components/Macroeconomics/CentralBanks/CounterfactualFed';

export const metadata: Metadata = {
  title: 'Central Banks and Interest Rates | Macroeconomics | MathAtlas',
  description:
    'How the Federal Reserve sets interest rates with ample reserves, the Taylor rule against the actual federal funds rate since 1960, and a model that replays history under a rule of your own.',
};

export default function CentralBanksPage() {
  return (
    <MacroeconomicsPageLayout slug="central-banks">
      <PageHeader title="Central Banks and Interest Rates" theme="blue">
        <p>
          Eight times a year the Federal Open Market Committee meets in Washington and announces a number: the target range for
          the federal funds rate, the rate banks charge each other for overnight loans of reserves. Mortgage rates, car loans,
          the dollar and the stock market all move on it. How does a committee make one rate stick, and how should it choose
          the number?
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Market for Reserves"
          theme="blue"
          description={
            <p>
              Banks need reserves to settle payments. Set how many the Fed supplies and what it pays on them, and see where the
              overnight rate lands. Switch to the pre-2008 system to try hitting a target the old way.
            </p>
          }
        />
        <ReserveMarket />
        <DeepDive title="From Scarce to Ample Reserves" accentColor="blue">
          <p>
            Before 2008 banks held only about $40–50 billion of reserves in all, barely more than the law required, and the New York Fed’s trading
            desk nudged that quantity up or down each morning to keep the funds rate near target. Quantitative easing ended that
            world. By 2014 reserves exceeded $2.5 trillion, far more than banks needed, and the demand curve was flat: adding or
            removing reserves no longer moved the rate.
          </p>
          <p>
            Congress had already allowed the Fed to pay interest on reserves from October 2008. In an ample-reserves system that
            administered rate does the work. No bank lends reserves overnight for less than it earns by leaving them at the Fed,
            and the overnight reverse repo facility, open to money-market funds, catches the rest. In January 2019 the FOMC
            announced it would keep operating this way. The repo market spike of 17 September 2019, when overnight rates briefly
            hit 10%, showed what happens when reserves drift toward scarcity, and the Fed added reserves again.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Taylor Rule"
          theme="blue"
          description={
            <p>
              In 1992 John Taylor of Stanford proposed a simple formula for the funds rate. Set its weights, choose the inflation
              measure and the years, and compare its prescription with what the Fed actually did.
            </p>
          }
        />
        <TaylorRuleExplorer />
        <DeepDive title="Why the Inflation Weight Must Exceed One" accentColor="blue">
          <p>
            Taylor’s paper, “Discretion versus policy rules in practice” (Carnegie-Rochester Conference Series, 1993), wrote the
            rule as i = π + 0.5y + 0.5(π − 2) + 2: a neutral real rate of 2%, an inflation target of 2%, and equal weights on the
            inflation gap and the output gap. It fitted 1987–92 almost exactly.
          </p>
          <p>
            The coefficient that matters most is the total response to inflation, 1.5 in Taylor’s version. Because it exceeds
            one, a point more inflation raises the nominal rate by more than a point, so the real rate rises and demand cools.
            This is the Taylor principle. Richard Clarida, Jordi Galí and Mark Gertler (Quarterly Journal of Economics, 2000)
            estimated that the Fed’s response was below one before Paul Volcker and above it afterwards.
          </p>
          <p>
            The rule is a benchmark, not an autopilot. The neutral rate r* cannot be observed and estimates of it fell sharply
            after 2008; the output gap is revised for years; and the rule says nothing about financial crises. In 2021 most
            versions called for rate rises long before the Fed began raising rates in March 2022.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Run History Again"
          theme="blue"
          description={
            <p>
              A small model of the US economy, estimated on 1962–2019 data, replays the same shocks history delivered, but with
              your rule setting the funds rate from a year you choose.
            </p>
          }
        />
        <CounterfactualFed />
        <DeepDive title="The Model and the Lucas Critique" accentColor="blue">
          <p>
            The model has two equations, in the form Glenn Rudebusch and Lars Svensson used to evaluate policy rules (1999). An
            accelerationist Phillips curve: inflation next quarter is a weighted average of the last four quarters plus a
            multiple of the output gap. An IS curve: next quarter’s gap depends on its own recent values and falls when the real
            interest rate rises above neutral. Both are fitted by least squares, live in your browser, on quarterly core PCE
            inflation, the CBO output gap and the funds rate.
          </p>
          <p>
            Whatever the model cannot explain, it treats as a shock: the oil embargo, the 2008 panic, the pandemic. The replay
            feeds those same shocks to the economy under your rule, so differences come only from policy.
          </p>
          <p>
            Robert Lucas warned in 1976 that such exercises can mislead, because the equations themselves depend on how people
            expect policy to behave. Under a tough rule, firms and workers would expect less inflation and the Phillips curve
            would shift. Models built on forward-looking expectations try to answer that critique; this one does not.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>The Fed sets an overnight rate. Since 2008 it does so with ample reserves by setting the interest it pays on them.</li>
          <li>The Taylor rule sets the rate from inflation and the output gap; it described US policy well from 1987 to the mid-2000s.</li>
          <li>The Taylor principle: raise the nominal rate more than one-for-one with inflation, or inflation can feed on itself.</li>
          <li>Counterfactuals are only as good as their model, and models fitted to the past can break when policy changes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/macroeconomics/expectations-and-credibility" className="text-module hover:underline">
            Expectations and Credibility
          </Link>{' '}
          to run the Fed yourself, and{' '}
          <Link href="/macroeconomics/inflation" className="text-module hover:underline">
            Inflation
          </Link>{' '}
          for what happens when no one controls the printing press.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
