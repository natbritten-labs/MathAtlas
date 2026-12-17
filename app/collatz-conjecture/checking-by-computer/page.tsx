import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CollatzConjecturePageLayout } from '@/components/CollatzConjecture/CollatzConjecturePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SieveDemo } from '@/components/CollatzConjecture/CheckingByComputer/SieveDemo';
import { LiveVerifier } from '@/components/CollatzConjecture/CheckingByComputer/LiveVerifier';
import { VerificationHistory } from '@/components/CollatzConjecture/CheckingByComputer/VerificationHistory';

export const metadata: Metadata = {
  title: 'Checking by Computer | The Collatz Conjecture | MathAtlas',
  description:
    'How every start below 2⁷¹ was checked: sieving residue classes mod 2ᵏ, skipping n ≡ 2 (mod 3), stopping at the first drop, and a live verifier in your browser that measures its own speed against the published records.',
};

const LINK = 'text-module hover:underline';

export default function CheckingByComputerPage() {
  return (
    <CollatzConjecturePageLayout slug="checking-by-computer">
      <PageHeader title="Checking by Computer" theme="blue">
        <p>
          Every whole number below 2⁷¹, about 2.4 × 10²¹, is known to reach 1. David Barina’s project finished that check in January 2025 on European supercomputers. A
          check like this does not run 2⁷¹ orbits to 1. It checks starts in order, stops each one as soon as it drops below where it began, and uses sieves to skip most
          starts without computing a single step. The demos build those sieves, run a verifier in your browser with and without them, and place its speed beside the
          records.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Sieving Residue Classes"
          theme="blue"
          description={
            <p>
              The first k steps of n depend only on n mod 2ᵏ, so whole residue classes can be shown to drop at once. Choose k and see how few numbers are left to run.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <SieveDemo />
        </ClientOnly>
        <TheoremProof
          accent="blue"
          kind="Lemma"
          name="the 2ᵏ sieve"
          statement={
            <>
              Let n = r + 2ᵏm with 0 ≤ r &lt; 2ᵏ. For j ≤ k, Tʲ(n) = Tʲ(r) + 3<sup>f</sup>·2<sup>k−j</sup>·m, where f is the number of odd values among r, T(r), …, T<sup>j−1</sup>(r). So if 3<sup>f</sup> &lt;
              2ʲ and Tʲ(r) − r &lt; 2<sup>k−j</sup>·(2ʲ − 3<sup>f</sup>), then Tʲ(n) &lt; n for every n ≡ r (mod 2ᵏ) with n ≥ 2ᵏ.
            </>
          }
        >
          <p>
            Induction on j. For j = 0 there is nothing to prove. Suppose Tʲ(n) = Tʲ(r) + 3<sup>f</sup>·2<sup>k−j</sup>·m with j &lt; k. The added term is even, because k − j ≥ 1, so Tʲ(n) and
            Tʲ(r) have the same parity and T takes the same branch on both. If they are even, halving both halves the added term to 3<sup>f</sup>·2<sup>k−j−1</sup>·m. If odd, (3x + 1)/2
            multiplies it by 3/2, giving 3<sup>f+1</sup>·2<sup>k−j−1</sup>·m, and f goes up by one. Either way the formula holds for j + 1.
          </p>
          <p>For the drop, subtract n = r + 2ᵏm:</p>
          <Formula>Tʲ(n) − n = (Tʲ(r) − r) − m·2<sup>k−j</sup>·(2ʲ − 3<sup>f</sup>),</Formula>
          <p>which is negative for every m ≥ 1 under the two conditions, since the subtracted term only grows with m.</p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Verifier in Your Browser"
          theme="blue"
          description={
            <p>
              Three ways to check the same starts: run every orbit to 1, stop each at its first drop, or add the sieves. The speeds are measured on your device as you
              watch, and the verifier pauses when you scroll away.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <LiveVerifier />
        </ClientOnly>
        <DeepDive title="The tricks, and why each is safe" accentColor="blue">
          <p>
            <em>Stop at the first drop.</em> Starts are checked in increasing order. When the orbit of n first falls below n, it has reached a number already known to reach
            1, so n does too. This turns hundreds of steps per start into a handful: an even start drops after one step of T, and a start of the form 4m + 1 after two, since 4m + 1 → 6m + 2 → 3m + 1.
          </p>
          <p>
            <em>The 2ᵏ sieve.</em> The lemma above discards every residue class mod 2ᵏ whose first k steps guarantee a drop. The classes that survive are counted in OEIS
            A076227: 64 of 1024 for k = 10, and 2,114 of 65,536 for k = 16, so about 3% of starts are left. Riho Terras proved in 1976 that the surviving share tends to 0,
            which is the statement that almost every number eventually drops below itself; see{' '}
            <Link href="/collatz-conjecture/parity-vectors" className={LINK}>
              Parity Vectors
            </Link>
            .
          </p>
          <p>
            <em>The mod 3 sieve.</em> If n = 3t + 2, then n = T(2t + 1), and 2t + 1 &lt; n. So the orbit of n is the tail of the orbit of a smaller start, already checked: a
            third of all starts are skipped for free. Barina’s 2025 paper uses this and a mod 9 version, which skips 4/9 of starts.
          </p>
          <p>
            <em>Many steps at once.</em> Fast verifiers also replace runs of halvings and runs of (3x + 1)/2 steps by single operations, reading the number of trailing zero
            or one bits directly, and use 128-bit integers with a fall-back to arbitrary precision for the rare orbits that climb higher.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Fifty Years of Records"
          theme="blue"
          description={
            <p>
              The published verification bounds since 1973, and how long this browser would need to match them. Measure it, then move the target.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <VerificationHistory />
        </ClientOnly>
        <DeepDive title="From 2⁶⁸ to 2⁷¹, and a faster algorithm proposed in 2026" accentColor="blue">
          <p>
            Tomás Oliveira e Silva checked every start below 3 × 2⁵³ by 1999 (Mathematics of Computation 68) and below 20 × 2⁵⁸, about 5.76 × 10¹⁸, by January 2009; Eric
            Roosendaal and collaborators independently reached 2⁶⁰ in 2011, and the volunteer project yoyo@home reached 87 × 2⁶⁰ in 2017. David Barina, at Brno University
            of Technology, started his project in September 2019. It reached 2⁶⁸ in May 2020 (Journal of Supercomputing 77, 2021), and 2⁷¹ on 15 January 2025 (Journal of
            Supercomputing 81, 2025, article 810), using 12,395 processor-years and 159 graphics-card-years across MetaCentrum, IT4Innovations and the LUMI supercomputer.
            Barina reports that his best graphics-card code is about 1,335 times faster than the algorithm he started with.
          </p>
          <p>
            In February 2026 Vigleik Angeltveit posted “An improved algorithm for checking the Collatz conjecture for all n &lt; 2ᴺ” (arXiv:2602.10466), a preprint not yet
            refereed. Instead of a stored sieve, it adds the binary digits of the start one at a time, from the least significant, and abandons a residue class as soon as
            the lemma above shows it must drop; further sieves discard classes that merge with the path of a smaller start, and precomputed tables look 24 steps ahead for
            the last few digits. The paper reports that checking up to 2ᴺ⁺¹ takes less than twice as long as checking up to 2ᴺ, because the share of starts that need
            individual work keeps shrinking. On one processor core it checked every n &lt; 2⁵⁰ in 176 minutes, and on one consumer graphics card every n &lt; 2⁶⁰ in 24.4
            hours, matching Barina’s published path records below 2⁶⁰. It estimates that resources like Barina’s would reach about 2⁷⁷. These are the author’s estimates,
            not a completed check: as of December 2026 the verified bound remains 2⁷¹.
          </p>
          <p>
            A computer check can find a counterexample but can never prove the conjecture: an orbit that climbs for ever, or a cycle of huge numbers, would never show up
            below any bound. What the checks do prove is that any cycle must be enormously long; see{' '}
            <Link href="/collatz-conjecture/the-hunt-for-cycles" className={LINK}>
              The Hunt for Cycles
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>Every start below 2⁷¹ reaches 1 (Barina, completed January 2025, published in the Journal of Supercomputing).</li>
          <li>Checking starts in order means each can stop at its first drop below itself, since everything smaller is already done.</li>
          <li>The first k steps depend only on n mod 2ᵏ, so whole residue classes can be shown to drop at once: a 2¹⁶ sieve leaves about 3% of starts.</li>
          <li>Starts n ≡ 2 (mod 3) are T(2t + 1) for a smaller start and can be skipped outright.</li>
          <li>Angeltveit’s 2026 preprint proposes an algorithm whose cost less than doubles with each extra power of 2; the verified bound is still 2⁷¹.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/collatz-conjecture/the-hunt-for-cycles" className={LINK}>
            The Hunt for Cycles
          </Link>{' '}
          for what the checks prove about cycles,{' '}
          <Link href="/collatz-conjecture/parity-vectors" className={LINK}>
            Parity Vectors
          </Link>{' '}
          for the residue classes behind the sieve, and <ModuleLink href="/proof-techniques/proofs-and-computers">Proof Techniques: Proofs and Computers</ModuleLink> for
          what a computation can and cannot establish.
        </p>
      </SummaryCard>
    </CollatzConjecturePageLayout>
  );
}
