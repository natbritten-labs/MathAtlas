import React from 'react';
import type { Metadata } from 'next';
import { HomotopyTypeTheoryPageLayout } from '@/components/HomotopyTypeTheory/HomotopyTypeTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FormalSyntax } from '@/components/HomotopyTypeTheory/shared/FormalSyntax';
import { TransportMachine } from '@/components/HomotopyTypeTheory/Transport/TransportMachine';
import { SigmaGotcha } from '@/components/HomotopyTypeTheory/Transport/SigmaGotcha';
import { BasepointDrag } from '@/components/HomotopyTypeTheory/Transport/BasepointDrag';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'Transport | Homotopy Type Theory | MathAtlas',
  description:
    'Type families are fibrations: fibers, total spaces, and the transport function a path induces — plus the twisted-pair gotcha and change of basepoint by conjugation.',
};

export default function TransportPage() {
  return (
    <HomotopyTypeTheoryPageLayout slug="transport">
      <PageHeader title="Transport" theme="violet">
        <p>
          A type family hangs a fiber over every point of a space, and a path in the space slides
          points from one fiber to the next. That sliding is <strong>transport</strong> &mdash;
          and around a loop, it can bring a point home changed.
        </p>
      </PageHeader>

      {/* Demo 1: TransportMachine */}
      <section className="space-y-4">
        <SectionHeader
          title="The Transport Machine"
          theme="violet"
          description={
            <p>
              Drag the bead around the circle and watch the marker ride through the fibers. Try
              all three spaces: the cylinder, the Möbius band, and the helix.
            </p>
          }
        />
        <TransportMachine />
        <DeepDive title="Fibers, Sections, Total Spaces" accentColor="violet">
          <p>
            Everything in the machine has a name. The projection from the total space back to the
            base — forget the fiber coordinate, keep the base point — is the fibration itself, and
            transport is its <strong>path lifting</strong>: given a path p in the base and a point
            u in the fiber over its start, there is a specified path in the total space that lies
            exactly over p and ends at transport(p, u). In classical topology a lift merely{' '}
            <em>exists</em>; here it is a concrete function the rules hand you, built by path
            induction from the single clause that refl transports as the identity. A{' '}
            <strong>dependent function</strong> f : Π(x:A) P(x) is then a <strong>section</strong>{' '}
            of the fibration — a choice of one point in each fiber, threading continuously through
            the total space. And continuity is not a hypothesis anywhere: <em>every</em> function
            automatically respects paths, because ap<sub>f</sub> carries a path x = y to a path f(x) =
            f(y). In this world there is no such thing as a discontinuous map.
          </p>
          <FormalSyntax>
            {`P : A → 𝒰                          a type family — a fibration
  base A,  fiber P(x),  total space Σ(x:A) P(x)
  pr₁ : Σ(x:A) P(x) → A            the projection

transport^P : (x =_A y) → P(x) → P(y)
transport^P(refl_x, u) ≡ u          refl transports as the identity

lift(u, p) : (x, u) = (y, transport^P(p, u))
  — the lifted path in Σ, lying exactly over p

f : Π(x:A) P(x)                     a dependent function is a SECTION:
                                    one point in each fiber
ap_f : (x = y) → (f(x) = f(y))      every function is continuous`}
          </FormalSyntax>
        </DeepDive>
      </section>

      {/* Demo 2: SigmaGotcha */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Twisted Pair"
          theme="violet"
          description={
            <p>
              Over each point sit two strands, swapped at the seam. Connect (x, u) to (x, v)
              &mdash; dragging straight down the fiber fails, so find another way.
            </p>
          }
        />
        <SigmaGotcha />
        <DeepDive title="The Twisted Pair" accentColor="violet">
          <p>
            It is tempting to reason: &ldquo;(x, u) = (x, v), and the first coordinates already
            agree, so the second coordinates must be equal too.&rdquo; The demo shows exactly why
            that fails. A path between pairs in Σ(x:A) P(x) is <em>not</em> a pair of independent
            paths — it is a path p in the base together with a path <em>lying over it</em>,
            witnessing that u, transported along p, reaches v. Nothing forces the base path of a
            path from (x, u) to (x, v) to be refl<sub>x</sub>. In the double cover it winds once around
            the circle, picks up the swap at the seam, and arrives at (x, v) — while inside the
            discrete fiber {'{'}u, v{'}'} there is no path from u to v at all. Equality in the
            total space is genuinely <strong>weaker</strong> than fiberwise equality: it only
            pins down the second coordinate <em>up to transport along some base path</em>. The
            precise statement is the characterization of paths in Σ-types: a path (w₁ = w₂) is
            equivalent to a base path plus an over-path, and only when you can force the base
            path to be refl does a fiberwise equality drop out.
          </p>
          <FormalSyntax>
            <MathText>{`Paths in a Σ-type (HoTT book, Thm 2.7.2):
  ((x, u) = (y, v))  ≃  Σ(p : x = y) (transport^P(p, u) = v)
  — a base path p, plus a path lying over it

The gotcha (Remark 2.7.1):
  (x, u) = (x, v)  does NOT imply  u = v in P(x)
  — the base path need not be refl_x; it may loop

The double cover:  P : S¹ → 𝒰,  P(base) = {u, v},
  transport around the loop swaps u and v
  ⇒ (base, u) = (base, v) in Σ,  yet  u ≠ v in the fiber`}</MathText>
          </FormalSyntax>
        </DeepDive>
      </section>

      {/* Demo 3: BasepointDrag */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Dragging a Basepoint"
          theme="violet"
          description={
            <p>
              Drag the loop&rsquo;s basepoint along p and watch it arrive as p&#8315;&sup1;
              &middot; q &middot; p.
            </p>
          }
        />
        <BasepointDrag />
        <DeepDive title="Dragging Loops" accentColor="violet">
          <p>
            Because path types are types, they can be fibers too, and transport in these families
            computes to pure path algebra. Take the family of loop types, x ↦ (x = x). To move a
            loop q based at a over to a new basepoint x along p : a = x, the transported loop must
            start at x — so it first travels p backwards to reach a, goes around q, and returns
            along p. The result is the <strong>conjugate</strong> p&#8315;&sup1; &middot; q
            &middot; p, exactly the change-of-basepoint isomorphism between loop spaces that
            topology students meet for the fundamental group — except here it is not a
            construction anyone designed: it falls out of transport, computed by path induction.
            In the family x ↦ (a = x), where the fiber over x is the type of paths from a fixed a,
            a path q with free end at y transports along p : y = z by <strong>post-composition</strong>,
            q &middot; p: the anchored end cannot move, so the free end simply grows. These little
            computations are workhorses — the rope-reeling picture of a free end, made algebraic —
            and the same mechanism, applied over the circle, will eventually count how many times
            a loop winds.
          </p>
          <FormalSyntax>
            <MathText>{`Loops:    transport^(x ↦ (x = x))(p, q)  =  p⁻¹ · q · p
  — change of basepoint is conjugation

Anchored paths (free end):
          transport^(x ↦ (a = x))(p, q)  =  q · p
Anchored paths (fixed target):
          transport^(x ↦ (x = a))(p, q)  =  p⁻¹ · q

All three are proved by path induction: check refl, done.`}</MathText>
          </FormalSyntax>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>A type family is a fibration, and a path in the base moves points between fibers.</li>
          <li>Around a loop, transport can change a point: unchanged, flipped, or shifted.</li>
          <li>Equal pairs in the total space need not have equal second coordinates.</li>
          <li>Moving a loop&rsquo;s basepoint along p conjugates it: p&#8315;&sup1; &middot; q &middot; p.</li>
        </ul>
      </SummaryCard>
    </HomotopyTypeTheoryPageLayout>
  );
}
