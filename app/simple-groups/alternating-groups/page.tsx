'use client';

import { SimpleGroupsPageLayout } from '@/components/SimpleGroups/SimpleGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FiveCubesExplorer } from '@/components/SimpleGroups/FiveCubesExplorer';
import { ClassSumBuilder } from '@/components/SimpleGroups/ClassSumBuilder';
import { ParityCrossings } from '@/components/SimpleGroups/ParityCrossings';

export default function AlternatingGroupsPage() {
  return (
    <SimpleGroupsPageLayout slug="alternating-groups">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Sixty Turns of a Dodecahedron</h2>
        <p className="text-foreground/80">
          Shuffle five objects using an even number of swaps and you get A₅, the smallest simple group that is not
          abelian. You can hold it in your hand: it is exactly the group of turns of a dodecahedron, acting on five
          cubes hidden inside.
        </p>
      </section>

      {/* Demo 1: the five cubes */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">A₅ on the Dodecahedron</h2>
        <p className="text-foreground/80 mb-4">
          Five cubes sit inside the dodecahedron, each in its own colour. Tap any of the 60 turns below and watch where
          the cubes go. Every turn shuffles the five cubes, and the arrows record how.
        </p>
        <FiveCubesExplorer />
        <DeepDive title="Five Cubes, Sixty Turns" accentColor="amber">
          <p>
            A dodecahedron has 20 vertices, and 8 of them can be chosen to form a cube. There are exactly five ways to
            do it, and each vertex belongs to two of the five cubes. Any turn that carries the dodecahedron onto itself
            must carry cubes to cubes, so every turn <strong>permutes the five cubes</strong>. Doing one turn after
            another permutes them by the composite, so this is a homomorphism from the rotation group to S₅.
          </p>
          <p>
            Counting the turns by their axes gives 60. Six axes run through opposite face centres, each with 4
            non-trivial turns (24 in all); ten run through opposite vertices, each with 2 (20); fifteen run through
            opposite edge midpoints, each with a single half-turn (15); and the identity makes 60. The thumbnail rows
            are these classes.
          </p>
          <p>
            Two facts finish the job. Only the identity leaves all five cubes in place, so different turns give
            different permutations. And every turn gives an <em>even</em> permutation: a half-turn swaps two pairs of
            cubes, a third of a turn is a 3-cycle, and a fifth is a 5-cycle. So the 60 turns land one to one on the 60
            even permutations of five things. The rotation group of the dodecahedron is A₅. Felix Klein built his 1884{' '}
            <em>Lectures on the Icosahedron</em> around this group, using it to solve the quintic with transcendental
            functions instead of radicals.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: class sums */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Building a Normal Subgroup</h2>
        <p className="text-foreground/80 mb-4">
          A normal subgroup is a union of whole conjugacy classes. Switch classes on and off and see what you can build:
          the size, whether it divides 60, and whether it is closed. If it is not, the demo shows two turns whose
          composite escapes.
        </p>
        <ClassSumBuilder />
        <DeepDive title="Why A₅ Is Simple" accentColor="amber">
          <p>
            Two turns are <strong>conjugate</strong> when one is the other seen from a different angle: g and hgh⁻¹ turn
            by the same angle about axes that h carries one onto the other. A normal subgroup N satisfies hNh⁻¹ = N for
            every h, so if it contains one turn it contains its whole class. That is why the builder works with classes
            rather than single turns.
          </p>
          <p>
            The classes have sizes 1, 15, 20, 12 and 12. A subgroup must contain the identity, and by Lagrange&apos;s
            theorem its size must divide 60. Adding 1 to any selection of 15, 20, 12 and 12 gives one of 1, 13, 16, 21,
            25, 28, 33, 36, 40, 45, 48 or 60, and only 1 and 60 divide 60. So A₅ has no normal subgroups other than{' '}
            {'{'}e{'}'} and itself: it is simple.
          </p>
          <p>
            In S₅ all 24 five-cycles are conjugate. In A₅ they split into two classes of 12, because the element of S₅
            that would conjugate one class to the other is odd. On the dodecahedron the split is visible: one class turns
            a face by a fifth, the other by two fifths, and no turn of the solid can make a 72° turn look like a 144°
            one. This splitting is what keeps the class sizes awkward enough for the proof to work. Galois knew A₅ was
            simple by 1832.
          </p>
        </DeepDive>
        <DeepDive title="From A₅ to Every Aₙ, and the Quintic" accentColor="amber">
          <p>
            For n ≥ 5 every Aₙ is simple. The standard proof shows that a normal subgroup other than {'{'}e{'}'} must
            contain a 3-cycle, and that all 3-cycles are conjugate in Aₙ once there are at least five points to work
            with, so the subgroup contains every 3-cycle. The 3-cycles generate Aₙ, so the subgroup is everything. In A₄
            the 3-cycles fall into two classes and the argument fails: A₄ has the normal Klein four-group{' '}
            {'{'}e, (12)(34), (13)(24), (14)(23){'}'}.
          </p>
          <p>
            Simplicity has a famous consequence. Galois showed that a polynomial can be solved by radicals exactly when
            its Galois group is <strong>solvable</strong>: built from cyclic groups of prime order. The general quintic
            has Galois group S₅, whose composition factors are Z/2Z and A₅. Because A₅ is simple and not cyclic, S₅ is
            not solvable, and no formula in radicals solves every quintic.
          </p>
          <p>
            A₅ is also the first place two families of simple groups meet: A₅ ≅ PSL(2, 4) ≅ PSL(2, 5), and the next
            simple group by size, PSL(2, 7) of order 168, is of Lie type. The alternating groups go on with |A₆| = 360,
            |A₇| = 2520 and |A₈| = 20,160, which is also the order of PSL(4, 2) ≅ A₈ and of PSL(3, 4), a different group.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: parity as crossings */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Parity as Crossings</h2>
        <p className="text-foreground/80 mb-4">
          Draw a permutation as strings from one row of dots to another and count where they cross. Stack two
          permutations and pull the strings tight: crossings vanish only in pairs.
        </p>
        <ParityCrossings />
        <DeepDive title="Even and Odd Permutations" accentColor="amber">
          <p>
            Drawn with straight strings, a permutation σ has one crossing for each pair i &lt; j with σ(i) &gt; σ(j),
            called an <strong>inversion</strong>. The parity of that count is the <strong>sign</strong> of σ: +1 for
            even, −1 for odd. Swapping two neighbouring endpoints adds or removes exactly one crossing, and any swap of
            two endpoints changes the count by an odd number, so every transposition flips the sign.
          </p>
          <p>
            Stacking σ on top of τ draws the composite with inv(σ) + inv(τ) crossings. Pulling tight straightens each
            string, and whenever one string slides past another the crossings between them change by two. So the
            straight drawing of the composite has the same parity: sgn(στ) = sgn(σ)·sgn(τ). In other words the sign is
            a homomorphism from Sₙ onto {'{'}+1, −1{'}'}.
          </p>
          <p>
            The even permutations are its kernel, the <strong>alternating group Aₙ</strong>. As a kernel it is a normal
            subgroup, and it has index 2, so |Aₙ| = n!/2. It is the only subgroup of index 2 in Sₙ. For n = 5 that is
            the 60 turns of the dodecahedron above, and indeed every turn showed an even permutation of the cubes.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The 60 turns of a dodecahedron permute its five inscribed cubes, and they are exactly A₅.</li>
          <li>Its classes have sizes 1, 15, 20, 12 and 12, and no union of them is a proper normal subgroup.</li>
          <li>Crossings change only in pairs, so parity is a homomorphism and A₅ is its kernel.</li>
        </ul>
      </section>
    </SimpleGroupsPageLayout>
  );
}
