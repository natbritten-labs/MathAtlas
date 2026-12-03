import React from 'react';
import type { Metadata } from 'next';
import { HomotopyTypeTheoryPageLayout } from '@/components/HomotopyTypeTheory/HomotopyTypeTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FormalSyntax } from '@/components/HomotopyTypeTheory/shared/FormalSyntax';
import { FiberInspector } from '@/components/HomotopyTypeTheory/Univalence/FiberInspector';
import { UnivalenceBridge } from '@/components/HomotopyTypeTheory/Univalence/UnivalenceBridge';
import { StructureTransport } from '@/components/HomotopyTypeTheory/Univalence/StructureTransport';
import { MathText } from '@/components/shared/MathText';

export const metadata: Metadata = {
  title: 'Univalence | Homotopy Type Theory | MathAtlas',
  description:
    'Voevodsky’s axiom: equivalences as maps with contractible fibers, paths between types in the universe, and the payoff — isomorphic structures really are equal.',
};

export default function UnivalencePage() {
  return (
    <HomotopyTypeTheoryPageLayout slug="univalence">
      <PageHeader title="Univalence" theme="violet">
        <p>
          Mathematicians treat isomorphic structures as the same thing every day.
          <strong>Univalence</strong> makes that official: a path between two types <em>is</em> an
          equivalence between them, so structure and theorems transfer for free.
        </p>
      </PageHeader>

      {/* Demo 1: FiberInspector */}
      <section className="space-y-4">
        <SectionHeader
          title="The Fiber Inspector"
          theme="violet"
          description={
            <p>
              Hover a point of B to light up its fiber. The badges show which maps are surjective,
              which are embeddings, and which are equivalences.
            </p>
          }
        />
        <FiberInspector />
        <DeepDive title="What Counts as the Same" accentColor="violet">
          <p>
            The naive definition — &ldquo;f is an equivalence if it has an inverse&rdquo; — turns
            out to be subtly wrong, because an inverse is <strong>data</strong>, not a property. A
            quasi-inverse is a package: a map g together with two homotopies witnessing that the
            round trips are the identity, and one map can carry many genuinely different packages.
            Carrying the package changes the type of the thing you are holding, which wrecks the
            bookkeeping later. The right notion looks at <strong>fibers</strong> instead. The fiber
            of f over y is the type of points x of A equipped with a path f(x) = y — a point
            dragging a whisker. Then f is an <strong>equivalence</strong> when every fiber is{' '}
            <strong>contractible</strong>: exactly one point of A over each point of B, up to a
            contractible wiggle. This splits neatly in two, as the demo shows — every fiber
            inhabited makes f <em>surjective</em>, every fiber a proposition makes f an{' '}
            <em>embedding</em> — and, unlike having-an-inverse, being an equivalence is a mere
            proposition: any two proofs of it are equal, so it is a property a map simply has or
            lacks.
          </p>
          <FormalSyntax>
            <MathText>{`fib_f(y) :≡ Σ(x : A) (f(x) = y)          the fiber of f over y
isequiv(f) :≡ Π(y : B) isContr(fib_f(y))   every fiber contractible

qinv(f) :≡ Σ(g : B → A) ((f ∘ g ~ id_B) × (g ∘ f ~ id_A))
  — a quasi-inverse: DATA, and a map can carry many of them

qinv(f) → isequiv(f)   and   isequiv(f) → qinv(f),
but only isequiv(f) is a mere proposition — a property.

A ≃ B :≡ Σ(f : A → B) isequiv(f)`}</MathText>
          </FormalSyntax>
        </DeepDive>
      </section>

      {/* Demo 2: UnivalenceBridge */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Univalence Bridge"
          theme="violet"
          description={
            <p>
              Wire a bijection, press <strong>ua</strong>, and it becomes a path between types.
              Click elements to transport them across.
            </p>
          }
        />
        <UnivalenceBridge />
        <DeepDive title="A Path Between Types" accentColor="violet">
          <p>
            The universe 𝒰 is itself a type, so it is itself a <strong>space</strong> — one whose
            points are types. What could a path A = B in that space mean? One direction is free:
            given such a path, transport along it carries elements of A to elements of B, and this
            always yields an equivalence. That canonical map is called <strong>idtoeqv</strong>.
            Univalence is the statement that idtoeqv is <em>itself an equivalence</em>: paths
            between types correspond exactly to equivalences between them, with an inverse map{' '}
            <strong>ua</strong> turning any equivalence into a path.
          </p>
          <p>
            Note the direction of the move. Univalence does not collapse different types into one;
            it <strong>expands</strong> what counts as an equality until equality matches
            equivalence. The identity type on the universe was underdetermined — nothing in the
            rules said how many paths it had — and the axiom resolves the ambiguity generously, in
            favor of how mathematics is actually practiced. And the correspondence is structural,
            not just a bijection: path algebra mirrors equivalence algebra exactly. The identity
            equivalence becomes reflexivity, concatenation becomes composition, reversal becomes
            inverse, and transporting along ua(f) simply applies f. Univalence has a sibling axiom,{' '}
            <strong>function extensionality</strong>, which plays the same expanding game one floor
            down: a path between two functions is exactly a pointwise family of paths between their
            values — and it follows from univalence.
          </p>
          <FormalSyntax>
            <MathText>{`idtoeqv : (A =_𝒰 B) → (A ≃ B)      defined by transport

Univalence (Voevodsky):  idtoeqv is an equivalence
  (A =_𝒰 B) ≃ (A ≃ B)
  ua : (A ≃ B) → (A =_𝒰 B)          its inverse

ua(id_A) = refl_A                    identity ↔ reflexivity
ua(f) ⁻¹ = ua(f ⁻¹)                  inverse ↔ reversal
ua(f) · ua(g) = ua(g ∘ f)            composition ↔ concatenation
transport^(X ↦ X)(ua(f), x) = f(x)   transport applies f

Function extensionality:  (f = g) ≃ Π(x : A) (f(x) = g(x))`}</MathText>
          </FormalSyntax>
        </DeepDive>
      </section>

      {/* Demo 3: StructureTransport */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Transporting a Group Across ua(e)"
          theme="violet"
          description={
            <p>
              Choose an equivalence and press transport. The multiplication table arrives on the
              other side cell by cell.
            </p>
          }
        />
        <StructureTransport />
        <DeepDive title="Send Over, Multiply, Bring Back" accentColor="violet">
          <p>
            Here is why the axiom earns its keep. A <strong>semigroup</strong> is a type A packaged
            with a multiplication m and a proof that m is associative — a structured type. Given an
            equivalence e : A ≃ B, univalence hands us the path ua(e), and transport carries the{' '}
            <em>entire package</em> across it. Chasing the definitions, the multiplication that
            arrives on B is exactly m&prime;(b₁, b₂) = e(m(e⁻¹(b₁), e⁻¹(b₂))): send both arguments
            back with e⁻¹, multiply where you know how, carry the answer over with e. That is
            precisely the formula a working mathematician would write down by hand — and the
            associativity proof rides along automatically, with no cases to re-check. Better still,
            the correspondence runs both ways: an <em>equality</em> of semigroups, unpacked, is
            precisely a semigroup <em>isomorphism</em> — a bijection that respects multiplication.
            &ldquo;Isomorphic&rdquo; and &ldquo;equal&rdquo; are no longer an abuse of notation
            apart; theorems about one structure transfer to the other for free.
          </p>
          <FormalSyntax>
            {`SemigroupStr(A) :≡ Σ(m : A → A → A)
                     Π(x y z : A) m(x, m(y, z)) = m(m(x, y), z)

Given e : A ≃ B, transport SemigroupStr along ua(e):
  m′(b₁, b₂) = e( m( e⁻¹(b₁), e⁻¹(b₂) ) )
               send over, multiply, bring back

An equality of semigroups
  (A, m, assoc) = (B, m′, assoc′)
unpacks, via univalence, to precisely a semigroup isomorphism:
  e : A ≃ B  with  e(m(x, y)) = m′(e(x), e(y))`}
          </FormalSyntax>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>An equivalence is a map whose every fiber is contractible.</li>
          <li>The universe is a space whose points are types.</li>
          <li>Univalence: paths between types are exactly equivalences.</li>
          <li>Structure transports for free: isomorphic structures are equal.</li>
        </ul>
      </SummaryCard>
    </HomotopyTypeTheoryPageLayout>
  );
}
