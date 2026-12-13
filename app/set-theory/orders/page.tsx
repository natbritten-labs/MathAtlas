import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DrawTheHasse } from '@/components/SetTheory/Orders/DrawTheHasse';
import { MaximalNotGreatest } from '@/components/SetTheory/Orders/MaximalNotGreatest';
import { SortIntoLine } from '@/components/SetTheory/Orders/SortIntoLine';

export const metadata: Metadata = {
  title: 'Orders | Set Theory | MathAtlas',
  description:
    'Fade the implied pairs out of a partial order to reveal its Hasse diagram, find meets and joins, see why maximal is not greatest, cover a poset with Dilworth’s chains, and sort a set of dependencies into a line with Kahn’s algorithm.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function OrdersPage() {
  return (
    <SetTheoryPageLayout slug="orders">
      <PageHeader title="Orders" theme="blue">
        <p>
          An order says which things come before which. A partial order is allowed to leave some pairs unrelated, like two numbers neither of which divides the other,
          and it is drawn as a Hasse diagram, with bigger things higher up. Strip a relation down to its diagram, find its top and bottom elements, and sort it into a
          single line below.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Draw the Hasse Diagram"
          theme="blue"
          description={
            <p>
              Slide “remove what transitivity implies” and watch the first picture shrink to the Hasse diagram beside it. Tap an element to light up everything below
              and above it, and tap two to find their meet and join; in “Your own”, tap two elements to say which comes first.
            </p>
          }
        />
        <DrawTheHasse />
        <DeepDive title="Partial orders, strict orders, and why antisymmetry" accentColor="blue">
          <p>
            <strong>Definitions.</strong> A <em>partial order</em> on a set P is a relation ≤ that is reflexive (a ≤ a), antisymmetric (a ≤ b and b ≤ a imply a = b)
            and transitive (a ≤ b and b ≤ c imply a ≤ c). The pair (P, ≤) is a <em>partially ordered set</em>, or <em>poset</em>. Elements a and b are{' '}
            <em>comparable</em> if a ≤ b or b ≤ a, and <em>incomparable</em> otherwise. A <em>total</em> (or linear) order is a partial order in which every two
            elements are comparable. We say b <em>covers</em> a when a &lt; b and no c has a &lt; c &lt; b. On a finite set the order is the reflexive, transitive
            closure of its covering pairs, which is why a Hasse diagram, drawing only the covers and putting bigger elements higher, loses nothing: a ≤ b exactly when
            you can climb from a to b along its edges. The diagrams are named after the number theorist Helmut Hasse, who used them.
          </p>
          <p>
            <strong>Strict and non-strict are the same information.</strong> A <em>strict</em> order &lt; is irreflexive (never a &lt; a) and transitive. Given ≤,
            define a &lt; b to mean a ≤ b and a ≠ b; given &lt;, define a ≤ b to mean a &lt; b or a = b. Each recipe undoes the other, and antisymmetry is exactly what
            makes &lt; transitive and irreflexive. So “less than” and “at most” are two descriptions of one structure, and the demo’s loops (a ≤ a) are the only
            difference between the two pictures.
          </p>
          <p>
            <strong>Why antisymmetry.</strong> Without it, a ≤ b and b ≤ a could hold for different a and b, and the relation would be a <em>preorder</em>: “is at
            most as tall as” on people is one, since two people can be the same height. A preorder always collapses to a partial order on its classes, where a ~ b
            means a ≤ b and b ≤ a, so antisymmetry just says that no two different things sit at the same place in the order. In the custom poset the demo refuses a
            pair that would close a cycle, because by transitivity the cycle would put two different elements below each other.
          </p>
          <p>
            <strong>Examples.</strong> Inclusion ⊆ on the subsets of a set; divisibility on the positive integers (but not on ℤ, where 2 and −2 divide each other);
            “is a prefix of” on words, whose Hasse diagram is always a tree; and the componentwise order on pairs, (a, b) ≤ (c, d) when a ≤ c and b ≤ d, which turns
            the plane into a poset in which (1, 2) and (2, 1) are incomparable. Divisors of n and subsets of a set are <em>lattices</em>: every two elements a, b have a
            greatest lower bound, the <em>meet</em> a ∧ b, and a least upper bound, the <em>join</em> a ∨ b. For divisors these are gcd and lcm, for subsets ∩ and ∪.
            Two words have a meet, their longest common prefix, but two words neither of which extends the other have no upper bound at all.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Maximal Is Not Greatest"
          theme="blue"
          description={
            <p>
              Start with 2 to 12 under “divides”: six elements have nothing above them, yet none is above all the others. Tap elements to see why, then switch to chains
              and antichains, and to Dilworth’s cover, where the number of chains always matches the largest antichain.
            </p>
          }
        />
        <MaximalNotGreatest />
        <DeepDive title="Maximal and greatest, with proofs; chains and Dilworth’s theorem" accentColor="blue">
          <p>
            <strong>Definitions.</strong> In a poset P, an element m is <em>maximal</em> if nothing is strictly above it: m ≤ x implies x = m. It is{' '}
            <em>greatest</em> if everything is below it: x ≤ m for all x. Minimal and least are the same with the order turned upside down. Maximal is a local
            statement (no way up from here) and greatest a global one (everything leads here), and in a total order they agree, which is why everyday language does not
            separate them.
          </p>
          <p>
            <strong>A greatest element is the unique maximal element.</strong> Let g be greatest. If g ≤ x then also x ≤ g, so x = g by antisymmetry: g is maximal. If
            m is any maximal element, then m ≤ g because g is greatest, and m = g because m is maximal. So there is at most one greatest element, and when it exists
            there are no other maximal ones. The converse fails: 2 to 12 under divisibility has six maximal elements (7, 8, 9, 10, 11 and 12) and no greatest.
          </p>
          <p>
            <strong>A finite non-empty poset has a maximal element.</strong> Start at any element. If it is not maximal, step to something strictly above it, and
            repeat. The elements visited form a strictly increasing sequence a<sub>1</sub> &lt; a<sub>2</sub> &lt; …, and no element can appear twice (if a
            <sub>i</sub> = a<sub>j</sub> with i &lt; j, transitivity gives a<sub>i</sub> &lt; a<sub>i</sub>). So the walk stops within |P| steps, and it can only stop
            at a maximal element. Finiteness is essential: ℕ with ≤ has no maximal element at all. For infinite posets the replacement is <em>Zorn’s lemma</em>: if every
            chain has an upper bound, there is a maximal element. It is equivalent to the axiom of choice; see{' '}
            <Link href="/set-theory/axiom-of-choice" className={LINK}>
              the Axiom of Choice
            </Link>
            .
          </p>
          <p>
            <strong>Chains, antichains and Dilworth’s theorem.</strong> A <em>chain</em> is a set of pairwise comparable elements and an <em>antichain</em> a set of
            pairwise incomparable ones. A chain and an antichain share at most one element, so covering P by chains needs at least as many chains as the largest
            antichain has elements. Robert Dilworth proved in 1950 that for a finite poset this many chains are always enough. The demo uses the proof by matching:
            make a left copy and a right copy of every element and join x on the left to y on the right whenever x &lt; y. A matching links elements into chains (x is
            followed by the y it is matched with), giving |P| − |M| chains, so a maximum matching gives the fewest. König’s theorem on bipartite graphs turns a maximum
            matching into a vertex cover of the same size, and the elements with neither copy in the cover form an antichain of size |P| − |M|. The dual statement is
            easier: the longest chain has as many elements as the fewest antichains that cover P, since the levels of the Hasse diagram are such antichains. For the
            subsets of an n-set the largest antichain is the middle layer, of size C(n, ⌊n/2⌋), which is Sperner’s theorem (1928).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Sort It into a Line"
          theme="blue"
          description={
            <p>
              Press Step or Play to get dressed one item at a time, or tap any glowing item to choose it yourself; the count says how many valid orders there are. In “Your
              own”, add a pair that closes a loop and watch every order disappear.
            </p>
          }
        />
        <SortIntoLine />
        <DeepDive title="Linear extensions, Szpilrajn’s theorem and Kahn’s algorithm" accentColor="blue">
          <p>
            <strong>Every finite partial order extends to a total order.</strong> A <em>linear extension</em> of a poset P is a total order ⪯ on the same set with a ≤
            b implying a ⪯ b; listing the elements in that order is a <em>topological sort</em>. To build one, take a minimal element of P (one exists, by the argument
            in the previous drawer) and put it first, remove it, and repeat on what is left, which is again a finite poset. Each element is placed only once everything
            below it has been placed, so every pair a ≤ b comes out in the right order. Different choices of minimal element give different extensions: an antichain of
            n elements has n! of them and a chain just one, the subsets of {'{'}a, b, c{'}'} have 48, and the getting-dressed poset has 192.
          </p>
          <p>
            <strong>Kahn’s algorithm.</strong> Arthur Kahn published this procedure in 1962 for scheduling the jobs of large networks: keep, for each element, a count
            of the unplaced elements that must come before it; repeatedly place an element whose count is zero and lower the counts of those after it. It runs in time
            proportional to the number of elements plus the number of pairs. If at some point elements remain but none has count zero, the remaining “before” arrows
            contain a cycle, and then no order exists at all: around a cycle a before b before … before a, each element would have to come before itself. So the same
            algorithm sorts a dependency graph or proves it cannot be sorted.
          </p>
          <p>
            <strong>Beyond the finite.</strong> Edward Szpilrajn proved in 1930 that every partial order, of any size, extends to a total order. The finite argument
            does not reach infinite sets, where there may be no minimal element to start from or no last stage to stop at, and Szpilrajn’s proof uses the axiom of
            choice. The usual modern proof goes through Zorn’s lemma: among the partial orders containing the given one, take a maximal one. It must be total, since if
            a and b were still incomparable one could add a ≤ b, close up transitively, and get a bigger partial order.
          </p>
          <p>
            <strong>Counting.</strong> The demo counts linear extensions by building them up one down-set at a time: the number of ways to reach a down-set S is the sum,
            over the maximal elements x of S, of the number of ways to reach S without x. Counting linear extensions in general is hard (it is #P-complete, a result of
            Brightwell and Winkler), so this works only for small posets. See also{' '}
            <ModuleLink href="/proof-techniques/well-ordering-principle" className={LINK}>
              Proof Techniques: the well-ordering principle
            </ModuleLink>{' '}
            and{' '}
            <Link href="/machine-learning/backpropagation" className={LINK}>
              Machine Learning: backpropagation
            </Link>
            , which walks a computation graph in topological order.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>A partial order is reflexive, antisymmetric and transitive, and may leave pairs incomparable; a total order compares everything.</li>
          <li>The Hasse diagram keeps only the covering pairs: everything else follows by transitivity.</li>
          <li>Maximal means nothing is above; greatest means everything is below, and a poset can have many maximal elements and no greatest.</li>
          <li>Every finite partial order can be sorted into a line, usually in many ways, and Kahn’s algorithm finds one or finds a cycle.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
