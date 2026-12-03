import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { InsuranceMenu } from '@/components/Economics/LemonsAndSignals/Screening/InsuranceMenu';
import { UnderInsurance } from '@/components/Economics/LemonsAndSignals/Screening/UnderInsurance';
import { NoEquilibrium } from '@/components/Economics/LemonsAndSignals/Screening/NoEquilibrium';

export const metadata: Metadata = {
  title: 'Screening | Lemons and Signals | Economics Atlas',
  description:
    'Rothschild–Stiglitz insurance screening: design a menu of contracts in the insurance plane, see why safe customers end up under-insured, and watch the market fail to find any equilibrium.',
};

export default function ScreeningPage() {
  return (
    <EconomicsPageLayout moduleId="lemons-and-signals" slug="screening">
      <PageHeader title="Screening" theme="orange">
        <p>
          An insurer can’t tell careful drivers from reckless ones, and asking doesn’t help. But it can offer a choice: a cheap
          policy with a big deductible, or a pricier one that covers everything. If the menu is designed well, customers reveal
          their own risk by what they pick. In signaling the informed side moves first; in screening the uninformed side does.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Design an Insurance Menu"
          theme="orange"
          description={
            <p>
              Drag contracts A and B and watch twenty customers choose. Try a single policy for everyone at the average price,
              then build a menu where each type picks a different contract and neither loses money. The Rothschild–Stiglitz button
              shows the answer.
            </p>
          }
        />
        <InsuranceMenu />
        <DeepDive title="The Insurance Plane" accentColor="orange">
          <p>
            Michael Rothschild and Joseph Stiglitz drew insurance this way in 1976. Each point is a pair of outcomes: your wealth
            if nothing happens, and your wealth after the accident. Without insurance you sit at the endowment, far from the 45°
            line of full insurance. Buying cover moves you up and to the left: you pay the premium in both states and receive the
            payout in the bad one.
          </p>
          <p>
            Each type has a <em>fair-odds line</em> of contracts on which an insurer breaks even when selling to that type alone,
            steeper for safe customers because their cover is cheaper to provide. Each type’s indifference curves are steeper too
            for the safe, since they care less about the accident state. A risk-averse customer offered a fair price buys full
            cover; that is where her indifference curve is tangent to her fair-odds line on the 45° line.
          </p>
          <p>
            Offer one price to everyone, set for the average customer, and the safe customers may find it a bad deal and walk
            away, leaving only the risky ones: the lemons problem again, now called adverse selection in insurance.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Why Safe Customers Are Under-Insured"
          theme="orange"
          description={
            <p>
              In the separating menu, slide the high-risk customers’ accident chance up and watch the safe customers’ cover
              shrink. The coral curve is the fence their contract must stay behind.
            </p>
          }
        />
        <UnderInsurance />
        <DeepDive title="The Separating Menu" accentColor="orange">
          <p>
            In the Rothschild–Stiglitz equilibrium, competition drives every contract to break even on the customers who buy it.
            High-risk customers get full insurance at their own fair price. Low-risk customers get a contract at their own fair
            price too, but with only partial cover: exactly as much as leaves the high-risk customers indifferent, so they do not
            switch. The deductible is the screening device; it is cheap for a safe customer to accept and expensive for a risky
            one.
          </p>
          <p>
            The high-risk customers are no better off than if their risk were known, yet their presence costs the safe customers
            something real: they cannot buy the full cover they would like at a price that is fair for them. It is an externality
            imposed by one group on another through hidden information, with no one gaining from it. The same self-selection logic
            lies behind airline fare classes, software editions and the many menus firms design to sort customers they cannot tell
            apart.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="When No Equilibrium Exists"
          theme="orange"
          description={
            <p>
              With only a few high-risk customers, press Play and watch the market chase its tail through three acts. Then raise
              the share of high-risk customers until the shaded sliver disappears and the separating menu stands firm.
            </p>
          }
        />
        <NoEquilibrium />
        <DeepDive title="Instability" accentColor="orange">
          <p>
            Rothschild and Stiglitz’s most surprising result was that a competitive insurance market may have no equilibrium at
            all. A pooling contract cannot be one: a rival can always cream-skim it with a contract offering a little less cover
            for a little less money, which appeals only to the safe customers and leaves the pool with the bad risks. And when
            high-risk customers are few, the separating menu cannot be one either: the pooling price is so close to the low-risk
            price that a pooling contract beats the safe customers’ under-insurance, and both types defect to it.
          </p>
          <p>
            The result started a literature on how markets might settle anyway. Charles Wilson (1977) supposed firms anticipate
            that contracts made unprofitable by an entrant will be withdrawn; Hajime Miyazaki (1977) allowed a firm to
            cross-subsidise between contracts in its menu; John Riley (1979) let incumbents react to entrants. Each restores an
            equilibrium by changing what competition means. Stiglitz shared the 2001 Nobel Prize, and this paper was central to
            the citation.
          </p>
          <p>
            See also: <Link href="/game-theory/payoff-matrices" className="text-module hover:underline">Payoff Matrices</Link> in
            the Game Theory module, and{' '}
            <Link href="/economics/consumer-choice/optimal-choice" className="text-module hover:underline">
              Optimal Choice
            </Link>{' '}
            for indifference curves.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Screening lets the uninformed side design a menu so that customers reveal their type by what they choose.</li>
          <li>In the Rothschild–Stiglitz menu, high-risk customers get full cover and low-risk customers get partial cover, both at fair prices.</li>
          <li>The safe customers’ deductible is the price of being believed, and it gets steeper the riskier the others are.</li>
          <li>A pooling contract can always be cream-skimmed, so pooling is never an equilibrium.</li>
          <li>With few high-risk customers, even the separating menu breaks, and the competitive market has no equilibrium at all.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
