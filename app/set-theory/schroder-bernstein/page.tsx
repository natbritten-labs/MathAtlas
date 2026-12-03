import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FollowTheChains } from '@/components/SetTheory/Bernstein/FollowTheChains';
import { ClosedOpenInterval } from '@/components/SetTheory/Bernstein/ClosedOpenInterval';
import { SquareAndLine } from '@/components/SetTheory/Bernstein/SquareAndLine';

export const metadata: Metadata = {
  title: 'Schröder–Bernstein | Set Theory | MathAtlas',
  description:
    'Watch two injections become a bijection by following chains, see h fold the endpoints of [0, 1] into (0, 1) one hop at a time, interleave the digits of a point in the square into a point on the line, and read off cardinal arithmetic.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function SchroderBernsteinPage() {
  return (
    <SetTheoryPageLayout slug="schroder-bernstein">
      <PageHeader title="Schröder–Bernstein" theme="blue">
        <p>
          To show two sets are the same size you need a bijection, and building one directly can be fiddly. The Schröder–Bernstein theorem says it is enough to fit each
          set inside the other, an injection each way. Its proof builds the bijection by following chains, and below you can watch it run.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Follow the chains"
          theme="blue"
          description={
            <p>
              Press Play to match the elements of A one at a time: each one’s chain is traced back to where it starts, and the start decides whether h uses f or g⁻¹. Tap any
              element to light up its chain, or switch tabs and draw two injections of your own.
            </p>
          }
        />
        <FollowTheChains />
        <DeepDive title="The theorem and the chain proof" accentColor="blue">
          <p>
            <strong>Theorem (Schröder–Bernstein).</strong> If there is an injection f : A → B and an injection g : B → A, then there is a bijection h : A → B. Writing |A| ≤
            |B| for “A injects into B”, the theorem says that |A| ≤ |B| and |B| ≤ |A| together give |A| = |B|, so ≤ really behaves like an order on sizes.
          </p>
          <p>
            <strong>Chains.</strong> Treat A and B as disjoint (tag the elements if they overlap). Every element has exactly one successor: a ∈ A goes to f(a), and b ∈ B goes
            to g(b). Because f and g are one-to-one, every element has at most one predecessor: a has one exactly when a ∈ g(B), namely g⁻¹(a), and b has one exactly when
            b ∈ f(A). So following successors and predecessors splits A ∪ B into separate chains, alternating between A and B, and each chain is one of four kinds: a finite
            loop; a line infinite in both directions; or a line with a first element, which lies either in A ∖ g(B) (“starts in A”) or in B ∖ f(A) (“starts in B”). A chain
            with a start runs on forever, because every element has a successor.
          </p>
          <p>
            <strong>The bijection.</strong> Put h(a) = g⁻¹(a) if the chain of a starts in B, and h(a) = f(a) otherwise. This makes sense: on a chain that starts in B, a is not
            the first element, so it has a predecessor g⁻¹(a). Each chain is mapped into itself, so it is enough to check h chain by chain. On a chain where h = f, h is
            one-to-one because f is; on a chain from B, h = g⁻¹ is one-to-one because g is a function. For onto, take b ∈ B. If b’s chain starts in B, then g(b) lies on the
            same chain and h(g(b)) = b. Otherwise b is not a first element, so it has a predecessor a = f⁻¹(b) on the same chain, and h(a) = f(a) = b. ∎
          </p>
          <p>
            <strong>No choice needed.</strong> The rule for h makes no arbitrary selections: whether a chain starts in B is a definite property of the element, settled by
            f and g alone, so the proof works without the axiom of choice. (Deciding it may take infinitely many steps, which is why the demo gives up after 200 steps
            back and says so.) For finite sets the theorem is the pigeonhole principle in disguise: injections both ways force |A| = |B|, a chain with a start would run on
            forever, so every chain is a loop and h = f. That is what the finite tab shows once both maps are complete; with arrows missing, chains can start and end, and h
            pairs off as many elements as the odd ends allow.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="[0, 1] and (0, 1) are the same size"
          theme="blue"
          description={
            <p>
              Drag x along the line, or type a fraction, to see where h sends it. Press Play to watch the chains of the two endpoints hop along while every other point
              stays put.
            </p>
          }
        />
        <ClosedOpenInterval />
        <DeepDive title="Two injections, and the bijection they make" accentColor="blue">
          <p>
            Each interval fits inside the other. The inclusion g(x) = x sends (0, 1) into [0, 1], and f(x) = x/2 + 1/4 sends [0, 1] onto the middle half [1/4, 3/4], well
            inside (0, 1). Both are one-to-one, so Schröder–Bernstein says the intervals have the same size, even though one has two more points.
          </p>
          <p>
            <strong>The chains.</strong> g misses exactly 0 and 1, so the chains that start in A are the chains of 0 and 1: 0 → 1/4 → 3/8 → 7/16 → … and 1 → 3/4 → 5/8 →
            9/16 → …, the points 1/2 ∓ 1/2<sup>k+1</sup>. Every other point x of [0, 1] has a predecessor x in (0, 1); undoing f, y ↦ 2y − 1/2, doubles the distance from
            1/2, so walking back from x ≠ 1/2 soon leaves [1/4, 3/4], and the chain starts there, in B. The single point 1/2 is fixed by f and forms a loop.
          </p>
          <p>
            <strong>The answer.</strong> So h(x) = x/2 + 1/4 when x is 0, 1 or one of the points 1/2 ∓ 1/2<sup>k+1</sup>, and h(x) = x for every other x. It is a bijection
            [0, 1] → (0, 1) that moves only countably many points, each one place along its chain, exactly as Hilbert’s Hotel moves guests up a room to fit in a newcomer.
            The same trick shows that removing finitely many points from an interval leaves its size unchanged. See also{' '}
            <Link href="/set-theory/infinite-sets" className={LINK}>
              Countable Sets
            </Link>{' '}
            for the hotel itself.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The square and the line"
          theme="blue"
          description={
            <p>
              Drag a point around the square and watch its digits interleave into a single number on the line. Then open the table to see what else a pair of injections
              proves.
            </p>
          }
        />
        <SquareAndLine />
        <DeepDive title="Cardinal arithmetic, and the size of ℝ" accentColor="blue">
          <p>
            <strong>Arithmetic of sizes.</strong> For sets A and B, |A| + |B| is the size of their disjoint union, |A| · |B| the size of A × B, and |B|<sup>|A|</sup> the
            size of the set of all functions A → B. These depend only on the sizes, because bijections can be carried across. The familiar laws hold, proved by explicit
            bijections: for example, a function from A ⊔ B to C is a pair of functions, which gives κ<sup>λ + μ</sup> = κ<sup>λ</sup> · κ<sup>μ</sup>, and a function from
            A × B to C is a function from A to functions B → C, which gives κ<sup>λ·μ</sup> = (κ<sup>λ</sup>)<sup>μ</sup>. So 2<sup>ℵ₀</sup> · 2<sup>ℵ₀</sup> = 2
            <sup>ℵ₀ + ℵ₀</sup> = 2<sup>ℵ₀</sup> and (2<sup>ℵ₀</sup>)<sup>ℵ₀</sup> = 2<sup>ℵ₀·ℵ₀</sup> = 2<sup>ℵ₀</sup>.
          </p>
          <p>
            <strong>|ℝ| = |P(ℕ)| = 2<sup>ℵ₀</sup>.</strong> Two injections settle it. From P(ℕ) to ℝ: send a set S of natural numbers to the decimal 0.d<sub>0</sub>d
            <sub>1</sub>d<sub>2</sub>… with d<sub>n</sub> = 1 if n ∈ S and 0 otherwise; the digits are only 0s and 1s, never an ending of 9s, so different sets give
            different numbers. From ℝ to P(ℚ): send x to the set of rationals below it, {'{'}q ∈ ℚ : q &lt; x{'}'}; two different reals have a rational between them, so
            their sets differ. Since ℚ can be listed, P(ℚ) is the same size as P(ℕ). This completes{' '}
            <Link href="/set-theory/uncountable-sets" className={LINK}>
              Uncountable Sets
            </Link>
            , where both were shown to be bigger than ℕ, and it explains why 2<sup>ℵ₀</sup> is the size of the line, the square and the cube alike.
          </p>
          <p>
            <strong>Infinite cardinals in general.</strong> The table’s pattern holds widely: for infinite cardinals, κ + λ = κ · λ = max(κ, λ). Gerhard Hessenberg proved
            κ · κ = κ for every aleph (the size of an infinite well-ordered set) in 1906. Extending this to all infinite cardinals needs the axiom of choice, and so does
            the bare statement that any two sizes can be compared at all, |A| ≤ |B| or |B| ≤ |A|: that statement is equivalent to choice. Schröder–Bernstein needs no
            choice, so it is one of the few tools for comparing sizes that works in every setting. See also{' '}
            <Link href="/set-theory/axiom-of-choice" className={LINK}>
              The Axiom of Choice
            </Link>
            .
          </p>
          <p>
            <strong>History.</strong> Cantor stated the theorem. Richard Dedekind found a proof in 1887 but did not publish it. Ernst Schröder announced a proof in 1896 that
            turned out to be flawed, and in 1897 Felix Bernstein, a 19-year-old student in Cantor’s seminar, gave a correct one; hence the name, sometimes written
            Cantor–Bernstein or Cantor–Schröder–Bernstein. The square and the line go back further: in an 1877 letter to Dedekind, Cantor reported that the points of a
            square can be paired exactly with the points of a line, and wrote “Je le vois, mais je ne le crois pas” (“I see it, but I do not believe it”). Interleaving
            digits is the natural first try, and it falls short of a bijection only through expansions ending in 9s, the gap the demo shows; with Schröder–Bernstein that
            gap no longer matters.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>An injection from A to B and one from B to A are enough: A and B then have the same size.</li>
          <li>The proof follows chains, and uses g⁻¹ on chains that start in B and f everywhere else.</li>
          <li>[0, 1] and (0, 1) are the same size: h shifts the chains of 0 and 1 along and fixes every other point.</li>
          <li>The square and the line have the same size, and so ℵ₀ + ℵ₀ = ℵ₀ · ℵ₀ = ℵ₀ and 2<sup>ℵ₀</sup> · 2<sup>ℵ₀</sup> = 2<sup>ℵ₀</sup>.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
