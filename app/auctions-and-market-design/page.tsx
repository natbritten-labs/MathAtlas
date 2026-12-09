import Link from 'next/link';
import type { Metadata } from 'next';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { AuctionsAndMarketDesignIcon } from '@/components/shared/ModuleIcons';
import { AUCTIONS_AND_MARKET_DESIGN_PAGES } from '@/lib/auctions-and-market-design-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Auctions and Market Design | MathAtlas',
  description:
    'Interactive auction theory and market design: English, Dutch and sealed-bid auctions, revenue equivalence, the winner’s curse, optimal reserves, spectrum and ad auctions, VCG, stable matching, school choice, kidney exchange and mechanism design.',
  ...moduleShareMetadata('auctions-and-market-design'),
};

export default function AuctionsAndMarketDesignOverview() {
  return (
    <ModuleOverviewLayout
      name="Auctions and Market Design"
      route="/auctions-and-market-design"
      accentColor="amber"
      icon={<AuctionsAndMarketDesignIcon size={64} />}
      pages={AUCTIONS_AND_MARKET_DESIGN_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Most markets grow up by accident, but some are designed: the auctions that sell radio spectrum and search ads, the
        algorithms that place doctors in hospitals and children in schools, the exchanges that swap kidneys between strangers.
        Explore how their rules turn self-interest into good outcomes through{' '}
        <strong>{demoCount(getModule('auctions-and-market-design'))} interactive demonstrations</strong>, each running the real
        auction or algorithm in your browser.
      </p>
      <p className="text-foreground/80 mt-3">
        The ideas won three Nobel prizes: in 2007 for Leonid Hurwicz, Eric Maskin and Roger Myerson, who laid the foundations of
        mechanism design; in 2012 for Alvin Roth and Lloyd Shapley, for stable allocations and the practice of market design; and
        in 2020 for Paul Milgrom and Robert Wilson, for improving auction theory and inventing new auction formats.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/game-theory" className="text-module hover:underline">
          Game Theory
        </Link>{' '}
        for equilibrium and a first look at auctions and the Gale–Shapley algorithm,{' '}
        <Link href="/social-choice" className="text-module hover:underline">
          Voting and Social Choice
        </Link>{' '}
        for the Gibbard–Satterthwaite theorem on manipulating votes,{' '}
        <Link href="/lemons-and-signals" className="text-module hover:underline">
          Lemons and Signals
        </Link>{' '}
        for markets where one side knows more than the other, and{' '}
        <Link href="/graph-theory" className="text-module hover:underline">
          Graph Theory
        </Link>{' '}
        for the colourings and cycles behind spectrum repacking and kidney exchange.
      </p>
    </ModuleOverviewLayout>
  );
}
