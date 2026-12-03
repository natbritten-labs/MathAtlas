'use client';

import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { VandermondeDemo } from '@/components/Combinatorics/VandermondeDemo';
import { HockeyStickDemo } from '@/components/Combinatorics/HockeyStickDemo';
import { StarsAndBarsDemo } from '@/components/Combinatorics/StarsAndBarsDemo';

export default function IdentitiesPage() {
  return (
    <CombinatoricsPageLayout slug="identities">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Combinatorial Identities
        </h2>
        <p className="text-foreground/80">
          Some of the neatest proofs in mathematics just count the same thing two different ways.
        </p>
      </section>

      {/* Demo 1: Vandermonde's Identity */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Vandermonde&apos;s Identity
        </h2>
        <p className="text-foreground/80 mb-4">
          Set m, n, and k, then slide j to split the committee into j from one group and k-j from the other. The splits add up to C(m+n, k).
        </p>
        <VandermondeDemo />
        <DeepDive title="Vandermonde's Identity" accentColor="orange">
          <p>
            Binomial coefficients satisfy a rich web of identities. The most elegant proofs
            are <strong>combinatorial proofs</strong>: rather than manipulating algebra, we
            show that both sides count the same thing in different ways. This approach often
            reveals the deeper structure behind the identity.
          </p>
          <p>
            <strong>Vandermonde&apos;s identity</strong> states: C(m+n, k) = &Sigma; C(m, j) &middot;
            C(n, k-j). The combinatorial proof: choosing k people from a room of m men and n
            women can be broken down by how many men (j) versus women (k-j) are selected.
            Each split contributes C(m, j) &middot; C(n, k-j) ways.
          </p>
          <p>
            <strong>Key insight:</strong> Vandermonde&apos;s identity is equivalent to the
            convolution identity for generating functions: (1+x)&#x1D50; &middot; (1+x)&#x207F;
            = (1+x)&#x1D50;&#x207A;&#x207F;. Each side&apos;s x&#x1D4F; coefficient gives one
            side of the identity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Hockey Stick */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Hockey Stick Identity
        </h2>
        <p className="text-foreground/80 mb-4">
          Click cells to trace your own hockey stick: the shaft runs down a diagonal and its sum lands at the blade.
        </p>
        <HockeyStickDemo />
        <DeepDive title="The Hockey Stick Identity" accentColor="orange">
          <p>
            The <strong>hockey stick identity</strong> says that the sum of entries along a
            diagonal in Pascal&apos;s triangle equals the entry one step further along the
            adjacent diagonal: C(r, r) + C(r+1, r) + ... + C(n, r) = C(n+1, r+1). In the
            triangle, the summed entries form the &quot;shaft&quot; and the result is the
            &quot;blade&quot; of a hockey stick. Click cells to trace your own hockey stick.
          </p>
          <p>
            <strong>Key insight:</strong> The hockey stick identity follows by telescoping
            Pascal&apos;s rule: C(n+1, r+1) = C(n, r+1) + C(n, r), and then expanding
            C(n, r+1) the same way, unwinding down the diagonal until reaching C(r, r) = 1.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Stars and Bars */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Stars and Bars
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose how many stars and bins, then step through or autoplay every distribution and its star-and-bar string.
        </p>
        <StarsAndBarsDemo />
        <DeepDive title="Stars and Bars" accentColor="orange">
          <p>
            How many ways can n identical objects be distributed among k distinct bins? The{' '}
            <strong>stars and bars</strong> method encodes each distribution as a binary
            string of n stars (objects) and k-1 bars (dividers). The number of such strings
            is C(n+k-1, k-1). This elegant technique reduces distribution problems to
            counting combinations.
          </p>
          <p>
            <strong>Key insight:</strong> Stars and bars gives a bijection between
            distributions and binary strings. The formula C(n+k-1, k-1) counts the
            positions for the k-1 bars among n+k-1 total symbols. This also counts
            multisets of size n from a k-element set.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Combinatorial proofs show two expressions count the same set in different ways.</li>
          <li>Vandermonde&apos;s identity decomposes committee selection by subgroups.</li>
          <li>The hockey stick identity sums diagonals in Pascal&apos;s triangle.</li>
          <li>Stars and bars converts distribution problems into combination counting.</li>
        </ul>
      </section>
    </CombinatoricsPageLayout>
  );
}
