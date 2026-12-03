'use client';

import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { QuaternionTable } from '@/components/GroupTheory/RemarkableTables/QuaternionTable';
import { Order8Gallery } from '@/components/GroupTheory/RemarkableTables/Order8Gallery';
import { LargerGroupsShowcase } from '@/components/GroupTheory/RemarkableTables/LargerGroupsShowcase';

export default function RemarkableTablesPage() {
  return (
    <GroupTheoryPageLayout slug="remarkable-tables">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Remarkable Tables
        </h2>
        <p className="text-foreground/80">
          Some groups have strikingly beautiful multiplication tables. Each
          color pattern is a fingerprint of its group.
        </p>
      </section>

      {/* Demo 1: Quaternion Group */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Quaternion Group Q8
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the highlight modes. In &quot;ij = k rules&quot; mode,
          the identities ij = k, jk = i and ki = j light up in purple.
        </p>
        <QuaternionTable />
        <DeepDive title="Remarkable Tables" accentColor="teal">
          <p>
            Some groups produce multiplication tables of extraordinary beauty. The color
            patterns in a Cayley table are a fingerprint -- no two non-isomorphic groups
            produce the same pattern. Here we showcase some of the most visually striking
            and mathematically fascinating examples.
          </p>
          <p>
            From the elegant quaternion algebra to the surprising variety among order-8
            groups, these tables reveal structure that formulas alone cannot convey.
          </p>
        </DeepDive>
        <DeepDive title="The Quaternion Group Q8" accentColor="teal">
          <p>
            Hamilton&apos;s quaternions {'{'}&#177;1, &#177;i, &#177;j, &#177;k{'}'} form a
            group of order 8 with the famous rules <span className="font-mono">ij = k</span>,{' '}
            <span className="font-mono">jk = i</span>,{' '}
            <span className="font-mono">ki = j</span>. Switch to &quot;ij = k rules&quot;
            mode to see these identities highlighted in purple.
          </p>
          <p>
            <strong>Key insight:</strong> Q8 is non-abelian (ij &#8800; ji) yet every
            subgroup is normal -- making it a rare &quot;Hamiltonian&quot; group. Its
            multiplication table has a distinctive cross-like pattern that no other
            order-8 group shares.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: All Order 8 Groups */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Five Groups of Order 8
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any of the five tables to expand it. The three abelian tables
          mirror across the diagonal; D4 and Q8 do not.
        </p>
        <Order8Gallery />
        <DeepDive title="The Five Groups of Order 8" accentColor="teal">
          <p>
            There are exactly five groups with 8 elements: three abelian (Z8, Z4&#215;Z2,
            Z2&#179;) and two non-abelian (D4, Q8). Click any table to expand it. Notice
            how the three abelian tables are symmetric while D4 and Q8 are not -- yet D4
            and Q8 have strikingly different patterns from each other.
          </p>
          <p>
            <strong>Key insight:</strong> Order alone does not determine a group. These
            five groups have identical size but completely different algebraic structure,
            visible immediately in their color patterns. The number of groups of order n
            grows rapidly -- order 16 already has 14 groups!
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Larger Groups */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Beyond Order 8
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a thumbnail to compare D5, A4, D6 and Z12, and switch between
          color blocks and labels. Z12 stays symmetric while A4 does not.
        </p>
        <LargerGroupsShowcase />
        <DeepDive title="Beyond Order 8" accentColor="teal">
          <p>
            As groups grow larger, their tables become mesmerizing mosaics. Compare D5
            (pentagon symmetries, order 10) with A4 (tetrahedron rotations, order 12) and
            spot how non-abelian groups create asymmetric, intricate patterns -- while Z12
            remains perfectly symmetric despite its size.
          </p>
          <p>
            <strong>Key insight:</strong> A4 is especially remarkable: it&apos;s the
            smallest group that proves not every group has subgroups of every divisor
            order. A4 has order 12 but no subgroup of order 6, violating the converse
            of Lagrange&apos;s theorem.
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
            <strong>Quaternion group</strong> -- Q8 obeys ij = k, and every subgroup is normal
          </li>
          <li>
            <strong>Classification by order</strong> -- five groups of order 8, five different tables
          </li>
          <li>
            <strong>Visual fingerprints</strong> -- color patterns uniquely identify a group up to isomorphism
          </li>
          <li>
            <strong>Scaling beauty</strong> -- larger groups make ever more intricate patterns
          </li>
        </ul>
      </section>
    </GroupTheoryPageLayout>
  );
}
