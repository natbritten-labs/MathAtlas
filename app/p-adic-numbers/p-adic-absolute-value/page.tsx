'use client';

import { PAdicNumbersPageLayout } from '@/components/PAdicNumbers/PAdicNumbersPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ValuationCalculator } from '@/components/PAdicNumbers/PAdicAbsoluteValue/ValuationCalculator';
import { DistanceComparison } from '@/components/PAdicNumbers/PAdicAbsoluteValue/DistanceComparison';
import { UltrametricInequality } from '@/components/PAdicNumbers/PAdicAbsoluteValue/UltrametricInequality';

export default function PAdicAbsoluteValuePage() {
  return (
    <PAdicNumbersPageLayout slug="p-adic-absolute-value">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The p-adic Absolute Value
        </h2>
        <p className="text-foreground/80">
          The p-adic absolute value measures how many times p divides a number, not how big it
          is. The more factors of p, the smaller the number -- so 1,000,000 is tiny to the
          primes 2 and 5.
        </p>
      </section>

      {/* Demo 1: Valuation Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Valuation Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Enter an integer and pick a prime, then watch p divide out one factor at a time. In
          the bar chart, notice multiples of higher powers of p spiking higher.
        </p>
        <ValuationCalculator />
        <DeepDive title="The p-adic Absolute Value" accentColor="amber">
          <p>
            In everyday mathematics, the absolute value |n| measures how &quot;large&quot; a number is.
            The p-adic absolute value |n|<sub>p</sub> measures something entirely different: how
            divisible n is by the prime p. The more times p divides n, the <em>smaller</em> n
            becomes in the p-adic world. This turns our usual intuition upside down -- the number
            1,000,000 is tiny in the 2-adic and 5-adic worlds because it is highly
            divisible by both 2 and 5.
          </p>
          <p>
            The key tool is the <strong>p-adic valuation</strong> v<sub>p</sub>(n), which counts
            how many times p divides n. From this we define |n|<sub>p</sub> = p<sup>-v<sub>p</sub>(n)</sup>.
            Numbers divisible by high powers of p have tiny p-adic absolute value, while numbers
            coprime to p always have |n|<sub>p</sub> = 1 regardless of how large they are.
          </p>
        </DeepDive>
        <DeepDive title="Valuation Calculator" accentColor="amber">
          <p>
            Explore the p-adic valuation v<sub>p</sub>(n) by entering any integer and selecting a
            prime. Watch the factorization process animate as n is repeatedly divided by p, and see
            how the resulting valuation determines the p-adic absolute value.
          </p>
          <p>
            <strong>Key insight:</strong> The p-adic valuation measures divisibility depth.
            For example, v<sub>2</sub>(24) = 3 because 24 = 2<sup>3</sup> &times; 3, so
            |24|<sub>2</sub> = 1/8. Meanwhile v<sub>2</sub>(15) = 0 because 15 is odd, giving
            |15|<sub>2</sub> = 1. In the 2-adic world, 24 is much &quot;smaller&quot; than 15 --
            the opposite of their real-world ordering.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Distance Comparison */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Distance Comparison
        </h2>
        <p className="text-foreground/80 mb-4">
          Compare the real and p-adic distance heatmaps side by side, and hover over cells for
          exact values. Notice the p-adic blocks: numbers a multiple of p apart sit close
          together.
        </p>
        <DistanceComparison />
        <DeepDive title="Distance Comparison" accentColor="amber">
          <p>
            The p-adic absolute value induces a distance: d<sub>p</sub>(a, b) = |a - b|<sub>p</sub>.
            Compare the familiar real distance with the p-adic distance in these side-by-side
            heatmaps. Notice how the p-adic heatmap reveals striking block patterns -- numbers
            that differ by a multiple of p are close together, while consecutive integers can be
            far apart.
          </p>
          <p>
            <strong>Key insight:</strong> The real distance heatmap shows a smooth gradient
            along the diagonal. The p-adic heatmap is dramatically different: it displays
            self-similar block structure. Numbers that are multiples of p apart (like 3 and 9
            in the 3-adic world) are extremely close, while numbers just 1 apart (like 3 and 4)
            can be far. Closeness means divisibility, not proximity on the number line.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Ultrametric Inequality */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Ultrametric Inequality
        </h2>
        <p className="text-foreground/80 mb-4">
          Enter three integers and compare the real triangle with the p-adic one. Notice that
          the two longest p-adic sides are always equal.
        </p>
        <UltrametricInequality />
        <DeepDive title="Ultrametric Inequality" accentColor="amber">
          <p>
            The p-adic absolute value obeys a property far stronger than the triangle inequality.
            Instead of |x + y| &le; |x| + |y|, we get |x + y|<sub>p</sub> &le; max(|x|<sub>p</sub>, |y|<sub>p</sub>).
            This &quot;ultrametric&quot; property has a remarkable geometric consequence: every
            p-adic triangle is isosceles, with the two longest sides always equal.
          </p>
          <p>
            <strong>Key insight:</strong> The ultrametric inequality means that in p-adic
            geometry, you can never have a &quot;scalene&quot; triangle where all three sides
            differ. If two sides have different lengths, the third must equal the longer one.
            This seemingly bizarre property is the foundation of p-adic topology and leads to
            phenomena like every point of a disk being its center.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Valuation</strong> -- v<sub>p</sub>(n) counts how many times p divides n
          </li>
          <li>
            <strong>Absolute value</strong> -- |n|<sub>p</sub> = p<sup>-v<sub>p</sub>(n)</sup>,
            so highly divisible numbers are small
          </li>
          <li>
            <strong>Distance</strong> -- two numbers are close when their difference has many
            factors of p
          </li>
          <li>
            <strong>Ultrametric inequality</strong> -- every p-adic triangle is isosceles
          </li>
        </ul>
      </section>
    </PAdicNumbersPageLayout>
  );
}
