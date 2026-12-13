import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ParityAlgebra } from '@/components/ProofTechniques/DirectProof/ParityAlgebra';
import { ProofBuilder } from '@/components/ProofTechniques/DirectProof/ProofBuilder';
import { IdentityChecker } from '@/components/ProofTechniques/DirectProof/IdentityChecker';

export const metadata: Metadata = {
  title: 'Direct Proof | Proof Techniques | MathAtlas',
  description:
    'Assume, unfold the definitions, compute: parity and divisibility as algebra you can check, a proof builder whose every step is checked, and how to write the result up.',
};

const LINK = 'text-module hover:underline';

export default function DirectProofPage() {
  return (
    <ProofTechniquesPageLayout slug="direct-proof">
      <PageHeader title="Direct Proof" theme="teal">
        <p>
          To prove “if P then Q” directly, assume P and reason forward until you reach Q. In practice the reasoning has three moves. <strong>Assume</strong> the
          hypotheses. <strong>Unfold</strong> each defined word into what it means: “n is odd” becomes “n = 2k + 1 for some integer k”. <strong>Compute</strong> until the
          definition of the conclusion appears. Most first proofs in number theory, algebra and analysis have this shape, and on this page the computer checks every
          step you take.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">The template, and one proof in full</h2>
        <p className="text-sm text-foreground/80">
          The first line of a direct proof assumes the hypothesis; the last line states the conclusion. Everything between is the work:
        </p>
        <Formula>
          Assume P. &nbsp;[unfold the definitions in P] &nbsp;… &nbsp;[compute] &nbsp;… &nbsp;[recognise the definition of Q] &nbsp;Therefore Q.
        </Formula>
        <TheoremProof statement={<>If m and n are odd integers, then mn is odd.</>}>
          <p>
            Assume m and n are odd. By the definition of odd, there are integers a and b with m = 2a + 1 and n = 2b + 1. Then
          </p>
          <Formula>mn = (2a + 1)(2b + 1) = 4ab + 2a + 2b + 1 = 2(2ab + a + b) + 1.</Formula>
          <p>
            Since a and b are integers, so is k = 2ab + a + b, and mn = 2k + 1. By the definition of odd, mn is odd.
          </p>
        </TheoremProof>
        <p className="text-sm text-foreground/80">
          Two details carry the proof. The letters a and b are different, because m and n need not be equal; writing both as 2a + 1 would prove the statement only for m
          = n. And the last step names the integer k that the definition of odd asks for. The demos below let you take these steps yourself.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Parity as Algebra"
          theme="teal"
          description={
            <p>
              Type an expression in m and n. The page writes each letter as 2a or 2a + 1 (or with remainders mod 3 or 4), expands, and pulls out the factor, so you can
              read the remainder of the whole expression in every case. The small print under each case checks it on actual numbers.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <ParityAlgebra />
        </ClientOnly>
        <DeepDive title="Definitions are what make algebra possible" accentColor="teal">
          <p>
            An integer n is <strong>even</strong> if n = 2k for some integer k, and <strong>odd</strong> if n = 2k + 1 for some integer k. More generally d{' '}
            <strong>divides</strong> n, written d | n, if n = dk for some integer k. Each definition says “there exists an integer k”, so using a hypothesis means naming its
            k, and proving a conclusion means producing one. That is all the bracket in 2(2ab + a + b) + 1 is: the k the definition of odd asks for.
          </p>
          <p>
            Every integer is even or odd and not both, by division with remainder: n = 2q + r with r equal to 0 or 1. With d in place of 2 there are d cases, which is why
            the table has d rows per letter. Splitting into those cases and checking each is a proof by cases, and because every integer falls in exactly one, the table
            is a complete proof; see{' '}
            <Link href="/proof-techniques/proof-by-cases" className={LINK}>
              Proof by Cases
            </Link>
            . Reasoning with remainders in this way is modular arithmetic, set out by Carl Friedrich Gauss in <em>Disquisitiones Arithmeticae</em> (1801); see{' '}
            <ModuleLink href="/number-theory/modular-arithmetic">Number Theory: Modular Arithmetic</ModuleLink>.
          </p>
          <p>
            Some expressions need no cases. n² + n = n(n + 1) is a product of two consecutive integers, one of which is even; and n³ − n = (n − 1)n(n + 1) is a product of
            three consecutive integers, so it is divisible by 2 and by 3, hence by 6. These are direct proofs that use a lemma (“among k consecutive integers one is a
            multiple of k”) instead of a computation.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Build a Proof, Line by Line"
          theme="teal"
          description={
            <p>
              Choose a theorem and assemble its proof from the offered lines, in order. Some lines are wrong in ways people often are. Each line is checked as soon as it
              is placed: emerald when it follows, amber when it is true but no help, rose with the reason when it fails. You can write your own algebra lines too.
            </p>
          }
        />
        <ClientOnly minHeight={820}>
          <ProofBuilder />
        </ClientOnly>
        <DeepDive title="What the checker checks, and what it cannot" accentColor="teal">
          <p>
            Each algebra line must equal the line before. The checker substitutes every definition made so far (m = 2a + 1, b = ak and so on), expands both lines into
            polynomials with integer coefficients, and compares them term by term. Two polynomials that agree term by term are equal for every value of their letters,
            so this check is a proof of the step, not a test of examples.
          </p>
          <p>
            The other rules are about the shape of a direct proof. Assuming the conclusion is circular. An example can illustrate a proof but cannot replace a step,
            because the claim is about every integer. A definition must introduce a new letter for each number it describes: “b = ak and c = bk” quietly assumes the two
            multipliers are equal. And the conclusion must be read off a line that visibly has the right form, because a reader should not have to redo the algebra.
          </p>
          <p>
            Divisibility is transitive: if a | b and b | c then a | c, with the proof b = ak, c = bl = (ak)l = a(kl). Euclid used the idea throughout Books VII to IX of
            the <em>Elements</em>. A checker like this one is a very small proof assistant; full ones check every step of mathematics this way. See{' '}
            <Link href="/proof-techniques/proofs-and-computers" className={LINK}>
              Proofs and Computers
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Is It an Identity?"
          theme="teal"
          description={
            <p>
              A direct proof is often a chain of identities, so it pays to know whether a claimed identity is true. Type two sides, or pick a claim. The page tries 1,000
              random integers and also expands both sides; only the second is a proof. Then compare modulo 2 or 3.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <IdentityChecker />
        </ClientOnly>
        <DeepDive title="Random checks, exact checks, and identities modulo d" accentColor="teal">
          <p>
            (a + b)² = a² + b² fails at almost every choice, so random substitution exposes it at once. But random agreement cannot prove an identity in general: a
            polynomial that is not zero can still vanish at many points. For polynomials there is a precise statement, the Schwartz–Zippel lemma (Richard Zippel 1979,
            Jacob Schwartz 1980, with a version by Richard DeMillo and Richard Lipton in 1978): a nonzero polynomial of total degree d vanishes at a random point of S × …
            × S with probability at most d/|S|. So 1,000 agreements make an error astronomically unlikely, and computer algebra systems use this to test identities fast.
            Unlikely is still not impossible; expanding both sides is certain.
          </p>
          <p>
            Modulo d, “identity” has two meanings. (a + b)² − (a² + b²) = 2ab has every coefficient even, so the identity holds modulo 2 as polynomials: this is the
            “freshman’s dream”, and (a + b)ᵖ ≡ aᵖ + bᵖ modulo any prime p. But n² − n is even for every integer n although its coefficients are not: as functions on the
            integers, n² and n agree modulo 2. The demo answers this second question, agreement as functions, exactly: it checks every remainder of every letter, or, when
            there are too many letters to list, reduces the difference using xᵖ ≡ x (mod p), Fermat’s little theorem.
          </p>
          <p>
            The last preset, (a² + b²)(c² + d²) = (ac − bd)² + (ad + bc)², says a product of two sums of two squares is again a sum of two squares. It appears in
            Diophantus, was stated by Brahmagupta in 628 and by Fibonacci in his <em>Liber quadratorum</em> (1225), and its proof is a direct computation.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-foreground">Writing it up</h2>
        <p className="text-sm text-foreground/80">
          Scratch work and a finished proof look different. Scratch work for the theorem above might be one line: “(2a+1)(2b+1) = 4ab+2a+2b+1, odd ✓”. The proof in full
          says the same thing so that someone else can check it without you. Paul Halmos’s essay “How to write mathematics” (1970) is still the standard advice; in
          short:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-foreground/80">
          <li>Begin by saying what you assume, in words: “Assume m and n are odd.”</li>
          <li>Introduce every letter before using it, and say what kind of thing it is: “for some integers a and b”.</li>
          <li>Write sentences. Symbols such as = belong inside them, and “so”, “since” and “therefore” show which way the reasoning goes.</li>
          <li>Give the reason for each step that is not routine algebra, especially every use of a definition or an earlier result.</li>
          <li>End by stating the conclusion, so the reader knows the proof is over.</li>
        </ul>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A direct proof of “if P then Q” assumes P, unfolds the definitions, computes, and recognises Q.</li>
          <li>Definitions such as “odd” and “divides” say “there is an integer k”: use a hypothesis by naming its k, prove a conclusion by producing one.</li>
          <li>An algebra step is proved by expanding both sides; agreeing on many random values is evidence, and one disagreement is a disproof.</li>
          <li>Different numbers need different letters, examples are not steps, and the conclusion must be visible in the last line.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/statements-and-quantifiers" className={LINK}>
            Statements and Quantifiers
          </Link>{' '}
          for what “if P then Q” promises,{' '}
          <Link href="/proof-techniques/proof-by-contrapositive" className={LINK}>
            Proof by Contrapositive
          </Link>{' '}
          for when the direct route is blocked, and <ModuleLink href="/number-theory/divisibility">Number Theory: Divisibility</ModuleLink> for more proofs of this kind.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
