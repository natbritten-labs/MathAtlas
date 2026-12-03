'use client';

import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PolynomialMultiplierDemo } from '@/components/Combinatorics/PolynomialMultiplierDemo';
import { FibonacciGFDemo } from '@/components/Combinatorics/FibonacciGFDemo';
import { CoinChangeDemo } from '@/components/Combinatorics/CoinChangeDemo';

export default function GeneratingFunctionsPage() {
  return (
    <CombinatoricsPageLayout slug="generating-functions">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Generating Functions
        </h2>
        <p className="text-foreground/80">
          Write a sequence as the coefficients of a power series and counting problems turn into algebra.
        </p>
      </section>

      {/* Demo 1: Polynomial Multiplier */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Polynomial Multiplication as Convolution
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a result coefficient to see which pairs of input coefficients multiply and add to make it.
        </p>
        <PolynomialMultiplierDemo />
        <DeepDive title="Polynomial Multiplication as Convolution" accentColor="orange">
          <p>
            A <strong>generating function</strong> encodes a sequence a&#x2080;, a&#x2081;,
            a&#x2082;, ... as the coefficients of a formal power series: f(x) = a&#x2080; +
            a&#x2081;x + a&#x2082;x&sup2; + ... This algebraic trick transforms counting
            problems into polynomial (or series) arithmetic. Multiplication of generating
            functions corresponds to convolution of sequences.
          </p>
          <p>
            When you multiply two polynomials, each coefficient of the result is a sum of
            products: c&#x2096; = &Sigma; a&#x1D62; &middot; b&#x2096;&#x208B;&#x1D62;.
            This is exactly <strong>convolution</strong>. Click a result coefficient to see
            which pairs of input coefficients contribute to it.
          </p>
          <p>
            <strong>Key insight:</strong> Convolution is the algebraic engine behind
            generating functions. Many counting problems reduce to multiplying generating
            functions and reading off coefficients.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Fibonacci GF */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Fibonacci Numbers via Generating Functions
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the derivation, from the Fibonacci recurrence to an exact formula with the golden ratio.
        </p>
        <FibonacciGFDemo />
        <DeepDive title="Fibonacci Numbers via Generating Functions" accentColor="orange">
          <p>
            The Fibonacci recurrence f&#x2099; = f&#x2099;&#x208B;&#x2081; + f&#x2099;&#x208B;&#x2082;
            translates into an algebraic equation for the generating function F(x). Solving it
            and decomposing into partial fractions yields <strong>Binet&apos;s formula</strong>:
            an exact closed form involving the golden ratio. Step through the derivation.
          </p>
          <p>
            <strong>Key insight:</strong> Generating functions turn recurrences into algebra.
            The recurrence becomes multiplication by x and x&sup2;, which leads to a rational
            function whose partial fraction expansion gives the closed form.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Coin Change */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Coin Change Problem
        </h2>
        <p className="text-foreground/80 mb-4">
          Select your coin denominations and a target amount, and read off how many ways there are to make change.
        </p>
        <CoinChangeDemo />
        <DeepDive title="The Coin Change Problem" accentColor="orange">
          <p>
            How many ways can you make change for a given amount using coins of specified
            denominations? Each denomination contributes a factor 1/(1-x&#x1D48;) to the
            generating function. The coefficient of x&#x207F; in the product gives the
            number of ways to make n cents. Select your denominations and explore.
          </p>
          <p>
            <strong>Key insight:</strong> The factor 1/(1-x&#x1D48;) = 1 + x&#x1D48; +
            x&sup2;&#x1D48; + ... encodes using 0, 1, 2, ... coins of denomination d.
            Multiplying these factors for all denominations produces the generating function
            whose coefficients count the combinations.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Generating functions encode sequences as power series coefficients.</li>
          <li>Polynomial multiplication corresponds to sequence convolution.</li>
          <li>Recurrences translate to algebraic equations solvable in closed form.</li>
          <li>Product-of-series generating functions naturally solve partition-type counting problems.</li>
        </ul>
      </section>
    </CombinatoricsPageLayout>
  );
}
