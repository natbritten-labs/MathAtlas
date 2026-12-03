import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HomotopyTypeTheoryPageLayout } from '@/components/HomotopyTypeTheory/HomotopyTypeTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FormalSyntax } from '@/components/HomotopyTypeTheory/shared/FormalSyntax';
import { SphereTable } from '@/components/HomotopyTypeTheory/SphereTable/SphereTable';
import { ExactSequencePlumbing } from '@/components/HomotopyTypeTheory/SphereTable/ExactSequencePlumbing';
import { HopfFibrationView } from '@/components/HomotopyTypeTheory/SphereTable/HopfFibrationView';

export const metadata: Metadata = {
  title: 'The Sphere Table | Homotopy Type Theory | MathAtlas',
  description:
    'The homotopy groups of spheres: the silent triangle, the integer diagonal, Freudenthal stability, and the Hopf fibration that puts three-dimensional loops on a two-sphere.',
};

export default function TheSphereTablePage() {
  return (
    <HomotopyTypeTheoryPageLayout slug="the-sphere-table">
      <PageHeader title="The Sphere Table" theme="violet">
        <p>
          A table of homotopy groups of spheres reads like a mountain range: zeros below the
          diagonal, integers along it, and chaos above. Its strangest entry &mdash;
          three-dimensional loops on a two-sphere &mdash; is the Hopf fibration.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Periodic Table of Spheres"
          theme="violet"
          description={
            <p>
              Toggle the overlays: the silent triangle, the integer diagonal, the Hopf cell, and the
              stable range. Click a stable cell to see its partner.
            </p>
          }
        />
        <SphereTable />
        <DeepDive title="Reading the Table" accentColor="violet">
          <p>
            A homotopy group is a probe. The k-th homotopy group of a space collects the maps
            from the k-sphere into it, up to deformation — and in this setting the definition is
            short enough to write in one line: take the k-fold loop space and truncate it to a set.
            The two structural facts about the table both come from suspension. Everything below
            the diagonal is trivial because suspending raises connectedness, so an n-sphere
            simply has nothing for a lower-dimensional probe to catch. And the diagonal is
            always the integers, proved by induction that starts at the circle.
          </p>
          <p>
            Above the diagonal the values look arbitrary — the integers modulo two, then modulo
            twelve, then modulo twenty-four — but the <strong>Freudenthal suspension theorem</strong>{' '}
            imposes real order. Once the probe dimension is small enough relative to the target,
            suspending stops changing the answer. Each diagonal running down and to the left
            freezes, so a single computation determines infinitely many entries. The chaotic
            region is finite; the rest is repetition.
          </p>
          <FormalSyntax>
            {`πₖ(A, a) :≡ ‖ Ωᵏ(A, a) ‖₀       k-fold loop space, truncated to a set

πₖ(Sⁿ) = 0        for k < n           the silent triangle
πₙ(Sⁿ) = ℤ                            the diagonal
π₃(S²) = ℤ                            the Hopf fibration
π₄(S³) = ℤ₂       π₆(S³) = ℤ₁₂

Freudenthal:  X n-connected ⇒ σ : X → ΩΣX is 2n-connected
⇒  πₖ₊₁(Sⁿ⁺¹) ≅ πₖ(Sⁿ)   whenever  k ≤ 2n − 2      the stable range`}
          </FormalSyntax>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Exact-Sequence Plumbing"
          theme="violet"
          description={
            <p>
              Pour in what is known about the circle and the 3-sphere, and watch exactness squeeze
              an unknown group into existence.
            </p>
          }
        />
        <ExactSequencePlumbing />
        <DeepDive title="The Exact Sequence" accentColor="violet">
          <p>
            Take a map and form its fiber; then take the fiber of <em>that</em> inclusion, and
            keep going. The sequence does not wander off — it cycles back through loop spaces of
            everything you started with. Truncating the whole chain to sets converts it into the
            long exact sequence of homotopy groups, and exactness is a genuinely powerful
            constraint: knowing the groups on either side of a map often pins down the map, and
            knowing that both neighbours vanish forces it to be an isomorphism outright.
          </p>
          <p className="text-foreground/80">
            Applied to the Hopf fibration — circle fibers, total space the 3-sphere, base the
            2-sphere — the plumbing does something delightful. The circle&rsquo;s fundamental
            group has an integer in it, and the circle has nothing above dimension one. Those
            zeros clamp the sequence so tightly that the integer has nowhere to go but into the
            second homotopy group of the 2-sphere, and every group above dimension two on the
            3-sphere is forced to match its counterpart on the 2-sphere. Combine that with the
            integer diagonal and you get the headline: the third homotopy group of the 2-sphere
            is the integers.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Hopf Fibration"
          theme="violet"
          description={
            <p>
              Pick points on the inset 2-sphere to see their fibers. No two circles meet, yet every
              pair is linked.
            </p>
          }
        />
        <HopfFibrationView />
        <DeepDive title="Machine-Checked Topology" accentColor="violet">
          <p>
            What separates this account from the classical one is that nothing is imported. The
            Hopf fibration is not borrowed from complex geometry; it is built inside the type
            theory out of the circle&rsquo;s own multiplication, glued over the two hemispheres
            of the 2-sphere by exactly the same univalence move that built the helix over the
            circle. The proofs are constructive and have been checked by machine.
          </p>
          <p>
            There is a striking footnote. The book computes the fourth homotopy group of the
            3-sphere as the integers modulo some number, where the proof itself could in
            principle be run to output that number. It is, as far as anyone can tell, the first
            homotopy group ever computed without knowing the answer in advance — a proof that
            does not merely confirm a fact but produces it.
          </p>
          <p className="text-foreground/80">
            See also:{' '}
            <Link
              href="/hopf-fibration"
              className="text-module hover:underline"
            >
              Hopf Fibration
            </Link>
            {' '}for a full module on the geometry — the Villarceau circles, the nested tori, and
            the quaternionic picture — and{' '}
            <Link
              href="/algebraic-topology"
              className="text-rose-600 dark:text-rose-400 hover:underline"
            >
              Algebraic Topology
            </Link>
            {' '}for the classical route to the same invariants.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Below the diagonal, every homotopy group of a sphere vanishes.</li>
          <li>Along the diagonal, every entry is the integers.</li>
          <li>Freudenthal freezes the diagonals in the stable range.</li>
          <li>The Hopf fibration forces &pi;&#8323;(S&sup2;) = &#8484; &mdash; and the proofs are machine-checked.</li>
        </ul>
      </SummaryCard>
    </HomotopyTypeTheoryPageLayout>
  );
}
