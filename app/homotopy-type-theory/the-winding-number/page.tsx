import React from 'react';
import type { Metadata } from 'next';
import { HomotopyTypeTheoryPageLayout } from '@/components/HomotopyTypeTheory/HomotopyTypeTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FormalSyntax } from '@/components/HomotopyTypeTheory/shared/FormalSyntax';
import { WindingMachine } from '@/components/HomotopyTypeTheory/WindingNumber/WindingMachine';
import { WindingInvariance } from '@/components/HomotopyTypeTheory/WindingNumber/WindingInvariance';
import { EncodeDecodeGrid } from '@/components/HomotopyTypeTheory/WindingNumber/EncodeDecodeGrid';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'The Winding Number | Homotopy Type Theory | MathAtlas',
  description:
    'The fundamental group of the circle is the integers — proved by defining the universal cover in two lines and transporting the number zero around a loop.',
};

export default function TheWindingNumberPage() {
  return (
    <HomotopyTypeTheoryPageLayout slug="the-winding-number">
      <PageHeader title="The Winding Number" theme="violet">
        <p>
          The loops on a circle are classified by the integers. Here the proof <em>computes</em>:
          build the universal cover out of univalence, carry zero around a loop, and the winding
          number falls out.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Winding Machine"
          theme="violet"
          description={
            <p>
              Build a loop word or drag the bead around the circle, and watch it climb the helix.
              Then flip <strong>forget univalence</strong> and watch the cover fall apart.
            </p>
          }
        />
        <WindingMachine />
        <DeepDive title="The Cover in Two Lines" accentColor="violet">
          <p>
            Here is the whole construction. Define a family of types over the circle by the
            circle&rsquo;s own recursion principle, which asks for exactly two things: a value
            at the base point, and a loop at that value. For the value, take the integers. For
            the loop — and this is the entire trick — take the path that univalence builds out
            of the successor equivalence. Read the second line aloud and it says: going around
            the loop shifts the fiber up by one.
          </p>
          <p>
            Now decoding is just transport. Feed a loop into <strong>encode</strong> by
            transporting the integer zero along it: each traversal of loop applies successor,
            each traversal of loop reversed applies predecessor, and a word like
            loop&nbsp;&middot;&nbsp;loop&#8315;&sup1;&nbsp;&middot;&nbsp;loop pushes zero
            through successor, predecessor, successor to arrive at one. Transport is computing
            the winding number, cancellations included. Going the other way,{' '}
            <strong>decode</strong> sends an integer to that many wraps. The two are inverse, so
            the loop space of the circle is exactly the integers — and because the integers form
            a set, with no interesting paths between their paths, the circle has no higher
            homotopy at all.
          </p>
          <FormalSyntax>
            <MathText>{`code : S¹ → 𝒰
code(base)      :≡ ℤ
ap_code(loop)   := ua(succ)        univalence turns succ : ℤ ≃ ℤ into a path ℤ = ℤ

transport^code(loop,  n) = n + 1
transport^code(loop⁻¹, n) = n − 1

encode : Π(x:S¹) (base = x) → code(x)
encode(p) :≡ transport^code(p, 0)      ← the winding number

decode : Π(x:S¹) code(x) → (base = x)
decode(n) :≡ loopⁿ

encode ∘ decode ~ id      decode ∘ encode ~ id
⇒  Ω(S¹) ≃ ℤ      π₁(S¹) = ℤ      πₙ(S¹) = 0 for n > 1`}</MathText>
          </FormalSyntax>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Integer Refuses to Move"
          theme="violet"
          description={
            <p>
              Draw a closed curve around the puncture, then stretch and crumple it. The winding
              number only changes if you cross the puncture.
            </p>
          }
        />
        <WindingInvariance />
        <DeepDive title="Why the Naive Proof Fails" accentColor="violet">
          <p>
            It is worth sitting with the failed attempt, because it explains the shape of the
            real proof. You want to show that loop is not refl. Path induction is the tool for
            proving things about paths, so you reach for it — and it refuses to apply. Path
            induction works on the family of paths from a fixed start to a <em>free</em> end;
            the free endpoint is what lets a path slide back along itself into refl. A loop has
            both ends nailed to the base point, so the family you would need to induct over is
            not the one the rule gives you. No amount of cleverness rearranges this: if you
            could prove every loop was refl, every type would be a set, and the whole theory
            would collapse.
          </p>
          <p className="text-foreground/80">
            The encode-decode method sidesteps the problem by never trying to analyze the loop
            from the inside. Instead it maps <em>out</em> of the circle into a family whose
            fibers are something concrete and well understood — the integers — and reads the
            answer off there. You are not proving facts about paths directly; you are building a
            machine whose readings the paths cannot help but produce.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Encode and Decode on the Naturals"
          theme="violet"
          description={
            <p>
              Click a cell to unfold the recursion and watch the Peano axioms drop out.
            </p>
          }
        />
        <EncodeDecodeGrid />
        <DeepDive title="What This Theorem Measures" accentColor="violet">
          <p>
            There is a final twist worth savoring. Univalence is not decoration in this proof —
            it is the load-bearing beam. Without it, the assumption that every type is a set
            stays perfectly consistent, and in such a world the circle&rsquo;s loop would be
            equal to refl and this group would collapse to nothing. That is what the{' '}
            <em>forget univalence</em> switch in the first demo is dramatizing: strip the axiom
            away and the cover has no way to twist, so the levels fall apart into disconnected
            circles and the counter has nothing to count.
          </p>
          <p className="text-foreground/80">
            So this theorem does double duty. It computes a homotopy group, and it functions as
            a litmus test: the fundamental group of the circle is nontrivial exactly when the
            universe you are working in has nontrivial paths. One little theorem about a circle,
            reporting on the character of the entire foundation.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>&pi;&#8321;(S&sup1;) = &#8484;: loops on a circle are classified by winding number.</li>
          <li>The universal cover is two lines, built from univalence.</li>
          <li>The winding number is transport: carry zero around the loop.</li>
          <li>Encode-decode is a general method &mdash; it even yields the Peano axioms.</li>
        </ul>
      </SummaryCard>
    </HomotopyTypeTheoryPageLayout>
  );
}
