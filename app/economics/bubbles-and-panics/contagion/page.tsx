import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { KnockOneOut } from '@/components/Economics/BubblesAndPanics/Contagion/KnockOneOut';
import { RobustYetFragile } from '@/components/Economics/BubblesAndPanics/Contagion/RobustYetFragile';
import { WhoPaysWhom } from '@/components/Economics/BubblesAndPanics/Contagion/WhoPaysWhom';

export const metadata: Metadata = {
  title: 'Financial Contagion | Bubbles and Panics | Economics Atlas',
  description:
    'Banks that lend to each other can pass one failure through the whole system. Knock out a bank and watch the ripples, find the robust-yet-fragile window of connectivity, and trace who pays whom in a clearing network.',
};

export default function ContagionPage() {
  return (
    <EconomicsPageLayout moduleId="bubbles-and-panics" slug="contagion">
      <PageHeader title="Financial Contagion" theme="rose">
        <p>
          Banks lend to one another every day. Those loans spread risk around: a bank with a temporary shortage can borrow from
          one with a surplus, and no single loan is large. But they also connect every bank to every other. If one fails and
          cannot repay, its lenders take losses, and if those losses are big enough they fail too. Whether a network of
          loans absorbs shocks or transmits them turns out to depend, in a surprising way, on how connected it is.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Knock One Out"
          theme="rose"
          description={
            <p>
              Fifty banks, each glowing node a bank and each line a loan. Tap a bank (or use the arrow keys and Enter) to knock
              it out, and watch the losses pulse outward. Then move the connectivity slider to 1, to 3 and to 9, and try again.
            </p>
          }
        />
        <KnockOneOut />
        <DeepDive title="Vulnerable Banks and Cascades" accentColor="rose">
          <p>
            The demo uses the model Prasanna Gai and Sujit Kapadia published in 2010, first as a Bank of England working paper.
            Every bank holds a fifth of its assets as loans to other banks, split equally among its borrowers, and a capital
            buffer of 4%. If a borrower fails it repays nothing. A bank that lends to four others loses a quarter of its
            interbank loans, 5% of its assets, when one of them fails: more than its capital, so it fails too. A bank lending to
            ten others loses only 2%, and survives.
          </p>
          <p>
            So whether a shock spreads depends on whether the vulnerable banks, those with few borrowers, are linked to each
            other in a connected web. This is a percolation problem, like asking whether water can find a path through porous
            rock, and the model borrows its mathematics from Duncan Watts’s 2002 study of cascades on random networks. When the
            vulnerable banks form a giant connected cluster, one failure anywhere in it can bring down the whole cluster.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Robust Yet Fragile"
          theme="rose"
          description={
            <p>
              Thousands of random networks fill in this curve as you watch: how often one failure spreads, and how far. Drag
              across the chart to read off any connectivity. Look for the window where contagion happens, and at its right
              edge. Then change the capital buffer.
            </p>
          }
        />
        <RobustYetFragile />
        <DeepDive title="Haldane’s Robust-Yet-Fragile System" accentColor="rose">
          <p>
            Sparse networks are safe because a shock has nowhere to go. Dense networks are safe because every bank is
            diversified, and almost no single loss can sink it. In between lies a window where contagion is both likely and, when it
            happens, nearly total. Near the right-hand edge of that window, contagion is rare, but when it does break out, it
            still takes almost everything.
          </p>
          <p>
            Andrew Haldane, then at the Bank of England, called this the “robust-yet-fragile” property of financial networks
            in a 2009 speech, “Rethinking the Financial Network.” A system that has absorbed shocks for years can look safest
            just before it fails, because the same links that spread small losses thinly can carry a large one everywhere.
            Daron Acemoglu, Asuman Ozdaglar and Alireza Tahbaz-Salehi made the point precisely in 2015: denser connections help
            against small shocks and hurt against large ones.
          </p>
          <p>
            Earlier, Franklin Allen and Douglas Gale had shown in 2000 that a complete network, where every bank lends to every
            other, withstands a liquidity shock better than a ring, where each bank lends only to its neighbour. The models
            agree that structure matters as much as size, and that buffers of capital shift the danger zone. Raise the capital
            in the demo and watch the window narrow.
          </p>
          <p>
            See also: <Link href="/graph-theory/random-networks" className="text-module hover:underline">Random Networks</Link> in
            the Graph Theory module, where a giant component appears suddenly as links are added.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Who Pays Whom"
          theme="rose"
          description={
            <p>
              Seven banks owe each other money; the arrows run from debtor to creditor. Pick a bank and slide up the loss on its
              outside assets. Watch the arrows slow and turn rose as payments fall short, and the labels mark which wave of
              defaults each failed bank belongs to.
            </p>
          }
        />
        <WhoPaysWhom />
        <DeepDive title="The Clearing Vector" accentColor="rose">
          <p>
            When a bank fails in reality, it rarely repays nothing. It pays what it can, shared among its creditors. But what it
            can pay depends on what it receives, which depends on what other banks can pay, which may depend on what it pays
            them. Larry Eisenberg and Thomas Noe untangled this circularity in 2001. A clearing vector is a list of payments, one
            per bank, in which every bank pays either everything it owes or everything it has, and every bank’s receipts are
            consistent with the others’ payments. They proved such a vector always exists and gave a simple way to find it.
          </p>
          <p>
            Their <em>fictitious default algorithm</em> runs in waves. Assume everyone pays in full and find the banks that
            can’t. Assume those pay all they have, recompute, and find any new banks that now can’t. Repeat until nobody new
            defaults. The waves in the demo are these rounds: the banks in wave two would have survived had wave one paid in
            full.
          </p>
          <p>
            Real crises add more channels: fire sales that depress the prices of assets every bank holds, lenders who stop
            rolling over short-term loans, and depositor runs like those in <Link href="/economics/bubbles-and-panics/bank-runs" className="text-module hover:underline">Bank
            Runs</Link>. In September 2008 the failure of
            Lehman Brothers spread through all of these at once. The network models isolate one channel so that its logic is
            clear.
          </p>
          <p>
            See also: <Link href="/economics/bubbles-and-panics/bank-runs" className="text-module hover:underline">Bank Runs</Link>,
            for the panic that turns a liquidity shortage into a failure.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Interbank loans let one bank’s failure impose losses on its lenders, which can fail in turn, round after round.</li>
          <li>Banks with few counterparties are the weak links: a single default can exceed their capital.</li>
          <li>Contagion is unlikely in sparse networks and in dense ones, but likely and severe in between.</li>
          <li>Near the edge of that window a network is robust yet fragile: shocks are usually absorbed, but rare ones spread almost everywhere.</li>
          <li>The Eisenberg–Noe clearing vector shows how partial payments pass a shortfall through the system in waves of default.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
