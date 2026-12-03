import React from 'react';
import type { Metadata } from 'next';
import { HomotopyTypeTheoryPageLayout } from '@/components/HomotopyTypeTheory/HomotopyTypeTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FormalSyntax } from '@/components/HomotopyTypeTheory/shared/FormalSyntax';
import { HoleFillingProof } from '@/components/HomotopyTypeTheory/RulesOfTheGame/HoleFillingProof';
import { RecursionMachine } from '@/components/HomotopyTypeTheory/RulesOfTheGame/RecursionMachine';
import { FamiliesAndSections } from '@/components/HomotopyTypeTheory/RulesOfTheGame/FamiliesAndSections';

export const metadata: Metadata = {
  title: 'The Rules of the Game | Homotopy Type Theory | MathAtlas',
  description:
    'Just enough type theory: constructors and eliminators, computation versus proof, and propositions-as-types — where proving a theorem means building an element.',
};

const DICTIONARY: { prop: string; type: string }[] = [
  { prop: 'True', type: '𝟙 (the unit type)' },
  { prop: 'False', type: '𝟘 (the empty type)' },
  { prop: 'A and B', type: 'A × B' },
  { prop: 'A or B', type: 'A + B' },
  { prop: 'A implies B', type: 'A → B' },
  { prop: 'not A', type: 'A → 𝟘' },
  { prop: 'for all x, P(x)', type: 'Π(x : A) P(x)' },
  { prop: 'there exists x with P(x)', type: 'Σ(x : A) P(x)' },
];

