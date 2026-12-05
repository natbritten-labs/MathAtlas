import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FireTown } from '@/components/Economics/LemonsAndSignals/MoralHazard/FireTown';
import { Sharecropper } from '@/components/Economics/LemonsAndSignals/MoralHazard/Sharecropper';
import { IncentiveTradeoff } from '@/components/Economics/LemonsAndSignals/MoralHazard/IncentiveTradeoff';

export const metadata: Metadata = {
  title: 'Moral Hazard | Lemons and Signals | Economics Atlas',
  description:
    'Hidden actions: a town where insurance erodes care, a sharecropper whose crop share trades incentives against risk, and the optimal incentive contract of the principal–agent model.',
};

export default function MoralHazardPage() {
  return (
    <EconomicsPageLayout moduleId="lemons-and-signals" slug="moral-hazard">
      <PageHeader title="Moral Hazard" theme="orange">
        <p>
          In the market for lemons, signaling and screening, the hidden thing is a <em>type</em>: a car’s quality, a worker’s
          ability, a driver’s risk. Here it is an <em>action</em>. Once you are insured, do you still lock the door? Once a farmer’s pay no longer depends on the
          harvest, does he still weed the field? When effort can’t be seen, contracts have to reward what can be.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Town That Stopped Taking Care"
          theme="orange"
          description={
            <p>
              Press Play to run the years, then raise the share of each loss the insurer pays. Watch the cyan shields of careful
              owners disappear, the fires multiply, and the break-even premium climb.
            </p>
          }
        />
        <FireTown />
        <DeepDive title="Hidden Action" accentColor="orange">
          <p>
            Insurers named the problem in the nineteenth century: a policy creates a <em>moral hazard</em> when it weakens the
            insured’s reason to avoid the loss. Kenneth Arrow brought the idea into economics in his 1963 paper on medical care,
            and Mark Pauly pointed out in 1968 that it need not be a moral failing at all, just a rational response to prices:
            when a doctor’s visit is free, people make more of them.
          </p>
          <p>
            The demo shows the logic. An owner takes care when the expected saving on her own uninsured share of the loss beats
            her private cost. Full insurance removes that saving entirely, so care vanishes and the fire rate rises from under 9%
            to 20%. A premium calculated from the careful town’s fire record would no longer cover the claims. Insurers respond
            with deductibles and co-payments, which leave part of the loss with the customer: less insurance, but better
            behaviour. The RAND Health Insurance Experiment, which randomly assigned thousands of American families to plans with
            different co-payments from the mid-1970s, found that people with free care used noticeably more of it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Sharecropper"
          theme="orange"
          description={
            <p>
              Choose how much of the crop the farmer keeps and play the seasons. Compare a wage, half and half, and a fixed rent:
              watch how hard he works and how much his income swings with the weather. Then find the best share.
            </p>
          }
        />
        <Sharecropper />
        <DeepDive title="Sharecropping and the Principal–Agent Problem" accentColor="orange">
          <p>
            Sharecropping, where tenant and landlord split the harvest, puzzled economists for a long time. Since the tenant
            keeps only part of each extra bushel, he works less than he would as a renter, so why would anyone choose it? Steven
            Cheung (1969) and Joseph Stiglitz (1974) gave the answer shown here: a fixed rent gives perfect incentives but leaves
            all the weather risk on a tenant who can least afford it, while a wage insures him completely but gives no reason to
            work. A share is a compromise between incentives and insurance.
          </p>
          <p>
            This is the <em>principal–agent problem</em>: a principal (the landlord) wants an agent (the farmer) to work hard, but
            sees only an outcome that depends on effort and on luck. The contract must satisfy two constraints. The agent must be
            willing to sign (participation), and the effort the principal hopes for must be the effort the agent actually chooses
            given the contract (incentive compatibility). The landlord here sets the fixed part of the pay so the farmer is just
            willing to sign, and keeps everything else.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Incentive–Insurance Trade-off"
          theme="orange"
          description={
            <p>
              Here is the landlord’s problem on one chart. Drag the farmer’s share to the top of the gold curve, then make the
              farmer more cautious or the weather wilder and watch the best share fall.
            </p>
          }
        />
        <IncentiveTradeoff />
        <DeepDive title="Holmström’s Contracts" accentColor="orange">
          <p>
            Bengt Holmström’s 1979 paper “Moral Hazard and Observability” set out the general theory. One of its lessons, the{' '}
            <em>informativeness principle</em>, says that pay should depend on any measure that carries information about effort,
            and only on such measures. A salesperson’s bonus should be judged against how the whole market did, because that filters
            out luck the salesperson does not control.
          </p>
          <p>
            In 1987 Holmström and Paul Milgrom showed why simple linear contracts, a salary plus a share of output, are common:
            they are optimal when the agent can adjust effort continuously over time. In that model, with constant risk aversion r,
            normally distributed noise σ, and effort cost c·e²/2 producing a·e, the best share is β* = 1/(1 + rσ²c/a²). Without risk
            (σ = 0) or with a risk-neutral agent (r = 0) the principal sells the whole output to the agent; with more noise or more
            caution, incentives weaken toward a flat wage.
          </p>
          <p>
            Holmström shared the 2016 Nobel Prize with Oliver Hart, whose work on incomplete contracts asks what happens when the
            things that matter cannot be written into a contract at all, so that ownership and control rights take their place.
          </p>
          <p>
            See also:{' '}
            <Link href="/economics/firms-and-markets" className="text-module hover:underline">
              Firms and Markets
            </Link>{' '}
            for the firms these contracts hold together.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Moral hazard is hidden action: insurance and fixed pay weaken the incentive to avoid losses or to work.</li>
          <li>Deductibles and co-payments trade some insurance for better behaviour.</li>
          <li>Incentive pay loads risk onto the agent, who must be compensated for bearing it.</li>
          <li>The best contract balances the two: β* = 1/(1 + rσ²c/a²), below full incentives whenever there is risk.</li>
          <li>Holmström’s informativeness principle: reward any signal that tells you about effort, and filter out luck.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
