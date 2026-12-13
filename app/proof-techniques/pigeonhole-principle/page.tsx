import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Proof, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { PigeonholeBoxes } from '@/components/ProofTechniques/PigeonholePrinciple/PigeonholeBoxes';
import { ErdosSzekeres } from '@/components/ProofTechniques/PigeonholePrinciple/ErdosSzekeres';
import { EqualSubsets } from '@/components/ProofTechniques/PigeonholePrinciple/EqualSubsets';
import { DirichletBoxes } from '@/components/ProofTechniques/PigeonholePrinciple/DirichletBoxes';

export const metadata: Metadata = {
  title: 'The Pigeonhole Principle | Proof Techniques | MathAtlas',
  description:
    'The basic and generalised pigeonhole principle on objects you place, Erdős–Szekeres labels computed on your own sequence, equal-sum subsets found among your numbers, and Dirichlet’s approximation theorem run on any α.',
};

const LINK = 'text-module hover:underline';

export default function PigeonholePrinciplePage() {
  return (
    <ProofTechniquesPageLayout slug="pigeonhole-principle">
      <PageHeader title="The Pigeonhole Principle" theme="teal">
        <p>
          Put more than k objects into k boxes and some box gets two. The statement is obvious; the skill is in choosing the objects and the boxes. A pigeonhole proof
          finds two things that must coincide, often without saying which two, and the coincidence is exactly what the theorem needs: two terms with the same label, two
          subsets with the same total, two multiples of α with nearly the same fractional part. Each demo below computes the boxes for your input and shows the collision.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Objects and Boxes"
          theme="teal"
          description={
            <p>
              Click a box to drop an object into it. However you place them, the fullest box reaches the dashed line, ⌈n/k⌉: n divided by k, rounded up. Spread the objects
              evenly to see that no arrangement does better.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <PigeonholeBoxes />
        </ClientOnly>
        <TheoremProof name="generalised pigeonhole principle" statement={<>If n objects are placed in k boxes, some box contains at least ⌈n/k⌉ objects.</>}>
          <p>
            Suppose, for contradiction, that every box contains at most ⌈n/k⌉ − 1 objects. Since ⌈n/k⌉ is the least whole number that is at least n/k, we have ⌈n/k⌉ − 1
            &lt; n/k. Adding up over the k boxes, the total number of objects is
          </p>
          <Formula>at most k(⌈n/k⌉ − 1) &lt; k · n/k = n,</Formula>
          <p>which contradicts there being n objects. So some box holds at least ⌈n/k⌉. With n = k + 1 this gives the basic principle: some box holds at least 2.</p>
        </TheoremProof>
        <DeepDive title="How to set up a pigeonhole proof, and where the principle comes from" accentColor="teal">
          <p>
            A pigeonhole proof has a fixed shape. The first lines name the pigeons and the boxes and the rule that puts each pigeon in a box: “to each term assign its label”,
            “to each subset assign its total”. The middle counts: more pigeons than boxes. The last line reads off what two pigeons in one box means for the problem. The
            counting is rarely the hard part; choosing boxes so that sharing one is useful is. In the demos below the boxes are labels, totals and intervals, and in each case
            sharing a box hands over the object the theorem asks for.
          </p>
          <p>
            The idea is old. The earliest known written use is in Jean Leurechon’s Selectæ Propositiones (1622), in one sentence: two men must have the same number of hairs,
            écus or other things. A fuller statement appeared in 1624 in Récréations mathématiques, a book usually attributed to Leurechon though its authorship is disputed
            (Rittaud and Heeffer, The Mathematical Intelligencer, 2014). The principle is named after Peter Gustav Lejeune Dirichlet, who used it in papers of 1842, including
            his work on approximating real numbers by fractions, the subject of the Dirichlet demo on this page. He gave it no name there and did not present it as new; the
            German name Schubfachprinzip (drawer principle) became attached to him later, hence “Dirichlet’s box principle”. The year 1834, often given for Dirichlet, has no
            known source, according to Rittaud and Heeffer. The English word “pigeonhole” came much later.
          </p>
          <p>
            The proof above is itself a proof by contradiction: see{' '}
            <Link href="/proof-techniques/proof-by-contradiction" className={LINK}>
              Proof by Contradiction
            </Link>
            . The principle is also a statement about functions: a function from a set of n elements to a set of k &lt; n elements cannot be injective. See{' '}
            <ModuleLink href="/set-theory/injections-surjections-bijections">Set Theory: Injective, Surjective, Bijective</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Monotone Subsequences"
          theme="teal"
          description={
            <p>
              Type a sequence of distinct numbers, or shuffle one. Each term gets a label (i, d): the length of the longest increasing subsequence ending there and of the longest
              decreasing one. Click a term to see both. The grid shows every label in use; no two terms share a cell.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <ErdosSzekeres />
        </ClientOnly>
        <div className="space-y-3">
          <Theorem name="Erdős and Szekeres, 1935">Every sequence of n² + 1 distinct real numbers has an increasing subsequence of length n + 1 or a decreasing one of length n + 1.</Theorem>
          <Proof>
            <p>
              Let the sequence be a₁, a₂, …, a<sub>m</sub> with m = n² + 1. To each term a<sub>k</sub> assign the pair (i<sub>k</sub>, d<sub>k</sub>), where i<sub>k</sub>{' '}
              is the length of the longest increasing subsequence ending at a<sub>k</sub> and d<sub>k</sub> the length of the longest decreasing one.
            </p>
            <p>
              No two terms get the same pair. Take j &lt; k. If a<sub>j</sub> &lt; a<sub>k</sub>, then a<sub>k</sub> can be appended to a longest increasing subsequence ending at
              a<sub>j</sub>, so i<sub>k</sub> ≥ i<sub>j</sub> + 1. If a<sub>j</sub> &gt; a<sub>k</sub>, the same holds for decreasing subsequences, so d<sub>k</sub> ≥ d
              <sub>j</sub> + 1. The terms are distinct, so one of the two happens, and the pairs differ.
            </p>
            <p>
              Suppose, for contradiction, that every i<sub>k</sub> and d<sub>k</sub> is at most n. Then there are at most n · n = n² possible pairs for n² + 1 terms, and by the
              pigeonhole principle two terms share a pair, which we have just ruled out. So some i<sub>k</sub> or d<sub>k</sub> is at least n + 1.
            </p>
          </Proof>
        </div>
        <DeepDive title="The happy ending, and why n² + 1 is sharp" accentColor="teal">
          <p>
            Paul Erdős and George Szekeres proved this in “A combinatorial problem in geometry” (Compositio Mathematica 2, 1935, pages 463–470), as a step towards a question
            Esther Klein had asked: must enough points in the plane, no three on a line, always contain the corners of a convex polygon with a given number of sides? Klein
            married Szekeres, which is why the question is called the happy ending problem; see{' '}
            <ModuleLink href="/ramsey-theory/happy-ending">Ramsey Theory: The Happy Ending Problem</ModuleLink>. Their own proof was different; the labelling proof above is A.
            Seidenberg’s one-page argument (Journal of the London Mathematical Society, 1959).
          </p>
          <p>
            The bound n² + 1 cannot be lowered. The block sequence in the demo, for n = 3 the nine terms 3, 2, 1, 6, 5, 4, 9, 8, 7, has n decreasing blocks of n, each above the
            last. An increasing subsequence takes at most one term from each block and a decreasing one stays inside a block, so neither is longer than n. Its labels fill the n ×
            n grid exactly, one term per cell, which is the pigeonhole argument seen from the other side: n² pigeons can avoid sharing n² boxes, n² + 1 cannot.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Two Subsets, One Total"
          theme="teal"
          description={
            <p>
              Type up to fourteen distinct numbers from 1 to 99. The page goes through every subset and its total, stops at the first two subsets with the same total, and
              crosses out what they share. Ten two-digit numbers always produce a match; powers of two never do.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <EqualSubsets />
        </ClientOnly>
        <TheoremProof name="International Mathematical Olympiad 1972, Problem 1" statement={<>Any ten distinct two-digit numbers contain two disjoint non-empty subsets with the same sum.</>}>
          <p>
            The ten numbers have 2¹⁰ − 1 = 1023 non-empty subsets. Each subset’s sum is a whole number from 10 to at most 90 + 91 + ⋯ + 99 = 945. There are more subsets than
            possible sums, so two different subsets A and B have the same sum.
          </p>
          <p>
            Remove the numbers they have in common: A′ = A ∖ B and B′ = B ∖ A are disjoint, and their sums are still equal, since the same amount was subtracted from each.
            Neither is empty: if A′ were empty then A would be a subset of B, different from B, and the sum of B would exceed the sum of A because all the numbers are positive.
            Likewise for B′.
          </p>
        </TheoremProof>
        <DeepDive title="Points in a square, and choosing the boxes" accentColor="teal">
          <p>
            The same move proves a geometric fact. Place five points in a square of side 1. Cut the square into four squares of side ½. Two of the five points lie in one small
            square (on its boundary counts), and two points in a square of side ½ are at most its diagonal apart, √2/2 ≈ 0.707. The bound cannot be improved: the four corners and
            the centre are five points whose closest pair is exactly √2/2 apart. With only four points the argument fails, and indeed the four corners are a full distance 1
            apart.
          </p>
          <p>
            The art is in the boxes. For equal sums, the boxes are the possible totals, and the count works only because subsets grow like 2ⁿ while totals grow like 100n. The
            powers of two show the hypothesis earning its place: their 2ⁿ − 1 subsets have exactly 2ⁿ − 1 different totals, one per box, so nothing is forced and no two sums
            agree.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Dirichlet’s Approximation Theorem"
          theme="teal"
          description={
            <p>
              Choose a number α and a number of boxes N. Each dot is the fractional part of qα for q = 0 to N, plotted across [0, 1) at height q. N + 1 dots, N boxes: two share a
              box (yellow), and their difference gives a fraction p/q close to α.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <DirichletBoxes />
        </ClientOnly>
        <TheoremProof name="Dirichlet, 1842" statement={<>For every real number α and every whole number N ≥ 1 there are integers p and q with 1 ≤ q ≤ N and |qα − p| &lt; 1/N.</>}>
          <p>
            For q = 0, 1, …, N let f<sub>q</sub> = qα − ⌊qα⌋ be the fractional part of qα, a number in [0, 1). Divide [0, 1) into the N boxes [j/N, (j + 1)/N) for j = 0, …, N
            − 1. There are N + 1 numbers f<sub>q</sub> and N boxes, so two of them, f<sub>r</sub> and f<sub>s</sub> with r &lt; s, lie in the same box, and |f<sub>s</sub> − f
            <sub>r</sub>| &lt; 1/N.
          </p>
          <p>
            Let q = s − r and p = ⌊sα⌋ − ⌊rα⌋. Then 1 ≤ q ≤ N, p is an integer, and
          </p>
          <Formula>qα − p = (sα − ⌊sα⌋) − (rα − ⌊rα⌋) = f<sub>s</sub> − f<sub>r</sub>,</Formula>
          <p>so |qα − p| &lt; 1/N.</p>
        </TheoremProof>
        <DeepDive title="What the theorem gives, and what it leaves open" accentColor="teal">
          <p>
            Dividing by q, |α − p/q| &lt; 1/(qN) ≤ 1/q². For irrational α, letting N grow produces infinitely many fractions with |α − p/q| &lt; 1/q², a statement about how
            well every irrational can be approximated, proved without computing a single fraction. Continued fractions produce such fractions explicitly, and Hurwitz showed in
            1891 that the constant can be improved from 1 to 1/√5 and no further, the golden ratio being the worst case. See{' '}
            <ModuleLink href="/diophantine-approximation/how-close-can-a-fraction-get">Diophantine Approximation: How Close Can a Fraction Get?</ModuleLink> and{' '}
            <ModuleLink href="/diophantine-approximation/the-golden-ratio-is-hardest">The Golden Ratio Is Hardest</ModuleLink>.
          </p>
          <p>
            The proof is non-constructive in the mild sense that it does not say which pair of boxes collides; the demo finds out by looking. The search column shows the best q
            ≤ N found by trying them all, which is often better than the pigeonhole pair: for π and N = 113 it finds 355/113, within 3 × 10⁻⁷ of π. For existence proofs
            that give no way of finding the object at all, see{' '}
            <Link href="/proof-techniques/existence-proofs" className={LINK}>
              Existence Proofs
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>If n objects go into k boxes, some box holds at least ⌈n/k⌉; the proof is a two-line contradiction, and the even spread shows the bound is exact.</li>
          <li>A pigeonhole proof names pigeons, boxes and the rule assigning them; the work is choosing boxes so that a shared box gives what the theorem needs.</li>
          <li>Erdős–Szekeres: n² + 1 distinct numbers have a monotone run of n + 1, because the labels (i, d) are distinct and only n² of them are at most n.</li>
          <li>Ten two-digit numbers have 1,023 subsets but at most 945 totals, so two disjoint subsets share a total.</li>
          <li>Dirichlet: N + 1 fractional parts in N boxes give q ≤ N with |qα − p| &lt; 1/N, for every real α.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/counting-two-ways" className={LINK}>
            Counting Two Ways
          </Link>{' '}
          for other proofs that rest on counting, <ModuleLink href="/combinatorics">Combinatorics</ModuleLink>, <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink> for
          pigeonhole arguments pushed much further, and <ModuleLink href="/diophantine-approximation">Diophantine Approximation</ModuleLink>.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
