import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Multipliers } from '@/components/Macroeconomics/Fiscal/Multipliers';
import { Stabilisers } from '@/components/Macroeconomics/Fiscal/Stabilisers';
import { CrowdingOut } from '@/components/Macroeconomics/Fiscal/CrowdingOut';

export const metadata: Metadata = {
  title: 'Fiscal Policy | Macroeconomics | MathAtlas',
  description:
    'Spending, transfer and balanced-budget multipliers with every leak and the zero lower bound, automatic stabilisers simulated and in the US deficit since 1929, and crowding out in the market for loanable funds.',
};

export default function FiscalPolicyPage() {
  return (
    <MacroeconomicsPageLayout slug="fiscal-policy">
      <PageHeader title="Fiscal Policy" theme="blue">
        <p>
          In February 2009 Congress passed a stimulus of about $800 billion. In March 2020 it passed $2.2 trillion, and a year
          later another $1.9 trillion. Does a dollar of government spending create more than a dollar of output, or less? And
          who ends up paying for it? Economists have argued about this since Keynes, and the answer depends on circumstances you
          can set below.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Multiplier"
          theme="blue"
          description={
            <p>
              Inject spending and follow it round by round as it becomes income, then spending again, leaking into saving, taxes,
              imports and higher interest rates along the way.
            </p>
          }
        />
        <Multipliers />
        <DeepDive title="What the Evidence Says" accentColor="blue">
          <p>
            Richard Kahn introduced the multiplier in 1931 and Keynes built it into the General Theory (1936). The theory is
            simple; measuring it is hard, because governments spend more precisely when the economy is weak. Researchers use
            natural experiments: military build-ups (Valerie Ramey, Robert Barro), regional differences in federal spending
            (Emi Nakamura and Jón Steinsson, 2014) and the timing of tax changes (Christina and David Romer, 2010).
          </p>
          <p>
            Ramey’s 2019 survey concluded that most US estimates of the spending multiplier lie between 0.6 and 1, possibly
            higher in slumps and at the zero lower bound. Local multipliers, comparing states, come out higher, around 1.5, partly
            because a state does not pay for federal money. Tax multipliers from the Romers’ narrative approach are larger,
            around 2–3, though other methods find less.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Automatic Stabilisers"
          theme="blue"
          description={
            <p>
              Two economies hit by the same shocks, one with taxes and benefits that respond to the cycle and one without. Then
              see the US deficit widen in almost every recession since 1929.
            </p>
          }
        />
        <Stabilisers />
        <DeepDive title="Structural and Cyclical Deficits" accentColor="blue">
          <p>
            When the economy slows, income and payroll taxes fall faster than income, because tax schedules are progressive, and
            spending on unemployment insurance and food assistance rises. No one has to vote for this; it is built into the
            system, which is why it works without the delays of legislation.
          </p>
          <p>
            Economists split the deficit into a cyclical part, which would vanish if the economy were at potential, and a
            structural part, which would not. The Congressional Budget Office publishes both. Since 2016 the US has run large
            deficits even at low unemployment. Almost all of that is structural, set by tax and spending law, including rising
            outlays on Social Security, Medicare and interest, rather than by the cycle.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Crowding Out"
          theme="blue"
          description={
            <p>
              Government borrowing competes with private borrowers for saving. Raise the deficit and see who lends the money: savers,
              foreigners, or no one, as private investment is squeezed.
            </p>
          }
        />
        <CrowdingOut />
        <DeepDive title="When Crowding Out Bites" accentColor="blue">
          <p>
            At full employment, with a central bank keeping inflation on target, extra government borrowing raises real interest
            rates and displaces private investment or draws in foreign capital. In the 1980s the US ran large budget deficits and
            large trade deficits at the same time, the “twin deficits”, as high US interest rates pulled in foreign money and
            pushed up the dollar.
          </p>
          <p>
            In a slump the picture changes. Firms are not investing, savings sit idle, and the central bank wants rates low, so
            government borrowing can use resources that would otherwise go unused. Real interest rates fell through the 2010s even
            as US debt rose, which economists such as Lawrence Summers took as evidence of chronically weak private demand. Higher
            real rates since 2022 have revived worries about crowding out.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>The multiplier is 1/(total leakage per round); taxes, imports, saving and central bank responses all shrink it.</li>
          <li>US evidence puts the spending multiplier around 0.6–1, larger in slumps and at the zero lower bound.</li>
          <li>Automatic stabilisers widen deficits in recessions without legislation and make output steadier.</li>
          <li>At full employment, government borrowing crowds out investment or draws in foreign capital; in slumps it may not.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/cycles-and-chaos" className="text-module hover:underline">
            Cycles and Chaos
          </Link>{' '}
          for the multiplier–accelerator model, and{' '}
          <Link href="/macroeconomics/debt-and-deficits" className="text-module hover:underline">
            Debt and Deficits
          </Link>{' '}
          for where the borrowing adds up.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
