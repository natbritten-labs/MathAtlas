import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { CongruenceGrid } from '@/components/Fermat/Clocks/CongruenceGrid';
import { SchurColouring } from '@/components/Fermat/Clocks/SchurColouring';
import { CountsAgainstWeil } from '@/components/Fermat/Clocks/CountsAgainstWeil';

export const metadata: Metadata = {
  title: 'Clocks Are Not Enough | Fermat’s Last Theorem | MathAtlas',
  description: 'Solutions of xⁿ + yⁿ ≡ zⁿ mod p, Schur’s 1916 theorem and its colouring proof, and why remainders alone can never prove Fermat’s Last Theorem.',
};

export default function ClocksPage() {
  return (
    <FermatPageLayout slug="clocks-are-not-enough">
      <PageHeader title="Clocks Are Not Enough" theme="emerald">
        <p>
          Many equations can be shown to have no solutions by looking at remainders. No square leaves 2 when divided by 3, so x² = 3y + 2 is hopeless. Could some clever clock dispose of xⁿ + yⁿ = zⁿ in the same way?
          In 1916 Issai Schur answered that question, and the answer is no.
        </p>
      </PageHeader>

      <Part
        title="Fermat on a Clock"
        intro="Work with remainders modulo a prime p. A cell is green when xⁿ + yⁿ is a power zⁿ and none of the three is 0. Cubes on a 13-hour clock have no green cells. Try others."
        demo={<CongruenceGrid />}
        minHeight={980}
      >
        <Prose>
          A clock with no green cells is useful. It says that p must divide one of x, y and z, which is the first condition in{' '}
          <Link href="/fermats-last-theorem/sophie-germain" className={LINK}>
            Sophie Germain’s theorem
          </Link>
          . If infinitely many clocks were like that, Fermat’s Last Theorem would follow at once.
        </Prose>
      </Part>

      <Part
        title="A Colouring Game"
        intro="Colour the numbers 1 to 5 with two colours so that no sum a + b = c has all three in one colour. When you have had enough, let the n-th powers do the colouring."
        demo={<SchurColouring />}
        minHeight={620}
      >
        <TheoremProof
          accent="emerald"
          name="Schur, 1916"
          statement={<>For every n there is a bound beyond which every prime p has x, y, z, none divisible by p, with xⁿ + yⁿ ≡ zⁿ (mod p).</>}
        >
          <p>
            First the game. For any number of colours k there is a length N at which every colouring of 1, 2, …, N contains a + b = c in one colour. Now let p be a prime larger than N for k = n colours. Give two of
            the numbers 1, …, p − 1 the same colour when their quotient modulo p is an n-th power. That uses at most n colours, so some a + b = c has one colour. Then b/a and c/a are n-th powers modulo p,
            say yⁿ and zⁿ, and dividing by a gives
          </p>
          <Formula>1ⁿ + yⁿ ≡ zⁿ (mod p).</Formula>
        </TheoremProof>
        <Prose>
          The colouring statement, now called Schur’s theorem, was a lemma for this purpose, and it became one of the first results of{' '}
          <ModuleLink href="/ramsey-theory">Ramsey theory</ModuleLink>.
        </Prose>
      </Part>

      <Part
        title="How Many Solutions to Expect"
        intro="Count the solutions for every prime up to a limit. They cluster around p + 1, inside a band whose width grows only like the square root of p. Red marks the primes with no solution without a 0."
        demo={<CountsAgainstWeil />}
        minHeight={720}
      >
        <DeepDive title="What a local obstruction would have to be" accentColor="emerald">
          <p>
            Schur’s theorem rules out using large primes. Small primes and their powers do not help either. For any prime p, take x = 1 and let y be a high power of p. Then 1 + yⁿ is so close to 1, in the sense of divisibility by
            p, that it is an exact n-th power among the <ModuleLink href="/p-adic-numbers">p-adic numbers</ModuleLink>. So for every p the equation has solutions in p-adic numbers, none of them zero.
            No choice of modulus can ever rule it out.
          </p>
          <p>
            An equation can thus have solutions in every local sense and none in whole numbers. For homogeneous equations of degree 2 and solutions other than all zeros this cannot happen, by a theorem of Hermann Minkowski and Helmut Hasse. From degree 3 on it can. A proof of Fermat’s
            Last Theorem therefore has to use something beyond remainders, and the counts in the last demo are a hint of what: the exact numbers of solutions modulo p, taken together for all p, carry
            much more information than whether each one is zero.
          </p>
        </DeepDive>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Some clocks force p to divide x, y or z. For cubes these are 7 and 13, besides the trivial clock with two hours.</li>
          <li>Schur proved that for each exponent only finitely many primes behave this way.</li>
          <li>The proof colours 1 to p − 1 by powers and finds a sum a + b = c in one colour.</li>
          <li>Weil’s bound shows more: the number of solutions is p + 1 up to a multiple of √p.</li>
          <li>So no argument from remainders alone can prove Fermat’s Last Theorem.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/langlands-program/modularity">The Langlands Program: Modularity</ModuleLink> for what the counts know, and{' '}
          <Link href="/fermats-last-theorem/two-worlds-that-match" className={LINK}>
            Two Worlds That Match
          </Link>
          .
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
