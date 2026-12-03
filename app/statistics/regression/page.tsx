import React from 'react';
import type { Metadata } from 'next';
import { StatisticsPageLayout } from '@/components/Statistics/StatisticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { LeastSquares } from '@/components/Statistics/Regression/LeastSquares';
import { RegressionToTheMean } from '@/components/Statistics/Regression/RegressionToTheMean';
import { LeverageAndInfluence } from '@/components/Statistics/Regression/LeverageAndInfluence';

export const metadata: Metadata = {
  title: 'Regression | Statistics | MathAtlas',
  description:
    'Steer a line through a cloud of points and watch the squares of its misses shrink, see why the children of tall parents are less tall and the best scorers fall back, then drag one point and swing the whole fit.',
};

export default function RegressionPage() {
  return (
    <StatisticsPageLayout slug="regression">
      <PageHeader title="Regression" theme="teal">
        <p>
          Draw the best straight line through a cloud of points. It sounds like one task, but it hides three
          questions: what “best” means, why the best line is always flatter than the one your eye wants to draw, and
          how a single unusual point can drag the whole answer.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Least Squares"
          theme="teal"
          description={
            <p>
              Drag the two handles to make the total area of the squares as small as you can, then press Snap to see
              how close you came. Switch what the line is asked to make small and the same points give a different
              best line.
            </p>
          }
        />
        <LeastSquares />
        <DeepDive title="Why Squares, and What the Line Is" accentColor="teal">
          <p>
            Adrien-Marie Legendre published the method of least squares in 1805: choose the line that makes the sum
            of the squared misses as small as possible. Carl Friedrich Gauss published it in 1809, said he had been
            using it since 1795, and gave it a reason, connecting it with the normal distribution of errors: if the
            misses are independent draws from a normal curve, the least-squares line is the one under which the
            observed data are most probable.
          </p>
          <p>
            Squaring is what makes the problem easy. The total is a quadratic in the slope b and the intercept a, so
            its graph over all lines is a bowl with exactly one lowest point, which is the map in the demo. Setting
            the two derivatives to zero gives a pair of linear equations with a tidy solution: the slope is b = r ·
            s<sub>y</sub> / s<sub>x</sub>, where r is the correlation and s<sub>x</sub> and s<sub>y</sub> are the
            standard deviations, and the line passes through the centre of the cloud, (x̄, ȳ). The same idea,
            seen as dropping a perpendicular onto a subspace, is how it extends to many predictors (see also the
            Linear Algebra and Machine Learning modules: regression as projection).
          </p>
          <p>
            The squares around the flat line at ȳ add up to the total variation in y. The squares around the fitted
            line are what is left over. The fraction removed is exactly r², which is why r² is described as the share
            of the variance of y that the line accounts for. “Accounts for” is a statement about arithmetic, not
            about causes: a high r² says the points lie near a line, not why.
          </p>
          <p>
            The other choices in the demo are equally legitimate answers to different questions. Measuring misses
            sideways gives the line for predicting x from y, which is steeper; the two lines agree only when r is
            ±1. Adding up plain distances instead of squares gives the least-absolute-deviations line, which has no
            formula and must be found by search, but is much less disturbed by a stray value of y. That is the price
            of squaring: a miss ten times as long counts a hundred times as much, so least squares will tilt the
            whole line to appease one distant point. The third demo is about that weakness.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Regression to the Mean"
          theme="teal"
          description={
            <p>
              Drag the band over the tallest parents and see where their children’s average falls, then choose a band
              of children and look back at their parents. On the second tab, give the worst scorers a treatment that
              does nothing and watch them improve.
            </p>
          }
        />
        <RegressionToTheMean />
        <DeepDive title="Galton’s Discovery and the Regression Fallacy" accentColor="teal">
          <p>
            Francis Galton’s paper “Regression towards Mediocrity in Hereditary Stature” (1886) tabulated the
            heights of 928 adult children against those of their 205 pairs of parents. He found that the children of
            tall parents were tall, but less so: on average they deviated from the general average by about
            two-thirds as much as their parents did. The word regression, now attached to every fitted line, began as
            his name for that falling back. The cloud in the demo is simulated, not Galton’s table, so that you can
            change the correlation.
          </p>
          <p>
            The arithmetic is short. Measure both heights in standard deviations from their means. If parent and
            child have correlation r, then among parents who are z standard deviations above average, the children
            average r · z above. Since r is less than 1 for any imperfect relationship, the prediction is always
            closer to the mean than the thing you predicted from. The line most people draw by eye, the SD line with
            slope s<sub>y</sub> / s<sub>x</sub>, would be right only if r were 1. The regression line has slope r
            times that. Run the argument from the children instead and the parents average r · z: there are two
            regression lines, one on each side of the SD line.
          </p>
          <p>
            That symmetry is the proof that nothing causal is going on. Children do not pull their parents towards
            the average. Nor is the population shrinking towards its middle: the spread of each generation is the
            same, because people near the average have children scattered on both sides of it, which replaces the
            extremes that fell back. Regression to the mean is a property of any imperfect correlation, not of
            heredity. Whenever a group is picked for being extreme on one measurement, it will be less extreme, on
            average, on any other measurement that is imperfectly correlated with the first.
          </p>
          <p>
            The regression fallacy is to explain the falling back by a cause. The “sophomore slump” of a brilliant
            first season is one example. Daniel Kahneman discussed another: a flight instructor who noticed that
            trainees praised for an excellent manoeuvre usually did worse next time, and those shouted at for a bad
            one usually did better, and who concluded that praise harms and punishment helps. Uncontrolled
            before-and-after studies are the most consequential case, because patients are often enrolled when they
            are at their worst, and would on average have improved with no treatment at all. The cure is a control
            group chosen in the same way and left untreated (see also: Designing Experiments).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Leverage and Influence"
          theme="teal"
          description={
            <p>
              Drag the rose point up and down in the middle of the cloud, then far out to one side, and compare how
              much the line moves. Try Anscombe’s four sets, which share one fitted line, and look at the residual
              plot under each.
            </p>
          }
        />
        <LeverageAndInfluence />
        <DeepDive title="Leverage, Cook’s Distance and What the Bands Assume" accentColor="teal">
          <p>
            The leverage of point i is h<sub>i</sub> = 1/n + (x<sub>i</sub> − x̄)<sup>2</sup> / S<sub>xx</sub>, where
            S<sub>xx</sub> is the sum of the squared deviations of the x values from their mean. It depends only on
            x, not on y: it measures how far out the point sits, and so how much a change in its y would move the
            fitted value there. Leverages lie between 1/n and 1 and add up to 2, the number of coefficients fitted.
            At leverage 1 the line is forced through the point, which is what happens in Anscombe’s fourth set.
          </p>
          <p>
            Leverage is potential. Influence needs both leverage and a large residual: a point far out in x that
            agrees with the trend changes little, and a point far off the line near x̄ can only shift it slightly.
            R. D. Cook’s distance (1977) combines the two into one number, which equals the total squared change in
            all the fitted values when the point is deleted, on the scale of the noise. The studentised residual in
            the demo judges each point against a line fitted without it, because an influential point pulls the line
            towards itself and so hides its own residual.
          </p>
          <p>
            The confidence band answers “where is the true line?” and the prediction band answers “where will a new
            observation fall?”. The second is wider because a new observation carries its own noise on top of the
            uncertainty about the line, and it does not shrink to nothing however much data you collect. Both flare
            away from x̄, because an error in the slope matters more the further you go, and beyond the data they
            also rest on the untested hope that the line stays straight. Extrapolation is where regression is least
            trustworthy.
          </p>
          <p>
            The standard errors and both bands assume a linear relationship, independent errors, constant variance
            and, for small samples, roughly normal errors. The residual plot is the tool for checking them: it
            should look like a formless horizontal band. Curvature (Anscombe’s second set) means the straight line is
            the wrong model; a fan means the noise grows with the fitted value, so the bands are too narrow at one
            end and too wide at the other. The robust line in the demo is the Theil–Sen line, whose slope is the
            median of the slopes between every pair of points. An unusual point is not necessarily a wrong one, so a
            disagreement between the robust line and least squares is a reason to look at the data, not a licence to
            delete from it.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>The least-squares line minimises the total squared vertical miss; it has slope r · s<sub>y</sub> / s<sub>x</sub> and passes through (x̄, ȳ).</li>
          <li>Whenever a correlation is imperfect, extreme cases are followed by less extreme ones, in both directions and with no cause needed.</li>
          <li>A point far from x̄ has leverage, and one point with leverage and a large residual can decide the slope by itself.</li>
          <li>Plot the residuals before trusting a fit, and trust it least beyond the range of the data.</li>
        </ul>
      </SummaryCard>
    </StatisticsPageLayout>
  );
}
