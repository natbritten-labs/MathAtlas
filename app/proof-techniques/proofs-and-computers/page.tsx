import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { TacticProver } from '@/components/ProofTechniques/ProofsAndComputers/TacticProver';
import { ColouringSolver } from '@/components/ProofTechniques/ProofsAndComputers/ColouringSolver';
import { ProofTimeline } from '@/components/ProofTechniques/ProofsAndComputers/ProofTimeline';

export const metadata: Metadata = {
  title: 'Proofs and Computers | Proof Techniques | MathAtlas',
  description:
    'A tactic proof checker for propositional logic running in your browser, a SAT solver that settles Schur numbers live, and computer-assisted proofs, proof assistants and AI results from the Four Colour Theorem to 2026, dated and sourced.',
};

const LINK = 'text-module hover:underline';

export default function ProofsAndComputersPage() {
  return (
    <ProofTechniquesPageLayout slug="proofs-and-computers">
      <PageHeader title="Proofs and Computers" theme="teal">
        <p>
          Computers enter proofs in two different ways. They can do part of the work, checking millions of cases no person could, and they can check the work, accepting a proof only
          when every step follows from the rules. The first makes proofs possible that could not exist otherwise; the second makes proofs more certain than referees can. Both run on
          this page, at a small scale.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="A Proof Checker in Your Browser"
          theme="teal"
          description={
            <p>
              Choose a goal, or type one, and prove it with tactics in the style of the Lean proof assistant. The checker shows the open goals: hypotheses in teal above, the target in
              amber after ⊢. Only tactics that apply are offered, and the proof is accepted when no goal is left. The truth table on the right checks the same formula a different way.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <TacticProver />
        </ClientOnly>
        <TheoremProof kind="Proposition" statement={<>(P → Q) → (¬Q → ¬P), for any statements P and Q.</>}>
          <p>
            Assume P → Q (call it h1) and ¬Q (h2). To prove ¬P, assume P (h3) and derive a contradiction. From h1 and h3, Q holds. But h2 says Q is false. This contradiction shows that
            P cannot hold, so ¬P.
          </p>
          <p>
            In the checker the same proof is six tactics: <span className="font-mono">intro, intro, intro, apply h2, apply h1, exact h3</span>. Each sentence above is one or two of
            them, and the checker confirms that each follows from the rules.
          </p>
        </TheoremProof>
        <DeepDive title="Proof assistants, truth tables, and what each one establishes" accentColor="teal">
          <p>
            The truth table and the proof establish different things. The truth table checks that a formula is true under every assignment of true and false to its letters: a semantic
            fact, found by exhausting 2<sup>n</sup> cases. The proof shows the formula can be derived from the rules: a syntactic fact, with an explanation attached. For propositional
            logic they agree. Soundness says every provable formula is true in every row; completeness says every formula true in every row has a proof. See{' '}
            <ModuleLink href="/logic/soundness-completeness">Logic: Soundness and Completeness</ModuleLink> and{' '}
            <ModuleLink href="/logic/natural-deduction">Logic: Natural Deduction</ModuleLink>. For richer logics there is no truth table to fall back on, and in arithmetic Gödel showed in
            1931 that some true statements have no proof at all; see <ModuleLink href="/logic/incompleteness">Logic: Gödel &amp; Incompleteness</ModuleLink>.
          </p>
          <p>
            Excluded middle, ¬¬P → P and Peirce’s law are true in every row, yet the checker can prove them only with <code>by_contra</code>, the rule that assumes the negation of the goal. Without it,
            the remaining rules form intuitionistic logic, in which a proof of “A or B” must say which. That logic is the native logic of type theory, where a proof of A → B is a function
            from proofs of A to proofs of B; see <ModuleLink href="/homotopy-type-theory/rules-of-the-game">Homotopy Type Theory: Rules of the Game</ModuleLink>.
          </p>
          <p>
            Real proof assistants work the same way at scale. Lean, Coq (renamed Rocq in 2025), Isabelle and HOL Light each have a small trusted kernel that checks every inference;
            tactics only build proofs for the kernel to check, so a bug in a tactic cannot make a false theorem pass. The idea goes back to N. G. de Bruijn’s Automath project, begun in
            1967. Lean’s library mathlib is written by a community of mathematicians; its statistics page listed 143,138 definitions and 299,028 theorems when this page was written
            (13 December 2026). What a proof assistant cannot check is whether the formal statement says what the mathematician meant; that comparison is still done by people.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Colouring by SAT Solver"
          theme="teal"
          description={
            <p>
              Colour the numbers 1 to n so that no a² + b² = c², or no x + y = z, has all three in one colour. The question becomes a Boolean formula, and a small SAT solver searches
              for a colouring live. Pick n and watch what kind of answer comes back: a colouring, an impossibility, or a solver that gives up.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <ColouringSolver />
        </ClientOnly>
        <TheoremProof name="Schur’s number for two colours" statement={<>The numbers 1, 2, 3, 4 can be coloured red and blue with no x + y = z in one colour, but 1, …, 5 cannot.</>}>
          <p>
            Colour 1 and 4 red, 2 and 3 blue. The triples with x ≤ y and z ≤ 4 are 1 + 1 = 2, 1 + 2 = 3, 1 + 3 = 4 and 2 + 2 = 4, and each has both colours.
          </p>
          <p>
            Now colour 1, …, 5. Swapping the colours changes nothing, so say 1 is red. Since 1 + 1 = 2, 2 is blue. Since 2 + 2 = 4, 4 is red. Since 1 + 3 = 4 with 1 and 4 red, 3 is
            blue; since 1 + 4 = 5, 5 is blue. Then 2 + 3 = 5 has all three blue, a contradiction. So no colouring exists.
          </p>
          <p>
            Each “since” is a forced value, which is what the solver calls unit propagation. For five colours the same reasoning, done by machine, needed two petabytes.
          </p>
        </TheoremProof>
        <DeepDive title="Short certificates for yes, long ones for no" accentColor="teal">
          <p>
            A SAT solver decides whether a Boolean formula can be made true. The demo’s solver is the DPLL procedure of Davis, Logemann and Loveland (1962): choose a value, propagate what
            it forces, and back up at a dead end. Modern solvers add conflict-driven clause learning, and for the largest problems split the search into millions of independent pieces
            (“cube and conquer”). Satisfiability is NP-complete, which is why no one expects a solver that is fast on every input; see{' '}
            <ModuleLink href="/computational-complexity/satisfiability">Computational Complexity: Satisfiability</ModuleLink>.
          </p>
          <p>
            The two answers are not alike. “Yes” comes with a colouring, which anyone can check against every triple in a moment; the demo does exactly that, separately from the solver.
            “No” has no such short witness in general: whether it always does is the NP versus coNP question, open, and a cousin of P versus NP (see{' '}
            <ModuleLink href="/p-versus-np/checkable-answers">P versus NP: Checkable Answers</ModuleLink>). So solvers for big “no” answers write down their reasoning as a proof certificate,
            which a separate, simpler program checks. For the Boolean Pythagorean triples problem that certificate was about 200 terabytes (Heule, Kullmann and Marek, SAT 2016): 1 to 7824
            can be coloured, 1 to 7825 cannot. Ronald Graham had offered $100 for the answer.
          </p>
          <p>
            The Schur numbers record the largest n for which 1, …, n can be split into k sets with no x + y = z inside one: S(1) = 1, S(2) = 4, S(3) = 13, S(4) = 44, found by Leonard
            Baumert by computer in 1965 and checked again live by the demo in seconds on a desktop computer, and S(5) = 160, proved by Marijn Heule in 2017 with a proof of about two petabytes. Both
            problems are Ramsey-type questions; see <ModuleLink href="/ramsey-theory/on-the-integers">Ramsey Theory: On the Integers</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Computer Proofs, 1976 to Now"
          theme="teal"
          description={
            <p>
              Major results that needed a computer to find or to check, filtered by the kind of help. Each entry says who or what checked it, and links its source. The newest entries
              are announcements and will date.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <ProofTimeline />
        </ClientOnly>
        <DeepDive title="Is a computer proof a proof?" accentColor="teal">
          <p>
            When Appel and Haken proved the Four Colour Theorem in 1976, part of the proof was a computation no one could read. The philosopher Thomas Tymoczko argued in 1979 that this
            changed what “proof” meant, because the theorem now rested on an experiment, the running of a program. The reply that has largely won is to check the computation
            independently: Robertson, Sanders, Seymour and Thomas wrote a new proof in 1997 partly so that its computer part could be rerun, and in 2005 Gonthier and Werner put the whole
            proof, argument and computation alike, through the Coq proof assistant. See{' '}
            <ModuleLink href="/four-color-theorem/computer-assisted-proof">Four Color Theorem: Computer-Assisted Proof</ModuleLink>.
          </p>
          <p>
            Hales’s 1998 proof of the Kepler conjecture took the same path. The referees of the <em>Annals of Mathematics</em> could not check all of its computations, and Hales responded
            by leading Flyspeck, a complete formal proof in HOL Light and Isabelle, finished on 10 August 2014 and published in <em>Forum of Mathematics, Pi</em> in 2017; see{' '}
            <ModuleLink href="/sphere-packing/keplers-conjecture">Sphere Packing: Kepler’s Conjecture</ModuleLink>.
          </p>
          <p>
            AI systems add a third question: not whether a computation is right, but whether a proof that a program wrote is right. The answer depends on what checked it. AlphaProof’s
            silver-medal-standard solutions at the 2024 International Mathematical Olympiad were Lean proofs, so Lean checked them, but the problems had been translated into Lean by hand
            and some solutions took days. At the 2025 Olympiad, Google DeepMind’s Gemini Deep Think and an experimental OpenAI model each scored 35 of 42, gold-medal standard, writing in
            plain language; the IMO’s coordinators graded and certified the first, while the second was graded by former medallists, not by the IMO. In May 2026 OpenAI announced that one of its
            models had disproved Erdős’s unit-distance conjecture (checked, OpenAI says, by outside mathematicians, but not formally), and on 4 September 2026 Anthropic announced a complete Lean formalisation of Fermat’s Last
            Theorem, which Kevin Buzzard compiled and reported to check out (Xena blog, 4 September 2026). A formal proof can be trusted as far as its statement and its checker; an informal one, as far as the people
            who read it. That was true before computers too.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A proof checker accepts a proof only when every step follows from the rules; the demo’s checker closes goals with tactics in the style of Lean.</li>
          <li>A truth table checks every case; a proof gives a reason. Soundness and completeness say the two agree in propositional logic, and classical laws such as excluded middle need a classical rule.</li>
          <li>For a SAT solver, “yes” comes with a short certificate anyone can check, while “no” needs the whole search: 200 terabytes for the Pythagorean triples, two petabytes for S(5) = 160.</li>
          <li>Computer-assisted proofs from the Four Colour Theorem (1976) to Kepler (1998) won full acceptance when their computations were checked independently, in the end by proof assistants.</li>
          <li>AI-produced proofs are as reliable as what checked them: a proof assistant, the competition’s graders, or mathematicians. Recent results should be read with their dates and sources.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/when-proofs-go-wrong" className={LINK}>
            When Proofs Go Wrong
          </Link>{' '}
          for the errors checkers exist to catch, <ModuleLink href="/logic">Logic</ModuleLink> for natural deduction and completeness,{' '}
          <ModuleLink href="/four-color-theorem">Four Color Theorem</ModuleLink>, <ModuleLink href="/homotopy-type-theory">Homotopy Type Theory</ModuleLink> for the type theory behind proof
          assistants, and <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for why SAT is hard.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
