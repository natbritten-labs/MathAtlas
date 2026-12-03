'use client';

import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DualLatticeExplorer } from '@/components/GaloisTheory/FundamentalTheorem/DualLatticeExplorer';
import { FixedFieldCalculator } from '@/components/GaloisTheory/FundamentalTheorem/FixedFieldCalculator';
import { NormalSubgroupDetector } from '@/components/GaloisTheory/FundamentalTheorem/NormalSubgroupDetector';

export default function FundamentalTheoremPage() {
  return (
    <GaloisTheoryPageLayout slug="fundamental-theorem">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Fundamental Theorem of Galois Theory
        </h2>
        <p className="text-foreground/80">
          Every field sitting inside a Galois extension matches exactly one subgroup of its Galois
          group, with the order flipped. That match turns hard questions about fields into easier
          ones about groups.
        </p>
      </section>

      {/* Demo 1: Dual Lattice */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Dual Lattice
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any node in the field lattice (left) or the subgroup lattice (right) to highlight
          its partner. Notice the top of one lattice matches the bottom of the other.
        </p>
        <DualLatticeExplorer />
        <DeepDive title="The Dual Lattice" accentColor="purple">
          <p>
          The <strong>Fundamental Theorem</strong> establishes a perfect, order-reversing bijection
          between intermediate fields of a Galois extension and subgroups of its Galois group.
          Bigger subgroups correspond to smaller fields, and vice versa. This single theorem is why
          questions about field extensions can be answered by studying groups.
          </p>
          <p>
          Click any node in the field lattice (left) or the subgroup lattice (right) to see its
          correspondent highlighted. The top of one lattice maps to the bottom of the other — this
          is the order-reversing property. The degree [E:K] equals the order |H| of the corresponding
          subgroup.
          </p>
          <p>
            <strong>Key insight:</strong> The bijection reverses inclusion: the full group G
            corresponds to the base field F (smallest), while the trivial subgroup {'{e}'} corresponds
            to the top field E (largest). This is because a bigger subgroup fixes fewer elements.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Fixed Field Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Computing Fixed Fields
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick an example, then click rows (or press Reveal All) to test each basis element against
          each automorphism. The elements that stay fixed make up the fixed field.
        </p>
        <FixedFieldCalculator />
        <DeepDive title="Computing Fixed Fields" accentColor="purple">
          <p>
          Given a subgroup H of the Galois group, the <strong>fixed field</strong> E<sup>H</sup> consists of
          all elements of E that every automorphism in H leaves unchanged. Select a subgroup and
          test each basis element against each automorphism to discover which elements are fixed.
          </p>
          <p>
            <strong>Key insight:</strong> For Q(√2, √3)/Q, the automorphism σ sends
            √2 to -√2 but fixes √3. So the fixed field of {'<σ>'} is Q(√3):
            exactly the elements built from 1 and √3 alone. The index [G : H] equals the degree
            of the fixed field over Q.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Normal Subgroup Detector */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Normal Subgroups and Galois Extensions
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick an example and a subgroup H, then press Test Conjugations to check whether gHg<sup>-1</sup> =
          H for every g. Normal subgroups match Galois sub-extensions.
        </p>
        <NormalSubgroupDetector />
        <DeepDive title="Normal Subgroups and Galois Extensions" accentColor="purple">
          <p>
          The Fundamental Theorem has a bonus: a subgroup H is <strong>normal</strong> in G if and
          only if the corresponding intermediate field is itself a Galois extension of the base field.
          Test normality by conjugating: is gHg<sup>-1</sup> = H for every g in G?
          </p>
          <p>
            <strong>Key insight:</strong> In S<sub>3</sub>, the subgroup A<sub>3</sub> = {'<r>'} is normal (index 2 subgroups
            always are), so Q(ω)/Q is Galois. But {'<s>'} is not normal in S<sub>3</sub> — and correspondingly,
            Q(∛2)/Q is <strong>not Galois</strong> because it is missing the complex conjugate
            roots ω·∛2 and ω<sup>2</sup>·∛2.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Order-reversing bijection</strong> — subgroups match intermediate fields</li>
          <li><strong>Fixed field E<sup>H</sup></strong> — [E<sup>H</sup> : F] = [G : H]</li>
          <li><strong>Normal subgroups &#8596; Galois extensions</strong></li>
          <li><strong>Why it matters</strong> — field questions become group questions</li>
        </ul>
      </section>
    </GaloisTheoryPageLayout>
  );
}
