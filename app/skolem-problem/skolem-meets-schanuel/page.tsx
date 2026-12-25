import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CertificateBuilder } from '@/components/SkolemProblem/Schanuel/CertificateBuilder';
import { LocalSide } from '@/components/SkolemProblem/Schanuel/LocalSide';
import { PrimeSweep } from '@/components/SkolemProblem/Schanuel/PrimeSweep';

export const metadata: Metadata = {
  title: 'Skolem Meets Schanuel | The Skolem Problem | MathAtlas',
  description:
    'Build a certificate that a list of zeros is complete: Strassmann bounds on each class, refined p-adically until every stray p-adic zero is ruled out by a congruence. The conditional algorithm of 2022, in miniature, and the Skolem conjecture behind it.',
};

const LINK = 'text-module hover:underline';

export default function SkolemMeetsSchanuelPage() {
  return (
    <SkolemProblemPageLayout slug="skolem-meets-schanuel">
      <PageHeader title="Skolem Meets Schanuel" theme="amber">
        <p>
          A search can find a zero, but it can never prove that the zeros it found are all there are. What would such a proof look like? In 2022 Yuri Bilu,
          Florian Luca, Joris Nieuwveld, Joël Ouaknine, David Purser and James Worrell gave an answer for simple recurrences (those with no repeated characteristic
          roots): a <strong>certificate</strong>, a finite list of facts, each checkable by a short computation, which together account for every integer n. They
          also gave an algorithm that searches for one. If two conjectures from number theory are true, the algorithm always finds a certificate. If they are
          false, it might run for ever, but anything it does output is correct.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Building a Certificate"
          theme="amber"
          description={
            <p>
              Choose a recurrence and a prime. Each class n ≡ r (mod T) gets Strassmann’s bound on its zeros. Where the bound matches the zeros found, the class
              is closed; where it does not, the class is ruled out by a modulus or split into p smaller classes and tried again.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <CertificateBuilder />
        </ClientOnly>
        <DeepDive title="What the certificate proves" accentColor="amber">
          <p>
            Pick an odd prime p that does not divide the last coefficient a<sub>k</sub>. The companion matrix M then satisfies Mᵀ ≡ I (mod p) for some period T, and on each
            class n = r + Tx the sequence is a p-adic analytic function of x, defined for every x in the p-adic integers ℤ<sub>p</sub>, which contain all the integers,
            negative ones included. Strassmann’s theorem (1928) bounds the number of its zeros in ℤ<sub>p</sub> by reading the valuations of its power-series coefficients;
            see{' '}
            <Link href="/skolem-problem/the-p-adic-proof" className={LINK}>
              The p-adic Proof
            </Link>
            . If the bound for a class equals the number of zeros already found in it, there are no others, anywhere in ℤ.
          </p>
          <p>
            The bound is often too big, because some p-adic zeros are not integers. The fix is to split the class by p: n ≡ r + jT (mod pT) for j = 0, …, p − 1.
            The stray p-adic zero lands in one of the pieces, on its own. If the piece holds no integer zero, a modulus q might show u(n) ≢ 0 (mod q) all along it,
            and the piece is ruled out. The final certificate is a list of progressions covering every integer, each closed by a Strassmann bound, ruled out by
            a modulus, or vanishing identically. Checking it needs no conjecture: a closed piece is checked by computing finitely many terms modulo a power of p,
            and a ruled-out piece by one period of u mod q. The online tool at skolem.mpi-sws.org, from the Max Planck Institute for Software Systems, produces
            certificates of this kind; the demo here is a small version of the strategy, not their implementation.
          </p>
          <p>
            Their algorithm is organised a little differently. It finds the zeros one at a time, and for each zero computes a jump M such that u(Mn + zero) ≠ 0
            for every other n, by reading off the first nonzero coefficient of a p-adic expansion. Knowing that coefficient is nonzero is where the p-adic
            Schanuel conjecture comes in. The other progressions are treated the same way, and each one left with no zero is ruled out by a modulus, which the
            Skolem conjecture says always exists. The 2026 survey of
            Bacik, Karimov, Luca, Nieuwveld, Ouaknine, Purser and Worrell calls the method leapfrogging.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Local Side"
          theme="amber"
          description={
            <p>
              A sequence with no zeros may have a modulus that proves it: u(n) mod m never 0, for every integer n. Try the moduli in turn, and see the two ways
              this can fail.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <LocalSide />
        </ClientOnly>
        <DeepDive title="The Skolem conjecture" accentColor="amber">
          <p>
            In 1937 Skolem conjectured that a system of exponential equations with no integer solution already has no solution modulo some integer. For linear
            recurrences it says: if a simple integer recurrence, run in both directions, never takes the value 0, then there is a modulus m, coprime to a<sub>k</sub>, with
            u(n) ≢ 0 (mod m) for every integer n. Bartolomé, Bilu and Luca (Acta Arithmetica, 2013), who studied it as the exponential local–global principle, proved
            it when the roots generate a multiplicative group of rank one, which includes every simple recurrence of order 2. Bertók and Hajdu showed it holds
            for “almost all” instances in a density sense. In general it is open.
          </p>
          <p>
            Simplicity cannot be dropped: (2n + 1)·2ⁿ has a repeated root and no zeros, but every admissible modulus sees a zero. Nor can the negative
            indices: F(n + 3) has no zeros for n ≥ 0, but it vanishes at n = −3, and every modulus sees that. This is why the certificates are about the
            bi-infinite sequence, and why the demo searches for negative zeros too.
          </p>
          <p>
            Lipton, Luca, Nieuwveld, Ouaknine, Purser and Worrell (LICS 2022) proved that the Skolem problem is decidable for simple integer recurrences of order
            5 assuming the Skolem conjecture alone, and unconditionally for reversible recurrences (a<sub>k</sub> = ±1, so the sequence stays integral backwards) of order
            at most 7. Nieuwveld’s thesis (2025) extends the conditional result to orders 6 and 7.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Sweeping the Primes"
          theme="amber"
          description={
            <p>
              The same sequence, every small prime. Some primes give bounds that match the zeros at once; others leave stray p-adic zeros that splitting and
              moduli may or may not clear.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <PrimeSweep />
        </ClientOnly>
        <DeepDive title="The p-adic Schanuel conjecture, and where it is needed" accentColor="amber">
          <p>
            Schanuel’s conjecture says that if t₁, …, t<sub>s</sub> are linearly independent over the rationals, then among t₁, …, t<sub>s</sub>, e<sup>t₁</sup>, …, e<sup>t<sub>s</sub></sup> at least s are
            algebraically independent. It contains most of what is known and conjectured about the transcendence of e, π and logarithms. The p-adic version
            replaces e by the p-adic exponential. The 2022 algorithm needs only a weak form: that p-adic logarithms of algebraic numbers, if linearly independent,
            satisfy no polynomial relation. In December 2026 OpenAI released Lean proofs of Schanuel’s conjecture and of its p-adic form, including that statement about
            logarithms. They passed{' '}
            <a href="https://math.mit.edu/~drew/leopoldt/" target="_blank" rel="noreferrer" className={LINK}>
              independent checks
            </a>{' '}
            and are not yet refereed. The Skolem conjecture, the algorithm’s other assumption, is still open. The linear case is Brumer’s theorem, the p-adic analogue of Baker’s theorem; see{' '}
            <Link href="/diophantine-approximation/linear-forms-in-logarithms" className={LINK}>
              Linear Forms in Logarithms
            </Link>
            .
          </p>
          <p>
            In the sweep, a prime with excess bound has p-adic zeros that are not integers. Some are rational: for 4ⁿ + 2 and p = 3, n = ½ is a 3-adic zero,
            reflecting 4<sup>1/2</sup> = −2. There is no general way known to certify that a p-adic zero is not an integer, and that gap is why the p-adic Skolem problem, which
            Bacik, Ouaknine, Purser and Worrell decide assuming the p-adic Schanuel conjecture (STACS 2026, arXiv:2504.14413), does not settle the Skolem problem
            itself. For more on p-adic numbers, see{' '}
            <Link href="/p-adic-numbers/hensels-lemma" className={LINK}>
              Hensel’s Lemma
            </Link>
            .
          </p>
          <p>
            Other conditional routes have appeared since. Luca, Ouaknine and Worrell (arXiv:2607.15510, 16 July 2026) proved the Skolem problem decidable for all
            recurrences, simple or not, if a strengthened Cramér conjecture on gaps between primes holds; unconditionally, they found a set of indices of density
            one on which the zeros of every recurrence can be found. In December 2026 a Lean proof gave
            decidability at every order with no conjecture assumed; it is not yet refereed, and its bound is far beyond any search, so certificates remain the way to
            settle an actual sequence. The status of all of these is collected in{' '}
            <Link href="/skolem-problem/where-it-stands" className={LINK}>
              Where It Stands
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A certificate splits the integers into progressions, each closed by a Strassmann bound, ruled out by a modulus, or vanishing, and each checkable alone.</li>
          <li>Strassmann’s bound counts p-adic zeros, some of which are not integers. Splitting by p isolates them; a modulus then rules out their class.</li>
          <li>The Skolem conjecture says a simple sequence with no zeros on ℤ always has a witnessing modulus. It is proved in rank one, including order 2.</li>
          <li>
            Bilu, Luca, Nieuwveld, Ouaknine, Purser and Worrell (MFCS 2022): for simple recurrences, the search for a certificate always ends if the Skolem and
            p-adic Schanuel conjectures hold, and its answers are correct regardless.
          </li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/skolem-problem/the-p-adic-proof" className={LINK}>
            The p-adic Proof
          </Link>{' '}
          for Strassmann’s theorem,{' '}
          <Link href="/skolem-problem/does-it-ever-hit-zero" className={LINK}>
            Does It Ever Hit Zero?
          </Link>{' '}
          for searching residues mod m,{' '}
          <ModuleLink href="/schanuels-conjecture/the-conjecture">The Conjecture</ModuleLink> for what Schanuel asked, and{' '}
          <Link href="/p-adic-numbers" className={LINK}>
            p-adic Numbers
          </Link>{' '}
          for the numbers behind the bounds.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
