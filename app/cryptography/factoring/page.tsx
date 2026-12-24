import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheRace } from '@/components/Cryptography/Factoring/TheRace';
import { TheSieve } from '@/components/Cryptography/Factoring/TheSieve';
import { TheRecords } from '@/components/Cryptography/Factoring/TheRecords';

export const metadata: Metadata = {
  title: 'Factoring | Cryptography | MathAtlas',
  description:
    'RSA is broken the moment its modulus is factored. Race trial division, Fermat, Pollard’s rho and p − 1 and a quadratic sieve on the same number, step through the sieve on a 12-digit number, and see how far the records have got towards RSA-2048.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function FactoringPage() {
  return (
    <CryptographyPageLayout slug="factoring">
      <PageHeader title="Factoring" theme="emerald">
        <p>
          RSA is broken the moment someone factors its modulus. Multiplying two primes takes a fraction of a second; undoing it, for numbers of 600 digits, is
          beyond every known method and every computer on Earth. Watch the methods race, and see how far they have got.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Race"
          theme="emerald"
          description={
            <p>
              Five methods attack the same number, each given the same computer time per frame. Slide the size up and watch the leaders change, then choose close
              primes or a smooth p − 1 to see which keys fall at once.
            </p>
          }
        />
        <TheRace />
        <DeepDive title="Why each method works, and what it costs" accentColor="emerald">
          <p>
            <strong>Trial division and Fermat.</strong> A composite n has a prime factor at most √n, so trial division needs at most about √n/2 odd divisors: for a
            balanced 30-digit semiprime that is 5 × 10<sup>14</sup> divisions. Fermat&rsquo;s method, which goes back to Fermat in the seventeenth century, writes n =
            a² − b² = (a − b)(a + b) and tries a = ⌈√n⌉, ⌈√n⌉ + 1, … until a² − n is a square. It succeeds at a = (p + q)/2, which takes about (p − q)²/(8√n)
            steps: one step when p and q agree in their first half of digits, hopeless when they are independent random primes.
          </p>
          <p>
            <strong>Pollard&rsquo;s rho (1975).</strong> Iterate x ↦ x² + c mod n. Modulo the unknown prime p there are only p values, so by the birthday paradox
            the sequence repeats after about √(πp/2) steps and then cycles for ever, tracing the letter ρ. Floyd&rsquo;s tortoise-and-hare comparison of
            x<sub>i</sub> with x<sub>2i</sub> spots the cycle without storing the sequence, and since the walk is computed modulo n, p shows up as gcd(x<sub>i</sub> −
            x<sub>2i</sub>, n). The cost is about √p, or n<sup>1/4</sup> for a balanced semiprime. The race uses Brent&rsquo;s faster cycle finding (1980) and
            multiplies 64 differences together before each gcd.
          </p>
          <p>
            <strong>Pollard&rsquo;s p − 1 (1974).</strong> By Fermat&rsquo;s little theorem a<sup>k(p−1)</sup> ≡ 1 (mod p). So if p − 1 divides M, the product of
            all prime powers up to a bound B, then p divides gcd(a<sup>M</sup> − 1, n), found without knowing p. That needs p − 1 to be B-smooth (all its prime
            factors at most B), which a random 300-digit prime almost never is. Hendrik Lenstra&rsquo;s elliptic curve method (1985) replaces the fixed group of
            order p − 1 by elliptic curves with many different orders, so one of them is likely to be smooth; see also{' '}
            <Link href="/cryptography/elliptic-curves" className={LINK}>
              Elliptic Curves
            </Link>
            .
          </p>
          <p>
            <strong>What this means for keys.</strong> RSA key generation picks p and q independently at random with the same number of bits. Then |p − q| is
            about as large as p itself, so Fermat is useless, the primes are far too large for rho or the elliptic curve method, and a smooth p − 1 is
            vanishingly unlikely. The US standard FIPS 186 goes further and requires |p − q| &gt; 2<sup>(bits/2) − 100</sup>. What remains is the sieves of the
            next two demos.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Sieve"
          theme="emerald"
          description={
            <p>
              Start with 1649: pick values whose product is a square and watch the gcd split it. Then go through the stages on a 12-digit number: sieve, eliminate,
              take the square root, and try dependencies until one splits n.
            </p>
          }
        />
        <TheSieve />
        <DeepDive title="From Kraitchik’s squares to the number field sieve" accentColor="emerald">
          <p>
            <strong>Congruent squares.</strong> If x² ≡ y² (mod n) but x ≢ ±y, then n divides (x − y)(x + y) without dividing either factor, so gcd(x − y, n) is a
            proper factor. Maurice Kraitchik, in the 1920s, built such squares by multiplying together several congruences whose right-hand sides factor into small
            primes. John Dixon&rsquo;s random squares method (1981) made the idea rigorous, with the first proven running time below any power of n. Carl
            Pomerance&rsquo;s quadratic sieve (1981) made it fast: the values x² − n for consecutive x form a polynomial sequence, so a prime p divides them at
            regular intervals and a sieve replaces almost all the trial division.
          </p>
          <p>
            <strong>Smoothness and L-notation.</strong> A random number below X is Y-smooth with probability about u<sup>−u</sup>, where u = ln X / ln Y (Canfield,
            Erdős and Pomerance). Balancing a larger factor base, which makes smooth values commoner but needs more of them, against the sieving gives the
            quadratic sieve a cost of L<sub>n</sub>[1/2, 1], where L<sub>n</sub>[α, c] = exp((c + o(1)) (ln n)<sup>α</sup> (ln ln n)<sup>1−α</sup>). This is
            subexponential: slower than any polynomial in the number of digits, but much faster than √n. The sieve here is the plain single-polynomial version with
            the large prime variation; RSA-129 was done with Peter Montgomery&rsquo;s multiple-polynomial variant, which keeps the values small.
          </p>
          <p>
            <strong>The number field sieve.</strong> John Pollard proposed in 1988 to work in a ring of algebraic integers as well as the ordinary integers, so that
            the numbers that must be smooth are much smaller than √n. Arjen and Hendrik Lenstra, Mark Manasse, Pollard and others developed it, first for numbers
            of a special form and from the early 1990s for general ones. Its cost is L<sub>n</sub>[1/3, (64/9)<sup>1/3</sup>], with 1/3 in place of 1/2; with the
            o(1) dropped the formulas cross near 125 digits, and in practice the number field sieve wins somewhere around 100.
          </p>
          <p>
            <strong>Linear algebra at scale.</strong> The matrix of a record factorisation has tens of millions of rows, but almost all its entries are zero.
            Gaussian elimination would fill it in, so record computations use block Lanczos or block Wiedemann methods, which only ever multiply the sparse matrix
            by vectors.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Records"
          theme="emerald"
          description={
            <p>
              Drag along the digits axis to see how much more work each size needs than RSA-250, the largest RSA challenge number factored. Then time the sieve in
              your own browser and see how long it would need for RSA-2048.
            </p>
          }
        />
        <TheRecords />
        <DeepDive title="The RSA challenge, key sizes, and the quantum caveat" accentColor="emerald">
          <p>
            <strong>The challenge.</strong> RSA-129 was set in Martin Gardner&rsquo;s Scientific American column in 1977, when its designers guessed it would be safe
            for a very long time; it fell in 1994 to the quadratic sieve and about 600 volunteers&rsquo; computers. RSA Laboratories started the RSA Factoring
            Challenge in 1991 and ended it in 2007. Researchers have kept factoring the list since: RSA-768 in 2009,
            and RSA-240 and RSA-250 in 2019 and 2020 with the open-source CADO-NFS.
          </p>
          <p>
            <strong>Why 2048 bits.</strong> NIST SP 800-57 rates a 2048-bit RSA key at about 112 bits of security, acceptable until 2030; 3072 bits give 128 bits.
            The estimates come from the number field sieve&rsquo;s cost formula calibrated against records like these, the same calculation as the curve in the
            demo, and they leave a wide margin because both algorithms and hardware keep improving.
          </p>
          <p>
            <strong>Easier forms.</strong> Numbers with a special shape, such as 2<sup>n</sup> − 1, fall to the special number field sieve, which is much faster
            than the general one: far larger numbers of that kind have been factored. RSA moduli have no such shape, which is why the general records matter for
            RSA.
          </p>
          <p>
            <strong>The quantum caveat.</strong> All of this is about classical computers. Peter Shor showed in 1994 that a large, fault-tolerant quantum computer
            could factor in polynomial time, which would break RSA of any practical size; see{' '}
            <Link href="/cryptography/the-quantum-threat" className={LINK}>
              The Quantum Threat
            </Link>{' '}
            and{' '}
            <Link href="/quantum/shors" className={LINK}>
              Quantum Computing: Shor&rsquo;s algorithm
            </Link>
            . Why hard problems like factoring are needed at all is in{' '}
            <Link href="/p-versus-np/cryptography" className={LINK}>
              P versus NP: cryptography
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Factoring n breaks RSA; trial division and Fermat need about √n steps for random balanced primes.</li>
          <li>Pollard’s rho needs about n<sup>1/4</sup> steps; p − 1 and Fermat win only on badly chosen primes.</li>
          <li>Sieves combine smooth values into x² ≡ y² (mod n), and gcd(x − y, n) splits n in subexponential time.</li>
          <li>The record is 250 digits (2020); RSA-2048 has 617: roughly 10<sup>11</sup> times the work, by the heuristic.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
