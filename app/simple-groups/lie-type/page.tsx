'use client';

import { SimpleGroupsPageLayout } from '@/components/SimpleGroups/SimpleGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DynkinTwister } from '@/components/SimpleGroups/DynkinTwister';
import { PslGrowthPlot } from '@/components/SimpleGroups/PslGrowthPlot';
import { FanoCollineations } from '@/components/SimpleGroups/FanoCollineations';

export default function LieTypePage() {
  return (
    <SimpleGroupsPageLayout slug="lie-type">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Finite Fields: The Foundation
        </h2>
        <p className="text-foreground/80">
          Build matrices from a finite number system, strip away the parts that commute with
          everything, and simple groups fall out. Sixteen infinite families arise this way, and each
          one is drawn by a small picture called a Dynkin diagram.
        </p>
      </section>

      {/* Demo 1: Dynkin diagrams and twisting */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Twisting Dynkin Diagrams
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a diagram, its rank n and a field size q to get a simple group and its exact order. Then
          twist: watch the diagram turn under its symmetry, and see the new family that the turn creates.
        </p>
        <DynkinTwister />
        <DeepDive title="Finite Fields: The Foundation" accentColor="amber">
          <p>
            The groups of Lie type are built from <strong>finite fields</strong>. A finite field
            F<sub>q</sub> exists for every prime power q = pⁿ, and these are the only finite fields up
            to isomorphism. The simplest examples are Z/pZ for p prime, but when n &gt; 1 the
            construction requires adjoining roots of irreducible polynomials over Z/pZ. Every finite
            field has a cyclic multiplicative group of order q − 1, and its structure is exactly the raw
            material needed to build matrix groups.
          </p>
          <p>
            The general linear group GL(n, q) of invertible n × n matrices over F<sub>q</sub> is not
            simple: its scalar matrices form a normal subgroup, and so do the matrices of determinant 1.
            Passing to the <strong>special linear group</strong> SL(n, q) and then dividing out its
            center gives the <strong>projective special linear group</strong> PSL(n, q). This group is
            simple for every n ≥ 2 and every q, except PSL(2, 2) ≅ S₃ and PSL(2, 3) ≅ A₄.
          </p>
        </DeepDive>
        <DeepDive title="Dynkin Diagrams and the 16 Families" accentColor="amber">
          <p>
            Every simple Lie algebra over the complex numbers is described by a{' '}
            <strong>Dynkin diagram</strong>: one node per simple root, joined by one, two or three lines
            according to the angle between the roots, with an arrow pointing toward the shorter root
            when two roots have different lengths. The connected diagrams are the four infinite series
            Aₙ, Bₙ, Cₙ, Dₙ and the five exceptions E₆, E₇, E₈, F₄ and G₂.
          </p>
          <p>
            In 1955 Claude Chevalley showed that each diagram gives a group over every finite field.
            Aₙ gives PSL(n + 1, q), Bₙ the orthogonal group PΩ(2n + 1, q), Cₙ the symplectic group
            PSp(2n, q), Dₙ the orthogonal group PΩ⁺(2n, q), and the exceptional diagrams give G₂(q),
            F₄(q), E₆(q), E₇(q) and E₈(q). The order always has the same shape:
            q<sup>N</sup> times a product of factors qᵈ − 1, divided by the size of a center. Here N
            is the number of positive roots and the exponents d are the degrees of the diagram’s
            Weyl group; the demo shows the formula for each choice.
          </p>
          <p>
            Bₙ and Cₙ have the same order formula. In characteristic 2 they give the same group, but
            when q is odd and n ≥ 3 they are different groups of the same order, a coincidence Emil
            Artin noticed in 1955. Nine diagram types plus seven twisted versions make the{' '}
            <strong>16 families</strong> of simple groups of Lie type.
          </p>
        </DeepDive>
        <DeepDive title="Twisted Groups: Steinberg, Suzuki and Ree" accentColor="amber">
          <p>
            A symmetry of a Dynkin diagram permutes the simple roots and so gives an automorphism of
            the Chevalley group. Combining it with a field automorphism of matching order and taking the
            fixed points gives a new group. Robert Steinberg did this in 1959 for the flips of Aₙ, Dₙ
            and E₆ and for the triality rotation of D₄, producing the unitary groups ²Aₙ(q) =
            PSU(n + 1, q), the orthogonal groups ²Dₙ(q) = PΩ⁻(2n, q), ²E₆(q) and ³D₄(q). Folding the
            diagram along the symmetry shows the shape of the new group’s own root system: Aₙ folds
            to Cₘ or BCₘ, Dₙ to Bₙ₋₁, E₆ to F₄, and D₄ under triality to G₂.
          </p>
          <p>
            B₂, G₂ and F₄ look symmetric if you ignore the arrow, but turning them around swaps long
            and short roots. In characteristic 2 for B₂ and F₄, and characteristic 3 for G₂, the group
            has an extra automorphism that does exactly this. When q is an odd power of the
            characteristic, the field has an automorphism whose square is the Frobenius map, and the
            fixed points form the <strong>Suzuki groups</strong> ²B₂(q) (Michio Suzuki, 1960) and the{' '}
            <strong>Ree groups</strong> ²G₂(q) and ²F₄(q) (Rimhak Ree, 1960–61). The Suzuki groups
            are the only non-abelian simple groups whose order is not divisible by 3. The smallest
            case ²F₄(2) is not simple, but its index-2 subgroup, the <strong>Tits group</strong>{' '}
            ²F₄(2)′, is; it is sometimes counted as a 27th sporadic group.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: PSL(2, q) growth */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          PSL(2, q) Grows Like q³
        </h2>
        <p className="text-foreground/80 mb-4">
          Hover over the points to read each order. Notice the two parallel lines for even and odd q,
          the two small cases that are not simple, and the coincidences with A₅ and A₆.
        </p>
        <PslGrowthPlot />
        <DeepDive title="PSL(2, q): The Prototypical Example" accentColor="amber">
          <p>
            For q ≥ 4, PSL(2, q) is a simple group of order q(q − 1)(q + 1)/gcd(2, q − 1). It acts on
            the <strong>projective line</strong> over F<sub>q</sub>, which has q + 1 points, by Möbius
            transformations z ↦ (az + b)/(cz + d), and this action is doubly transitive. On a log-log
            plot the order is a line of slope 3, and the odd-q points sit a factor of 2 below the even
            ones because for odd q the center {'{'}±1{'}'} of SL(2, q) has order 2.
          </p>
          <p>
            Several small cases coincide with other simple groups. PSL(2, 4) ≅ PSL(2, 5) ≅ A₅, the
            icosahedral group of order 60. PSL(2, 7) ≅ PSL(3, 2) = GL(3, 2) has 168 elements and is the
            symmetry group of the Fano plane below. PSL(2, 9) ≅ A₆. These exceptional isomorphisms are
            low-dimensional accidents that do not continue.
          </p>
          <p>
            Dickson classified all subgroups of PSL(2, q) in 1901: cyclic and dihedral groups, A₄, S₄,
            A₅, the upper triangular Borel subgroups, and smaller groups of the same kind. Arguments in the
            classification often reduce to this case by studying involutions and their centralizers.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Fano plane */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          168 Symmetries of the Fano Plane
        </h2>
        <p className="text-foreground/80 mb-4">
          Press the moves and watch the seven points trade places while every colored line lands on a
          line. Then build a symmetry yourself by choosing where three corner points go.
        </p>
        <FanoCollineations />
        <DeepDive title="Why PSL(2, 7) and GL(3, 2) Are the Same Group" accentColor="amber">
          <p>
            The <strong>Fano plane</strong> is the projective plane over F₂: its 7 points are the
            nonzero vectors of F₂³ and its 7 lines are the 2-dimensional subspaces, each holding 3
            points. Every invertible 3 × 3 matrix over F₂ sends subspaces to subspaces, so it is a
            symmetry of the plane, and every symmetry arises this way. There are 7 × 6 × 4 = 168 such
            matrices: the first column can be any nonzero vector, the second any vector other than 0
            and the first, the third anything outside the plane they span.
          </p>
          <p>
            Over F₂ the only scalar is 1, so GL(3, 2) = SL(3, 2) = PSL(3, 2). That this group of order
            168 is isomorphic to PSL(2, 7), which permutes the 8 points of the projective line over F₇,
            is one of the exceptional isomorphisms: the two descriptions look nothing alike. It is
            also the symmetry group of Klein’s quartic curve, whose 168 conformal symmetries make it a famous
            object in geometry.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Each Dynkin diagram and finite field gives a simple group, with an exact order formula.</li>
          <li>Symmetries of the diagrams twist these into Steinberg, Suzuki and Ree groups: 16 families.</li>
          <li>PSL(2, q) is the prototype; its small cases match A₅, A₆ and the Fano plane’s 168 symmetries.</li>
        </ul>
      </section>
    </SimpleGroupsPageLayout>
  );
}
