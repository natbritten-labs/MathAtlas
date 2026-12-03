import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BankDoor } from '@/components/Economics/BubblesAndPanics/BankRuns/BankDoor';
import { PayoffOfWaiting } from '@/components/Economics/BubblesAndPanics/BankRuns/PayoffOfWaiting';
import { TippingPoint } from '@/components/Economics/BubblesAndPanics/BankRuns/TippingPoint';

export const metadata: Metadata = {
  title: 'Bank Runs | Bubbles and Panics | Economics Atlas',
  description:
    'The Diamond–Dybvig model of bank runs: a sound bank fails when enough depositors fear that others will withdraw. Raise the panic until the bank tips, then calm it with deposit insurance.',
};

export default function BankRunsPage() {
  return (
    <EconomicsPageLayout moduleId="bubbles-and-panics" slug="bank-runs">
      <PageHeader title="Bank Runs" theme="rose">
        <p>
          A bank takes deposits that savers can withdraw at any moment and lends them out for years. That is useful: savers
          get easy access to their money and borrowers get long-term funding. But it means no bank can repay all its
          depositors at once. If enough of them believe others are about to withdraw, it becomes sensible for each to
          withdraw first, and the belief makes itself true. In 1983 Douglas Diamond and Philip Dybvig showed how a perfectly
          sound bank can fail this way.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Day at the Bank"
          theme="rose"
          description={
            <p>
              Press Play to open the bank. Gold depositors need their money today; grey ones don’t, and stay home unless they
              get worried. Raise the panic a point at a time and watch the line, the sign and the gauge of what the bank can
              still pay. Then start a new day with deposit insurance.
            </p>
          }
        />
        <BankDoor />
        <DeepDive title="The Diamond–Dybvig Model" accentColor="rose">
          <p>
            Diamond and Dybvig start with savers who don’t yet know when they will need their money. Some will need it soon,
            some can wait. Investments in long-term projects pay well if left alone but lose value if cut short. On their own,
            each saver would have to choose between a safe, low return and a risky bet on not needing the cash. A bank pools
            them: because only a predictable fraction need their money early, it can hold a little cash, invest the rest, and
            offer everyone a deposit that pays a decent amount on demand. This is liquidity transformation, and it is why banks
            exist.
          </p>
          <p>
            The same contract creates two equilibria. If patient depositors expect others to leave their money in, they leave
            theirs, and everyone is better off. If they expect a run, they run, because the bank can only meet early
            withdrawals by selling its projects at a loss, and those who wait would be left with less, or nothing. Nothing about
            the bank’s investments decides which equilibrium happens. Any event that makes depositors expect a run, a rumour, a
            bad headline, a long queue, can trigger one.
          </p>
          <p>
            Diamond and Dybvig shared the 2022 Nobel Memorial Prize in Economic Sciences with Ben Bernanke, whose research
            showed how the bank failures of the early 1930s deepened the Great Depression.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="When Does Running Pay?"
          theme="rose"
          description={
            <p>
              Drag the dashed line to say what share of depositors you expect to withdraw today, and compare what you would get
              for withdrawing (rose) and for waiting (teal). Find where they cross. Then raise the fire-sale value, lower the
              promise, or switch on a policy.
            </p>
          }
        />
        <PayoffOfWaiting />
        <DeepDive title="Insurance, Suspension and the Lender of Last Resort" accentColor="rose">
          <p>
            The run equilibrium exists because waiting pays less than running once enough others run. Remove that and the run
            disappears. Diamond and Dybvig analysed two ways.
          </p>
          <p>
            <strong>Suspension of convertibility</strong>: the bank announces it will stop paying out once a set share of
            deposits has been withdrawn. Those who wait are then sure to be paid, so no one who can wait has a reason to run.
            American banks and clearinghouses did suspend cash payments in the panics of the nineteenth and early twentieth
            centuries. It works perfectly only if the bank knows how many depositors genuinely need cash; otherwise some who do
            are turned away.
          </p>
          <p>
            <strong>Deposit insurance</strong>: a guarantee that depositors will be paid whatever happens. If it is credible,
            nobody runs, and in the model the guarantee never has to be paid. The United States created federal deposit
            insurance in 1933, after thousands of bank failures. A central bank lending freely to solvent banks against good
            collateral, the lender of last resort, plays a similar role. The cost of all these protections is that they can
            weaken depositors’ reasons to watch what their bank does with the money, which is why insured banks are also
            regulated.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Tipping Point"
          theme="rose"
          description={
            <p>
              Raise the panic slowly. On the left, the crowd’s response curve lifts until its calm crossing with the diagonal
              disappears; the gold cobweb shows each round of withdrawals pulling in the next. On the right, the calm branch
              ends at a fold. Then lower the panic again and see what stays.
            </p>
          }
        />
        <TippingPoint />
        <DeepDive title="Why Runs Come Suddenly, and From Northern Rock to SVB" accentColor="rose">
          <p>
            Depositors are not identical. Each has their own guess about the bank and their own nervousness. In the curve on
            the left, that variety smooths the response: a few nervous people withdraw a little early. While the curve stays
            below the diagonal somewhere, those early withdrawals don’t persuade enough others, and the crowd settles. Past the
            fold they do, and the run feeds itself all the way. A small change in mood produces a huge change in outcome, and
            undoing the mood does not undo the run.
          </p>
          <p>
            The classic model has two equilibria and leaves open which one occurs. Stephen Morris and Hyun Song Shin, and later
            Itay Goldstein and Ady Pauzner for banks, showed that if each depositor sees the bank’s health only through slightly
            noisy private information, the multiplicity disappears: there is a single threshold in the bank’s fundamentals below
            which a run happens. This “global games” approach links runs to how sound the bank is, while keeping the
            self-fulfilling amplification.
          </p>
          <p>
            In September 2007 depositors queued outside branches of Northern Rock, a British mortgage lender that had relied on
            short-term market funding and turned to the Bank of England for emergency support. It was the first run on a
            British bank in well over a century, and it ended only when the government guaranteed the bank’s deposits. In
            March 2023 depositors of Silicon Valley Bank, most of whose deposits were above the insured limit, tried to
            withdraw about $42 billion in a single day, largely through online banking; the bank was closed the next morning.
            The mechanism was the one Diamond and Dybvig described, running at the speed of a phone.
          </p>
          <p>
            See also: <Link href="/game-theory/payoff-matrices" className="text-module hover:underline">Payoff Matrices</Link> in
            the Game Theory module, for coordination games with more than one equilibrium.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Banks turn long-term, illiquid investments into deposits payable on demand, which is valuable but leaves them unable to repay everyone at once.</li>
          <li>This creates two equilibria: calm, where only those who need cash withdraw, and a run, where everyone does.</li>
          <li>A run can bring down a sound bank, because each depositor’s fear that others will withdraw is enough to make withdrawing the best choice.</li>
          <li>With varied depositors, runs tip suddenly: a small rise in panic past a threshold sets off a self-reinforcing rush.</li>
          <li>Deposit insurance and suspension of convertibility remove the reason to run; credible insurance need never be paid out.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
