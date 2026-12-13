import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DrawAFunction } from '@/components/SetTheory/Functions/DrawAFunction';
import { HowManyFunctions } from '@/components/SetTheory/Functions/HowManyFunctions';
import { LineTests } from '@/components/SetTheory/Functions/LineTests';
import { FibresFigure } from '@/components/SetTheory/Functions/FibresFigure';

export const metadata: Metadata = {
  title: 'Injective, Surjective, Bijective | Set Theory | MathAtlas',
  description:
    'Draw functions as arrow diagrams and watch the verdicts injective, surjective and bijective update with the reason lit up. Count every function between two small sets, find the birthday problem inside the same fraction with real US birth data, and use the horizontal line test to see how the domain and codomain decide the answer.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function InjectionsSurjectionsBijectionsPage() {
  return (
    <SetTheoryPageLayout slug="injections-surjections-bijections">
      <PageHeader title="Injective, Surjective, Bijective" theme="blue">
        <p>
          A function sends every input to exactly one output. Three questions about it come up all over mathematics: do different inputs always give different outputs,
          is every possible output reached, and does it do both, pairing two sets off exactly? Draw functions and watch the answers change, count how many of each kind
          there are, and find the same question hiding in a room of 23 people.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Draw a Function"
          theme="blue"
          description={
            <p>
              Drag, or tap one element and then another, to send each element of A to an element of B, and watch the three verdicts change as you go. Try the presets,
              then change the sizes and see what the sizes alone already rule out.
            </p>
          }
        />
        <DrawAFunction />
        <DeepDive title="The definitions in logic, how to prove them, and the pigeonhole principle" accentColor="blue">
          <p>
            <strong>Definitions.</strong> A function f : A → B assigns to each a ∈ A exactly one f(a) ∈ B; A is the <em>domain</em> and B the <em>codomain</em>. It
            is <em>injective</em> (one-to-one) if ∀a, a′ ∈ A: f(a) = f(a′) ⇒ a = a′, or in the equivalent contrapositive form, a ≠ a′ ⇒ f(a) ≠ f(a′): different
            inputs give different outputs, so no two arrows share a target. It is <em>surjective</em> (onto) if ∀b ∈ B ∃a ∈ A: f(a) = b: every target is hit. It is{' '}
            <em>bijective</em> if it is both, and then every b ∈ B is hit by exactly one a, which pairs the two sets off. The empty function from ∅ to B is injective
            vacuously (there are no two inputs to compare), and surjective only when B = ∅, since otherwise some b is never hit.
          </p>
          <p>
            <strong>Proving and disproving.</strong> To prove that f(x) = 2x + 1 is injective on ℝ, suppose f(x) = f(x′); then 2x + 1 = 2x′ + 1, so x = x′. To prove it
            is surjective onto ℝ, take any y and solve: x = (y − 1)/2 is a real number with f(x) = y. Each “yes” needs an argument that covers every case. A “no” needs
            just one witness: g(x) = x² is not injective on ℝ because g(−1) = g(1) with −1 ≠ 1, and not surjective onto ℝ because nothing has g(x) = −1. That is
            exactly what the demo shows: a pair of colliding arrows, or a target nobody reaches.
          </p>
          <p>
            <strong>Sizes.</strong> For finite sets, an injection f : A → B gives |f(A)| = |A|, and f(A) ⊆ B, so |A| ≤ |B|. A surjection has f(A) = B, and f(A) has at
            most |A| elements, so |A| ≥ |B|. A bijection needs both, so |A| = |B|. Read backwards, the first fact is the <em>pigeonhole principle</em>: there is no
            injection from a bigger finite set into a smaller one, so if n + 1 pigeons sit in n holes, some hole holds two. When |A| = |B| is finite, the three
            properties coincide: an injection between equal finite sets hits |A| = |B| targets, which is all of them. Bijections are how set theory defines “the same
            size”, and for infinite sets that coincidence fails: n ↦ n + 1 on ℕ is injective but misses 0. See also{' '}
            <ModuleLink href="/proof-techniques/pigeonhole-principle" className={LINK}>
              Proof Techniques: the pigeonhole principle
            </ModuleLink>
            .
          </p>
          <p>
            <strong>History.</strong> The ideas are old, but the words <em>injection</em>, <em>surjection</em> and <em>bijection</em> were introduced by the Bourbaki
            group, the collective of mostly French mathematicians writing under the name Nicolas Bourbaki, in the 1950s. Their short, uniform names displaced older
            phrases such as “one-to-one into” and “onto”, which survive alongside them.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Many Are There?"
          theme="blue"
          description={
            <p>
              Set the sizes of A and B to see every function between them sorted by kind, with each count beside its formula. Then open the birthday problem, slide the
              number of people and simulate a room: the same fraction decides whether two of them share a birthday.
            </p>
          }
        />
        <HowManyFunctions />
        <DeepDive title="Counting functions, injections, surjections and bijections" accentColor="blue">
          <p>
            <strong>All functions and injections.</strong> A function from an n-set to an m-set makes n independent choices of target, m each, so there are m
            <sup>n</sup>. (With n = 0 there is exactly one, the empty function, so m<sup>0</sup> = 1 even for m = 0.) For an injection the first input has m choices,
            the next m − 1 (it must avoid the first target), and so on, giving m(m − 1)…(m − n + 1), which is 0 when n &gt; m. When n = m this is n!, the number of
            bijections, or permutations.
          </p>
          <p>
            <strong>Surjections and Stirling numbers.</strong> The inputs that share a target form a <em>fibre</em>. For a surjection onto m targets the fibres are m
            non-empty blocks that split A, a partition of A into m blocks; the number of such partitions is the Stirling number of the second kind S(n, m). Conversely,
            a partition into m blocks and a matching of the blocks with the m targets (m! ways) give exactly one surjection. So there are m!·S(n, m) surjections. The
            Stirling numbers satisfy S(n, k) = k·S(n − 1, k) + S(n − 1, k − 1): the last element either joins one of k blocks of a partition of the rest, or sits in a
            block of its own.
          </p>
          <FibresFigure />
          <p>
            <strong>A check by inclusion–exclusion.</strong> Count the functions that miss no target: start with all m<sup>n</sup>, subtract those that miss a chosen
            target (m − 1)<sup>n</sup> for each of the m targets, add back those missing two, and so on. The result, Σ<sub>k</sub> (−1)<sup>k</sup> C(m, k)(m − k)
            <sup>n</sup>, agrees with m!·S(n, m). For n = 4 and m = 3: 81 − 3·16 + 3·1 − 0 = 36 = 3!·6. See also{' '}
            <Link href="/combinatorics/permutations" className={LINK}>
              Combinatorics: permutations
            </Link>
            .
          </p>
        </DeepDive>
        <DeepDive title="The birthday problem" accentColor="blue">
          <p>
            <strong>The formula.</strong> Give n people birthdays from 365 equally likely days. That is a function from the people to the days, all 365<sup>n</sup>{' '}
            equally likely, and everyone’s birthday differs exactly when it is injective. So P(all different) = 365·364·…·(365 − n + 1) / 365<sup>n</sup>, the
            fraction of functions that are injections. At n = 22 it is 0.524 and at n = 23 it is 0.493: 23 people are enough for a better-than-even chance of a shared
            birthday, and 70 make it more than 99.9 %.
          </p>
          <p>
            <strong>Why so few?</strong> What matters is pairs, not people: 23 people make 253 pairs, each sharing a birthday with chance 1/365. More precisely, the
            product is a product of factors 1 − i/365, and since 1 − t ≈ e<sup>−t</sup> for small t, P(all different) ≈ e<sup>−n(n − 1)/730</sup>. Setting this to ½
            gives n<sup>2</sup> ≈ 2·365·ln 2, so n ≈ √(2·365·ln 2) ≈ 22.5. In general, among m equally likely values a repeat is likely after about √m draws. That is
            the <em>birthday bound</em> in cryptography: a hash function with k-bit outputs can be expected to produce a collision after about 2<sup>k/2</sup> inputs,
            which is why hash outputs are made twice as long as a brute-force search alone would require.
          </p>
          <p>
            <strong>Real birthdays are not uniform.</strong> US births from 2000 to 2014 peak in September (the most common birthday in the data is September 12) and
            dip sharply on holidays such as Christmas Day and New Year’s Day, and on weekends, because many deliveries are scheduled. February 29 exists only in leap
            years, so it is the rarest birthday of all. Munford proved in 1977 that any departure from equal birthdays can only raise the chance of a match; the demo’s
            curve for the real data sits just above the equal one at every n, although the threshold is still 23. The problem itself is usually credited to Richard
            von Mises, in 1939.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Real Functions: the Line Tests"
          theme="blue"
          description={
            <p>
              Pick a function, a domain and a codomain, then drag the horizontal line and count where it meets the graph; press Scan to sweep every height. Restrict sin
              x or x² with the presets and watch a function that failed both tests become a bijection.
            </p>
          }
        />
        <LineTests />
        <DeepDive title="The horizontal line test, restriction and inverses" accentColor="blue">
          <p>
            <strong>Why the line test works.</strong> The solutions of f(x) = c are the x-coordinates of the points where the graph meets the horizontal line y = c. So
            f is injective exactly when every horizontal line meets the graph at most once, and f is surjective onto a codomain C exactly when every line y = c with
            c ∈ C meets it at least once. A function is not just a formula: the same rule x ↦ x² is neither injective nor surjective as a function ℝ → ℝ, surjective
            but not injective as ℝ → [0, ∞), and a bijection as [0, ∞) → [0, ∞).
          </p>
          <p>
            <strong>Monotone means injective.</strong> A strictly increasing or strictly decreasing function is injective, since x &lt; x′ forces f(x) &lt; f(x′) or
            f(x) &gt; f(x′). For a continuous function on an interval the converse holds too: if a continuous f went up and then down, the intermediate value theorem
            would give some height reached on both sides of the peak. This is how the demo decides its verdicts exactly: it cuts the graph at its turning points into
            strictly monotone pieces and checks whether the pieces’ images overlap.
          </p>
          <p>
            <strong>Restricting to get an inverse.</strong> sin x is strictly increasing on [−π/2, π/2], from −1 to 1, and continuous, so by the intermediate value
            theorem it takes every value in [−1, 1] exactly once there: a bijection [−π/2, π/2] → [−1, 1]. Its inverse is arcsin. In the same way √x inverts x² on
            [0, ∞), and ln x inverts eˣ : ℝ → (0, ∞). The graph of an inverse is the mirror image of the graph in the line y = x, because (a, b) lies on the graph of f
            exactly when (b, a) lies on the graph of f⁻¹. See also{' '}
            <Link href="/linear-algebra/composition-inverses" className={LINK}>
              Linear Algebra: composition and inverses
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>Injective: different inputs give different outputs, so no two arrows share a target.</li>
          <li>Surjective: every element of the codomain is reached; bijective: both, which pairs the two sets off exactly.</li>
          <li>For finite sets an injection needs |A| ≤ |B|, a surjection |A| ≥ |B|, a bijection |A| = |B|.</li>
          <li>The domain and codomain are part of the function: restricting them can turn x² or sin x into a bijection.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
