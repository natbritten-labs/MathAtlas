'use client';

import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ProductSumRuleDemo } from '@/components/Combinatorics/ProductSumRuleDemo';
import { PigeonholeDemo } from '@/components/Combinatorics/PigeonholeDemo';
import { CountingRestrictionsDemo } from '@/components/Combinatorics/CountingRestrictionsDemo';

export default function CountingPrinciplesPage() {
  return (
    <CombinatoricsPageLayout slug="counting-principles">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Fundamental Counting Principles
        </h2>
        <p className="text-foreground/80">
          Two simple rules and one obvious-sounding principle count huge sets without listing a single element.
        </p>
      </section>

      {/* Demo 1: Product & Sum Rule */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Product Rule and Sum Rule
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide the sizes of A and B and watch the grid of pairs grow as m &times; n, while the either-or total grows only as m + n.
        </p>
        <ProductSumRuleDemo />
        <DeepDive title="The Product Rule and Sum Rule" accentColor="orange">
          <p>
            Counting is the foundation of combinatorics. Two simple but powerful rules --
            the <strong>product rule</strong> and the <strong>sum rule</strong> -- let us
            calculate the size of complex sets without listing every element. Combined with
            the <strong>pigeonhole principle</strong>, these tools solve a remarkable range
            of problems.
          </p>
          <p>
            The <strong>product rule</strong> says: if task A can be done in m ways and task B
            in n ways, then doing both tasks in sequence can be done in m &times; n ways. The
            <strong> sum rule</strong> says: if tasks A and B are mutually exclusive, the total
            number of ways to do one or the other is m + n. Adjust the set sizes to see how
            these rules scale.
          </p>
          <p>
            <strong>Key insight:</strong> The product rule multiplies because each choice
            in the first set pairs independently with every choice in the second set. The
            sum rule adds because the two sets are disjoint -- no outcome belongs to both.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Pigeonhole Principle */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Pigeonhole Principle
        </h2>
        <p className="text-foreground/80 mb-4">
          Drop balls into the boxes one at a time and change the number of boxes. Once there are more balls than boxes, some box must hold two.
        </p>
        <PigeonholeDemo />
        <DeepDive title="The Pigeonhole Principle" accentColor="orange">
          <p>
            If you place n + 1 objects into n containers, at least one container must hold
            two or more objects. This seemingly obvious statement -- the{' '}
            <strong>pigeonhole principle</strong> -- is surprisingly powerful. It proves that
            in any group of 13 people, at least two share a birth month; and that in any set
            of 11 integers, at least two have the same last digit.
          </p>
          <p>
            <strong>Key insight:</strong> The pigeonhole principle guarantees existence
            without telling you which box has the collision. Its generalized form says
            that with kn + 1 objects in n boxes, some box has at least k + 1 objects.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Counting with Restrictions */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Counting with Restrictions
        </h2>
        <p className="text-foreground/80 mb-4">
          Set how many letters and digits the plate or password has, then toggle off repetition and watch the count shrink.
        </p>
        <CountingRestrictionsDemo />
        <DeepDive title="Counting with Restrictions" accentColor="orange">
          <p>
            Real counting problems often have constraints: a password must mix letters and
            digits, or a license plate follows a specific format. By breaking the problem into
            independent slots and applying the product rule, we can count the total outcomes
            efficiently. Toggle repetition to see how the count changes when characters
            cannot be reused.
          </p>
          <p>
            <strong>Key insight:</strong> With repetition allowed, each slot has the same
            number of choices (26 letters, 10 digits). Without repetition, available choices
            decrease for each subsequent slot -- this is exactly the falling factorial.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The product rule applies when choices are made in sequence and independently.</li>
          <li>The sum rule applies when choosing between mutually exclusive alternatives.</li>
          <li>The pigeonhole principle guarantees that crowding forces collisions.</li>
          <li>Breaking a problem into independent slots transforms complex counting into multiplication.</li>
        </ul>
      </section>
    </CombinatoricsPageLayout>
  );
}
