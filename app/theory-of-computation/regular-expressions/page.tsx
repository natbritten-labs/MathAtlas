import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RegexToAutomataDemo } from '@/components/TheoryOfComputation/RegularExpressions/RegexToAutomataDemo';
import { StateEliminationDemo } from '@/components/TheoryOfComputation/RegularExpressions/StateEliminationDemo';
import { PrimeRegexDemo } from '@/components/TheoryOfComputation/RegularExpressions/PrimeRegexDemo';

export const metadata: Metadata = {
  title: 'Regular Expressions | Theory of Computation | MathAtlas',
  description:
    'Kleene’s theorem both ways: a regular expression becomes a Thompson NFA and a minimal DFA, and state elimination turns a machine back into an expression. Plus the back-references that take real regexes beyond regular.',
};

const LINK = 'text-module hover:underline';

export default function RegularExpressionsPage() {
  return (
    <TheoryOfComputationPageLayout slug="regular-expressions">
      <PageHeader title="Regular Expressions" theme="teal">
        <p>
          A regular expression describes a set of words with three operations: union (a|b, either), concatenation (ab, one then the other) and star (a*, any number of repeats,
          including none). Stephen Kleene introduced them in 1951 to describe what nerve nets can detect, and proved that they describe exactly the languages finite automata
          recognise. Both directions of his theorem are constructions you can run. Programmers use the same notation every day, extended with features that go beyond it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="From Expression to Machine"
          theme="teal"
          description={
            <p>
              Type an expression. Thompson’s construction builds an NFA piece by piece, one small gadget per symbol and operator, glued with ε-arrows. The subset construction turns it
              into a DFA, and minimisation shrinks that. Both machines are drawn; scroll the wide ones sideways on a phone.
            </p>
          }
        />
        <ClientOnly minHeight={860}>
          <RegexToAutomataDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The Thompson NFA is large and full of ε-arrows, but its size grows only in proportion to the expression, and it is fast to build. For (a|b)*abb it has 14 states; the minimal DFA
          has 4, and each state of that DFA records how much of abb has just been seen. Ken Thompson described the construction in “Regular expression search algorithm”
          (Communications of the ACM, 1968), and built it into the text editors that led to grep, which simulates the NFA as a set of live states, as in{' '}
          <Link href="/theory-of-computation/nondeterminism" className={LINK}>
            Nondeterminism
          </Link>
          .
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="From Machine Back to Expression"
          theme="teal"
          description={
            <p>
              Now the reverse. Add a fresh start S and end F (violet), then remove the original states one at a time. Removing a state k replaces every path p → k → q by one arrow
              labelled with an expression: the way in, then the loop at k any number of times, then the way out. At the end a single arrow S → F carries the answer.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <StateEliminationDemo />
        </ClientOnly>
        <TheoremProof
          name="Kleene, 1951; published 1956"
          statement={<>A language is recognised by a finite automaton if and only if it is described by a regular expression.</>}
        >
          <p>
            <em>Expression to automaton.</em> By induction on the expression. The empty set, ε and a single symbol have two-state NFAs. Given NFAs for r and s, an NFA for r|s adds a new
            start with ε-arrows into both; one for rs joins r’s accepting state to s’s start by an ε-arrow; one for r* adds ε-arrows from the end back to the start and from a new start
            straight to a new end. This is Thompson’s construction, and the subset construction then gives a DFA.
          </p>
          <p>
            <em>Automaton to expression.</em> Allow arrows to carry expressions. Add a new start S with ε to the old start and a new end F with ε from each accepting state. To remove a
            state k other than S and F, for every pair p, q of remaining states replace the label R(p, q) by
          </p>
          <Formula>R(p, q) | R(p, k) R(k, k)* R(k, q).</Formula>
          <p>
            The words spelled by paths from p to q avoiding k are unchanged, and paths that passed through k are now covered by the new label. After every original state is removed,
            the label of S → F describes exactly the accepted words.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The order of removal changes the expression, sometimes a great deal, but never the language: the demo checks the result against the machine on every word up to length 8. The
          method is due to Janusz Brzozowski and Edward McCluskey (1963). Finding the shortest expression for a language is much harder than finding the smallest DFA, and expressions
          can be exponentially longer than the automata they come from.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Beyond Regular"
          theme="teal"
          description={
            <p>
              The regexes in programming languages have extras. A back-reference \1 means “the same text the first group matched, again”, which no finite automaton can check. The
              pattern below, run here by your browser’s regex engine, matches a string of n ones exactly when n is not prime.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <PrimeRegexDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The group (11+?) tries a block of 2 ones, then 3, and so on, and \1+ asks for the rest of the string to be more copies of the same block. A match is a factorisation. The set of
          composite numbers in unary is not regular (a pumping argument as in{' '}
          <Link href="/theory-of-computation/the-limits-of-finite-memory" className={LINK}>
            The Limits of Finite Memory
          </Link>{' '}
          shows it), so this pattern is not a regular expression in Kleene’s sense. The trick is usually credited to the Perl programmer Abigail, who posted it to Usenet in the late
          1990s.
        </p>
        <DeepDive title="What back-references cost" accentColor="teal">
          <p>
            Matching a pattern with back-references is NP-complete: Alfred Aho showed in “Algorithms for finding patterns in strings” (Handbook of Theoretical Computer Science, volume
            A, 1990) that such patterns can encode hard search problems, so no known method matches them quickly in general. Engines that support them, as Perl, Python, Java and
            JavaScript do, work by backtracking: try a choice, and undo it if the rest fails.
          </p>
          <p>
            Backtracking can be slow even on truly regular patterns. A pattern such as (a|a)*b run on a long string of a’s with no b tries exponentially many ways to split the a’s
            before failing, while a Thompson-style simulation of the live states takes time proportional to the length of the string. Russ Cox’s article “Regular expression matching can
            be simple and fast” (January 2007) compares the two approaches, and engines such as RE2 and Rust’s regex crate drop back-references to keep the linear-time guarantee.
            Catastrophic backtracking still causes outages: Cloudflare’s global outage of 2 July 2019 was traced to one regular expression in a firewall rule that used up the CPU of its
            servers.
          </p>
          <p>
            For pattern matching as an algorithmic problem, see <ModuleLink href="/algorithms">Algorithms</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Regular expressions build languages from symbols with union, concatenation and star.</li>
          <li>Kleene’s theorem (1951, published 1956): regular expressions and finite automata describe exactly the same languages.</li>
          <li>Thompson’s construction (1968) turns an expression into an NFA of proportional size; state elimination (Brzozowski and McCluskey, 1963) turns any automaton back into an expression.</li>
          <li>Back-references in practical regexes go beyond regular languages: one pattern recognises the composite numbers in unary, and matching with them is NP-complete.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/nondeterminism" className={LINK}>
            Nondeterminism
          </Link>{' '}
          for the subset construction,{' '}
          <Link href="/theory-of-computation/grammars-and-stacks" className={LINK}>
            Grammars and Stacks
          </Link>{' '}
          for the next level of description, and <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> for what NP-complete means.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
