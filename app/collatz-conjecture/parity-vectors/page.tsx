import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ParityExplorer } from '@/components/CollatzConjecture/ParityVectors/ParityExplorer';
import { BijectionTable } from '@/components/CollatzConjecture/ParityVectors/BijectionTable';
import { DensityDemo } from '@/components/CollatzConjecture/ParityVectors/DensityDemo';

export const metadata: Metadata = {
  title: 'Parity Vectors | The Collatz Conjecture | MathAtlas',
  description:
    'The first k steps of n depend only on n mod 2ᵏ, and every pattern of evens and odds happens exactly once. Terras’s theorem checked live, and why almost every n eventually drops.',
};

const LINK = 'text-module hover:underline';

export default function ParityVectorsPage() {
  return (
    <CollatzConjecturePageLayout slug="parity-vectors">
      <PageHeader title="Parity Vectors" theme="blue">
        <p>
          Write down whether each value in an orbit is odd or even, and you get a string of 1s and 0s: the parity vector. It controls everything: the parity vector of the
          first k steps tells you exactly how the orbit has grown or shrunk. Riho Terras showed in 1976 that these strings are perfectly predictable from the binary digits of
          the start, and perfectly balanced across all starts. That gave the first real theorem about the problem: almost every number eventually falls below itself.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Last k Binary Digits Decide"
          theme="blue"
          description={
            <p>
              Under the shortcut map T(n) = n/2 or (3n + 1)/2, compare the parities of n with those of n + 2ᵏ, n + 5·2ᵏ and n + 2ᵏ⁻¹, for any n you type. The first two agree
              with n for k steps; the third agrees for k − 1 steps and then differs.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <ParityExplorer />
        </ClientOnly>
        <TheoremProof
          kind="Lemma"
          name="Terras, 1976; Everett, 1977"
          accent="blue"
          statement={
            <>
              If n ≡ r (mod 2ᵏ), the first k values of the T-orbits of n and r have the same parities. More precisely, if n = r + 2ʲt and the first j steps of r include m odd
              ones, then Tʲ(n) = Tʲ(r) + 3ᵐt.
            </>
          }
        >
          <p>
            By induction on j. For j = 0 it says n = r + t. Suppose the formula holds for j, and let n = r + 2ʲ⁺¹s. Taking t = 2s, Tʲ(n) = Tʲ(r) + 3ᵐ·2s. The added term is
            even, so Tʲ(n) and Tʲ(r) have the same parity and T acts on both the same way: halving gives Tʲ⁺¹(r) + 3ᵐs, and (3x + 1)/2 gives Tʲ⁺¹(r) + 3ᵐ⁺¹s. Either way the formula holds for
            j + 1 with t = s. So the parities agree as long as the residue mod 2ʲ⁺¹ does.
          </p>
          <p>
            For the last step, write n = r + 2ᵏ⁻¹t with t odd: then Tᵏ⁻¹(n) = Tᵏ⁻¹(r) + 3ᵐt differs in parity from Tᵏ⁻¹(r), because 3ᵐt is odd. So changing the k-th binary
            digit always flips the k-th parity.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Every Pattern Exactly Once"
          theme="blue"
          description={
            <p>
              Run all 2ᵏ residues mod 2ᵏ for k steps and record their parity patterns, for any k up to 20. All 2ᵏ patterns appear, none twice. Then build any pattern you like
              and get the one residue that produces it.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <BijectionTable />
        </ClientOnly>
        <Theorem kind="Theorem" name="Terras, 1976; Everett, 1977" accent="blue">
          For each k, the map sending a residue n mod 2ᵏ to the parities of n, T(n), …, Tᵏ⁻¹(n) is a bijection from the 2ᵏ residues onto the 2ᵏ strings of k zeros and ones.
        </Theorem>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The lemma gives it directly: the k-th binary digit of n can be chosen, and only that choice works, to make the k-th parity whatever you want. So a pattern is built
          one binary digit at a time, as the builder does, and different residues give different patterns. A consequence used throughout the module: for a start chosen at
          random, its first k parities are independent fair coin flips, which is the solid core of the heuristic in{' '}
          <Link href="/collatz-conjecture/why-it-should-be-true" className={LINK}>
            Why It Should Be True
          </Link>
          .
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Almost Every Number Drops"
          theme="blue"
          description={
            <p>
              After j steps with m odd ones, Tʲ(n) = (3ᵐ/2ʲ)·n + ρ, where ρ depends only on the residue. Once the coefficient 3ᵐ/2ʲ falls below 1, every large enough number in
              that residue class has dropped below itself. Count the residue classes where that has happened within k steps, and watch the share tend to 1.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <DensityDemo />
        </ClientOnly>
        <Formula>Tʲ(n) = (3ᵐ / 2ʲ) · n + ρ, &nbsp; 0 ≤ ρ, &nbsp; m = number of odd values among n, T(n), …, Tʲ⁻¹(n)</Formula>
        <Theorem kind="Theorem" name="Terras, 1976; Everett, 1977" accent="blue">
          The set of positive integers with a finite stopping time has density 1: the proportion of n ≤ x whose orbit eventually drops below n tends to 1 as x → ∞.
        </Theorem>
        <DeepDive title="Coefficient stopping time and Terras’s conjecture" accentColor="blue">
          <p>
            Terras defined the coefficient stopping time τ(n) as the first j with 3ᵐ &lt; 2ʲ. Before that step the coefficient is above 1 and ρ ≥ 0, so Tʲ(n) &gt; n: the orbit
            cannot have dropped yet. At step τ(n) the orbit drops for every n in its residue class mod 2<sup>τ(n)</sup> except finitely many small ones. 3ᵐ &lt; 2ʲ means that fewer than 1/log₂ 3 ≈ 63% of the first j
            entries are odd. A random string of coin flips eventually gets there, because the average share is ½, so the share of residue classes still waiting shrinks to 0. That is
            the density theorem.
          </p>
          <p>
            Terras conjectured that the stopping time always equals the coefficient stopping time, for every n ≥ 2. The tests behind this page check it for every n below
            20,000; it is open in general. If it holds, an orbit that never drops below its start would need more than 63% of its values odd at every stage, for ever.
          </p>
          <p>
            The density theorem says almost every number drops below itself once. It does not say almost every number reaches 1, since a number could drop and then climb
            for ever. Stronger statements of this kind, up to Terence Tao’s 2019 theorem, are in{' '}
            <Link href="/collatz-conjecture/almost-all" className={LINK}>
              Almost All
            </Link>
            . The counts of residues not yet forced down are OEIS A076227.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>The parity vector of n records which values in its orbit under T are odd. The first k entries depend only on n mod 2ᵏ.</li>
          <li>Every one of the 2ᵏ patterns of length k comes from exactly one residue mod 2ᵏ (Terras 1976, Everett 1977), checked live here for k up to 20.</li>
          <li>So for a random start, the first k parities are independent fair coin flips: the true part of the random-walk heuristic.</li>
          <li>After j steps with m odd, Tʲ(n) = (3ᵐ/2ʲ)n + ρ. Once 3ᵐ &lt; 2ʲ, large numbers in that class have dropped.</li>
          <li>The share of classes forced down tends to 1, so almost every number has a finite stopping time.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/hailstone-flights" className={LINK}>
            Hailstone Flights
          </Link>{' '}
          for stopping times measured on real orbits,{' '}
          <Link href="/collatz-conjecture/beyond-the-integers" className={LINK}>
            Beyond the Integers
          </Link>{' '}
          for the 2-adic integers, where parity vectors become infinite, and <ModuleLink href="/p-adic-numbers">p-adic Numbers</ModuleLink> for numbers with infinitely many
          binary digits.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
