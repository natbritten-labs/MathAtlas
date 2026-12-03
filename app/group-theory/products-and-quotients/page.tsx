'use client';

import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DirectProductBuilder } from '@/components/GroupTheory/ProductsAndQuotients/DirectProductBuilder';
import { NormalVsNonNormal } from '@/components/GroupTheory/ProductsAndQuotients/NormalVsNonNormal';
import { QuotientCollapse } from '@/components/GroupTheory/ProductsAndQuotients/QuotientCollapse';

export default function ProductsAndQuotientsPage() {
  return (
    <GroupTheoryPageLayout slug="products-and-quotients">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Products & Quotients
        </h2>
        <p className="text-foreground/80">
          Groups can be glued together into bigger groups or squashed into
          smaller ones. Squashing only works along special subgroups.
        </p>
      </section>

      {/* Demo 1: Direct Product */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Direct Product Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose the two factors to build Z<sub>m</sub> × Z<sub>n</sub> as a table of pairs. Each
          product adds the two coordinates separately.
        </p>
        <DirectProductBuilder />
        <DeepDive title="Products & Quotients" accentColor="teal">
          <p>
            Groups can be combined to make bigger groups (direct products) or collapsed to
            make smaller ones (quotient groups). The <strong>direct product</strong> G x H
            pairs elements from two groups. A <strong>quotient group</strong> G/N glues
            together elements in the same coset of a normal subgroup N.
          </p>
        </DeepDive>
        <DeepDive title="Direct Product Builder" accentColor="teal">
          <p>
            Build Z<sub>m</sub> × Z<sub>n</sub> as a grid. Each element is a pair (a, b) and multiplication is
            componentwise modular addition. See how the grid structure reflects the two factors.
          </p>
          <p>
            <strong>Key insight:</strong> Z2 × Z3 is isomorphic to Z6 (since gcd(2,3) = 1).
            But Z2 × Z2 is the Klein four-group V4, which is NOT cyclic -- it has no element
            of order 4.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Normal vs Non-Normal */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Normal vs Non-Normal Subgroups
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a group and a subgroup, then compare its left cosets gH with
          its right cosets Hg. When the two lists match, the subgroup is normal.
        </p>
        <NormalVsNonNormal />
        <DeepDive title="Normal vs Non-Normal Subgroups" accentColor="teal">
          <p>
            A subgroup is <strong>normal</strong> if left and right cosets are the same. Compare
            left cosets gH with right cosets Hg. Only normal subgroups allow quotient construction.
          </p>
          <p>
            <strong>Key insight:</strong> In S3, the subgroup {'{ e, (0 1 2), (0 2 1) }'} of
            rotations is normal (index 2 subgroups are always normal). But {'{ e, (0 1) }'}
            is NOT normal -- its left and right cosets differ.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Quotient Collapse */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Quotient Group Collapse
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose S3 or D4 and a normal subgroup N, then press Collapse! Each
          coset shrinks to a single point, leaving the quotient group G/N.
        </p>
        <QuotientCollapse />
        <DeepDive title="Quotient Group Collapse" accentColor="teal">
          <p>
            Watch the most dramatic visualization in group theory: start with a full Cayley
            diagram, color by cosets of a normal subgroup, then animate the nodes collapsing
            to their coset centroids. The result is the quotient group.
          </p>
          <p>
            <strong>Key insight:</strong> The quotient group G/N &quot;forgets&quot; the
            internal structure of each coset, keeping only how cosets multiply with each
            other. S3/A3 collapses to Z2 -- just &quot;even or odd.&quot;
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Direct product</strong> -- G x H combines two groups into a larger one
          </li>
          <li>
            <strong>Normal subgroup</strong> -- left cosets = right cosets; required for quotients
          </li>
          <li>
            <strong>Quotient group</strong> -- G/N collapses cosets into single elements
          </li>
          <li>
            <strong>The collapse animation</strong> -- visually shows how quotients simplify structure
          </li>
        </ul>
      </section>
    </GroupTheoryPageLayout>
  );
}
