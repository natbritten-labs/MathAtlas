import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FalseDerivation } from '@/components/ProofTechniques/WhenProofsGoWrong/FalseDerivation';
import { OneWaySteps } from '@/components/ProofTechniques/WhenProofsGoWrong/OneWaySteps';
import { MissingSquare } from '@/components/ProofTechniques/WhenProofsGoWrong/MissingSquare';
import { KempeChains } from '@/components/ProofTechniques/WhenProofsGoWrong/KempeChains';

export const metadata: Metadata = {
  title: 'When Proofs Go Wrong | Proof Techniques | MathAtlas',
  description:
    'False proofs evaluated line by line on your numbers until the broken step shows: hidden division by zero, square roots that drop a sign, squaring that adds solutions, Curry’s missing square under a magnifier, and Kempe’s 1879 four-colour argument failing on Errera’s graph.',
};

const LINK = 'text-module hover:underline';

export default function WhenProofsGoWrongPage() {
  return (
    <ProofTechniquesPageLayout slug="when-proofs-go-wrong">
      <PageHeader title="When Proofs Go Wrong" theme="teal">
        <p>
          A proof is a chain, and one bad link is enough to break it. The broken link is rarely where the conclusion looks wrong: false proofs read smoothly, and their errors hide in
          steps that are usually fine. Here each false proof is run on numbers or pictures you control, so the broken step shows itself. The last one fooled mathematicians for
          eleven years.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Where Did the Equation Break?"
          theme="teal"
          description={
            <p>
              Four famous derivations of impossible equations. Pick one, choose the numbers, and press “Next line”. Every line is evaluated on your numbers: a tick means both sides are
              equal. Watch for the first cross, and for steps flagged in rose, which use a rule your numbers break.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <FalseDerivation />
        </ClientOnly>
        <DeepDive title="Division by zero, and square roots that drop a sign" accentColor="teal">
          <p>
            Every one of these derivations uses a rule with a side condition and forgets the condition. Dividing both sides of xy = xz by x gives y = z only when x ≠ 0. In the first
            derivation, x = a − b, which is 0 because a = b was the very first line. The equation (a + b)(a − b) = b(a − b) is true, as 0 = 0 always is; it simply says nothing about
            a + b and b.
          </p>
          <p>
            Taking square roots needs care too. From u² = w² it follows that u = w <em>or</em> u = −w; it does not follow that u = w. The rule √(x²) = x holds only for x ≥ 0, and in
            general √(x²) = |x|. In the second derivation, u = (a − b)/2 and w = (b − a)/2, which are negatives of each other, so the square-root step picks the wrong branch whenever a ≠ b.
            The fourth uses √x · √y = √(xy), which is true when x or y is at least 0 and false when both are negative: √−1 · √−1 = i · i = −1, while √((−1)(−1)) = 1.
          </p>
          <p>
            The setting of a = b = 0 in the first derivation is instructive. The illegal division then produces 0 = 0, a true line, and the falsehood only appears at the last step,
            which divides by b = 0. A step can be invalid even when what it produces happens to be true; a proof is broken at its first invalid step, not at its first false line.
            Collections of such fallacies have long been used in teaching, for example E. A. Maxwell’s <em>Fallacies in Mathematics</em> (Cambridge University Press, 1959).
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Steps That Only Go One Way"
          theme="teal"
          description={
            <p>
              Solving an equation is a chain of implications, and some links only point forwards. Squaring both sides of √(x + a) = x − b can create solutions; dividing x² = cx by x
              can lose one. Choose the numbers and see which candidates survive being checked in the original.
            </p>
          }
        />
        <ClientOnly minHeight={470}>
          <OneWaySteps />
        </ClientOnly>
        <DeepDive title="Proving the converse, and other classic errors" accentColor="teal">
          <p>
            A chain of ⇒ steps from an equation to “x = 2 or x = −1” proves that every solution is among these candidates. It does not prove that the candidates are solutions; that is the
            converse, and it needs its own argument, here a check by substitution. The same error appears outside algebra: a proof of “if Q then P” offered for “if P then Q”. See{' '}
            <Link href="/proof-techniques/statements-and-quantifiers" className={LINK}>
              Statements and Quantifiers
            </Link>{' '}
            for the converse and the contrapositive.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Circular reasoning.</strong> Using the conclusion, or something equivalent to it, as a step. It often hides in “clearly” or in a lemma whose proof quietly needs the
              theorem.
            </li>
            <li>
              <strong>Checking only examples.</strong> n² + n + 41 is prime for n = 0, 1, …, 39 and not for n = 40. Examples can refute a universal claim but never prove it; see{' '}
              <Link href="/proof-techniques/what-is-a-proof" className={LINK}>
                What Is a Proof?
              </Link>
              .
            </li>
            <li>
              <strong>Dividing by something that can be zero</strong>, or cancelling a factor, without splitting off the zero case. The fix is a{' '}
              <Link href="/proof-techniques/proof-by-cases" className={LINK}>
                proof by cases
              </Link>
              .
            </li>
            <li>
              <strong>√(x²) = x</strong>, and its relatives: (x<sup>a</sup>)<sup>b</sup> = x<sup>ab</sup> for negative x, and log(xy) = log x + log y without positivity.
            </li>
            <li>
              <strong>An induction step that fails at one size.</strong> The classic is “all horses are the same colour”, whose step from one horse to two has no overlap to argue
              through; it is run in{' '}
              <Link href="/proof-techniques/mathematical-induction" className={LINK}>
                Mathematical Induction
              </Link>
              .
            </li>
            <li>
              <strong>Swapping quantifiers.</strong> “For every x there is a y” is not “there is a y for every x”: every person has a mother, but no one is everyone’s mother.
            </li>
          </ul>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Missing Square"
          theme="teal"
          description={
            <p>
              Paul Curry’s puzzle from 1953: four pieces make a triangle 13 wide and 5 tall, and rearranged they make the same triangle with a square missing. Use the magnifier where the
              two coloured triangles meet, and shade the gap.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <MissingSquare />
        </ClientOnly>
        <DeepDive title="A picture is not a proof of what it seems to show" accentColor="teal">
          <p>
            The “proof” goes: the same pieces fill the same triangle twice, so the hole has area zero, yet it has area 1. The broken step is the assumption that each outline is a
            triangle. The amber triangle rises 3 in 8, a slope of 0.375; the violet one rises 2 in 5, a slope of 0.4. The straight diagonal of the 13 × 5 frame has slope 5/13 ≈ 0.385.
            In figure A the edge bends below the diagonal, enclosing 32 squares; in figure B it bends above, enclosing 33. The true triangle holds 32½. Each thin sliver has area ½, and
            the eye cannot see a gap that is at most 1/13 of a square wide.
          </p>
          <p>
            The sizes 2, 3, 5, 8 and 13 are consecutive Fibonacci numbers, and that is why the trick works so well. For triangles F<sub>k</sub> × F<sub>k−2</sub> and F<sub>k−1</sub> ×
            F<sub>k−3</sub>, the two filler blocks hold F<sub>k−1</sub>F<sub>k−2</sub> and F<sub>k</sub>F<sub>k−3</sub> squares, and these always differ by exactly 1, a relative of
            Cassini’s identity. As k grows the slopes F<sub>k−2</sub>/F<sub>k</sub> and F<sub>k−3</sub>/F<sub>k−1</sub> both approach 1/φ², where φ is the golden ratio, so the bend
            becomes even harder to see while the missing square stays the same size. The same trick turns an 8 × 8 square into a 5 × 13 rectangle: 64 = 65.
          </p>
          <p>
            Martin Gardner credited the puzzle to Paul Curry, an amateur magician in New York, and discussed it as “Curry’s paradox” in <em>Mathematics, Magic and Mystery</em> (1956).
            Pictures can be part of a proof, but only for facts that the picture’s construction guarantees. A line that looks straight is not a fact.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Kempe’s Four-Colour Argument"
          theme="teal"
          description={
            <p>
              In 1879 Alfred Kempe published a proof that four colours suffice for every map. Step through its key move on Errera’s graph: the centre vertex v needs a colour, and Kempe
              frees one by swapping colours along two chains. Then switch to swapping chains yourself.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <KempeChains />
        </ClientOnly>
        <TheoremProof name="Heawood, 1890" statement={<>Every planar graph can be properly coloured with five colours.</>}>
          <p>
            By induction on the number of vertices; a graph with at most five vertices is trivially five-coloured. Let G be planar with more vertices. By Euler’s formula, a planar graph
            with n ≥ 3 vertices has at most 3n − 6 edges, so its average degree is below 6 and some vertex v has degree at most 5. By the induction hypothesis, G − v has a proper colouring
            with colours 1 to 5.
          </p>
          <p>
            If v’s neighbours use at most four colours, give v a fifth. Otherwise v has five neighbours v₁, …, v₅, in order around v, coloured 1, …, 5. Consider the Kempe chain through v₁
            in colours 1 and 3: every vertex reachable from v₁ along vertices coloured 1 or 3.
          </p>
          <p>
            If it does not contain v₃, swap colours 1 and 3 on it. The colouring stays proper, since any vertex next to the chain has neither colour, and v₁ becomes 3 while v₃ is
            unchanged. Colour 1 is now free for v.
          </p>
          <p>
            If it does contain v₃, a path from v₁ to v₃ in colours 1 and 3, together with v, forms a closed curve in the plane with v₂ on one side and v₄ on the other. A chain in colours
            2 and 4 cannot cross it, so the 2–4 chain through v₂ does not contain v₄. Swap 2 and 4 on that chain: v₂ becomes 4 and colour 2 is free for v.
          </p>
          <Formula>In both cases v can be coloured, completing the induction.</Formula>
        </TheoremProof>
        <DeepDive title="Kempe, Heawood, and why one swap is safe and two are not" accentColor="teal">
          <p>
            Alfred Bray Kempe announced his proof in <em>Nature</em> in July 1879 and published it as “On the geographical problem of the four colours” in the <em>American Journal of
            Mathematics</em> 2 (1879) 193–200. It was accepted for eleven years. In 1890 Percy Heawood, in “Map-colour theorem” (<em>Quarterly Journal of Pure and Applied Mathematics</em>{' '}
            24, 332–338), gave a map of 25 regions on which Kempe’s method fails, and in the same paper rescued the argument to prove the five-colour theorem above. Peter Guthrie Tait
            published another proof in 1880, whose gap Julius Petersen pointed out in 1891.
          </p>
          <p>
            The five-colour proof needs only one swap. Kempe’s four-colour argument, for a vertex whose five neighbours use colours A, B, C, D, B, needs two: it shows that each swap alone
            is safe, then makes both. The two chains it swaps can lie next to each other, and in the demo a vertex recoloured by one swap ends up beside a vertex recoloured by the other,
            in the same colour. Made one after the other instead, the first swap can destroy the very chain that made the second safe. Errera’s 17-vertex graph is from Alfred Errera’s
            1921 thesis; smaller examples are the 9-vertex graphs of Rudolf and Gerda Fritsch (in their 1998 book <em>The Four-Color Theorem</em>) and of Alexander Soifer, which Ellen
            Gethner and William Springer showed in 2003 to be the smallest possible.
          </p>
          <p>
            Kempe’s idea survived the error. Kempe chains are the main tool in the reducibility arguments of Appel and Haken’s 1976 proof and of the 1997 proof by Robertson, Sanders,
            Seymour and Thomas; see <ModuleLink href="/four-color-theorem/kempe-chains">Four Color Theorem: Kempe Chains</ModuleLink> and{' '}
            <ModuleLink href="/four-color-theorem/computer-assisted-proof">Four Color Theorem: Computer-Assisted Proof</ModuleLink>, and{' '}
            <Link href="/proof-techniques/proofs-and-computers" className={LINK}>
              Proofs and Computers
            </Link>{' '}
            for how that proof was later checked by machine.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Checking Your Own Proofs"
          theme="teal"
          description={
            <p>
              Published errors are not only for beginners. In 1847 Gabriel Lamé announced a proof of Fermat’s Last Theorem that assumed unique factorisation in rings where it fails, as
              Ernst Kummer had already found. In 1993 Andrew Wiles announced his proof, a gap was found in review, and the repair, with Richard Taylor, took more than a year. What
              catches errors is a habit of checking.
            </p>
          }
        />
        <DeepDive title="A checklist for a finished proof" accentColor="teal">
          <ol className="list-decimal space-y-1 pl-5">
            <li>Write the statement exactly, with its quantifiers. Is the claim for every n, or for some n? From which n on?</li>
            <li>Check the first and last lines: the first uses only the hypotheses, and the last is the statement, not its converse or something weaker.</li>
            <li>Every division, cancellation and square root: can the quantity be zero, or negative? If so, split into cases.</li>
            <li>Every “similarly” and “without loss of generality”: is the other case really the same?</li>
            <li>Every use of the hypothesis: is each hypothesis used? If one is never used, either the theorem is stronger than stated or the proof is wrong.</li>
            <li>Test the argument on a small case, by hand, line by line, as the demos here do. Then test it on an example where the theorem should fail without its hypotheses.</li>
            <li>Read it the next day, as someone trying to break it.</li>
          </ol>
          <p className="mt-2">
            The last item is what a proof assistant does mechanically: it accepts no step it cannot check. See{' '}
            <Link href="/proof-techniques/proofs-and-computers" className={LINK}>
              Proofs and Computers
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A proof is broken at its first invalid step, even if the line that step produces happens to be true.</li>
          <li>Division, cancellation and square roots carry side conditions: x ≠ 0, x ≥ 0. Forgetting them proves 2 = 1.</li>
          <li>Squaring and other one-way steps prove only that solutions are among the candidates; each candidate still has to be checked.</li>
          <li>Curry’s missing square comes from two slopes, 3/8 and 2/5, that look equal; a picture proves only what its construction guarantees.</li>
          <li>Kempe’s 1879 argument made two safe swaps at once without checking that they could not interfere; Heawood’s 1890 counterexample broke it, and one swap still proves five colours.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/mathematical-induction" className={LINK}>
            Mathematical Induction
          </Link>{' '}
          for the horses that are all one colour,{' '}
          <Link href="/proof-techniques/proofs-and-computers" className={LINK}>
            Proofs and Computers
          </Link>{' '}
          for machines that check every step, and <ModuleLink href="/four-color-theorem">Four Color Theorem</ModuleLink> for how the theorem Kempe aimed at was finally proved.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
