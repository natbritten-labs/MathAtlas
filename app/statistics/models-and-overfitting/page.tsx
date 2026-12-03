import React from 'react';
import type { Metadata } from 'next';
import { StatisticsPageLayout } from '@/components/Statistics/StatisticsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WigglyCurves } from '@/components/Statistics/Models/WigglyCurves';
import { JunkPredictors } from '@/components/Statistics/Models/JunkPredictors';
import { ColdMorning } from '@/components/Statistics/Models/ColdMorning';

export const metadata: Metadata = {
  title: 'Models and Overfitting | Statistics | MathAtlas',
  description:
    'A model with enough knobs can fit any data perfectly and then predict the next observation terribly. Bend a polynomial until it threads every point, feed a regression junk until R² reaches 1, watch cross-validation see through both, and fit logistic regression to the O-ring data from the flights before Challenger.',
};

export default function ModelsAndOverfittingPage() {
  return (
    <StatisticsPageLayout slug="models-and-overfitting">
      <PageHeader title="Models and Overfitting" theme="teal">
        <p>
          A model with enough knobs can fit any data perfectly, and then predict the next observation terribly. The
          tension in all modelling is between fitting what you have seen and predicting what you have not. This lesson
          lets you overfit on purpose, shows the tool that catches it, and ends with a real dataset where the right
          chart and the right model mattered.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Wiggly Curves"
          theme="teal"
          description={
            <p>
              Drag the degree from 0 to 15 and watch the training error fall all the way while the test error falls
              and then climbs. Press New noise several times at a high degree and again at degree 1, then play the
              five folds of cross-validation.
            </p>
          }
        />
        <WigglyCurves />
        <DeepDive title="Bias, Variance and Cross-Validation" accentColor="teal">
          <p>
            A polynomial of degree d has d + 1 coefficients to adjust, and every polynomial of degree d is also one of
            degree d + 1 with the last coefficient set to zero. So the best fit of the higher degree can never be
            worse on the training points: training error falls with every knob added, and reaches zero when there are
            as many coefficients as points. For that reason it cannot be used to choose the model. It always votes
            for the most flexible one.
          </p>
          <p>
            What matters is the error on a new observation. For squared error at a given x, its average over fresh
            training sets and fresh noise splits into three parts: expected prediction error = bias² + variance +
            noise. <em>Bias</em> is how far the average fitted curve sits from the truth, and it is large for a model
            too stiff to take the right shape. <em>Variance</em> is how much the fitted curve moves from one training
            set to the next, and it grows with flexibility. The noise term is the variance of the observation itself,
            and no model removes it. The U in the test-error curve is bias falling while variance rises. More data
            shrinks the variance of every model, so the bottom of the U moves towards more flexible ones.
          </p>
          <p>
            Cross-validation estimates prediction error without spending any data on a separate test set. Split the
            data into k folds; hold each fold out in turn, fit to the rest, and predict the held-out points; average
            the squared errors. The modern formulation is due to Mervyn Stone (1974) and Seymour Geisser (1975). The
            amber curve in the chart uses only the training points, yet it tracks the test curve, and its minimum is
            the degree to choose. A test set must stay out of every choice. Once it has been used to pick a degree it
            has become training data, and its error is no longer an honest estimate.
          </p>
          <p>
            One practical matter: the fits here are computed in a basis of Chebyshev polynomials, which are orthogonal
            on the interval, and solved by an orthogonal (QR) factorisation. The same polynomial written in raw
            powers 1, x, x², …, x<sup>15</sup> has columns so nearly parallel that a degree-15 least-squares fit
            loses most of its digits to rounding. The basis changes the arithmetic, not the fitted curve.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Junk Predictors"
          theme="teal"
          description={
            <p>
              Add junk predictors one at a time and watch the R² gauge click upwards every time, then reveal how the
              model does on fresh data. Switch to the second world, where nothing is real, and let the computer
              choose.
            </p>
          }
        />
        <JunkPredictors />
        <DeepDive title="R², Its Penalised Cousins, and Stepwise Selection" accentColor="teal">
          <p>
            R² = 1 − RSS/TSS is the share of the variation in the response that the fitted model accounts for, where
            RSS is the residual sum of squares and TSS the total sum of squares about the mean. Adding a predictor
            can only lower RSS or leave it alone, since the old model is the new one with a coefficient of zero. So
            R² never decreases, whatever is added. With an intercept and n − 1 predictors there are as many
            coefficients as observations, and any data at all can be fitted exactly.
          </p>
          <p>
            Several criteria charge a price for each parameter. Adjusted R² replaces the two sums of squares with
            variance estimates, 1 − (RSS/(n − p − 1))/(TSS/(n − 1)) for p predictors, and goes down when a predictor
            lowers RSS by less than one would expect from noise. Hirotugu Akaike’s information criterion (1973–74),
            AIC = 2k − 2 ln L for a model with k parameters and maximised likelihood L, estimates relative
            out-of-sample fit; lower is better. Gideon Schwarz’s BIC (1978) is k ln n − 2 ln L, a heavier penalty
            once n exceeds 7. Both are large-sample approximations. In the demo, with only 40 observations, they
            favour small models at first and then break down as the number of predictors approaches n, which is why
            the fresh data, and not any formula, is called the judge.
          </p>
          <p>
            Stepwise selection automates the adding of predictors, and its output looks like an ordinary regression
            table. It is not one. Each p-value in the table is computed as if that predictor had been chosen in
            advance, when it was in fact the best of thirty. The same data chose the model and then tested it, so the
            usual p-values and intervals are no longer valid (see also: When Tests Mislead). With thirty useless
            candidates tested at 5%, at least one gets in about 79% of the time, since 1 − 0.95<sup>30</sup> ≈ 0.79.
          </p>
          <p>
            Cross-validation gives an honest verdict only if the whole procedure is repeated inside each fold: the
            search is run again on the training folds, and the model it finds is scored on the fold it never saw. In
            simulations of the second world this kept no predictors about four times in five. It is still an estimate
            and is sometimes fooled. The other standard remedy is regularisation, such as ridge regression and the
            lasso, which shrinks coefficients towards zero instead of choosing among them (see also the Machine
            Learning module).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Cold Morning"
          theme="teal"
          description={
            <p>
              Step through the four views from left to right, then drag the temperature marker from 70 °F down to 31
              °F. Run the bootstrap, and tap or drag flights to see how much the conclusion depends on any one of
              them.
            </p>
          }
        />
        <ColdMorning />
        <DeepDive title="Challenger and Logistic Regression" accentColor="teal">
          <p>
            On 28 January 1986 the space shuttle Challenger was launched at about 31 °F, far colder than any earlier
            flight. It broke apart 73 seconds after launch, killing its crew of seven. The Rogers Commission (1986)
            found that an O-ring seal in a solid rocket booster had failed in the cold, and it criticised the decision
            process, including the analysis of the temperature data. The statistical re-analysis used here is by
            Siddhartha Dalal, Edward Fowlkes and Bruce Hoadley (Journal of the American Statistical Association,
            1989), and Edward Tufte’s account made the chart that was not drawn famous. Of the 23 earlier flights, 7
            showed O-ring distress and 16 did not. All 16 undamaged flights were launched at 66 °F or warmer, and all
            4 flights below 65 °F were damaged.
          </p>
          <p>
            A yes/no outcome needs a model whose predictions stay between 0 and 1. Logistic regression makes the{' '}
            <em>log-odds</em> a straight line in the predictor: ln(p/(1 − p)) = a + b·t, which is the same as p = 1/(1
            + e<sup>−(a + b·t)</sup>). The logistic function goes back to Pierre-François Verhulst’s work on
            population growth in the nineteenth century; its use for binary outcomes owes much to Joseph Berkson and
            to David Cox (1958). There is no formula for the best a and b. They are found by maximising the
            likelihood, here by iteratively reweighted least squares: Newton’s method, in which every step is a
            weighted least-squares fit. For these data it settles in a handful of steps at a ≈ 15.04 and b ≈ −0.232
            per °F.
          </p>
          <p>
            Coefficients are differences in log-odds, so e<sup>b</sup> is an odds ratio. Here each degree colder
            multiplies the odds of distress by about e<sup>0.232</sup> ≈ 1.26. The fitted probability is about 0.23
            at 70 °F, about 0.94 at 53 °F, the coldest earlier launch, and above 0.99 at 31 °F. The Wald test divides
            b by its standard error (0.108) and gives p ≈ 0.03; the likelihood-ratio test compares the fitted model
            with one that ignores temperature and gives p ≈ 0.005. The two tests agree only approximately in a sample
            this small, and the likelihood-ratio test is usually the more trustworthy of the pair.
          </p>
          <p>
            The caveats are real. Twenty-three flights is a small sample, and the bootstrap band shows how loosely
            they pin the curve down. The launch temperature of 31 °F is 22 degrees outside the data, where the
            S-shape is an assumption and not something the flights can confirm. The yes/no outcome “any distress” is
            one of several ways the incidents have been coded. And the fitted curve describes an association across
            flights. What the analysis can fairly say is that the evidence in hand pointed towards more risk in the
            cold, not less, and that a chart of all 23 flights would have shown it.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Training error always falls as a model gets more flexible, so it cannot choose the model.</li>
          <li>Prediction error is bias² + variance + noise; cross-validation estimates it by holding data out.</li>
          <li>
            R² never falls when a predictor is added, and a search over many predictors finds “significant” ones in
            pure noise.
          </li>
          <li>
            Logistic regression models a yes/no outcome through its log-odds; plot all the data, including the cases
            where nothing happened.
          </li>
        </ul>
      </SummaryCard>
    </StatisticsPageLayout>
  );
}
