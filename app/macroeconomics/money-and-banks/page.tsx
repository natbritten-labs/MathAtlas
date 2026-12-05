import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LoansCreateDeposits } from '@/components/Macroeconomics/Money/LoansCreateDeposits';
import { MultiplierMyth } from '@/components/Macroeconomics/Money/MultiplierMyth';
import { WhatLimitsLending } from '@/components/Macroeconomics/Money/WhatLimitsLending';

export const metadata: Metadata = {
  title: 'Money and Banks | Macroeconomics | MathAtlas',
  description:
    'How bank loans create deposits, double-entry balance sheets, reserves and quantitative easing, the textbook money multiplier against Federal Reserve data, and what really limits lending.',
};

export default function MoneyAndBanksPage() {
  return (
    <MacroeconomicsPageLayout slug="money-and-banks">
      <PageHeader title="Money and Banks" theme="blue">
        <p>
          Most money is not notes and coins. Of the roughly $23 trillion of M2 in the United States, a little over $2 trillion is cash;
          the rest is bank deposits, numbers in bank ledgers. Where do those numbers come from? Not, mostly, from people
          depositing cash. They are created when banks make loans.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Loans Create Deposits"
          theme="blue"
          description={
            <p>
              Two banks, with their balance sheets written out in full. Make loans, move payments between the banks, let the Fed
              buy bonds, and watch broad money and base money separately.
            </p>
          }
        />
        <LoansCreateDeposits />
        <DeepDive title="Money Creation in the Modern Economy" accentColor="blue">
          <p>
            When a bank lends you $20,000 for a car, it does not hand over someone else’s savings. It credits your account with
            $20,000 and records a loan of $20,000 as an asset. Both sides of its balance sheet grow at once, and the economy has
            $20,000 more money than before. When you repay the loan, the deposit and the loan both disappear. The Bank of
            England put it bluntly in 2014 (Michael McLeay, Amar Radia and Ryland Thomas, “Money creation in the modern
            economy”): “commercial banks create money, in the form of bank deposits, by making new loans.”
          </p>
          <p>
            Reserves are a different kind of money, held only by banks in their accounts at the central bank and used to settle
            payments between them. When your car dealer banks elsewhere, your bank’s reserves move to the dealer’s bank. A bank
            short of reserves borrows them overnight from another bank or from the central bank. The public never holds reserves;
            when the Fed buys bonds from banks in quantitative easing, reserves rise but deposits do not.
          </p>
          <p>
            So what stops banks creating unlimited money? Profitability (a loan must be repaid with interest), regulation
            (capital and liquidity rules), and the demand for loans, which the central bank steers through the interest rate.
            The third demo sets these against the textbook story.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Money Multiplier, Tested"
          theme="blue"
          description={
            <p>
              The textbook says each dollar of reserves supports a fixed multiple of deposits. Set the reserve ratio on the left;
              on the right, the actual ratio of M2 to the monetary base since 1959. Click the chart to read a month.
            </p>
          }
        />
        <MultiplierMyth />
        <DeepDive title="Why the Multiplier Is Backwards" accentColor="blue">
          <p>
            The textbook story runs: the central bank adds reserves, banks lend out the excess, the loans are redeposited, and
            deposits grow to 1/(reserve ratio) times the reserves. Arithmetic guarantees that if banks are always fully lent up
            and the public’s cash habits never change, the ratio of deposits to base money is fixed. Neither assumption holds.
          </p>
          <p>
            In practice causation runs the other way. Banks lend when they find creditworthy borrowers at a profitable rate, and
            the central bank then supplies whatever reserves the system needs to keep its interest rate on target. Before 2008
            the Fed did exactly that through daily open-market operations. Alan Holmes of the New York Fed said so in 1969, and
            Charles Goodhart spent decades arguing it.
          </p>
          <p>
            The data settled it. From September 2008 the Fed expanded the monetary base from under $900 billion to over $4
            trillion by 2014, yet M2 grew at its usual pace and the ratio fell from about 9 to about 3. In March 2020 the Fed cut
            reserve requirements to zero, which in the textbook would make the multiplier infinite. Nothing of the kind happened.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Really Limits Lending"
          theme="blue"
          description={
            <p>
              Set the policy rate, the demand for loans, the bank’s capital and the reserve rules, and see which constraint binds.
              Then switch off reserves on demand to return to the textbook world.
            </p>
          }
        />
        <WhatLimitsLending />
        <DeepDive title="Capital, Liquidity and Runs" accentColor="blue">
          <p>
            Bank capital is the owners’ stake: the cushion that absorbs losses before depositors are hurt. International rules
            agreed in Basel (Basel III, phased in from 2013) require banks to hold common equity of at least 4.5% of
            risk-weighted assets plus buffers, more for the largest banks. Short of capital, a bank must shrink its lending or raise
            new equity, which is why the capital shortfall of 2008 turned a financial crisis into a credit crunch.
          </p>
          <p>
            Banks also borrow short and lend long, which makes them vulnerable to runs: if depositors all want their money at once,
            no bank has it. Deposit insurance, liquidity rules and the central bank’s role as lender of last resort exist because
            of this fragility, which Silicon Valley Bank showed again in March 2023.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>Most money is bank deposits, and banks create deposits when they lend; repaying loans destroys them.</li>
          <li>Reserves are money for banks, used to settle payments between them; quantitative easing creates reserves, not deposits.</li>
          <li>The textbook multiplier assumes banks are reserve-constrained; since 2008 the M2-to-base ratio fell from about 9 to 3.</li>
          <li>Lending is limited by borrowers’ demand at the going interest rate and by bank capital, not by reserves.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/bubbles-and-panics/bank-runs" className="text-module hover:underline">
            Bank Runs
          </Link>{' '}
          for why banks are fragile, and{' '}
          <Link href="/macroeconomics/central-banks" className="text-module hover:underline">
            Central Banks and Interest Rates
          </Link>{' '}
          for how the Fed sets the price of reserves.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
