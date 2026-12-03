import React from 'react';
import type { Metadata } from 'next';
import { PvsNPPageLayout } from '@/components/PvsNP/PvsNPPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GraphIsomorphism } from '@/components/PvsNP/Zoo/GraphIsomorphism';
import { QuantifierGame } from '@/components/PvsNP/Zoo/QuantifierGame';
import { ClassZoo } from '@/components/PvsNP/Zoo/ClassZoo';

export const metadata: Metadata = {
  title: 'Between and Beyond | P versus NP | MathAtlas',
  description:
    'Easy and NP-complete are not the only possibilities. Run colour refinement on two graphs and watch it certify, match or go blind; play a quantified formula as a game while a search evaluates it in exponential time and tiny memory; then switch on hypotheses and let an inference engine collapse the zoo of complexity classes.',
};

export default function BetweenAndBeyondPage() {
  return (
    <PvsNPPageLayout slug="between-and-beyond">
      <PageHeader title="Between and Beyond" theme="indigo">
        <p>
          “Easy” and “NP-complete” are not the only possibilities. If P ≠ NP, there must be problems in NP that are
          neither, and two famous candidates, graph isomorphism and factoring, have resisted classification for fifty
          years. And NP itself is only the first floor of a much taller building, whose floors nobody has managed to
          prove are different.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Twilight Zone: Graph Isomorphism"
          theme="indigo"
          description={
            <p>
              Are these two graphs the same graph drawn differently? Press Replay to recolour them round by round, then
              try the hexagon against two triangles, where the recolouring sees nothing and a search has to take over.
            </p>
          }
        />
        <GraphIsomorphism />
        <DeepDive title="A Problem That Refuses to Be Classified" accentColor="indigo">
          <p>
            Graph Isomorphism is in NP: the certificate is the matching of vertices, and checking it means looking up
            each edge once. But in half a century nobody has shown it to be in P, and nobody has shown it to be
            NP-complete. There is evidence against the second: if Graph Isomorphism were NP-complete, the polynomial
            hierarchy would collapse to its second level (Boppana, Håstad and Zachos, 1987; Schöning), which
            most researchers believe does not happen. On the other side, László Babai announced in 2015 an algorithm
            running in quasi-polynomial time, exp((log n)<sup>c</sup>) for a constant c, the first improvement on the
            general problem in over thirty years. In 2017 Harald Helfgott found an error in the analysis; Babai
            repaired it within days. Quasi-polynomial is far below the exponential times believed necessary for
            NP-complete problems, and still above polynomial.
          </p>
          <p>
            The recolouring in this demo is colour refinement, the one-dimensional Weisfeiler–Leman algorithm (1968).
            It never looks at vertex names, so isomorphic graphs always produce equal histograms, and unequal
            histograms are a proof of non-isomorphism. Babai, Erdős and Selkow (1980) showed that it gives almost
            every graph a colouring in which all vertices differ, so for random graphs the problem is easy. Its
            blindness on regular graphs is real, and the fallback shown here, individualise a vertex, refine, and
            backtrack, is the skeleton of the practical isomorphism programs in use today. Their worst cases are
            rare, highly symmetric graphs.
          </p>
          <p>
            That there is a twilight zone at all, assuming P ≠ NP, is a theorem. Ladner (1975) proved that if P ≠ NP
            then NP contains problems that are neither in P nor NP-complete. The problems his proof builds are
            artificial, stitched together to dodge every polynomial-time algorithm and every reduction in turn. The
            interest of Graph Isomorphism and of integer factoring is that they are natural problems that might live
            there. Nothing is proved either way: either could still turn out to be in P. See also: Secrets and
            One-Way Functions, for factoring.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Quantifier Game"
          theme="indigo"
          description={
            <p>
              Pick a side and play: ∃ wants every clause true, ∀ wants one false. Then press Play the search and
              compare its two counters, and drag the alternations slider down to zero to land back in NP.
            </p>
          }
        />
        <QuantifierGame />
        <DeepDive title="Alternation, the Polynomial Hierarchy and PSPACE" accentColor="indigo">
          <p>
            A sentence ∃x<sub>1</sub> ∀x<sub>2</sub> ∃x<sub>3</sub> … φ is true exactly when the ∃-player has a
            winning strategy in the game above. Deciding that is the problem TQBF, true quantified Boolean formulas,
            and it is PSPACE-complete (Stockmeyer and Meyer, 1973). PSPACE is the class of problems solvable with a
            polynomial amount of memory and no limit on time. The depth-first search in the demo shows why TQBF is in
            it: the search visits up to 2<sup>n+1</sup> − 1 nodes, but at any moment it remembers only the path from
            the root, one value per variable. When it backs out of a branch it reuses that memory for the next one.
            Space can be reused; time cannot.
          </p>
          <p>
            Restricting the number of alternations gives the polynomial hierarchy (Meyer and Stockmeyer, 1972). With
            only ∃ the question is satisfiability, in NP. With only ∀ it is a co-NP question. One alternation, ∃∀,
            is the second level Σ<sub>2</sub>, and ∀∃ is Π<sub>2</sub>; k blocks give level k. “Does White have a
            move such that for every reply there is a move such that …” is the hierarchy’s natural language. These
            statements are about a prefix around an arbitrary Boolean formula. The demo writes φ as clauses, and then
            a final ∀ block can be eliminated by deleting its literals, so the genuinely hard sentences in clause form
            end with ∃.
          </p>
          <p>
            What is proved: P ⊆ NP ⊆ PH ⊆ PSPACE ⊆ EXP, and P ≠ EXP by the time hierarchy theorem. So at least one of
            those inclusions is strict, and nobody can say which. Savitch’s theorem (1970) shows that nondeterminism
            adds nothing to polynomial space: a guessing machine with polynomial memory can be simulated by an
            ordinary one with only the square of that memory, the opposite of what is believed about time.
          </p>
          <p>
            Games are where these classes show up in the wild. A generalised board game whose length is bounded by a
            polynomial in the board size is typically PSPACE-complete; Generalised Geography is the standard example
            (Schaefer, 1978). When play can go on for exponentially many moves the game is typically EXP-complete, as
            generalised chess on an n × n board is (Fraenkel and Lichtenstein, 1981). Since P ≠ EXP, that last
            problem provably has no polynomial-time algorithm, a statement nobody can yet make about any problem in
            NP.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Zoo, with Consequences"
          theme="indigo"
          description={
            <p>
              Tap a class to see what lives there, and a rose chip to see one of the few separations anyone has
              proved. Then switch on P = NP and watch what it drags down with it.
            </p>
          }
        />
        <ClassZoo />
        <DeepDive title="How Little Is Proved" accentColor="indigo">
          <p>
            Every line in the diagram is a theorem, and most are easy. What is hard is showing that any line is
            strict. The only separations known come from the hierarchy theorems of the 1960s and 1970s, which say
            that substantially more of the same resource solves more problems: more time (Hartmanis and Stearns,
            1965), more space (Stearns, Hartmanis and Lewis, 1965), more nondeterministic time (Cook, 1972). They
            separate P from EXP, NL from PSPACE, and NP from NEXP. They compare a resource with itself, and say
            nothing about time against space or guessing against computing. Between P and PSPACE not a single
            separation is known.
          </p>
          <p>
            A handful of surprising equalities are known too: nondeterministic space is no stronger than
            deterministic space up to squaring (Savitch, 1970); NL is closed under complement (Immerman and
            Szelepcsényi, independently, 1987); interactive proofs capture exactly PSPACE (Shamir, 1990; see also
            Proofs as Conversations); and the whole polynomial hierarchy is contained in polynomial time with a
            counting oracle, P<sup>#P</sup> (Toda, 1991).
          </p>
          <p>
            In place of proofs, the field uses a yardstick: the belief that the polynomial hierarchy has infinitely
            many distinct levels. “X would collapse the hierarchy” is how a complexity theorist says “X is probably
            false”. The engine in the demo derives such collapses from a few theorems: if NP = co-NP every level
            falls to NP; if P = NP every level falls to P, and by padding EXP = NEXP as well; if NP ⊆ BPP the
            hierarchy falls to its second level (Karp and Lipton, 1980, with Adleman, 1978) and NP = RP (Ko, 1982).
            None of these consequences is a contradiction. They are reasons for disbelief, not proofs.
          </p>
          <p>
            Two classes sit awkwardly. BPP, randomised polynomial time, is inside Σ<sub>2</sub> ∩ Π<sub>2</sub>{' '}
            (Sipser, Gács and Lautemann, 1983) and is widely conjectured to equal P, yet its relation to NP is
            unknown in both directions. BQP, quantum polynomial time, contains BPP and sits inside PSPACE (Bernstein
            and Vazirani, 1993); it is not known to contain NP, and is not believed to, and it is not known to be
            contained in NP or anywhere in the hierarchy either. See also: Does Randomness Help? and Would a Quantum
            Computer Help?
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>
            If P ≠ NP, some problems in NP are neither easy nor NP-complete (Ladner 1975); graph isomorphism and
            factoring are the natural candidates.
          </li>
          <li>Colour refinement settles almost every pair of graphs at once; the rare hard pairs are highly symmetric.</li>
          <li>
            Alternating ∃ and ∀ climbs the polynomial hierarchy to PSPACE, where a search takes exponential time but
            only polynomial memory.
          </li>
          <li>
            Only hierarchy theorems separate classes, such as P ≠ EXP; “it would collapse the hierarchy” is evidence,
            not proof.
          </li>
        </ul>
      </SummaryCard>
    </PvsNPPageLayout>
  );
}
