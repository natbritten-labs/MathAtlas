import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DebtHistory } from '@/components/Macroeconomics/Debt/DebtHistory';
import { DebtSimulator } from '@/components/Macroeconomics/Debt/DebtSimulator';
import { RMinusG } from '@/components/Macroeconomics/Debt/RMinusG';

export const metadata: Metadata = {
  title: 'Debt and Deficits | Macroeconomics | MathAtlas',
  description:
    'US federal debt since 1939 split into deficits and growth, a fifty-year debt simulator with shocks and risk premiums, and the interest rate against the growth rate since 1954.',
};

export default function DebtAndDeficitsPage() {
  return (
    <MacroeconomicsPageLayout slug="debt-and-deficits">
      <PageHeader title="Debt and Deficits" theme="blue">
        <p>
          The US federal government owes the public about $30 trillion, close to 100% of GDP, a level last seen just after the
          Second World War. Is that a crisis in waiting or a manageable burden? The answer turns on one simple equation and two
          numbers in it: the interest rate the government pays and the rate at which the economy grows.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Eighty-Five Years of Debt"
          theme="blue"
          description={
            <p>
              Debt held by the public as a share of GDP since 1939. Choose any span and see how much deficits added, how much
              economic growth erased, and what was left over.
            </p>
          }
        />
        <DebtHistory />
        <DeepDive title="How the US Paid for the War" accentColor="blue">
          <p>
            Debt held by the public peaked at 106% of GDP in fiscal 1946. By 1974 it was 23%. The government ran surpluses in only
            a handful of those years, so it did not repay the debt; the economy grew around it. Joshua Aizenman and Nancy Marion
            (2011) and Carmen Reinhart and Belen Sbrancia (2015) estimated that inflation and interest rates held below
            inflation (“financial repression”), including the Fed’s cap on Treasury yields until the 1951 Accord, did much of
            the work.
          </p>
          <p>
            Debt held by the public counts Treasury securities owned by anyone outside the federal government, including the
            Federal Reserve and foreign investors. The larger “gross debt”, which crossed $38 trillion in October 2025, also
            counts bonds held by government trust funds such as Social Security, which the government owes to itself.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Debt Simulator"
          theme="blue"
          description={
            <p>
              Start from today’s debt and drive it for fifty years. Set the interest rate, growth and the primary balance (the
              budget excluding interest), then add shocks and a risk premium.
            </p>
          }
        />
        <DebtSimulator />
        <DeepDive title="The Arithmetic of Debt" accentColor="blue">
          <p>
            Write debt as a share of GDP, b. Each year interest raises the debt by a factor of 1 + r, growth raises GDP by a factor
            of 1 + g, and the primary balance pays some off: b′ = b(1 + r)/(1 + g) − pb. The debt ratio is steady when the primary
            surplus equals b(r − g)/(1 + g). With debt at 100% of GDP, every point by which r exceeds g needs about a point of GDP
            in primary surplus just to stand still.
          </p>
          <p>
            Nothing in the arithmetic says where a crisis begins. Japan’s debt passed 200% of GDP without one, because its rates
            stayed near zero and its debt is mostly owned at home. Greece’s crisis in 2010 began near 130%. Markets care about
            whether a government can and will raise the surpluses needed, which is why the risk premium slider matters: if
            lenders lose faith, higher rates raise the debt, which raises rates.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="r Versus g"
          theme="blue"
          description={
            <p>
              The 10-year Treasury yield against nominal GDP growth, every year since 1954. Which was bigger, and for how long?
            </p>
          }
        />
        <RMinusG />
        <DeepDive title="Blanchard’s Question" accentColor="blue">
          <p>
            In his presidential address to the American Economic Association in January 2019, “Public Debt and Low Interest
            Rates”, Olivier Blanchard pointed out that the safe interest rate had been below the growth rate for most of US
            history since 1950, and argued that public debt might therefore have no fiscal cost. Debt could be rolled over
            indefinitely without ever raising taxes.
          </p>
          <p>
            The argument depended on r staying below g. From 2022 the 10-year yield rose above 4%, and in fiscal 2025 federal net
            interest outlays reached about $970 billion, more than the $917 billion spent on national defence (Treasury, Combined
            Statement for fiscal 2025). Whether r − g stays negative is now one of
            the central open questions in fiscal policy, and nobody knows the answer.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>US debt held by the public is near 100% of GDP, close to its 1946 peak.</li>
          <li>After 1946 the US grew out of its debt rather than repaying it, helped by inflation and low interest rates.</li>
          <li>The debt ratio is stable when the primary surplus equals b(r − g)/(1 + g); when r &lt; g even small deficits can be stable.</li>
          <li>When r &gt; g the needed surplus grows with the debt, and risk premiums can turn a slow problem into a fast one.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/macroeconomics/fiscal-policy" className="text-module hover:underline">
            Fiscal Policy
          </Link>{' '}
          for what deficits buy, and{' '}
          <Link href="/bubbles-and-panics" className="text-module hover:underline">
            Bubbles and Panics
          </Link>{' '}
          for how confidence can collapse.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
