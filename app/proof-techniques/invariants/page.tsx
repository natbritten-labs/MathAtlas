import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FifteenPuzzle } from '@/components/ProofTechniques/Invariants/FifteenPuzzle';
import { MutilatedBoard } from '@/components/ProofTechniques/Invariants/MutilatedBoard';
import { MuPuzzle } from '@/components/ProofTechniques/Invariants/MuPuzzle';
import { Monovariant } from '@/components/ProofTechniques/Invariants/Monovariant';

export const metadata: Metadata = {
  title: 'Invariants and Monovariants | Proof Techniques | MathAtlas',
  description:
    'The 15-puzzle’s parity invariant computed as you slide, with every 8-puzzle position explored; dominoes on boards you cut, with a live tiling search; Hofstadter’s MU puzzle; and processes that must stop because a whole number keeps falling.',
};

const LINK = 'text-module hover:underline';

export default function InvariantsPage() {
  return (
    <ProofTechniquesPageLayout slug="invariants">
      <PageHeader title="Invariants and Monovariants" theme="teal">
        <p>
          Some questions ask whether a process can reach a target: can these tiles be slid into order, can this board be covered, can this string be derived. An{' '}
          <strong>invariant</strong> answers “no” in three lines. Find a quantity that no allowed move changes; compute it at the start and at the target; if the values differ,
          the target is out of reach, however many moves are tried. A <strong>monovariant</strong> is a quantity that moves in only one direction. If it is a whole number that
          falls at every step and cannot go below zero, the process must stop. In both cases the proof’s first line names the quantity and its last line compares two values.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The 15-Puzzle"
          theme="teal"
          description={
            <p>
              Click a tile next to the gap to slide it. The page tracks two parities: of the permutation of the sixteen squares (the gap counted as a sixteenth tile) and of the gap’s
              distance from the bottom-right corner. Then lift out two tiles and swap them, which no slide can do, and watch the sum change. On the 3 × 3 board the page can visit
              every reachable position.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <FifteenPuzzle />
        </ClientOnly>
        <TheoremProof name="Johnson, 1879" statement={<>No sequence of slides turns the solved 15-puzzle into the position with only 14 and 15 exchanged.</>}>
          <p>
            Number the squares 1 to 16 in reading order and treat the gap as a tile numbered 16. A position is then a permutation of the sixteen squares. For a position P let
            π(P) be 0 if this permutation is even and 1 if it is odd, let d(P) be the number of rows plus the number of columns between the gap and the bottom-right corner, and
            let I(P) = π(P) + d(P), taken mod 2.
          </p>
          <p>
            A slide exchanges the gap with a neighbouring tile. That is one transposition of the squares, so π changes by 1; and the gap moves one square up, down, left or right,
            so d changes by 1. Hence I changes by 2, which is 0 mod 2: every slide leaves I unchanged.
          </p>
          <p>
            In the solved position the permutation is the identity and the gap is in the corner, so I = 0 + 0 = 0. Exchanging 14 and 15 is one transposition with the gap still in
            the corner, so I = 1 + 0 = 1. Since slides never change I, no sequence of them connects the two positions.
          </p>
        </TheoremProof>
        <DeepDive title="Chapman, Johnson and Story, and Sam Loyd’s prize" accentColor="teal">
          <p>
            The puzzle grew out of a precursor that Noyes Palmer Chapman, a postmaster in Canastota, New York, showed friends around 1874; it was on sale in Boston by December 1879 and became a craze
            across America and Europe in 1880. The full story was pieced together by Jerry Slocum and Dic Sonneveld in The 15 Puzzle (2006). In 1879 the American Journal of
            Mathematics printed “Notes on the ‘15’ Puzzle” (volume 2, pages 397–404) in two parts. William Woolsey Johnson showed that positions come in two classes that slides
            cannot connect; William Edward Story showed that every position in the solved position’s class can in fact be reached. So the invariant tells the whole story: a
            position can be solved exactly when its I is 0. The 3 × 3 exploration in the demo checks the same fact for the 8-puzzle by brute force.
          </p>
          <p>
            Sam Loyd, the American puzzle writer, claimed from 1891 until his death in 1911 that he had invented the puzzle, and told of a $1,000 prize he had offered for solving
            the 14–15 position. Slocum and Sonneveld found that he had no part in its invention or its early popularity. Whatever was offered, the prize could never have been
            won: Johnson’s argument had settled the matter in 1879.
          </p>
          <p>
            The parity of a permutation, and why it is well defined, is the same fact that makes a permutation even or odd in group theory. The theorem is often stated with
            inversions: on a board of even width, the number of inversions plus the gap’s row counted from the bottom has a fixed parity. The two forms agree, and the lesson’s
            tests check that they do. See <ModuleLink href="/combinatorics/permutations">Combinatorics: Permutations &amp; Derangements</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Dominoes on a Cut Board"
          theme="teal"
          description={
            <p>
              Click squares to cut them out of the board. The page counts the dark and light squares left and searches for a tiling by dominoes, each covering two neighbouring
              squares. If the search succeeds the dominoes are drawn in teal; if it fails, the squares in rose and amber show why.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <MutilatedBoard />
        </ClientOnly>
        <TheoremProof statement={<>An 8 × 8 board with two opposite corner squares removed cannot be covered by 31 dominoes.</>}>
          <p>
            Colour the board as a chessboard. Opposite corners lie on the same diagonal, so they have the same colour, and removing them leaves 32 squares of one colour and 30 of
            the other.
          </p>
          <p>
            Two squares that share a side have different colours, so every domino covers one dark and one light square, and any set of non-overlapping dominoes covers equally many
            of each. 31 dominoes would cover 31 of each colour, but only 30 squares of one colour remain. So no such covering exists.
          </p>
        </TheoremProof>
        <DeepDive title="Black’s puzzle, Gomory’s theorem, and when balance is not enough" accentColor="teal">
          <p>
            The philosopher Max Black posed the problem in his textbook Critical Thinking (1946). Solomon Golomb discussed it in “Checker boards and polyominoes” (American
            Mathematical Monthly, 1954), and Martin Gardner brought it to a wide audience in Scientific American in 1957. The colouring is the invariant: a domino’s colours are
            fixed, so the count of dark minus light is a property any tiling must respect.
          </p>
          <p>
            Ralph Gomory proved a converse for one case: remove any one dark and any one light square from an 8 × 8 board and the rest can always be tiled. His proof, published
            in Ross Honsberger’s Mathematical Gems (1973), draws a closed path that visits every square once, stepping between neighbours. Cutting out one dark and one light
            square splits that loop into one or two paths, each starting on one colour and ending on the other, so each has an even number of squares and is tiled by laying
            dominoes along it. The lesson’s tests check all 32 × 32 = 1,024 such boards.
          </p>
          <p>
            In general, equal colour counts are necessary but not sufficient, as the “Balanced but stuck” board shows. The exact condition comes from Philip Hall’s marriage theorem
            (1935): a tiling exists exactly when the colours balance and every set of dark squares has at least as many light neighbours. The search in the demo is a bipartite
            matching, and when it fails it returns a set that breaks Hall’s condition: those are the rose squares, and their neighbours the amber ones.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The MU Puzzle"
          theme="teal"
          description={
            <p>
              Start from the string MI. Each button applies one of four rules where it fits. Try to reach MU, and watch the count of I’s and its remainder when divided by 3. Below,
              ask about any target string, and let the computer search every route that stays under a length limit.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <MuPuzzle />
        </ClientOnly>
        <TheoremProof name="Hofstadter, 1979" statement={<>MU cannot be derived from MI with the four rules.</>}>
          <p>
            For a string s let n(s) be its number of I’s. We show by induction on the number of steps that n(s) is never divisible by 3 for any string derived from MI.
          </p>
          <p>
            At the start n(MI) = 1. Suppose n(s) is not divisible by 3, and apply a rule. Rules I (xI → xIU) and IV (drop UU) do not change n. Rule III (III → U) lowers it by 3,
            which does not change its remainder mod 3. Rule II (Mx → Mxx) doubles it: if n ≡ 1 then 2n ≡ 2, and if n ≡ 2 then 2n ≡ 4 ≡ 1 (mod 3). In every case the new
            count is still not divisible by 3.
          </p>
          <p>Since n(MU) = 0 is divisible by 3, MU is not among the derived strings.</p>
        </TheoremProof>
        <DeepDive title="Working outside the system" accentColor="teal">
          <p>
            Douglas Hofstadter opened Gödel, Escher, Bach (1979) with this puzzle. Inside the system one can only apply rules, and a search that never finds MU proves nothing: it
            might simply not have looked far enough. The invariant is an argument about the system, made from outside it, and it settles the question for strings of every length.
            That is the demo’s lesson too: the search reaches hundreds of strings and never MU, but only the remainder mod 3 proves it never will.
          </p>
          <p>
            The induction above is a soundness argument in miniature: every rule preserves a property that the starting string has, so every derived string has it. The same
            shape of argument shows that a logical proof system proves only true statements. See{' '}
            <ModuleLink href="/logic/soundness-completeness">Logic: Soundness &amp; Completeness</ModuleLink> and{' '}
            <ModuleLink href="/logic/incompleteness">Gödel &amp; Incompleteness</ModuleLink>. Note what the invariant cannot do: for a target whose I-count is not a multiple of 3 it is silent,
            and reaching such a target needs a route. In fact every string made of M followed by I’s and U’s whose I-count is not a multiple of 3 can be derived from MI, so here the
            invariant is the whole story, as it was for the 15-puzzle; but proving that takes a construction, not an invariant.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Processes That Must Stop"
          theme="teal"
          description={
            <p>
              Two processes with free choices at every step. Sort bars by swapping any neighbouring pair that is out of order; or split a group in which each person has at most
              three rivals, moving anyone with two or more rivals on their own side. Each time, a whole number on screen falls at every move.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <Monovariant />
        </ClientOnly>
        <TheoremProof
          statement={
            <>
              If each person in a group has at most three rivals, the group can be split into two sides so that everyone has at most one rival on their own side.
            </>
          }
        >
          <p>
            Start with any split, and while someone has two or more rivals on their own side, move that person to the other side. Let B be the number of rival pairs whose two
            members are on the same side.
          </p>
          <p>
            Suppose a person p with r ≥ 2 rivals on their own side moves. Since p has at most three rivals, at most 3 − r ≤ 1 are on the other side. The move breaks up r
            same-side pairs and creates at most 3 − r new ones, so B changes by at most (3 − r) − r ≤ −1: it falls by at least 1.
          </p>
          <p>
            B is a whole number, never negative, and it falls at every move, so there can be only finitely many moves; by the well-ordering principle the process stops. When it
            stops, nobody has two or more rivals on their own side, which is the claim.
          </p>
        </TheoremProof>
        <DeepDive title="Monovariants, termination and well-ordering" accentColor="teal">
          <p>
            Both processes in the demo let you choose which move to make, and the proof works whatever you choose. For sorting the monovariant is the number of inversions, pairs
            of entries in the wrong order. Swapping an out-of-order neighbouring pair changes the relative order of that pair alone, so it removes exactly one inversion; the
            sum of swaps made and inversions left never changes, and every route to sorted order takes the same number of swaps. That is why bubble sort, which makes exactly these
            swaps, makes as many swaps as the list has inversions.
          </p>
          <p>
            The step from “a whole number falls at every move” to “the process stops” is the well-ordering principle: a non-empty set of natural numbers has a least element, so
            there is no infinite strictly decreasing sequence of them. See{' '}
            <Link href="/proof-techniques/well-ordering-principle" className={LINK}>
              The Well-Ordering Principle
            </Link>{' '}
            for termination proofs of algorithms, where the same idea proves that Euclid’s algorithm halts.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>An invariant is a quantity no move changes; if it differs between the start and the target, the target cannot be reached.</li>
          <li>Each 15-puzzle slide flips the permutation’s parity and the gap distance’s parity together, so the 14–15 swap can never be undone by sliding.</li>
          <li>Dominoes cover one dark and one light square; colour counts prove impossibility, but balance alone does not guarantee a tiling.</li>
          <li>In the MU puzzle the number of I’s is never a multiple of 3, so MU is never derived; searching alone could never prove that.</li>
          <li>A monovariant is a whole number that falls at every step; by well-ordering, the process must stop, whatever choices are made.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/well-ordering-principle" className={LINK}>
            The Well-Ordering Principle
          </Link>{' '}
          for termination, <Link href="/proof-techniques/proof-by-cases" className={LINK}>
            Proof by Cases
          </Link>{' '}
          for arguments by parity and residues, and <ModuleLink href="/logic">Logic</ModuleLink> and{' '}
          <ModuleLink href="/combinatorics">Combinatorics</ModuleLink>.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
