'use client';

import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { AutomorphismAnimator } from '@/components/GaloisTheory/GaloisGroup/AutomorphismAnimator';
import { CayleyTableBuilder } from '@/components/GaloisTheory/GaloisGroup/CayleyTableBuilder';
import { PermutationGroupDemo } from '@/components/GaloisTheory/GaloisGroup/PermutationGroupDemo';

export default function GaloisGroupPage() {
  return (
    <GaloisTheoryPageLayout slug="galois-group">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Galois Group
        </h2>
        <p className="text-foreground/80">
          The roots of a polynomial can be shuffled in ways that no equation with rational
          coefficients can detect. Those shuffles form a group, and its shape decides whether the
          equation can be solved.
        </p>
      </section>

      {/* Demo 1: Automorphism Animator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Automorphisms in Action
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose an extension, then click an automorphism to watch the roots move to their new
          positions. Notice each root only ever lands on a conjugate root.
        </p>
        <AutomorphismAnimator />
        <DeepDive title="Automorphisms in Action" accentColor="purple">
          <p>
          The <strong>Galois group</strong> of a field extension E/F consists of all automorphisms
          of E that fix F pointwise. These are symmetries that shuffle roots of polynomials while
          respecting all arithmetic relations. The structure of this group — whether it is abelian,
          solvable, or simple — controls which equations can be solved by radicals.
          </p>
          <p>
          Roots of a polynomial sit in the complex plane. Each automorphism of the splitting field
          permutes these roots — but not arbitrarily. Automorphisms must send each root to a
          <strong> conjugate root</strong> (one that satisfies the same minimal polynomial).
          Click the buttons below to watch roots animate to their new positions.
          </p>
          <p>
            <strong>Key insight:</strong> An automorphism is completely determined by where it sends
            the generators of the extension. For Q(√2, √3)/Q, every automorphism is
            determined by the choice of sign for √2 and √3 independently, giving
            2 x 2 = 4 automorphisms — the Klein 4-group.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Cayley Table */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cayley Multiplication Table
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a group and click cells to compose two automorphisms (column first, then row), or
          press Reveal All. Compare V<sub>4</sub>, whose table is symmetric, with S<sub>3</sub>, whose table is not.
        </p>
        <CayleyTableBuilder />
        <DeepDive title="Cayley Multiplication Table" accentColor="purple">
          <p>
          The Cayley table encodes the complete multiplication structure of a group. Click cells
          to compose two automorphisms: first apply the column element, then the row element.
          Color patterns in the completed table reveal subgroups, generators, and whether the group
          is abelian (symmetric table) or not.
          </p>
          <p>
            <strong>Key insight:</strong> Compare V<sub>4</sub> (abelian — table is symmetric) with S<sub>3</sub>{' '}
            (non-abelian — table is asymmetric). The S<sub>3</sub> table shows that rs ≠ sr, which is
            exactly why the Galois group of x<sup>3</sup> - 2 is &quot;harder&quot; than that of x<sup>2</sup> - 2 or x<sup>4</sup> - 1.
            Non-commutativity is what ultimately connects to insolvability by radicals.
          </p>
          <p>
            <strong>Group structure controls solvability</strong> — abelian groups give solvable-by-radicals; non-abelian simple groups do not
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Permutation Group */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Embedding in the Symmetric Group
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose an example and click each automorphism to see it as a permutation of the roots.
          Notice how few of the possible permutations are allowed.
        </p>
        <PermutationGroupDemo />
        <DeepDive title="Embedding in the Symmetric Group" accentColor="purple">
          <p>
          Every Galois group acts on the roots as permutations, giving an embedding Gal(E/F)
          ≤ S<sub>n</sub> where n is the number of roots. This embedding may or may not be surjective:
          the Galois group could be the full symmetric group or a proper subgroup.
          </p>
          <p>
            <strong>Key insight:</strong> Algebraic relations between roots constrain which
            permutations are valid automorphisms. For x<sup>4</sup> - 5x<sup>2</sup> + 6 = (x<sup>2</sup>-2)(x<sup>2</sup>-3), the
            Galois group is V<sub>4</sub> inside S<sub>4</sub> (only 4 of the 24 permutations), because an automorphism
            sending √2 to √3 would violate the relation (√2)<sup>2</sup> = 2 ≠ 3 = (√3)<sup>2</sup>.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Automorphisms permute roots</strong> — but only among conjugates</li>
          <li><strong>Cayley table</strong> — symmetric exactly when the group is abelian</li>
          <li><strong>Gal(E/F) ≤ S<sub>n</sub></strong> — often a proper subgroup</li>
          <li><strong>Group structure controls solvability</strong></li>
        </ul>
      </section>
    </GaloisTheoryPageLayout>
  );
}
