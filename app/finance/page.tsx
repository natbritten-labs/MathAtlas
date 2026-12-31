import type { Metadata } from 'next';
import { FinanceRoom } from '@/components/Finance/Room/FinanceRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FinanceIcon } from '@/components/shared/ModuleIcons';
import { FINANCE_PAGES } from '@/lib/finance-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('finance'),
  description:
    'Change a mortgage rate, price a bond and combine stocks in a portfolio. Explore how compounding, diversification and leverage affect risk.',
  ...moduleShareMetadata('finance'),
};

export default function FinanceOverview() {
  return (
    <ModuleOverviewLayout name="Finance" route="/finance" accentColor="purple" icon={<FinanceIcon size={64} />} pages={FINANCE_PAGES} room={<FinanceRoom />}>
      <p className="text-lg text-foreground/80">
        Finance asks two questions. What is money tomorrow worth today? And what is risk worth? The first leads from compound interest to mortgages, bonds and the price of a share. The second leads to
        diversification, options and the question of how much to bet. Work through both with <strong>{demoCount(getModule('finance'))} interactive demonstrations</strong>, each computed live in your
        browser, many on real data.
      </p>
      <p className="text-foreground/80 mt-3">
        Some of the answers are exact. A loan payment follows from one formula, and an option has a definite price even when nobody knows where the share is going. Others are open arguments, such as whether
        market prices are right. The lessons say which is which.
      </p>
      <p className="text-foreground/80 mt-3">
        This is education, not financial advice. The inputs are round numbers for you to change, and past returns say what happened, not what will.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/macroeconomics">Macroeconomics</ModuleLink> for how central banks set interest rates, <ModuleLink href="/bubbles-and-panics">Bubbles and Panics</ModuleLink> for markets
        that run away, <ModuleLink href="/probability">Probability</ModuleLink> for random walks and the central limit theorem, <ModuleLink href="/statistics">Statistics</ModuleLink> for testing a claim
        against data, <ModuleLink href="/optimization">Optimization</ModuleLink> for the method behind the efficient frontier, <ModuleLink href="/game-theory">Game Theory</ModuleLink> for prices set by people
        watching each other, and <ModuleLink href="/diff-equations">Differential Equations</ModuleLink> for continuous growth.
      </p>
    </ModuleOverviewLayout>
  );
}
