import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FirstThenG } from '@/components/SetTheory/Composition/FirstThenG';
import { UndoIt } from '@/components/SetTheory/Composition/UndoIt';
import { Permutations } from '@/components/SetTheory/Composition/Permutations';

export const metadata: Metadata = {
  title: 'Composition and Inverses | Set Theory | MathAtlas',
  description:
    'Chain two functions you draw and trace each element through the middle set, see which properties the composite inherits and why the converses fail, build left and right inverses of your own function, take images and inverse images of subsets, and watch a permutation break into cycles that return home after the lcm of their lengths.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function CompositionAndInversesPage() {
  return (
    <SetTheoryPageLayout slug="composition-and-inverses">
      <PageHeader title="Composition and Inverses" theme="blue">
        <p>
          Do one function, then another, and you have a third: g ∘ f, read “g after f”. Composites inherit some properties and not others, and undoing a function turns
          out to be two different questions, one answered by injectivity and the other by surjectivity. Draw the functions yourself, trace elements through them, and
          watch a permutation spin its cycles until everything is back where it started.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="First f, then g"
          theme="blue"
          description={
            <p>
              Draw f from A to B and g from B to C, then press an element under “Trace” to follow it through B to its place under g ∘ f. Watch the facts beside the
              diagram light up, load a counterexample to a converse, and try Order matters to see g ∘ f and f ∘ g disagree.
            </p>
          }
        />
        <FirstThenG />
        <DeepDive title="Composition, associativity and identities" accentColor="blue">
          <p>
            <strong>Definition.</strong> If f : A → B and g : B → C, the composite g ∘ f : A → C is defined by (g ∘ f)(a) = g(f(a)). It is written right to left
            because that is how it acts on an element: the function nearest to a acts first. It needs f to land where g starts; strictly, the codomain of f must be the
            domain of g (it is enough for the image of f to lie inside the domain of g, but then one is really composing g with f regarded as a function into that
            domain).
          </p>
          <p>
            <strong>Associativity.</strong> For f : A → B, g : B → C and h : C → D, h ∘ (g ∘ f) = (h ∘ g) ∘ f. Proof: two functions with the same domain and codomain
            are equal when they agree at every element, and for each a ∈ A both sides send a to h(g(f(a))): the left side as h((g ∘ f)(a)) = h(g(f(a))), the right
            side as (h ∘ g)(f(a)) = h(g(f(a))). So brackets can be dropped and one writes h ∘ g ∘ f. The <em>identity</em> id<sub>A</sub> : A → A, a ↦ a, does
            nothing: f ∘ id<sub>A</sub> = f = id<sub>B</sub> ∘ f for every f : A → B.
          </p>
          <p>
            <strong>Not commutative.</strong> f ∘ g need not even be defined when g ∘ f is, and if A, B and C are all the same set, so that both are defined, they
            usually differ. On {'{'}1, 2, 3{'}'}, let f swap 1 and 2 and let g swap 2 and 3. Then g(f(1)) = g(2) = 3 but f(g(1)) = f(1) = 2. Composition behaves like
            multiplication of matrices, which is no accident: multiplying matrices is composing the linear maps they stand for. See also{' '}
            <Link href="/linear-algebra/composition-inverses" className={LINK}>
              Linear Algebra: composition and inverses
            </Link>{' '}
            and{' '}
            <Link href="/category-theory/composition-identity" className={LINK}>
              Category Theory: composition and identity
            </Link>
            , where these two laws, associativity and identities, are all that is asked of arrows.
          </p>
        </DeepDive>
        <DeepDive title="What a composite inherits, with proofs, and the converses that fail" accentColor="blue">
          <p>
            <strong>Injective.</strong> If f and g are injective, so is g ∘ f: if g(f(a)) = g(f(a′)) then f(a) = f(a′) because g is injective, and then a = a′ because
            f is. Conversely, <em>if g ∘ f is injective then f is injective</em>: if f(a) = f(a′) then applying g gives g(f(a)) = g(f(a′)), so a = a′. Once f has merged
            two inputs, nothing later can separate them.
          </p>
          <p>
            <strong>Surjective.</strong> If f and g are surjective, so is g ∘ f: given c ∈ C, pick b with g(b) = c, then a with f(a) = b, and g(f(a)) = c. And{' '}
            <em>if g ∘ f is surjective then g is surjective</em>: every c equals g(f(a)) for some a, so c = g(b) with b = f(a). Every path to C ends with an arrow of g.
            Putting the two halves together, a composite of bijections is a bijection.
          </p>
          <p>
            <strong>The converses fail.</strong> g ∘ f injective does not make g injective: take A = {'{'}1, 2{'}'}, B = {'{'}a, b, c{'}'}, C = {'{'}p, q{'}'}, f(1) = a,
            f(2) = b, and g(a) = p, g(b) = g(c) = q. Then g ∘ f sends 1 to p and 2 to q, which is injective, yet g merges b and c. The trouble sits at c, which f never
            reaches, so g ∘ f never sees it. In the same way g ∘ f surjective does not make f surjective, and in this example g ∘ f is even a bijection although f is not
            surjective and g is not injective. The demo finds such examples by searching every pair of functions between small sets.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Undo It"
          theme="blue"
          description={
            <p>
              Draw f and see which inverses it has: for an injective f, redraw the free arrows of a left inverse; for a surjective f, choose which input each right inverse
              sends back, then press Send everyone home. In the second view, press elements to choose subsets and compare f(S ∩ T) with f(S) ∩ f(T).
            </p>
          }
        />
        <UndoIt />
        <DeepDive title="Left inverses, right inverses and the inverse" accentColor="blue">
          <p>
            <strong>Left inverse ⟺ injective.</strong> Let f : A → B with A non-empty. If g ∘ f = id<sub>A</sub>, then f is injective, because id<sub>A</sub> is (this
            is the inheritance fact above). Conversely, if f is injective, define g : B → A by sending each b in the image to the unique a with f(a) = b, and every other
            b to some fixed a₀ ∈ A; then g(f(a)) = a for every a. The non-empty condition matters only for the missed elements: if A = ∅ and B is not, there is nowhere
            to send them. For finite sets there are |A|<sup>k</sup> left inverses, where k is the number of elements of B that f misses.
          </p>
          <p>
            <strong>Right inverse ⟺ surjective.</strong> If f ∘ h = id<sub>B</sub> then f is surjective, since every b equals f(h(b)). Conversely, if f is surjective,
            each fibre f⁻¹({'{'}b{'}'}) is non-empty; choose one element h(b) from each, and f(h(b)) = b. The number of right inverses is the product of the fibre sizes,
            because the choices are independent. For finitely many fibres the choosing needs no special justification, but for infinitely many non-empty sets at once,
            the claim that a single choice from each can always be made is exactly the{' '}
            <Link href="/set-theory/axiom-of-choice" className={LINK}>
              axiom of choice
            </Link>
            : in fact “every surjection has a right inverse” is equivalent to it.
          </p>
          <p>
            <strong>Two-sided inverses are unique.</strong> If g ∘ f = id<sub>A</sub> and f ∘ h = id<sub>B</sub>, then g = g ∘ id<sub>B</sub> = g ∘ (f ∘ h) = (g ∘ f) ∘
            h = id<sub>A</sub> ∘ h = h, using associativity. So a function with both a left and a right inverse has exactly one two-sided inverse, written f⁻¹, and f
            has one exactly when it is a bijection. Its arrow diagram is the diagram of f with every arrow reversed.
          </p>
        </DeepDive>
        <DeepDive title="Images, inverse images and the two meanings of f⁻¹" accentColor="blue">
          <p>
            <strong>Definitions.</strong> For S ⊆ A the <em>image</em> is f(S) = {'{'}f(a) : a ∈ S{'}'}, and for V ⊆ B the <em>inverse image</em> or{' '}
            <em>preimage</em> is f⁻¹(V) = {'{'}a ∈ A : f(a) ∈ V{'}'}. The notation clashes: f⁻¹(V) is defined for every function, invertible or not, whereas f⁻¹ as a
            function exists only for bijections. When f is a bijection the two readings agree, since the preimage of V is then its image under the inverse function.
          </p>
          <p>
            <strong>Preimages are well behaved.</strong> f⁻¹(V ∪ W) = f⁻¹(V) ∪ f⁻¹(W), f⁻¹(V ∩ W) = f⁻¹(V) ∩ f⁻¹(W), and f⁻¹(B ∖ V) = A ∖ f⁻¹(V): each is a
            statement about one element a, and “f(a) ∈ V or f(a) ∈ W” is the same as “f(a) ∈ V ∪ W”, and so on. This is why preimages, not images, appear in the
            definition of a continuous map in topology and of a measurable function.
          </p>
          <p>
            <strong>Images only half so.</strong> f(S ∪ T) = f(S) ∪ f(T) always. But f(S ∩ T) ⊆ f(S) ∩ f(T), and the inclusion can be strict: if f(s) = f(t) with s in S
            only and t in T only, their common target lies in f(S) ∩ f(T) but perhaps not in f(S ∩ T). Equality for every S and T holds exactly when f is injective:
            if f is injective and b = f(s) = f(t) with s ∈ S and t ∈ T, then s = t ∈ S ∩ T; if f is not, take S = {'{'}s{'}'} and T = {'{'}t{'}'} for a colliding
            pair, so that S ∩ T = ∅ but f(S) ∩ f(T) is not empty. Similarly f(f⁻¹(V)) = V ∩ f(A), which is all of V only when f is surjective, and S ⊆ f⁻¹(f(S)), with
            equality for every S only when f is injective.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Permutations"
          theme="blue"
          description={
            <p>
              A bijection from a set to itself is a permutation. Edit one on the circle or in its two-line notation, then press Play and watch each coloured cycle turn
              until every token is home; in Compose two, edit p and q and see where q ∘ p and p ∘ q part company.
            </p>
          }
        />
        <Permutations />
        <DeepDive title="Cycles, order and the inverse of a permutation" accentColor="blue">
          <p>
            <strong>Cycles.</strong> Start at any element x of a finite set and apply a permutation p repeatedly: x, p(x), p(p(x)), …. The values cannot all differ, so
            some p<sup>i</sup>(x) = p<sup>j</sup>(x) with i &lt; j, and because p is injective this peels back to x = p<sup>j − i</sup>(x): the orbit returns to x and
            closes up into a cycle. Different cycles cannot share an element (again by injectivity), so <em>every permutation is a product of disjoint cycles</em>, and
            the decomposition is unique apart from the order in which the cycles are written and the element each starts from. The notation (1 3 5)(2 4) means 1 ↦ 3 ↦
            5 ↦ 1 and 2 ↦ 4 ↦ 2. Augustin-Louis Cauchy introduced this cycle notation in 1815.
          </p>
          <p>
            <strong>Order.</strong> A cycle of length L returns every element to its start after L steps, and at no smaller positive number of steps. Disjoint cycles act
            independently, so p<sup>k</sup> is the identity exactly when k is a multiple of every cycle length; the least such k, the <em>order</em> of p, is the least
            common multiple of the cycle lengths. On 9 elements the largest possible order is 20, from a 4-cycle and a 5-cycle.
          </p>
          <p>
            <strong>Inverse and parity.</strong> The inverse of a permutation reverses every arrow, so it has the same cycles run backwards: the inverse of (1 3 5)(2 4) is
            (1 5 3)(2 4). Composing permutations in the two orders usually gives different answers, as the second view shows. Each permutation is also <em>even</em> or{' '}
            <em>odd</em>, according to whether n minus the number of its cycles (fixed points included) is even or odd; composing two of the same parity gives an even permutation, and two of different parity an odd one. The
            permutations of a set, with composition, form the symmetric group; see also{' '}
            <Link href="/group-theory" className={LINK}>
              Group Theory
            </Link>{' '}
            and{' '}
            <Link href="/combinatorics/permutations" className={LINK}>
              Combinatorics: permutations
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>g ∘ f means first f, then g; composition is associative, has identities, and is not commutative.</li>
          <li>If g ∘ f is injective then f is; if g ∘ f is surjective then g is; the converses fail.</li>
          <li>A left inverse exists exactly for injections, a right inverse exactly for surjections, and a two-sided inverse, unique, for bijections.</li>
          <li>Every permutation splits into disjoint cycles, and returns to the identity after the lcm of their lengths.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
