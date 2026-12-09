import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { SkolemProblemPageLayout } from '@/components/SkolemProblem/SkolemProblemPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { PadicValuations } from '@/components/SkolemProblem/PadicProof/PadicValuations';
import { StrassmannClasses } from '@/components/SkolemProblem/PadicProof/StrassmannClasses';
import { PadicDigits } from '@/components/SkolemProblem/PadicProof/PadicDigits';

export const metadata: Metadata = {
  title: 'The p-adic Proof | The Skolem Problem | MathAtlas',
  description:
    'Skolem’s p-adic method, computed: on each residue class a linear recurrence is a p-adic analytic function, Strassmann’s theorem bounds its zeros, and the p-adic zeros read digit by digit show why the count cannot say where they are.',
};

const LINK = 'text-module hover:underline';

export default function ThePadicProofPage() {
  return (
    <SkolemProblemPageLayout slug="the-p-adic-proof">
      <PageHeader title="The p-adic Proof" theme="amber">
        <p>
          The classical proofs of the Skolem–Mahler–Lech theorem all use the idea Thoralf Skolem introduced in 1934 for rational sequences, which Kurt Mahler (1935)
          carried to algebraic numbers and Christer Lech (1953) to every field of characteristic zero. Choose a prime p that does not divide the last coefficient a<sub>k</sub>. Split
          the indices into residue classes modulo a period T. On each class n = r + Tx the sequence turns out to be a p-adic analytic function of x, and a nonzero
          analytic function has only finitely many zeros. All three demos below run that argument on real sequences, in exact arithmetic, and the last one shows
          the step where it loses its grip.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Valuations Along a Class"
          theme="amber"
          description={
            <p>
              The p-adic valuation v<sub>p</sub>(u(n)) counts the factors of p in each term. Pick out one residue class mod T and take finite differences along it:
              the j-th difference is always divisible by p<sup>j</sup>.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <PadicValuations />
        </ClientOnly>
        <DeepDive title="Skolem’s method" accentColor="amber">
          <p>
            Write the recurrence with its companion matrix M, so u(n) = e·Mⁿ·v for a fixed row e and starting vector v. If p does not divide a<sub>k</sub>, then det M = ±a<sub>k</sub>{' '}
            is a unit modulo p, M is invertible over ℤ/p, and since there are finitely many invertible matrices mod p, some power is the identity: Mᵀ = I + pB for an
            integer matrix B. If p divided a<sub>k</sub>, M would be singular mod p and no power of it could be the identity, which is why those primes are excluded.
          </p>
          <p>
            On the class n = r + Tx this gives u(r + Tx) = e·Mʳ(I + pB)ˣv = Σⱼ C(x, j)·pʲ·e·MʳBʲv by the binomial theorem. Each term carries a factor pʲ, so the series
            converges for every p-adic integer x, not only for natural numbers: it is a Mahler series, and the coefficients C(x, j) = x(x − 1)⋯(x − j + 1)/j! expand
            into a power series in x whose coefficients still tend to 0 p-adically (for odd p, the j! in the denominator removes at most about j/(p − 1) of the
            factors). So f<sub>r</sub>(x) = u(r + Tx) is an analytic function on ℤ<sub>p</sub> that agrees with the sequence at x = 0, 1, 2, ….
          </p>
          <p>
            Skolem proved the theorem for rational sequences in 1934 (in the proceedings of the 8th Scandinavian Congress of Mathematicians, Stockholm; some
            sources date it 1935). Mahler extended it to algebraic coefficients in 1935, and Lech, in “A note on recurring series” (Arkiv för Matematik, 1953), to any
            field of characteristic zero; Mahler’s 1956 paper extended it again and credited Lech. Over fields of characteristic p the theorem fails, as{' '}
            <Link href="/skolem-problem/zeros-in-progressions" className={LINK}>
              Zeros in Progressions
            </Link>{' '}
            shows.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Strassmann’s Theorem, Class by Class"
          theme="amber"
          description={
            <p>
              Each class function is a power series Σ aᵢxⁱ. Strassmann’s theorem reads a bound on its zeros off the valuations of the coefficients. Add the bounds over
              all classes and compare with the zeros actually found.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <StrassmannClasses />
        </ClientOnly>
        <DeepDive title="Strassmann’s theorem (1928)" accentColor="amber">
          <p>
            Let f(x) = Σ aᵢxⁱ have p-adic integer coefficients tending to 0, so that it converges on all of ℤ<sub>p</sub>. Let N be the largest index at which |aᵢ|
            <sub>p</sub> is largest, that is, where the valuation v<sub>p</sub>(aᵢ) is smallest. Then f has at most N zeros in ℤ<sub>p</sub>, unless it is identically
            zero. Reinhold Strassmann proved this in 1928. A sharper statement, the p-adic Weierstrass preparation theorem, writes f as a polynomial of degree N times
            a power series with no zeros at all, so the N is the degree of the polynomial that carries the zeros.
          </p>
          <p>
            The Skolem–Mahler–Lech theorem follows at once. Each class function is either identically zero, which gives a whole arithmetic progression of zeros, or
            has at most N zeros, which gives finitely many. The bound counts zeros in ℤ<sub>p</sub>, which includes negative integers (the sequence can be run
            backwards, since a<sub>k</sub> ≠ 0) and many numbers that are not integers at all. When the bounds add up to exactly the number of integer zeros found, as for
            Berstel’s sequence with p = 3, the computation is a proof that the list is complete. With p = 5 the same sequence gives a total of 14, and the extra zeros
            have to be explained some other way.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="p-adic Zeros, Digit by Digit"
          theme="amber"
          description={
            <p>
              Where Strassmann allows more zeros than were found, find them: lift each p-adic zero one base-p digit at a time and see what number the digits spell.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <PadicDigits />
        </ClientOnly>
        <DeepDive title="Why the bound is ineffective" accentColor="amber">
          <p>
            The digits of a zero are computable to any length, and that is the trouble. A natural number has finitely many nonzero digits; a p-adic integer whose
            digits are still varying after sixteen places may yet turn into all 0s after a million, and then it is the index of a zero far beyond any search. Neither
            Strassmann’s theorem nor anything else in the proof says which. So the theorem gives an effective bound on how many zeros each class has and no bound at
            all on how large they are: the same split as in Roth’s theorem, described in{' '}
            <Link href="/diophantine-approximation/ineffectivity" className={LINK}>
              Ineffectivity
            </Link>
            .
          </p>
          <p>
            Terence Tao, in a 2007 post on his blog, called Skolem–Mahler–Lech “one of the simplest (non-artificial) results I know of” whose bounds are ineffective,
            and wrote: “It is faintly outrageous that this problem is still open; it is saying that we do not know how to decide the halting problem even for ‘linear’
            automata”. The unconditional algorithms that exist avoid the p-adic method altogether and use Baker’s theorem instead, which is why they reach only low
            orders: see{' '}
            <Link href="/skolem-problem/orders-up-to-four" className={LINK}>
              Orders Up to Four
            </Link>
            . The conditional algorithm of 2022 goes the other way, refining the classes until a congruence rules out each stray zero: see{' '}
            <Link href="/skolem-problem/skolem-meets-schanuel" className={LINK}>
              Skolem Meets Schanuel
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>For a prime p not dividing a<sub>k</sub>, some power Mᵀ of the companion matrix is congruent to the identity mod p.</li>
          <li>On each residue class n = r + Tx the sequence extends to a p-adic analytic function of x, because the j-th finite difference is divisible by pʲ.</li>
          <li>Strassmann’s theorem bounds the zeros of each class function by an index read off its coefficients. That proves Skolem–Mahler–Lech.</li>
          <li>The bound counts zeros in ℤ<sub>p</sub>. Some are negative integers or fractions, and some show no pattern; the proof cannot tell whether those are huge natural numbers.</li>
          <li>When the bounds match the zeros found, as for Berstel’s sequence with p = 3, the computation proves the list of zeros complete.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/p-adic-numbers" className={LINK}>
            p-adic Numbers
          </Link>{' '}
          for valuations and digit expansions,{' '}
          <Link href="/p-adic-numbers/hensels-lemma" className={LINK}>
            Hensel’s Lemma
          </Link>{' '}
          for lifting roots one digit at a time,{' '}
          <Link href="/skolem-problem/zeros-in-progressions" className={LINK}>
            Zeros in Progressions
          </Link>{' '}
          for the theorem this proves, and{' '}
          <Link href="/skolem-problem/counting-zeros" className={LINK}>
            Counting Zeros
          </Link>{' '}
          for bounds on the number of zeros that depend only on the order.
        </p>
      </SummaryCard>
    </SkolemProblemPageLayout>
  );
}
