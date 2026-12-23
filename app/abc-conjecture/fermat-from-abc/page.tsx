import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { AbcConjecturePageLayout } from '@/components/AbcConjecture/AbcConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FermatQuality } from '@/components/AbcConjecture/Fermat/FermatQuality';
import { FermatCatalanTable } from '@/components/AbcConjecture/Fermat/FermatCatalanTable';
import { CatalanSearch } from '@/components/AbcConjecture/Fermat/CatalanSearch';

export const metadata: Metadata = {
  title: 'Fermat from abc | abc Conjecture | MathAtlas',
  description:
    'Why a solution of xⁿ + yⁿ = zⁿ would be an abc triple of quality above n/3, how that rules out large exponents, the ten known solutions of the Fermat–Catalan equation checked exactly, and a live search for more.',
};

export default function FermatFromAbcPage() {
  return (
    <AbcConjecturePageLayout slug="fermat-from-abc">
      <PageHeader title="Fermat from abc" theme="violet">
        <p>
          Andrew Wiles’s proof of Fermat’s Last Theorem (1995, completed with Richard Taylor) runs through elliptic curves, modular forms
          and Galois representations. Given the abc conjecture in an explicit form, the theorem for all large exponents takes
          three lines. The same three lines say that x<sup>p</sup> + y<sup>q</sup> = z<sup>r</sup> has only finitely many coprime
          solutions whenever 1/p + 1/q + 1/r &lt; 1, a statement with no other proof, and for which exactly ten solutions are known.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Quality a Solution Would Need"
          theme="violet"
          description={
            <p>
              A solution of xⁿ + yⁿ = zⁿ would be an abc triple of quality more than n/3. Slide n and compare with the best quality ever
              found, then add two powers of your own and factor the sum.
            </p>
          }
        />
        <FermatQuality />
        <DeepDive title="The three lines, and what ‘explicit’ means" accentColor="violet">
          <p>
            Let xⁿ + yⁿ = zⁿ with x, y, z positive and coprime. Then (xⁿ, yⁿ, zⁿ) is an abc triple, and its radical is rad(xyz), at most
            xyz, which is less than z³ because x and y are both less than z. So c = zⁿ is more than rad(abc)<sup>n/3</sup>. The abc
            conjecture with ε = 1 says c &lt; K·rad(abc)² for some constant K, so z<sup>n</sup> &lt; K z<sup>6</sup>, which bounds z for
            every n ≥ 7 and leaves finitely many cases to check, if K is known. With K = 1, the statement that every triple has quality
            below 2, which every triple ever found satisfies, there is nothing to check: n ≥ 6 is ruled out outright, and n = 3, 4, 5 were done by Euler, Fermat,
            Dirichlet and Legendre long ago.
          </p>
          <p>
            The catch is the word explicit. The conjecture as stated asserts that some constant K(ε) exists without saying how large it is,
            and a proof that gives no bound on K gives no bound on z. Wiles’s theorem, by contrast, covers every exponent. For the real proof,
            through the Frey curve and the modularity theorem, see{' '}
            <ModuleLink href="/langlands-program/modularity">
              The Modularity Theorem
            </ModuleLink>{' '}
            in the Langlands Program module, and{' '}
            <ModuleLink href="/abc-conjecture/szpiro-and-the-frey-curve">
              Szpiro and the Frey Curve
            </ModuleLink>{' '}
            for the curve itself.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Ten Known Solutions"
          theme="violet"
          description={
            <p>
              The Fermat–Catalan equation x<sup>p</sup> + y<sup>q</sup> = z<sup>r</sup> with 1/p + 1/q + 1/r &lt; 1. Every known coprime
              solution, multiplied out in exact arithmetic. Pick one to see it in full and the abc triple it makes.
            </p>
          }
        />
        <FermatCatalanTable />
        <DeepDive title="Darmon–Granville, Beal and the prize" accentColor="violet">
          <p>
            Henri Darmon and Andrew Granville proved in 1995 that for each fixed p, q, r with 1/p + 1/q + 1/r &lt; 1 there are only finitely
            many coprime solutions, using Faltings’s theorem. Whether the total over all exponents is finite is the Fermat–Catalan
            conjecture. The abc conjecture implies it: a solution has quality at least 1/(1/p + 1/q + 1/r), and since 1/p + 1/q + 1/r &lt; 1
            forces it to be at most 41/42 (at p, q, r = 2, 3, 7), every solution has quality at least 42/41. abc allows only finitely many
            such triples.
          </p>
          <p>
            All ten known solutions use the exponent 2. Beal’s conjecture says there are none with p, q, r all at least 3 and coprime x, y, z;
            Andrew Beal’s prize for a proof or counterexample, held by the American Mathematical Society, stands at one million dollars.
            In December 2026 OpenAI released a Lean proof of Beal’s conjecture; it passed an independent check and is not yet refereed.
            Catalan’s equation x<sup>p</sup> − y<sup>q</sup> = 1 is the case with 1 on one side, and Mihăilescu’s theorem says its only solution
            is 3² − 2³ = 1; see{' '}
            <ModuleLink href="/abc-conjecture/powers-side-by-side">
              Powers Side by Side
            </ModuleLink>
            .
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Search for More"
          theme="violet"
          description={
            <p>
              List every perfect power up to N, add each coprime pair, and check whether the sum is a perfect power with 1/p + 1/q + 1/r &lt; 1.
              The search runs in slices so the page stays responsive.
            </p>
          }
        />
        <CatalanSearch />
        <DeepDive title="Why searching is hopeless and still informative" accentColor="violet">
          <p>
            Below N there are about √N squares, ∛N cubes and fewer higher powers, so the number of pairs to try grows like N. The browser
            reaches 10⁸ in a few seconds and finds five solutions. The next, 33⁸ + 1549034² = 15613³, is near 3.8 × 10¹², and the largest
            known has a 15-digit z<sup>r</sup>: they were found by searches far cleverer than adding powers in pairs.
          </p>
          <p>
            A search can never prove finiteness. What it shows is how rare these coincidences are: every solution is an abc triple of
            quality above 1, and the hit counts in{' '}
            <ModuleLink href="/abc-conjecture/hunting-for-triples">
              Hunting for Triples
            </ModuleLink>{' '}
            show how thin even quality 1.05 becomes.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>A solution of xⁿ + yⁿ = zⁿ is an abc triple with c &gt; rad(abc)<sup>n/3</sup>, so quality above n/3.</li>
          <li>An explicit abc inequality would settle Fermat for large n at once; c &lt; rad(abc)² would settle every n ≥ 6.</li>
          <li>Ten coprime solutions of x<sup>p</sup> + y<sup>q</sup> = z<sup>r</sup> with 1/p + 1/q + 1/r &lt; 1 are known; abc implies finitely many.</li>
          <li>Every such solution has quality at least 42/41, which is why abc controls them.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/abc-conjecture/polynomials-mason-stothers">
            The Theorem for Polynomials
          </ModuleLink>{' '}
          for the same argument with polynomials, where it is a theorem, and the{' '}
          <ModuleLink href="/langlands-program/modularity">
            Langlands Program
          </ModuleLink>{' '}
          and <ModuleLink href="/fermats-last-theorem">Fermat’s Last Theorem</ModuleLink> modules for how the theorem was actually proved.
        </p>
      </SummaryCard>
    </AbcConjecturePageLayout>
  );
}
