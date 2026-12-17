import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { TheoryOfComputationPageLayout } from '@/components/TheoryOfComputation/TheoryOfComputationPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { PcpDemo } from '@/components/TheoryOfComputation/UndecidablePuzzles/PcpDemo';
import { WangDemo } from '@/components/TheoryOfComputation/UndecidablePuzzles/WangDemo';
import { DiophantineDemo } from '@/components/TheoryOfComputation/UndecidablePuzzles/DiophantineDemo';
import { GroupsAndMatricesDemo } from '@/components/TheoryOfComputation/UndecidablePuzzles/GroupsAndMatricesDemo';

export const metadata: Metadata = {
  title: 'Undecidable Puzzles | Theory of Computation | MathAtlas',
  description:
    'Undecidability far from computers: Post’s correspondence dominoes, Wang tiles and the 11-tile aperiodic set of Jeandel and Rao, Hilbert’s tenth problem, the word problem for groups and mortal matrices, each with live searches that find answers or give up.',
};

const LINK = 'text-module hover:underline';

export default function UndecidablePuzzlesPage() {
  return (
    <TheoryOfComputationPageLayout slug="undecidable-puzzles">
      <PageHeader title="Undecidable Puzzles" theme="teal">
        <p>
          The halting problem is about programs, but undecidability does not stay there. Dominoes with words on them, coloured square tiles, polynomial equations, groups given by
          generators and relations, products of integer matrices: each gives a question that sounds like a puzzle, and for each one there is no program that always answers it. The
          proofs all go the same way, by building a puzzle that a given machine solves exactly when it halts. Every demo here runs the searches a program can run, and shows where
          they find an answer, where they prove there is none, and where they have to give up.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Post’s Correspondence Problem"
          theme="teal"
          description={
            <p>
              Each domino has a word on top (sky blue) and one underneath (violet). Lay down dominoes in a row, repeats allowed, so that the tops and the bottoms spell the same word.
              The search tries every row, shortest first, tracking only the overhang: the letters one side has written that the other has not yet matched.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <PcpDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Emil Post introduced the problem in “A variant of a recursively unsolvable problem” (Bulletin of the AMS, 1946) and proved it undecidable by turning a machine’s run into
          dominoes: the top lags one configuration behind the bottom, each domino copies a bit of the current configuration and writes the next, and the two sides can only catch
          up if the machine halts. Small instances can still be fiendish. The second preset, three dominoes from Stephen Wolfram’s A New Kind of Science (2002, p. 1139), has no
          solution shorter than 120 dominoes, which the search finds in a moment because it keeps each overhang only once. The third, also from that page, needs 132, and its
          overhangs branch so fast that the search gives up first.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Wang Tiles"
          theme="teal"
          description={
            <p>
              Square tiles with a colour on each edge, never rotated, placed so touching edges match. Can a set of tiles cover the whole plane? Fill a square to see how far a set
              gets, or fill a torus, a block whose right edge must match its left and top its bottom, to look for a periodic tiling.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <WangDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Wang 1961"
          accent="teal"
          statement="If every set of tiles that tiles the plane could also tile it periodically, there would be a program deciding whether a set tiles the plane."
        >
          <p>
            For n = 1, 2, 3, … in turn, search exhaustively for a tiling of the n×n square and for a tiling of the n×n torus. If some square cannot be tiled, the plane cannot be
            either: answer no. If some torus can be tiled, repeating it tiles the plane: answer yes. One of the two must happen. If the set tiles the plane, by assumption it tiles it
            periodically, with some periods p and q, and then it tiles the pq×pq torus. If it does not tile the plane, some square cannot be tiled, by the compactness argument in
            the drawer below. So the program always stops with the right answer.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Hao Wang conjectured in 1961 that the assumption holds. His student Robert Berger disproved it in his 1964 thesis, published as “The undecidability of the domino problem”
          (Memoirs of the AMS, 1966): he built an aperiodic set of 20,426 tiles and showed that tiling the plane is undecidable, by making tiles simulate a Turing machine and tile the
          plane exactly when it never halts. The record for the smallest aperiodic set fell over the years, and in 2015 Emmanuel Jeandel and Michael Rao found the 11 tiles above and
          proved, by a computer search, that no set of 10 or fewer is aperiodic. The search above fills large Jeandel–Rao squares in a fraction of a second, and proves for small
          periods that no torus works. For aperiodic tilings of a different kind, see <ModuleLink href="/aperiodic/matching-rules">Aperiodic Tilings: Matching Rules</ModuleLink>.
        </p>
        <DeepDive title="Why squares are enough: compactness" accentColor="teal">
          <p>
            Suppose every n×n square can be tiled. Place the squares concentrically around the origin. There are finitely many ways to tile the 1×1 square in the middle, and
            infinitely many of the big tilings agree with one of them; fix that one. Among those, infinitely many agree on the 3×3 square around it; fix that. Carrying on, each step
            fixes a larger square consistently with the last, and the union is a tiling of the whole plane. This is König’s lemma (1927): an infinite tree in which every node has
            finitely many children has an infinite path.
          </p>
          <p>
            So “does not tile the plane” is semi-decidable: search squares until one fails, as the counter preset does at width 5. Berger’s theorem says “does tile the plane” is
            not, and the reason is aperiodic sets like Jeandel and Rao’s. A program can watch squares succeed for ever without learning anything final.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Hilbert’s Tenth Problem"
          theme="teal"
          description={
            <p>
              Type a polynomial equation and ask whether it has a solution in whole numbers. One search tries every integer point in growing boxes (the teal square); the other looks
              for a modulus in which the equation has no solution, which proves there is none in the integers either.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <DiophantineDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Matiyasevich 1970, building on Davis, Putnam and Robinson 1961"
          accent="teal"
          statement="There is no program that decides, for every polynomial equation with integer coefficients, whether it has a solution in integers."
        >
          <p>
            The MRDP theorem says that every computably enumerable set S of natural numbers is Diophantine: there is a polynomial P(n, x₁, …, xₖ) with integer coefficients such
            that n is in S exactly when P(n, x₁, …, xₖ) = 0 has a solution. Take S to be the set of n for which the n-th program halts. If a program decided solvability of every
            equation, it could decide n ∈ S by deciding whether P(n, x₁, …, xₖ) = 0 is solvable, and so would decide the halting problem, which no program does.
          </p>
        </TheoremProof>
        <p className="text-sm leading-relaxed text-muted-foreground">
          David Hilbert put the question tenth in his list of 23 problems in 1900, asking for “a process according to which it can be determined by a finite number of operations whether the equation is solvable in rational integers” (Mary Winston Newson’s 1902 translation).
          Martin Davis, Hilary Putnam and Julia Robinson proved the theorem for equations that may also use exponentiation (Annals of Mathematics, 1961), and Yuri Matiyasevich, aged
          22, removed the exponentiation in January 1970 by showing that the Fibonacci numbers grow exponentially in a way a polynomial can express. A striking consequence: there
          are polynomials whose positive values, as the variables range over the natural numbers, are exactly the primes. The three-cubes preset shows how hard even tiny cases are:
          Andrew Booker found 33 = 8,866,128,975,287,528³ + (−8,778,405,442,862,239)³ + (−2,736,111,468,807,040)³ in 2019, far outside any box a page could search, and the
          modular search can find no obstruction because none exists. For more on equations in integers, see <ModuleLink href="/number-theory">Number Theory</ModuleLink>.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Groups and Matrices"
          theme="teal"
          description={
            <p>
              Two more puzzles of the same shape. A group is given by generators and relations; is a given word the identity? A set of integer matrices is given; does some product of
              them equal zero? Each search finds the answer in the easy cases and gives up in the hard ones.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <GroupsAndMatricesDemo />
        </ClientOnly>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Max Dehn posed the word problem in 1911. Pyotr Novikov (1955) and William Boone (1958) independently constructed finitely presented groups with undecidable word problem,
          and Sergei Adian and Michael Rabin showed in the late 1950s that even whether a presentation defines the trivial group is undecidable, which is why the innocent-looking
          “trivial in disguise” preset is worth enumerating. Coset enumeration, due to J. A. Todd and H. S. M. Coxeter (1936), succeeds exactly when the group is finite. For groups,
          generators and relations, see <ModuleLink href="/group-theory">Group Theory</ModuleLink>.
        </p>
        <DeepDive title="Mortal matrices: from 3×3 to 2×2" accentColor="teal">
          <p>
            Michael Paterson proved in 1970 (“Unsolvability in 3 × 3 matrices”, Studies in Applied Mathematics) that mortality is undecidable for sets of 3×3 integer matrices, by
            encoding Post’s correspondence problem in their products. The Baumslag–Solitar preset of the word problem shows the same gap between truth and search: there b²ab⁻² = a⁴,
            since bab⁻¹ = a² gives b²ab⁻² = b(a²)b⁻¹ = (bab⁻¹)² = a⁴, yet the bounded search gives up: the proof takes more relator insertions than it can explore.
          </p>
          <p>
            For 2×2 integer matrices the question stayed open for decades, with partial results: it is decidable for sets of two matrices (Bournez and Branicky, 2002) and for
            sets with at most one invertible matrix. In November 2026 Thanin Quartz, Ivan Shevchenko, Hans De Sterck and Jun Liu posted a proof that it is undecidable for a family
            of 5,799 two-by-two integer matrices, with the reduction checked in Lean (“Mortality is undecidable for 2×2 integer matrices”, arXiv:2611.06562). As of December 2026
            it is a preprint, not yet refereed.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Post’s dominoes, Wang tiles, Diophantine equations, word problems and matrix mortality are all undecidable: each can simulate a Turing machine.</li>
          <li>Each has a search that finds “yes” answers when they exist (a solution, a zero product, a proof the word is trivial), so the “yes” side is semi-decidable.</li>
          <li>Sometimes a different search proves “no”: a modulus with no solutions, a square that cannot be tiled, a finite group’s complete table. Undecidability says no such method covers every case.</li>
          <li>Small instances can already be hard: a 3-domino puzzle whose shortest solution has 120 dominoes, 11 tiles that tile the plane only aperiodically, and 33 as a sum of three cubes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/theory-of-computation/the-halting-problem" className={LINK}>
            The Halting Problem
          </Link>{' '}
          and{' '}
          <Link href="/theory-of-computation/reductions-and-rices-theorem" className={LINK}>
            Reductions and Rice’s Theorem
          </Link>{' '}
          for where these reductions start, <ModuleLink href="/aperiodic">Aperiodic Tilings</ModuleLink> for tilings that never repeat,{' '}
          <ModuleLink href="/group-theory">Group Theory</ModuleLink> for presentations, and <ModuleLink href="/number-theory">Number Theory</ModuleLink> for Diophantine equations.
        </p>
      </SummaryCard>
    </TheoryOfComputationPageLayout>
  );
}
