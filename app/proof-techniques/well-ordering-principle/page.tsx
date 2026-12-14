import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { LeastCounterexample } from '@/components/ProofTechniques/WellOrdering/LeastCounterexample';
import { FermatDescentDemo } from '@/components/ProofTechniques/WellOrdering/FermatDescentDemo';
import { TerminationDemo } from '@/components/ProofTechniques/WellOrdering/TerminationDemo';

export const metadata: Metadata = {
  title: 'The Well-Ordering Principle | Proof Techniques | MathAtlas',
  description:
    'Least counterexamples found by search and ruled out by proof, Fermat’s infinite descent for x⁴ + y⁴ = z² run line by line on triples you choose, and why Euclid’s algorithm must stop while the Collatz process is not known to.',
};

const LINK = 'text-module hover:underline';

export default function WellOrderingPage() {
  return (
    <ProofTechniquesPageLayout slug="well-ordering-principle">
      <PageHeader title="The Well-Ordering Principle" theme="teal">
        <p>
          <strong>Every non-empty set of whole numbers has a least element.</strong> That sounds too obvious to be useful, but it powers three kinds of proof. If a claim
          fails, it fails at a least place, and showing that a least failure would lead to a smaller one rules out failures altogether. A process that produces smaller
          and smaller whole numbers must stop. And a proof can run induction backwards: from any supposed solution, build a smaller one, which no list of whole numbers
          can allow forever. The demos below run each of these on numbers you choose.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Least Counterexample"
          theme="teal"
          description={
            <p>
              Pick a claim. For a false one, a search upward from the start stops at its least counterexample, which must exist. For a true one the search finds nothing,
              and the proof shows what would go wrong at a least counterexample: move the slider and the argument is run on your n.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <LeastCounterexample />
        </ClientOnly>
        <TheoremProof kind="Theorem" statement={<>Every whole number n ≥ 2 has a prime factor.</>}>
          <p>
            Suppose not. Then the set of whole numbers n ≥ 2 with no prime factor is non-empty, so by the well-ordering principle it has a least element, m.
          </p>
          <p>
            m is not prime, since a prime is a prime factor of itself. So m = ab with 1 &lt; a &lt; m. Since a is smaller than m and at least 2, it is not in the set: a has
            a prime factor p. Then p divides a, and a divides m, so p divides m. So m has a prime factor after all, a contradiction. The set is empty.
          </p>
        </TheoremProof>
        <DeepDive title="Well-ordering and induction are the same principle" accentColor="teal">
          <p>
            Every proof by minimal counterexample has the same template. First line: “Suppose the claim fails, and let m be the least number for which it fails.” Last line:
            “so the claim fails at some number smaller than m, a contradiction.” Between them, the work is to turn a failure at m into a failure lower down.
          </p>
          <p>
            <em>Well-ordering gives induction.</em> Suppose P(0) holds and P(k) ⇒ P(k + 1) for every k, but P fails somewhere. The set of failures is non-empty, so it has a
            least element m. m ≠ 0 since P(0) holds, so m − 1 is a whole number, and P(m − 1) holds because m is the least failure. The step gives P(m), a contradiction.
          </p>
          <p>
            <em>Induction gives well-ordering.</em> Let S be a set of whole numbers with no least element. Prove by strong induction that no n is in S: if no number below n
            is in S, then n is not in S either, for otherwise n would be the least element of S. So S is empty. Equivalently, every non-empty set has a least element.
          </p>
          <p>
            So any proof by minimal counterexample can be rewritten as a strong induction and back again; the choice is about which reads more naturally. Well-ordering is a
            property of the order on whole numbers, not of every order: the integers and the positive rationals have non-empty subsets with no least element, and no such
            argument works there. Ordinals extend well-ordering, and induction with it, beyond the whole numbers; see{' '}
            <ModuleLink href="/set-theory/ordinals-and-the-continuum">Set Theory: Ordinals and the Continuum</ModuleLink>. For the step-by-step form, see{' '}
            <Link href="/proof-techniques/strong-induction" className={LINK}>
              Strong and Structural Induction
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Fermat’s Infinite Descent"
          theme="teal"
          description={
            <p>
              Are there whole numbers with x⁴ + y⁴ = z²? Fermat showed that any solution would give a smaller one, so there are none. A solution would make a right
              triangle whose two shorter sides are perfect squares. Choose a triangle, through Euclid’s generators m and n, and the page runs each line of Fermat’s argument
              on it; the lines a solution would pass turn green.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <FermatDescentDemo />
        </ClientOnly>
        <DeepDive title="The descent, written out" accentColor="teal">
          <p>
            <em>Claim.</em> x⁴ + y⁴ = z² has no solution in positive whole numbers. Suppose it has one, and take the solution with z as small as possible. If a prime divided
            both x and y, then p⁴ would divide z² and dividing gives a smaller solution, so x and y are coprime, and (x², y², z) is a primitive Pythagorean triple. One of x,
            y is even; say y. Euclid’s formula gives coprime m &gt; n of opposite parity with
          </p>
          <Formula>
            x² = m² − n², y² = 2mn, z = m² + n².
          </Formula>
          <p>
            Then x² + n² = m² is another primitive triple. x is odd, so n is even, and Euclid’s formula again gives coprime r &gt; s with x = r² − s², n = 2rs and m = r² + s².
            Now y² = 2mn = 4rs(r² + s²). The three numbers r, s and r² + s² are pairwise coprime and their product is the square (y/2)², so each of them is a square: r =
            u², s = v², r² + s² = w². Then u⁴ + v⁴ = w², a solution with w ≤ w² = m ≤ m² &lt; m² + n² = z. That contradicts the choice of z as the least.
          </p>
          <p>
            Fermat wrote this argument, for the equivalent statement that a right triangle with whole-number sides cannot have a square area, as a note in the margin of his
            copy of Diophantus’s <em>Arithmetica</em>. His son Samuel published the notes in an edition of Diophantus in 1670. It is one of very few complete proofs of
            Fermat’s to survive, and it settles Fermat’s Last Theorem for the exponent 4: a solution of x⁴ + y⁴ = z⁴ would give the solution (x, y, z²) of x⁴ + y⁴ = z². In a
            1659 letter to Carcavi, Fermat called the method <em>descente infinie</em>.
          </p>
          <p>
            Descent is well-ordering in disguise: “take the least solution” and “from any solution build a smaller one, forever” are the same argument. The irrationality of
            √2 has a proof of exactly this shape; see{' '}
            <Link href="/proof-techniques/proof-by-contradiction" className={LINK}>
              Proof by Contradiction
            </Link>
            . For the triples themselves, see <ModuleLink href="/number-theory">Number Theory</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Processes That Must Stop"
          theme="teal"
          description={
            <p>
              To prove a process stops, find a whole number that falls at every step. Run Euclid’s algorithm on numbers of any size, by division and by subtraction, and
              compare the Collatz process, for which no such number is known.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <TerminationDemo />
        </ClientOnly>
        <TheoremProof kind="Theorem" name="Euclid, Elements VII.2" statement={<>For whole numbers a ≥ b ≥ 1, Euclid’s algorithm stops, and its last non-zero remainder is gcd(a, b).</>}>
          <p>
            Set r<sub>0</sub> = a, r<sub>1</sub> = b, and while r<sub>k</sub> ≠ 0 let r<sub>k+1</sub> be the remainder of r<sub>k−1</sub> on division by r<sub>k</sub>, so 0
            ≤ r<sub>k+1</sub> &lt; r<sub>k</sub>.
          </p>
          <p>
            <em>It stops.</em> If it did not, the set {'{'}r<sub>1</sub>, r<sub>2</sub>, …{'}'} would be a non-empty set of whole numbers with no least element, since each
            member is larger than the next. That contradicts well-ordering, so some r<sub>N+1</sub> = 0.
          </p>
          <p>
            <em>The answer is the gcd.</em> From r<sub>k−1</sub> = q<sub>k</sub>r<sub>k</sub> + r<sub>k+1</sub>, a number divides both r<sub>k−1</sub> and r<sub>k</sub>{' '}
            exactly when it divides both r<sub>k</sub> and r<sub>k+1</sub>. So every pair has the same common divisors as (a, b), and the last pair is (r<sub>N</sub>, 0),
            whose greatest common divisor is r<sub>N</sub>.
          </p>
        </TheoremProof>
        <DeepDive title="Measures, and a process nobody can stop" accentColor="teal">
          <p>
            A termination proof names a <em>measure</em>: a whole number computed from the state that strictly falls at every step. Then the number of steps is at most the
            starting measure. For Euclid’s algorithm by division the measure is the current remainder; by subtraction it is a + b. Both proofs say the process stops, and
            neither says how fast. Gabriel Lamé showed in 1844 that division needs at most five times as many steps as the smaller number has decimal digits, with
            consecutive Fibonacci numbers as the worst case. Subtraction can need more steps than there are atoms in the universe, as 10¹⁰⁰ and 7 show.
          </p>
          <p>
            When no single number falls, a pair or a list ordered lexicographically sometimes does, and that is well-ordered too; the termination of the Ackermann function
            is proved this way. Measures of this kind appear throughout{' '}
            <Link href="/proof-techniques/invariants" className={LINK}>
              Invariants and Monovariants
            </Link>
            .
          </p>
          <p>
            The Collatz process, n ↦ n/2 or 3n + 1, has no known measure. The conjecture that it always reaches 1 was posed by Lothar Collatz in 1937 and is open. Computer
            checks have verified it for every start up to enormous bounds, and Terence Tao proved in 2019 that almost every start reaches values that are almost bounded, but
            a check is not a proof, and a measure would be; the whole story is in <ModuleLink href="/collatz-conjecture">The Collatz Conjecture</ModuleLink>. Whether a program halts cannot be decided in general, which is why termination proofs need ideas like these;
            see <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Every non-empty set of whole numbers has a least element. So a claim that fails somewhere fails at a least place.</li>
          <li>A proof by minimal counterexample starts “let m be the least counterexample” and ends by finding a smaller one.</li>
          <li>Infinite descent turns any solution into a smaller one; since whole numbers cannot fall forever, there is no solution. Fermat used it for x⁴ + y⁴ = z².</li>
          <li>A process stops if some whole-number measure falls at every step. Euclid’s algorithm has one; the Collatz process has none that anyone knows.</li>
          <li>Well-ordering and induction are equivalent: each proves the other.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/mathematical-induction" className={LINK}>
            Mathematical Induction
          </Link>{' '}
          for the forward version,{' '}
          <Link href="/proof-techniques/proof-by-contradiction" className={LINK}>
            Proof by Contradiction
          </Link>{' '}
          for the logic underneath every descent, and <ModuleLink href="/number-theory/euclidean">Number Theory: GCD, LCM and the Euclidean Algorithm</ModuleLink> for more on gcds.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
