'use client';

import { OptimizationPageLayout } from '@/components/Optimization/OptimizationPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { LinearRegressionDemo } from '@/components/Optimization/LinearRegressionDemo';
import { PortfolioOptimizationDemo } from '@/components/Optimization/PortfolioOptimizationDemo';
import { OptimalTransportDemo } from '@/components/Optimization/OptimalTransportDemo';

export default function ApplicationsPage() {
  return (
    <OptimizationPageLayout slug="applications">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Applications of Optimization</h2>
        <p className="text-foreground/80 mb-4">Optimization runs quietly behind everyday tools. Here it fits a line to data, balances an investment portfolio, and finds the cheapest way to move a pile of mass.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Linear Regression</h2>
        <p className="text-foreground/80 mb-4">Press Start GD and watch the line settle onto the data while the path on the loss surface slides into the bottom of the bowl.</p>
        <LinearRegressionDemo />
        <DeepDive title="Linear Regression" accentColor="indigo">
          <p>Optimization is everywhere: machine learning minimizes loss functions, finance maximizes risk-adjusted returns, and logistics minimizes transportation costs. These applications demonstrate optimization in action.</p>
          <p><strong>Linear regression</strong> fits a line to data by minimizing the mean squared error. The loss surface is a convex paraboloid, guaranteeing gradient descent finds the global minimum. Watch the fit improve as GD converges.</p>
          <p><strong>Key insight:</strong> Linear regression is the simplest case of convex optimization in ML. The normal equations give the closed-form solution, but GD scales to millions of data points.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Portfolio Optimization</h2>
        <p className="text-foreground/80 mb-4">Slide the risk tolerance along the efficient frontier and watch the portfolio weights shift. Look for the Min Variance and Max Sharpe points.</p>
        <PortfolioOptimizationDemo />
        <DeepDive title="Portfolio Optimization" accentColor="indigo">
          <p>Markowitz <strong>mean-variance optimization</strong> finds portfolios that maximize expected return for a given level of risk. The <strong>efficient frontier</strong> traces the best possible risk-return tradeoffs.</p>
          <p><strong>Key insight:</strong> Diversification is not just intuition — it is an optimization result. The minimum variance portfolio typically assigns non-zero weight to many assets, reducing risk below any individual asset. <ModuleLink href="/finance/diversification">Diversification</ModuleLink> draws the frontier for four real funds.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Optimal Transport</h2>
        <p className="text-foreground/80 mb-4">Switch between the Nearest, Spread, and Optimal plans and compare their total costs. The optimal plan moves the mass the shortest total distance.</p>
        <OptimalTransportDemo />
        <DeepDive title="Optimal Transport" accentColor="indigo">
          <p><strong>Optimal transport</strong> asks: what is the cheapest way to move mass from one distribution to another? The cost is the total distance times mass moved. The optimal plan minimizes this cost, giving the <strong>Earth Mover&apos;s Distance</strong> between distributions.</p>
          <p><strong>Key insight:</strong> Optimal transport connects to LP duality (Kantorovich formulation), geometry (Wasserstein metric), and machine learning (Wasserstein GANs). It is one of the most active areas of modern applied mathematics.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Linear regression is convex optimization: GD always finds the global MSE minimum.</li>
          <li>Portfolio optimization traces the efficient frontier of risk-return tradeoffs.</li>
          <li>Optimal transport minimizes the cost of moving mass between distributions.</li>
        </ul>
      </section>
    </OptimizationPageLayout>
  );
}
