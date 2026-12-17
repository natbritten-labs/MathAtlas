import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GrammarDemo } from '@/components/TheoryOfComputation/GrammarsAndStacks/GrammarDemo';
import { AmbiguityDemo } from '@/components/TheoryOfComputation/GrammarsAndStacks/AmbiguityDemo';
import { PdaDemo } from '@/components/TheoryOfComputation/GrammarsAndStacks/PdaDemo';
import { ChomskyHierarchy } from '@/components/TheoryOfComputation/GrammarsAndStacks/ChomskyHierarchy';

export const metadata: Metadata = {
  title: 'Grammars and Stacks | Theory of Computation | MathAtlas',
  description:
    'Type a context-free grammar, generate its words and parse with the CYK table. Two parse trees for one expression, a pushdown automaton with its stack animated, and the Chomsky hierarchy as a map of machines.',
};

const LINK = 'text-module hover:underline';

export default function GrammarsAndStacksPage() {
  return (
    <TheoryOfComputationPageLayout slug="grammars-and-stacks">
      <PageHeader title="Grammars and Stacks" theme="teal">
        <p>
          A grammar generates a language instead of checking it. Start from a symbol S and keep replacing nonterminals (capital letters) by the right-hand side of a rule until only
          ordinary symbols remain. The rule S → aSb | ε produces ε, ab, aabb, aaabbb, …: exactly aⁿbⁿ, the language no finite automaton recognises. Noam Chomsky introduced such grammars
          in 1956 to model the structure of sentences; they became the standard way to define the syntax of programming languages. The matching machine is a finite automaton with a
          stack.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Generate and Parse"
          theme="teal"
          description={
            <p>
              Type a grammar, one rule per line. The page lists the shortest words it generates, and decides whether a word is generated with the CYK algorithm: the table’s bottom row
              holds what can produce each single symbol, each row above it longer stretches, and the word is in the language when the top cell contains the start symbol.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <GrammarDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          CYK first rewrites the grammar in Chomsky normal form, where every rule is A → BC or A → a; then a stretch of the word can be produced by A exactly when it splits into two
          parts produced by B and C for some rule A → BC. Filling the table takes time proportional to n³ for a word of length n. The algorithm was found independently by Tadao Kasami
          (1965), Daniel Younger (1967) and John Cocke.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="One String, Two Trees"
          theme="teal"
          description={
            <p>
              A parse tree records how a word was derived: each node is a nonterminal and its children are the right-hand side of the rule used. With the flat grammar, 1+2*3 has two
              trees. Read as calculations, one does the addition first and the other the multiplication. Switch to the layered grammar and only one tree remains.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <AmbiguityDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          A grammar with two parse trees for some word is ambiguous. For a programming language that would mean two meanings for one program, so language definitions use layered
          grammars like the second one, in which a sum is made of terms and a term of factors, so that * binds more tightly than +. In 1962 David Cantor and, separately, Robert Floyd
          showed that no algorithm can decide whether a given context-free grammar is ambiguous; see{' '}
          <Link href="/theory-of-computation/undecidable-puzzles" className={LINK}>
            Undecidable Puzzles
          </Link>{' '}
          for the kind of reduction behind such results.
        </p>
        <DeepDive title="Backus–Naur form and parsers" accentColor="teal">
          <p>
            John Backus described the syntax of the language that became ALGOL 58 with grammar rules at a UNESCO conference in Paris in 1959, and Peter Naur used the same notation,
            slightly adapted, in the ALGOL 60 report (1960). Rules such as {'<expression> ::= <term> | <expression> + <term>'} are context-free rules in other clothes. Donald Knuth
            suggested the name Backus–Naur form in 1964, and BNF and its variants still define the syntax of languages from C to JSON.
          </p>
          <p>
            A compiler’s parser builds the parse tree of a program. CYK works for any context-free grammar but its n³ time is too slow for long programs, so compilers restrict the
            grammar to classes such as LR (Knuth, 1965) and LL that parse in linear time with a stack, often generated automatically by tools such as yacc (Stephen Johnson, Bell Labs,
            1970s). The stack in those parsers is the stack of the pushdown automaton below.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Machine with a Stack"
          theme="teal"
          description={
            <p>
              A pushdown automaton is a finite automaton that can also push symbols onto a stack and pop them off the top. For aⁿbⁿ it pushes an X for each a and pops one for each b.
              Choose a machine and a word, then step along the run and watch the violet stack.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <PdaDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Chomsky; Evey; Schützenberger, 1962–63"
          statement={<>A language is generated by a context-free grammar if and only if it is accepted by a (nondeterministic) pushdown automaton.</>}
        >
          <p>
            <em>Grammar to machine.</em> Put the start symbol on the stack. Repeat: if the top is a nonterminal A, pop it and push the right-hand side of some rule for A (a guess); if
            the top is a terminal, it must match the next input symbol, and both are consumed. Accept when the input is used up and the stack is empty. An accepting run traces out a
            leftmost derivation of the input, and every leftmost derivation gives an accepting run.
          </p>
          <p>
            <em>Machine to grammar.</em> For states p and q, a nonterminal A<sub>pq</sub> generates exactly the words that take the machine from p with some stack to q with the same
            stack, never dipping below it. Such a run either splits at a moment the stack is back at its starting height, giving A<sub>pq</sub> → A<sub>pr</sub>A<sub>rq</sub>, or
            pushes a symbol at the start and pops that same symbol at the end, giving A<sub>pq</sub> → a A<sub>rs</sub> b. The start symbol is A<sub>start,accept</sub> for a machine
            that empties its stack before accepting.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The w wᴿ machine (a word followed by its reverse) has to guess where the middle is, and the search tries every guess. Here, unlike for finite automata, guessing adds power:
          no deterministic pushdown automaton accepts w wᴿ, though deterministic ones handle aⁿbⁿ, brackets and the syntax of most programming languages. A stack is not enough for
          aⁿbⁿcⁿ, which the context-free pumping lemma rules out.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Chomsky Hierarchy"
          theme="teal"
          description={
            <p>
              Restrict the shape of grammar rules and you get a ladder of language classes, each matched by a kind of machine. Each region below contains the ones inside it, with an
              example of a language in it but not in the next one in.
            </p>
          }
        />
        <ChomskyHierarchy />
        <p className="text-sm leading-relaxed text-muted-foreground">
          Chomsky set out the levels in “Three models for the description of language” (IRE Transactions on Information Theory, 1956) and “On certain formal properties of grammars”
          (Information and Control, 1959). Each step up gives the machine more memory: none beyond its states, then a stack, then a tape as long as the input, then an unbounded tape.
          The top level is the Turing machine, in{' '}
          <Link href="/theory-of-computation/turing-machines" className={LINK}>
            Turing Machines
          </Link>
          ; a language there may be recognised without being decidable, as{' '}
          <Link href="/theory-of-computation/the-halting-problem" className={LINK}>
            The Halting Problem
          </Link>{' '}
          shows.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A context-free grammar generates words by rewriting nonterminals. S → aSb | ε generates aⁿbⁿ, which no finite automaton recognises.</li>
          <li>The CYK algorithm decides membership for any context-free grammar in time proportional to n³, using its Chomsky normal form.</li>
          <li>A grammar is ambiguous if some word has two parse trees. Programming languages use layered grammars so that each program has one meaning.</li>
          <li>Pushdown automata (finite control plus a stack) accept exactly the context-free languages; unlike for finite automata, nondeterminism adds power.</li>
          <li>The Chomsky hierarchy (1956, 1959) ranks languages as regular, context-free, context-sensitive and recursively enumerable, matched by ever stronger machines.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/the-limits-of-finite-memory" className={LINK}>
            The Limits of Finite Memory
          </Link>{' '}
          for why a stack is needed,{' '}
          <Link href="/theory-of-computation/turing-machines" className={LINK}>
            Turing Machines
          </Link>{' '}
          for the top of the hierarchy, and <ModuleLink href="/algorithms">Algorithms</ModuleLink> for parsing and stacks in practice.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
