'use client';

import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SylowSubgroupFinder } from '@/components/GroupTheory/SylowTheorems/SylowSubgroupFinder';
import { SylowCountingVerifier } from '@/components/GroupTheory/SylowTheorems/SylowCountingVerifier';
import { ConjugacyAnimator } from '@/components/GroupTheory/SylowTheorems/ConjugacyAnimator';

export default function SylowTheoremsPage() {
  return (
    <GroupTheoryPageLayout slug="sylow-theorems">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Sylow Theorems
        </h2>
        <p className="text-foreground/80">
          Lagrange&apos;s theorem says which subgroup sizes are possible. The
          Sylow theorems promise that subgroups of prime-power size really
          exist, and count them.
        </p>
      </section>

      {/* Demo 1: Finder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Sylow Subgroup Finder
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a group and a prime p to highlight its Sylow p-subgroups on the
          Cayley diagram. Click between them to see where each one sits.
        </p>
        <SylowSubgroupFinder />
        <DeepDive title="Sylow Theorems" accentColor="teal">
          <p>
            Lagrange&apos;s theorem tells us what subgroup orders are <em>possible</em>.
            The <strong>Sylow theorems</strong> go further: for prime-power orders, they
            guarantee subgroups <em>exist</em>, constrain how many there can be, and reveal
            that they are all conjugate to each other.
          </p>
          <p>
            If |G| = p<sup>k</sup> · m where p does not divide m, a <strong>Sylow p-subgroup</strong> has
            order p<sup>k</sup>. The three Sylow theorems say: (1) at least one exists, (2) all are
            conjugate, and (3) the count n<sub>p</sub> divides m and satisfies n<sub>p</sub> = 1 mod p.
          </p>
        </DeepDive>
        <DeepDive title="Sylow Subgroup Finder" accentColor="teal">
          <p>
            Select a group and a prime p. All Sylow p-subgroups are highlighted on the Cayley
            diagram. Toggle between them to see how they sit inside the group.
          </p>
          <p>
            <strong>Key insight:</strong> When there is only one Sylow p-subgroup, it must
            be normal (conjugation cannot move it anywhere else). This is a powerful tool
            for proving a group is not simple.
          </p>
          <p>
            <strong>Unique = normal</strong> -- if n<sub>p</sub> = 1, the Sylow p-subgroup is normal; when 1 &lt; p<sup>k</sup> &lt; |G| this is a proper nontrivial normal subgroup, so G is not simple
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Counting */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Counting Verification
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a group and check each prime: the number n<sub>p</sub> of Sylow
          p-subgroups must divide |G|/p<sup>k</sup> and leave remainder 1 mod p.
        </p>
        <SylowCountingVerifier />
        <DeepDive title="Counting Verification" accentColor="teal">
          <p>
            Verify the Sylow counting constraints for each prime dividing |G|. The number
            n<sub>p</sub> of Sylow p-subgroups must divide |G|/p<sup>k</sup> and be congruent to 1 mod p.
          </p>
          <p>
            <strong>Key insight:</strong> These counting constraints are often enough to
            determine n<sub>p</sub> exactly. For S3 (order 6 = 2 · 3): n<sub>3</sub> must divide 2 and equal
            1 mod 3, so n<sub>3</sub> = 1. The unique Sylow 3-subgroup is the rotation subgroup.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Conjugacy */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Conjugacy of Sylow Subgroups
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a group, a prime and two Sylow subgroups, then press Find
          conjugator. It finds an element g with gPg⁻¹ = Q.
        </p>
        <ConjugacyAnimator />
        <DeepDive title="Conjugacy of Sylow Subgroups" accentColor="teal">
          <p>
            Pick two Sylow p-subgroups and find an element g that conjugates one to the other:
            gPg⁻¹ = Q. This is Sylow&apos;s second theorem in action -- all Sylow p-subgroups
            are &quot;the same subgroup in different positions.&quot;
          </p>
          <p>
            <strong>Key insight:</strong> Conjugacy means Sylow p-subgroups are
            structurally identical -- they are isomorphic copies of each other positioned
            differently within G. The number of them equals the index [G : N<sub>G</sub>(P)].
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
            <strong>Sylow 1 (existence)</strong> -- a subgroup of each prime-power order p<sup>k</sup> dividing |G| exists
          </li>
          <li>
            <strong>Sylow 2 (conjugacy)</strong> -- all Sylow p-subgroups are conjugate; structurally identical
          </li>
          <li>
            <strong>Sylow 3 (counting)</strong> -- n<sub>p</sub> divides |G|/p<sup>k</sup> and n<sub>p</sub> = 1 mod p
          </li>
          <li>
            <strong>Unique = normal</strong> -- if n<sub>p</sub> = 1, the Sylow p-subgroup is normal
          </li>
        </ul>
      </section>
    </GroupTheoryPageLayout>
  );
}