export default function RulesOfTheGamePage() {
  return (
    <HomotopyTypeTheoryPageLayout slug="rules-of-the-game">
      <PageHeader title="The Rules of the Game" theme="violet">
        <p>
          Type theory is not a pile of axioms but a <strong>game</strong>: the positions are
          judgments, the moves are rules, and everything you assert you had to <em>build</em>. Even
          logic comes for free &mdash; a proposition is a type, and a proof is an element of it.
        </p>
      </PageHeader>

      {/* Demo: RecursionMachine */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Recursion Machine"
          theme="violet"
          description={
            <p>
              Step the recursor gear by gear and watch double(2) unfold into four. Then try n + 1 =
              1 + n and see why computation alone cannot prove it.
            </p>
          }
        />
        <RecursionMachine />
        <DeepDive title="The Five-Part Pattern" accentColor="violet">
          <p>
            Every type in the theory arrives the same way. <strong>Formation:</strong> how to name
            the type. <strong>Constructors:</strong> how to build its elements — and, crucially,
            these are the <em>only</em> ways elements arise. <strong>Eliminator:</strong> how to
            use an arbitrary element, by explaining what to do with each constructor.{' '}
            <strong>Computation rule:</strong> when the eliminator meets a constructor, it actually
            computes. And sometimes a <strong>uniqueness principle</strong>, saying every element
            might as well have come from a constructor.
          </p>
          <p>
            That is the whole game. Pairs, numbers, functions, and eventually circles and spheres
            are all instances of one template. Functions themselves are primitive: a function is a
            machine λx. Φ, and applying it to an argument substitutes and simplifies — the rule
            called β-reduction. No graphs of ordered pairs anywhere.
          </p>
          <FormalSyntax>
            {`A × B  — the product type
  formation:     A : 𝒰,  B : 𝒰   ⟹   A × B : 𝒰
  constructor:   (a, b) : A × B
  eliminators:   pr₁ : A × B → A,    pr₂ : A × B → B
  computation:   pr₁((a, b)) ≡ a,    pr₂((a, b)) ≡ b
  uniqueness:    p = (pr₁(p), pr₂(p))

ℕ  — the natural numbers
  formation:     ℕ : 𝒰
  constructors:  0 : ℕ,    succ : ℕ → ℕ
  eliminator:    rec_ℕ(c₀, cₛ) : ℕ → C,  given c₀ : C and cₛ : ℕ → C → C
  computation:   rec_ℕ(c₀, cₛ)(0) ≡ c₀
                 rec_ℕ(c₀, cₛ)(succ(n)) ≡ cₛ(n, rec_ℕ(c₀, cₛ)(n))`}
          </FormalSyntax>
        </DeepDive>
        <DeepDive title="Two Kinds of Equal" accentColor="violet">
          <p>
            The machine above shows the first kind: <strong>judgmental equality</strong>, written
            ≡. It holds <em>by definition</em> — double(2) ≡ 4 because the computation rules grind
            one expression into the other, and no insight, argument, or citation is involved. The
            system checks it mechanically, the way a calculator checks nothing.
          </p>
          <p>
            The second kind is <strong>propositional equality</strong>: a = b is a <em>type</em>,
            and to assert it you must construct an element of that type — a proof. The statement n
            + 1 = 1 + n is the classic border case. It is true for every n, but the recursor for
            addition peels succ off only its first argument, so the two sides do <em>not</em>{' '}
            compute to a common form for a variable n. You need induction: an actual proof object,
            built by hand.
          </p>
          <p>
            Hold on to this distinction — it is the hinge of the whole subject. Judgmental equality
            is invisible bookkeeping. Propositional equality is a type, and things of the same type
            have structure: elements, maps, and — as the rest of this module shows — the geometry
            of paths.
          </p>
          <FormalSyntax>
            {`double :≡ rec_ℕ(0, λn. λm. succ(succ(m)))

double(2) ≡ 4
  — judgmental: the definition computes; nothing to prove

n + 1 = 1 + n
  — propositional: this is a TYPE, and it needs an inhabitant
  proof : Π(n : ℕ) (n + 1 = 1 + n)     built by induction on n`}
          </FormalSyntax>
        </DeepDive>
      </section>

      {/* Demo: HoleFillingProof */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Proof by Hole-Filling"
          theme="violet"
          description={
            <p>
              Click through the English proof and watch each sentence fill a hole &#9633; in the
              term. Then try the converse and find the hole nothing can fill.
            </p>
          }
        />
        <HoleFillingProof />
        <DeepDive title="Logic for Free" accentColor="violet">
          <p>
            Here is the move that makes type theory a foundation rather than a programming
            curiosity. Read each proposition as a type — the type of its evidence — and every
            logical connective turns out to be a type former you already have:
          </p>
          <div className="overflow-x-auto mb-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="py-2 pr-4 font-semibold text-module">
                    Proposition
                  </th>
                  <th className="py-2 font-semibold text-module">Type</th>
                </tr>
              </thead>
              <tbody>
                {DICTIONARY.map((row) => (
                  <tr
                    key={row.prop}
                    className="border-b border-gray-100 dark:border-gray-700/60 text-foreground/80"
                  >
                    <td className="py-1.5 pr-4">{row.prop}</td>
                    <td className="py-1.5 font-mono text-xs">{row.type}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Proving a theorem now means <strong>building an element</strong> of the corresponding
            type — mathematics and programming become the same activity. But the logic you get is{' '}
            <strong>constructive</strong>, and that changes what &ldquo;or&rdquo; means. An element
            of A + B is inl(a) or inr(b): it <em>carries the information of which side holds</em>.
            You cannot prove a disjunction by showing that both sides failing would be absurd; you
            must deliver a side. That is why one direction of De Morgan&rsquo;s law goes through
            below and the other jams.
          </p>
        </DeepDive>
      </section>

      {/* Demo: FamiliesAndSections */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Families, Fibers, and Sections"
          theme="violet"
          description={
            <p>
              A type family hangs one type over each point, like fibers over a base. Toggle the
              views, and drag to thread your own dependent function through the fibers.
            </p>
          }
        />
        <FamiliesAndSections />
        <FormalSyntax label="Show the type theory (and a free axiom of choice)">
          {`Fin : ℕ → 𝒰                      a type family: Fin(n) has n elements
fmax : Π(n : ℕ) Fin(n + 1)       a dependent function — a SECTION:
                                 its output type changes with its input
Σ(n : ℕ) Fin(n + 1)              the total space of the family

The "axiom" of choice, provable in two lines:
  ac : (Π(x : A) Σ(y : B) R(x, y)) → Σ(f : A → B) Π(x : A) R(x, f(x))
  ac :≡ λg. ( λx. pr₁(g(x)),  λx. pr₂(g(x)) )
Given a witness y over every x, the choice function was already
inside the hypothesis — ac just re-packages the Σ from under the Π.`}
        </FormalSyntax>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Type theory has rules, not axioms: nothing is asserted that was not built.</li>
          <li>Every type follows one pattern: formation, constructors, eliminator, computation.</li>
          <li>Some equalities hold by computing; others need a proof you construct.</li>
          <li>Propositions are types and proofs are elements &mdash; and a proof of &ldquo;or&rdquo; must say which side.</li>
        </ul>
      </SummaryCard>
    </HomotopyTypeTheoryPageLayout>
  );
}
