import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ProductGrid } from '@/components/SetTheory/Relations/ProductGrid';
import { RelationProperties } from '@/components/SetTheory/Relations/RelationProperties';
import { FunctionOrNot } from '@/components/SetTheory/Relations/FunctionOrNot';

export const metadata: Metadata = {
  title: 'Relations | Set Theory | MathAtlas',
  description:
    'Build the Cartesian product as a grid of ordered pairs and pick out relations as subsets of it. Check reflexive, symmetric, antisymmetric and transitive live on a grid and an arrow picture at once, watch Warshall’s algorithm build a transitive closure, and see when a relation is a function, from one dot per row to the vertical line test on a circle.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function RelationsPage() {
  return (
    <SetTheoryPageLayout slug="relations-and-functions">
      <PageHeader title="Relations" theme="blue">
        <p>
          “Less than”, “divides”, “is a sibling of”: a relation says which things are related to which. Set theory pins the idea down in one line: a relation is a set
          of ordered pairs. Draw the grid of every possible pair, pick some out, and see the same relation as a grid, as arrows and as a list, with its properties
          checked as you go.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A × B"
          theme="blue"
          description={
            <p>
              Change the sizes of A and B and count the cells of the grid, then tap cells to choose a relation and read it back as a list of pairs. Turn on B × A to
              see why the order inside a pair matters, and try a set of size zero.
            </p>
          }
        />
        <ProductGrid />
        <DeepDive title="Ordered pairs, the product and its size" accentColor="blue">
          <p>
            <strong>Pairs, not sets.</strong> The set {'{'}a, b{'}'} has no first or second element: {'{'}a, b{'}'} = {'{'}b, a{'}'}, and {'{'}a, a{'}'} = {'{'}a
            {'}'}. An <em>ordered pair</em> (a, b) remembers the order, and its one defining property is that (a, b) = (c, d) exactly when a = c and b = d. So (a, 1)
            ≠ (1, a), and (2, 2) is a perfectly good pair. Set theory can even build ordered pairs out of plain sets; Kuratowski’s definition (a, b) = {'{'}
            {'{'}a{'}'}, {'{'}a, b{'}'}{'}'} is in{' '}
            <Link href="/set-theory/axiomatic-set-theory" className={LINK}>
              Axiomatic Set Theory
            </Link>
            .
          </p>
          <p>
            <strong>The product.</strong> The Cartesian product is A × B = {'{'}(a, b) : a ∈ A and b ∈ B{'}'}. It is named after René Descartes, whose{' '}
            <em>La Géométrie</em> (1637) brought coordinates into geometry, so that a point of the plane is a pair of numbers; the plane is ℝ × ℝ, written ℝ². In general A × B ≠ B × A: the two are
            equal only when A = B or one of them is empty, which the demo checks for your sets.
          </p>
          <p>
            <strong>Its size.</strong> If |A| = n and |B| = m, then |A × B| = n·m: the pairs fall into n rows, one for each first entry, and each row has m pairs. In
            particular A × ∅ = ∅ for every A, because a pair needs a second entry and ∅ has none to give. A <em>relation from A to B</em> is any subset R ⊆ A × B,
            and we write a R b for (a, b) ∈ R. Since a set of n·m elements has 2<sup>nm</sup> subsets, there are 2<sup>nm</sup> relations from A to B; even when A ×
            B = ∅ there is one, the empty relation.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Properties of a Relation"
          theme="blue"
          description={
            <p>
              Tap cells in the grid or arrows in the picture and watch four verdicts update; a failing verdict lights up the pairs to blame. Then press a closure to add
              exactly the missing pairs, and step through the transitive closure one element at a time.
            </p>
          }
        />
        <RelationProperties />
        <DeepDive title="The four properties, vacuous truth and closures" accentColor="blue">
          <p>
            <strong>Definitions.</strong> A relation R on a set X (a subset of X × X) is <em>reflexive</em> if ∀a ∈ X: a R a; <em>symmetric</em> if ∀a, b: a R b ⇒
            b R a; <em>antisymmetric</em> if ∀a, b: (a R b and b R a) ⇒ a = b; and <em>transitive</em> if ∀a, b, c: (a R b and b R c) ⇒ a R c. In the grid,
            reflexive means the whole diagonal is filled, symmetric means the grid is its own mirror image in the diagonal, and antisymmetric means no filled cell
            off the diagonal has a filled mirror image. Antisymmetric is not the opposite of symmetric: a relation is both exactly when it lies inside equality,
            {' '}that is, when it has loops and nothing else; and {'{'}(1, 2), (2, 1), (2, 3){'}'} is neither.
          </p>
          <p>
            <strong>Vacuous truth.</strong> Each of the last three properties says “for every pair (or triple) of a certain kind, something holds”. If there are no
            pairs of that kind, the statement is true with nothing to check. So the empty relation is symmetric, antisymmetric and transitive. It is not reflexive on a
            non-empty set, because reflexivity demands that loops exist. On X = ∅ the empty relation is the only relation there is, and it is reflexive too.
          </p>
          <p>
            <strong>Closures.</strong> The reflexive closure of R adds the missing loops, and the symmetric closure adds the reverse of every pair. The transitive
            closure is the smallest transitive relation containing R. It exists because <em>an intersection of transitive relations is transitive</em>: if every T
            <sub>i</sub> is transitive and a R b, b R c in their intersection, then a T<sub>i</sub> b and b T<sub>i</sub> c in each, so a T<sub>i</sub> c in each, so
            (a, c) is in the intersection. Intersecting all the transitive relations containing R (X × X is one) gives the smallest. Concretely, a is related to c in
            the closure exactly when there is a path of arrows from a to c. Warshall’s algorithm, published by Stephen Warshall in 1962, finds every such path by
            allowing the elements one at a time as stopping points: after element k, a → b is present whenever a path from a to b uses only the first k elements in
            between. Applied to b = a + 1 it produces &lt;.
          </p>
          <p>
            <strong>The two most important kinds.</strong> Reflexive, symmetric and transitive together make an{' '}
            <Link href="/set-theory/equivalence-relations" className={LINK}>
              equivalence relation
            </Link>
            , such as “same parity”; reflexive, antisymmetric and transitive make a{' '}
            <Link href="/set-theory/orders" className={LINK}>
              partial order
            </Link>
            , such as ≤ or “divides”. Each has a lesson of its own.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="When Is a Relation a Function?"
          theme="blue"
          description={
            <p>
              Tap cells until every row has exactly one dot, and the arrow diagram of the function appears beside the grid. In the second view, drag the vertical line
              across the circle, then switch to its upper half.
            </p>
          }
        />
        <FunctionOrNot />
        <DeepDive title="Functions as relations, and why the codomain counts" accentColor="blue">
          <p>
            <strong>The definition.</strong> A function f from A to B is a relation f ⊆ A × B in which every a ∈ A has exactly one b with (a, b) ∈ f; we write f(a) =
            b. “At least one” means f is defined everywhere on A; “at most one” means its value is never ambiguous. A is the <em>domain</em>, B the{' '}
            <em>codomain</em>, and the set of pairs itself is the <em>graph</em> of f. In the plane, the graph is a set of points, and “exactly one y for each x” is
            the vertical line test: the circle x² + y² = 4 fails it at x = 0, where both y = 2 and y = −2 qualify, while its upper half y = √(4 − x²) passes.
          </p>
          <p>
            <strong>The codomain is part of the data.</strong> The graph alone does not tell you B: the pairs of x ↦ x² on ℝ are the same whether we call the codomain
            ℝ or [0, ∞). So a function is usually defined as the triple (A, B, graph), and the two choices give two different functions, one surjective and one not.
            Mathematicians who define a function as its set of pairs alone say instead that it is a function <em>into</em> any B containing its values. A{' '}
            <em>partial function</em> drops the “at least one”: some elements of A may have no value, as 1/x has none at 0. See{' '}
            <Link href="/set-theory/injections-surjections-bijections" className={LINK}>
              Injective, Surjective, Bijective
            </Link>{' '}
            for what the columns of the grid say about a function.
          </p>
          <p>
            <strong>History.</strong> For Euler and his contemporaries a function was mostly a formula. In 1837 Peter Gustav Lejeune Dirichlet described a function as
            any rule giving each x one y, with no need for a single formula. The modern definition, that a function
            simply <em>is</em> its set of ordered pairs, became standard in the twentieth century, once set theory had made the ordered pair a set. It ties the
            relations on this page, and every function in mathematics, to the one notion of a set. See also{' '}
            <Link href="/category-theory/objects-morphisms" className={LINK}>
              Category Theory
            </Link>
            , which takes functions, rather than sets, as the starting point.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>A × B is the set of all ordered pairs (a, b), and |A × B| = |A|·|B|, so A × ∅ = ∅.</li>
          <li>A relation from A to B is any subset of A × B: a grid of chosen cells, a picture of arrows, or a list of pairs.</li>
          <li>Reflexive, symmetric, antisymmetric and transitive are checked pair by pair, and one witness is enough to break each.</li>
          <li>A function is a relation with exactly one partner for every input: one dot per row, or one point on every vertical line.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
