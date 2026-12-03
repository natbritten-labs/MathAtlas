import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RussellsParadox } from '@/components/SetTheory/Axioms/RussellsParadox';
import { AxiomGallery } from '@/components/SetTheory/Axioms/AxiomGallery';
import { EverythingFromNothing } from '@/components/SetTheory/Axioms/EverythingFromNothing';

export const metadata: Metadata = {
  title: 'Axiomatic Set Theory | Set Theory | MathAtlas',
  description:
    'File collections by whether they contain themselves and watch Russell’s paradox appear, try each ZFC axiom on live sets, and build numbers, ordered pairs and functions from the empty set alone.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function AxiomaticSetTheoryPage() {
  return (
    <SetTheoryPageLayout slug="axiomatic-set-theory">
      <PageHeader title="Axiomatic Set Theory" theme="blue">
        <p>
          If every description gave a set, one description would give a contradiction. Zermelo–Fraenkel set theory with choice (ZFC) replaces “any collection is a set” with
          a short list of axioms, each building new sets from sets already there. Starting from nothing but the empty set, they build the numbers, pairs, functions and the
          rest of mathematics.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Russell’s Paradox"
          theme="blue"
          description={
            <p>
              Tap each collection to file it by whether it is a member of itself, then try to put R, the collection of the second bin, in either bin. In the second view,
              draw who belongs to whom inside a set and see why R taken inside a set is harmless.
            </p>
          }
        />
        <RussellsParadox />
        <DeepDive title="Naive comprehension, Russell’s letter, and the axioms that replaced it" accentColor="blue">
          <p>
            <strong>The paradox.</strong> Naive set theory has one rule, <em>comprehension</em>: for any property φ there is a set {'{'}x : φ(x){'}'} of exactly the
            things with that property. Take φ(x) to be x ∉ x and call the set R. Then for any x, x ∈ R ⇔ x ∉ x. Putting x = R gives R ∈ R ⇔ R ∉ R, which is false
            whichever way round it is read. No logic beyond this is needed, so the rule itself is inconsistent. The barber of the village who shaves exactly those who do
            not shave themselves is the same argument; there the conclusion is simply that no such barber exists.
          </p>
          <p>
            <strong>History.</strong> Bertrand Russell found the contradiction in 1901 and wrote to Gottlob Frege about it in June 1902, just as the second volume of
            Frege’s <em>Grundgesetze der Arithmetik</em> was going to press. Frege’s system, meant to derive arithmetic from logic, contained an axiom that amounts to
            comprehension, and Frege added an appendix acknowledging the problem. In 1908 Ernst Zermelo published axioms for sets that allow comprehension only{' '}
            <em>inside</em> a set already known to exist. In 1922 Abraham Fraenkel and Thoralf Skolem independently proposed the axiom of replacement, needed for sets
            such as {'{'}ℕ, 𝒫(ℕ), 𝒫(𝒫(ℕ)), …{'}'}. Zermelo–Fraenkel set theory is ZF; with the axiom of choice added it is ZFC, the standard foundation today.
          </p>
          <p>
            <strong>The repair is Cantor’s argument.</strong> Separation gives, for any set A, the set R<sub>A</sub> = {'{'}x ∈ A : x ∉ x{'}'}. The same reasoning now
            proves something true instead of something absurd: if R<sub>A</sub> were in A, then R<sub>A</sub> ∈ R<sub>A</sub> ⇔ R<sub>A</sub> ∉ R<sub>A</sub>, so
            R<sub>A</sub> ∉ A. Every set has a subset that is not one of its members. This is the diagonal argument behind Cantor’s theorem that no set maps onto its
            own power set; see also{' '}
            <Link href="/set-theory/uncountable-sets" className={LINK}>
              Uncountable Sets
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Axioms, Building"
          theme="blue"
          description={
            <p>
              Each card is one axiom of ZFC with a small builder: type two sets, pick members, choose a property or a rule, or step down a chain, and watch the set the
              axiom provides. Open “Formal statement” on any card to see it in logical notation.
            </p>
          }
        />
        <AxiomGallery />
        <DeepDive title="The ZFC axioms, what each is for, and why there is no set of all sets" accentColor="blue">
          <p>
            <strong>The list.</strong> ZFC is written in first-order logic with one relation, ∈, and every object is a set. <em>Extensionality</em> says a set is
            determined by its members. <em>Empty set</em>, <em>pairing</em>, <em>union</em> and <em>power set</em> each provide one new set from old ones: ∅,{' '}
            {'{'}a, b{'}'}, ⋃F and 𝒫(A). <em>Separation</em> is a schema, one axiom for each property φ, giving {'{'}x ∈ A : φ(x){'}'}. <em>Replacement</em> is a
            schema too: if a formula defines a rule x ↦ F(x) on the members of A, then {'{'}F(x) : x ∈ A{'}'} is a set. <em>Infinity</em> provides a set containing ∅
            and closed under x ↦ x ∪ {'{'}x{'}'}, and from it separation cuts out the smallest such set, ω. <em>Foundation</em> says every non-empty set has an
            ∈-minimal member, and <em>choice</em> says every set of non-empty sets has a choice function. (Some lists omit the empty-set axiom, since separation applied
            to any set with the property x ≠ x gives ∅.)
          </p>
          <p>
            <strong>Theorem: there is no set of all sets.</strong> Suppose V were a set containing every set. By separation, R = {'{'}x ∈ V : x ∉ x{'}'} is a set, so R ∈ V,
            and then R ∈ R ⇔ (R ∈ V and R ∉ R) ⇔ R ∉ R, a contradiction. So collections such as “all sets” or “all sets with more than three members” are not sets in
            ZFC; they are called <em>proper classes</em>. The first bin of the shelf in the first demo contained only proper classes and things that are not pure sets at
            all.
          </p>
          <p>
            <strong>Foundation rules out x ∈ x.</strong> Given any set x, apply foundation to {'{'}x{'}'}: its only member, x, must share no member with {'{'}x{'}'}. If x ∈ x
            then x would be a common member, so x ∉ x. The same argument applied to {'{'}x<sub>0</sub>, x<sub>1</sub>, x<sub>2</sub>, …{'}'} shows there is no infinite
            descending chain x<sub>0</sub> ∋ x<sub>1</sub> ∋ x<sub>2</sub> ∋ …. Foundation was formulated by John von Neumann in the 1920s; it is almost never used in
            ordinary mathematics, but it gives the universe of sets its layered shape, every set appearing at some rank. The pure sets of the builders are the{' '}
            <em>hereditarily finite</em> sets, the sets of finite rank; they satisfy every axiom except infinity.
          </p>
          <p>
            <strong>Choice</strong> is the one axiom that asserts a set exists without describing it. Zermelo used it in 1904 to prove that every set can be well-ordered,
            and it was controversial for decades; see also{' '}
            <Link href="/set-theory/axiom-of-choice" className={LINK}>
              The Axiom of Choice
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Everything From Nothing"
          theme="blue"
          description={
            <p>
              Press Play to build each number from the last as n ∪ {'{'}n{'}'}, then switch tabs to make ordered pairs, write a function you draw as a pure set, and turn
              any natural number into a set and back.
            </p>
          }
        />
        <EverythingFromNothing />
        <DeepDive title="Numbers, pairs and functions as sets, and the limits of the foundation" accentColor="blue">
          <p>
            <strong>Numbers.</strong> John von Neumann defined the ordinals in 1923 so that each is the set of the ones before it: 0 = ∅ and n + 1 = n ∪ {'{'}n{'}'}, so
            n = {'{'}0, 1, …, n − 1{'}'}. Then n has exactly n members, m &lt; n means m ∈ n, and also m ⊂ n, and every numeral is <em>transitive</em> (its members are
            also subsets). The proof is an induction: if n = {'{'}0, …, n − 1{'}'} then n + 1 = n ∪ {'{'}n{'}'} = {'{'}0, …, n{'}'}. The same definition continues past
            the finite, with ω = {'{'}0, 1, 2, …{'}'} next; see also{' '}
            <Link href="/set-theory/ordinals-and-the-continuum" className={LINK}>
              Ordinals and the Continuum
            </Link>
            . Zermelo’s numerals, 0 = ∅ and n + 1 = {'{'}n{'}'}, work just as well for counting, but they do not generalise so neatly beyond ω.
          </p>
          <p>
            <strong>Theorem (Kuratowski, 1921): (a, b) = {'{{a}, {a, b}}'} is an ordered pair</strong>, meaning (a, b) = (c, d) exactly when a = c and b = d. If a = b the pair is {'{{a}}'}, with one member; so (c, d) has one member too, which forces {'{'}c{'}'} = {'{'}c, d{'}'} = {'{'}a{'}'}, and c = d = a. If a ≠ b the pair has two
            members, a singleton {'{'}a{'}'} and a two-element set {'{'}a, b{'}'}; then c ≠ d as well, and the singletons must match, so a = c, and then {'{'}a, b{'}'} ={' '}
            {'{'}a, d{'}'} gives b = d. Norbert Wiener had found the first such definition in 1914, (a, b) = {'{{{a}, ∅}, {{b}}}'}; Kuratowski’s simpler one became standard.
          </p>
          <p>
            <strong>Then everything else.</strong> A <em>relation</em> from A to B is a set of pairs, a subset of A × B, and a <em>function</em> is a relation with
            exactly one pair (a, b) for each a ∈ A. The integers are classes of pairs of natural numbers and the rationals classes of pairs of integers (see also{' '}
            <Link href="/set-theory/equivalence-relations" className={LINK}>
              Equivalence Relations
            </Link>
            ); the reals are Dedekind cuts, sets of rationals, or classes of Cauchy sequences of rationals. Every hereditarily finite set even has a natural number of its
            own: Wilhelm Ackermann’s coding sends A to the sum of 2<sup>code(x)</sup> over its members x, a bijection between those sets and ℕ.
          </p>
          <p>
            <strong>What the axioms cannot do.</strong> By Kurt Gödel’s second incompleteness theorem of 1931, if ZFC is consistent it cannot prove its own consistency;
            we use it because it has served without contradiction for a century, not because it has been proved safe. See also{' '}
            <Link href="/logic/incompleteness" className={LINK}>
              Logic: incompleteness
            </Link>
            . Sets are not the only possible foundation: see also{' '}
            <Link href="/homotopy-type-theory" className={LINK}>
              Homotopy Type Theory
            </Link>{' '}
            and{' '}
            <Link href="/category-theory" className={LINK}>
              Category Theory
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>Letting every description define a set is contradictory: Russell’s R would be a member of itself exactly when it is not.</li>
          <li>ZFC’s axioms only build sets from sets already there, and separation carves subsets out of a given set, so R inside a set is harmless.</li>
          <li>There is no set of all sets, and by foundation no set is a member of itself.</li>
          <li>From ∅ alone come the numbers (n + 1 = n ∪ {'{'}n{'}'}), ordered pairs {'{{a}, {a, b}}'}, functions and the rest of mathematics.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
