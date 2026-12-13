import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { IrrationalPowers } from '@/components/ProofTechniques/ExistenceProofs/IrrationalPowers';
import { TriangleHunt } from '@/components/ProofTechniques/ExistenceProofs/TriangleHunt';
import { RandomColourings } from '@/components/ProofTechniques/ExistenceProofs/RandomColourings';

export const metadata: Metadata = {
  title: 'Existence Proofs | Proof Techniques | MathAtlas',
  description:
    'Constructive and non-constructive proofs: irrational a and b with aᵇ rational, R(3, 3) = 6 checked on colourings you make and on all 32,768 colourings of K₆, and Erdős’s random colourings with the expectation computed exactly.',
};

const LINK = 'text-module hover:underline';

export default function ExistenceProofsPage() {
  return (
    <ProofTechniquesPageLayout slug="existence-proofs">
      <PageHeader title="Existence Proofs" theme="teal">
        <p>
          A statement of the form “there exists an x with property P” can be proved in two ways. A constructive proof names an x and checks that it has P. A non-constructive proof
          shows that x must exist without saying which one it is: by splitting into cases that each give one, by showing that “no such x” leads to a contradiction, or by counting or
          averaging so that something has to land where it is wanted. Both are proofs. They answer different questions.
        </p>
      </PageHeader>

      <div className="space-y-3">
        <Theorem kind="Template">
          To prove “there is an x with P(x)”, either begin “Let x = …” and end “so x has property P”, or begin “Suppose no x has property P” and end with a contradiction.
        </Theorem>
      </div>

      <section className="space-y-4">
        <SectionHeader
          title="Which Case Happens?"
          theme="teal"
          description={
            <p>
              Are there irrational numbers a and b with aᵇ rational? A short proof says yes without deciding which of two pairs works. Follow both cases, then switch on the
              transcendence theorems and see which case is real. The second view is a family of numbers where every question can be settled once those theorems are allowed; the third is a constructive answer.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <IrrationalPowers />
        </ClientOnly>
        <TheoremProof name="Jarden, 1953" statement={<>There are irrational numbers a and b such that a<sup>b</sup> is rational.</>}>
          <p>
            Let x = √2<sup>√2</sup>. Either x is rational or it is not.
          </p>
          <p>
            If x is rational, take a = b = √2. Both are irrational and a<sup>b</sup> = x is rational.
          </p>
          <p>If x is irrational, take a = x and b = √2. Both are irrational, and</p>
          <Formula>
            a<sup>b</sup> = (√2<sup>√2</sup>)<sup>√2</sup> = √2<sup>√2·√2</sup> = √2<sup>2</sup> = 2,
          </Formula>
          <p>which is rational. In either case the required a and b exist.</p>
        </TheoremProof>
        <TheoremProof kind="Proposition" name="a constructive version" statement={<>√2 and log₂ 9 are irrational, and √2<sup>log₂ 9</sup> = 3.</>}>
          <p>
            First, √2<sup>log₂ 9</sup> = 2<sup>(log₂ 9)/2</sup> = 2<sup>log₂ 3</sup> = 3. The irrationality of √2 is proved in{' '}
            <Link href="/proof-techniques/proof-by-contradiction" className={LINK}>
              Proof by Contradiction
            </Link>
            . For log₂ 9, suppose log₂ 9 = u/v with u and v positive integers. Then 2<sup>u/v</sup> = 9, so 2<sup>u</sup> = 9<sup>v</sup>. The left side is even and the right side is
            odd, which is impossible. So log₂ 9 is irrational, and a = √2, b = log₂ 9 is an explicit pair.
          </p>
        </TheoremProof>
        <DeepDive title="Excluded middle, Hilbert’s seventh problem, and who settled it" accentColor="teal">
          <p>
            The two-case proof appeared as a curiosity by Dov Jarden in Scripta Mathematica in 1953 (vol. 19, p. 229). Its one non-constructive step is “either x is rational or it is
            not”, the law of excluded middle. Mathematicians in the constructive tradition, following L. E. J. Brouwer in the early twentieth century and Errett Bishop’s Foundations of
            Constructive Analysis (1967), accept an existence proof only when it supplies a way to produce the object. To them Jarden’s argument proves only that it is not the case that
            no such pair exists; the explicit pair √2, log₂ 9 proves the existence statement itself.
          </p>
          <p>
            Which case holds was a hard question. In his 1900 list of problems David Hilbert asked, as the seventh, whether a<sup>b</sup> is always transcendental when a is algebraic
            (not 0 or 1) and b is an irrational algebraic number, giving 2<sup>√2</sup> as an example. Rodion Kuzmin proved in 1930 that such powers are transcendental when b is a real
            quadratic irrational, which already covers √2<sup>√2</sup> = 2<sup>√2/2</sup>. Aleksandr Gelfond and Theodor Schneider independently proved the full statement in 1934, the
            Gelfond–Schneider theorem. So x is transcendental, hence irrational, and the second case is the real one.
          </p>
          <p>
            Another explicit pair is a = e, b = ln 2, with e<sup>ln 2</sup> = 2. That e is irrational is elementary; ln 2 is irrational because ln 2 = u/v would give e<sup>u</sup> = 2
            <sup>v</sup>, making e a root of x<sup>u</sup> − 2<sup>v</sup>, and Hermite proved in 1873 that e is transcendental. For the theory behind such results see{' '}
            <ModuleLink href="/diophantine-approximation/linear-forms-in-logarithms">Diophantine Approximation: Linear Forms in Logarithms</ModuleLink>; for the logic of excluded
            middle see <ModuleLink href="/logic/natural-deduction">Logic: Natural Deduction</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="R(3, 3) = 6"
          theme="teal"
          description={
            <p>
              Colour each edge of K₆, the complete graph on six vertices, red or blue by clicking it. Every one-colour triangle is found and outlined in yellow. You cannot get rid of all of
              them. On K₅ you can: the red pentagon with the blue pentagram has none. The search button checks every colouring there is.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <TriangleHunt />
        </ClientOnly>
        <TheoremProof name="the party problem" statement={<>Every colouring of the edges of K₆ in red and blue contains a triangle whose three edges have the same colour. K₅ has a colouring with no such triangle. So R(3, 3) = 6.</>}>
          <p>
            Take a colouring of K₆ and pick any vertex v. It has five edges, each red or blue, so by the pigeonhole principle at least three have the same colour; say v is joined in red
            to x, y and z (the blue case is the same with the colours swapped).
          </p>
          <p>
            If any of the edges xy, xz, yz is red, it forms a red triangle with v. If none is red, then all three are blue, and x, y, z form a blue triangle. Either way there is a
            one-colour triangle.
          </p>
          <p>
            For K₅, label the vertices 1 to 5 around a pentagon, colour the five sides red and the five diagonals blue. A triangle uses three vertices; among any three vertices of a
            pentagon, at least one pair is adjacent and at least one pair is not, so every triangle has edges of both colours. Hence six is the least number that forces a one-colour
            triangle.
          </p>
        </TheoremProof>
        <DeepDive title="Ramsey, the party problem, and counting the exceptions" accentColor="teal">
          <p>
            This proof is constructive in a useful sense: it is an algorithm. Trace it on your colouring and it hands you a specific triangle after looking at at most eight edges. The
            exhaustive search is a second, independent proof of the same finite statement, and it shows more: all 32,768 colourings of K₆ have at least two one-colour triangles, which
            A. W. Goodman proved in general form in 1959 (“On sets of acquaintances and strangers at any party”, American Mathematical Monthly). On K₅, exactly 12 of the 1,024
            colourings avoid them, one for each way of choosing which 5-cycle is red.
          </p>
          <p>
            Frank Ramsey proved the general theorem in “On a problem of formal logic” (Proceedings of the London Mathematical Society, 1930): for any k, a large enough complete graph
            coloured in two colours contains a one-colour K<sub>k</sub>. He needed it for a question in logic and died in January 1930, aged 26. The six-person case appeared as a problem
            in the 1953 Putnam competition. Robert Greenwood and Andrew Gleason found the next values in 1955, among them R(4, 4) = 18; R(5, 5) is still unknown. For all of this see{' '}
            <ModuleLink href="/ramsey-theory/party-problem">Ramsey Theory: The Party Problem</ModuleLink> and{' '}
            <ModuleLink href="/ramsey-theory/small-numbers">Ramsey Theory: Small Ramsey Numbers</ModuleLink>. The pigeonhole step is the subject of{' '}
            <Link href="/proof-techniques/pigeonhole-principle" className={LINK}>
              The Pigeonhole Principle
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Erdős’s Random Colourings"
          theme="teal"
          description={
            <p>
              Colour every edge of Kₙ by tossing a coin. Choose the clique size k and the number of vertices n: the expected number of one-colour k-cliques is computed exactly. When it is
              below 1, some colouring has none, and nobody has to find it. Draw random colourings to watch the average settle on the exact value.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <RandomColourings />
        </ClientOnly>
        <TheoremProof name="Erdős, 1947" statement={<>If C(n, k) · 2<sup>1 − C(k, 2)</sup> &lt; 1, then some red/blue colouring of K<sub>n</sub> has no one-colour K<sub>k</sub>, so R(k, k) &gt; n. In particular R(k, k) &gt; 2<sup>k/2</sup> for every k ≥ 3.</>}>
          <p>
            Colour each edge of K<sub>n</sub> red or blue independently, each with probability 1/2. A fixed set S of k vertices spans C(k, 2) edges, so S is all red with probability 2
            <sup>−C(k, 2)</sup> and all blue with the same probability. Let X be the number of one-colour k-sets. Adding over the C(n, k) choices of S,
          </p>
          <Formula>
            E[X] = C(n, k) · 2<sup>1 − C(k, 2)</sup>.
          </Formula>
          <p>
            If this is less than 1, then X cannot be at least 1 for every colouring, since then its average would be at least 1. So some colouring has X = 0.
          </p>
          <p>
            For n = ⌊2<sup>k/2</sup>⌋ and k ≥ 3, C(n, k) ≤ n<sup>k</sup>/k! ≤ 2<sup>k²/2</sup>/k!, so E[X] ≤ 2<sup>1 + k/2</sup>/k!, which is less than 1 for k ≥ 3.
          </p>
        </TheoremProof>
        <DeepDive title="The probabilistic method, and the gap it leaves" accentColor="teal">
          <p>
            Paul Erdős published the argument in “Some remarks on the theory of graphs” (Bulletin of the American Mathematical Society 53, 1947). He phrased it as counting: of the 2
            <sup>C(n, 2)</sup> colourings, fewer than all contain a one-colour K<sub>k</sub>. The language of probability came later, and the idea grew into the probabilistic method, the
            subject of Alon and Spencer’s book of that name. The principle used is the simplest one: a quantity cannot be above its average everywhere.
          </p>
          <p>
            The proof is non-constructive in a strong sense. It shows that most colourings of K<sub>n</sub> for n near 2<sup>k/2</sup> work, but no one knows how to write one down
            explicitly at that size: explicit constructions with comparably large n remain an open problem. The demo can find colourings with none for small n by sampling, which is a
            construction; for large n, sampling cannot certify anything without counting cliques in a huge graph. The upper bound R(k, k) ≤ C(2k − 2, k − 1) &lt; 4<sup>k</sup> goes back
            to Erdős and Szekeres in 1935; in March 2023 Campos, Griffiths, Morris and Sahasrabudhe lowered the base below 4 for the first time. See{' '}
            <ModuleLink href="/ramsey-theory/probabilistic-method">Ramsey Theory: The Probabilistic Method</ModuleLink> and{' '}
            <ModuleLink href="/ramsey-theory/breaking-four-to-the-k">Ramsey Theory: Breaking 4<sup>k</sup></ModuleLink>, and{' '}
            <ModuleLink href="/probability">Probability</ModuleLink> for expectation.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A constructive existence proof names the object and checks it; a non-constructive one shows that it must exist without naming it.</li>
          <li>Jarden’s proof splits into two cases and never learns which holds; Kuzmin and Gelfond–Schneider settle it, and √2<sup>log₂ 9</sup> = 3 avoids the question.</li>
          <li>R(3, 3) = 6: pigeonhole at one vertex forces a one-colour triangle in K₆, and the pentagon colouring of K₅ has none. A search of all 32,768 colourings agrees.</li>
          <li>Erdős’s averaging argument: if the expected number of one-colour k-cliques is below 1, a colouring with none exists, so R(k, k) &gt; 2<sup>k/2</sup>.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/pigeonhole-principle" className={LINK}>
            The Pigeonhole Principle
          </Link>{' '}
          and{' '}
          <Link href="/proof-techniques/diagonal-arguments" className={LINK}>
            Diagonal Arguments
          </Link>{' '}
          for other ways to prove that something exists, <ModuleLink href="/ramsey-theory">Ramsey Theory</ModuleLink> for the theorem behind the triangles, and{' '}
          <ModuleLink href="/probability">Probability</ModuleLink> for the tools of the probabilistic method.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
