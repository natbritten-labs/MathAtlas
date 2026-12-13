import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PigeonsAndHoles } from '@/components/SetTheory/Counting/PigeonsAndHoles';
import { PairThemOff } from '@/components/SetTheory/Counting/PairThemOff';
import { Derangements } from '@/components/SetTheory/Counting/Derangements';

export const metadata: Metadata = {
  title: 'Counting by Bijection | Set Theory | MathAtlas',
  description:
    'Drop pigeons into holes and see why there is no injection from a bigger set into a smaller one, step through subsets and bit strings, brackets, Dyck paths and binary trees, and lattice paths and words in pairs, watch the reflection principle fold a path, and count derangements by inclusion–exclusion term by term.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function CountingByBijectionPage() {
  return (
    <SetTheoryPageLayout slug="cardinality-and-counting">
      <PageHeader title="Counting by Bijection" theme="blue">
        <p>
          Two finite sets have the same size exactly when their elements can be paired off, and counting a set is nothing more than pairing it with {'{'}1, …, n{'}'}.
          So one way to count something hard is to pair it with something easy: subsets with bit strings, bracket words with paths and trees. Watch the pairings happen,
          see pigeons forced to share when no injection exists, and correct an overcount term by term.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Pigeons and Holes"
          theme="blue"
          description={
            <p>
              Drag pigeons into holes, or press Drop at random, and try to give every pigeon its own hole when there are more pigeons than holes. Then try the two
              surprising applications: five points dragged around a square, and numbers picked from 1 to 2n.
            </p>
          }
        />
        <PigeonsAndHoles />
        <DeepDive title="The pigeonhole principle, generalised, with the two proofs" accentColor="blue">
          <p>
            <strong>The principle.</strong> If n objects go into m boxes and n &gt; m, some box holds at least two. In the language of functions: there is no injection
            from an n-element set into an m-element set when n &gt; m. The <em>generalised</em> form says some box holds at least ⌈n/m⌉, the smallest whole number at
            least n/m. Proof: if every box held at most ⌈n/m⌉ − 1, which is less than n/m, the boxes would hold fewer than m · (n/m) = n objects in total. The even
            spread, object i into box i mod m, shows the bound cannot be raised. Peter Gustav Lejeune Dirichlet used the idea in 1834 and called it the
            “Schubfachprinzip”, the drawer principle, which is why it is also known as Dirichlet’s principle.
          </p>
          <p>
            <strong>Five points in a square.</strong> Cut the unit square into four quarters of side ½. Five points in four quarters put two in one quarter (count a
            point on a cutting line in either neighbouring quarter). Two points of one quarter are no farther apart than its diagonal, √(¼ + ¼) = √2/2 ≈ 0.707. The four
            corners and the centre show that √2/2 cannot be replaced by anything smaller.
          </p>
          <p>
            <strong>A pair that divides.</strong> Every whole number k can be written k = 2<sup>i</sup> · q with q odd, in exactly one way; q is the odd part of k. The
            numbers 1, …, 2n have only n possible odd parts, 1, 3, …, 2n − 1. So among n + 1 of them two share an odd part, say 2<sup>i</sup>q and 2<sup>j</sup>q with
            i &lt; j, and the first divides the second. The bound is sharp: n + 1, …, 2n are n numbers no one of which divides another, since the smallest multiple of
            any of them other than itself is at least 2(n + 1). See also{' '}
            <ModuleLink href="/proof-techniques/pigeonhole-principle" className={LINK}>
              Proof Techniques: the pigeonhole principle
            </ModuleLink>{' '}
            for more applications, and{' '}
            <Link href="/set-theory/injections-surjections-bijections" className={LINK}>
              Injective, Surjective, Bijective
            </Link>{' '}
            for counting injections.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Pair Them Off"
          theme="blue"
          description={
            <p>
              Choose a family and press Play to step through every object while its partner is drawn beside it; press a bracket, a tree node or a bit to see the parts
              that correspond. In The reflection trick, step a bad path through its fold and watch where it lands.
            </p>
          }
        />
        <PairThemOff />
        <DeepDive title="What “has n elements” means, and the bijection principle" accentColor="blue">
          <p>
            <strong>Definition.</strong> A set A <em>has n elements</em> when there is a bijection between A and {'{'}1, …, n{'}'} (and the empty set has 0). Counting
            out loud, “one, two, three…”, is building that bijection one arrow at a time. For this to define a single number we need: <em>there is no bijection between
            {' '}{'{'}1, …, n{'}'} and {'{'}1, …, m{'}'} when n ≠ m</em>.
          </p>
          <p>
            <strong>Proof.</strong> It is enough to show there is no injection from {'{'}1, …, n{'}'} into {'{'}1, …, m{'}'} when n &gt; m, the pigeonhole principle;
            then a bijection would give n ≤ m and its inverse m ≤ n. Induct on m. For m = 0 there is no function at all from a non-empty set into ∅. Suppose the claim
            holds for m and let f be an injection from {'{'}1, …, n{'}'} into {'{'}1, …, m + 1{'}'} with n &gt; m + 1. If nothing is sent to m + 1, f is an injection
            into {'{'}1, …, m{'}'}, impossible. Otherwise follow f by the swap of f(n) and m + 1 in the codomain; this is still injective and now sends n to m + 1, so
            nothing else goes there, and its restriction to {'{'}1, …, n − 1{'}'} is an injection into {'{'}1, …, m{'}'} with n − 1 &gt; m, again impossible.
          </p>
          <p>
            <strong>The bijection principle and double counting.</strong> So if A and B are finite and some bijection pairs them, |A| = |B|: the demo’s pairs prove
            that there are 2<sup>n</sup> subsets of an n-element set, that paths from (0, 0) to (a, b) number C(a + b, a), and that bracket words, Dyck paths and binary
            trees with n parts all number the same. Its companion, <em>double counting</em>, counts one set in two ways: sorting the 2<sup>n</sup> subsets by size gives
            C(n, 0) + C(n, 1) + … + C(n, n) = 2<sup>n</sup>.
          </p>
          <p>
            <strong>Why the trees match.</strong> In a non-empty balanced word the first “(” is closed at the first moment the path returns to the axis, so the word
            splits uniquely as ( L ) R with L and R balanced. A binary tree splits uniquely as a root with a left and a right subtree. Matching L with the left subtree
            and R with the right, recursively, is a bijection, and either picture gives the recurrence C<sub>n+1</sub> = C<sub>0</sub>C<sub>n</sub> +
            C<sub>1</sub>C<sub>n−1</sub> + … + C<sub>n</sub>C<sub>0</sub>.
          </p>
          <p>
            <strong>The reflection principle.</strong> A path of n up and n down steps is bad if it reaches −1. Flip every step after its first visit to −1: the part
            that climbed from −1 back to 0 now falls from −1 to −2, so the image has n − 1 ups and n + 1 downs. Every path ending at −2 must cross −1, and flipping after
            its first visit undoes the move, so this is a bijection, and the bad paths number C(2n, n + 1). The good ones, the Dyck paths, number C(2n, n) − C(2n, n +
            1) = C(2n, n) − C(2n, n) · n/(n + 1) = C(2n, n)/(n + 1), the Catalan number C<sub>n</sub>. Catalan numbers count a remarkable range of things: Richard
            Stanley’s 2015 book <em>Catalan Numbers</em> lists 214 different interpretations. See also{' '}
            <Link href="/combinatorics/catalan-numbers" className={LINK}>
              Combinatorics: Catalan numbers
            </Link>
            . Pairing infinite sets in the same way leads to{' '}
            <Link href="/set-theory/infinite-sets" className={LINK}>
              countable sets
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Count the Mistakes, Then Correct"
          theme="blue"
          description={
            <p>
              Hand the hats back at random and see who gets their own, then simulate a thousand nights and watch the share with no such luck settle near 1/e. Switch to
              Inclusion–exclusion and step through the terms as the running total swings in on the exact count.
            </p>
          }
        />
        <Derangements />
        <DeepDive title="Derangements: Montmort’s problem and why the answer is n!/e" accentColor="blue">
          <p>
            <strong>The problem.</strong> A <em>derangement</em> is a permutation with no fixed point: a way to hand n hats back to their n owners so that nobody gets
            their own. Pierre Rémond de Montmort posed and studied the question in 1708, in his book on games of chance, as the problème des rencontres (the problem of
            coincidences). The number of derangements is written !n: !1 = 0, !2 = 1, !3 = 2, !4 = 9, !5 = 44.
          </p>
          <p>
            <strong>Inclusion–exclusion.</strong> Let F<sub>i</sub> be the set of shuffles that give person i their own hat. Then !n = n! − |F<sub>1</sub> ∪ … ∪
            F<sub>n</sub>|, and inclusion–exclusion gives |F<sub>1</sub> ∪ … ∪ F<sub>n</sub>| as the sum over non-empty groups S of people of (−1)<sup>|S|+1</sup>{' '}
            times the number of shuffles fixing everyone in S, which is (n − |S|)!. There are C(n, k) groups of size k, so !n = Σ<sub>k</sub> (−1)<sup>k</sup> C(n,
            k)(n − k)! = n! Σ<sub>k=0</sub><sup>n</sup> (−1)<sup>k</sup>/k!. Why it works: a shuffle fixing exactly j ≥ 1 people is counted C(j, 0) − C(j, 1) + C(j,
            2) − … = (1 − 1)<sup>j</sup> = 0 times, and a derangement once. See also{' '}
            <Link href="/combinatorics/inclusion-exclusion" className={LINK}>
              Combinatorics: inclusion–exclusion
            </Link>
            .
          </p>
          <p>
            <strong>Why it rounds to n!/e.</strong> Since 1/e = Σ<sub>k≥0</sub> (−1)<sup>k</sup>/k!, the difference n!/e − !n is n! times the tail Σ<sub>k&gt;n</sub>{' '}
            (−1)<sup>k</sup>/k!, an alternating series with shrinking terms, so its size is less than its first term, n!/(n + 1)! = 1/(n + 1) ≤ ½ for n ≥ 1. So !n is
            the nearest whole number to n!/e, and the chance that a random shuffle is a derangement, !n/n!, tends to 1/e ≈ 0.3679, already correct to three decimal
            places at n = 6. The demo’s exact counts use the recurrence !n = (n − 1)(!(n − 1) + !(n − 2)): if person 1 takes hat j, either person j takes hat 1,
            leaving a derangement of the other n − 2, or person j is forbidden hat 1, which is just like a derangement of n − 1 people.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>A finite set has n elements when it can be paired with {'{'}1, …, n{'}'}, and two finite sets are the same size exactly when a bijection pairs them.</li>
          <li>No injection maps a bigger finite set into a smaller one: n pigeons in m holes put at least ⌈n/m⌉ in some hole.</li>
          <li>Subsets match bit strings (2<sup>n</sup>), lattice paths match words (C(a + b, a)), and brackets, Dyck paths and binary trees all give the Catalan numbers.</li>
          <li>Inclusion–exclusion corrects an overcount term by term; it shows there are !n derangements, the nearest whole number to n!/e.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
