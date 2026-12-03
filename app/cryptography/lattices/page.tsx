import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GoodBasisBadBasis } from '@/components/Cryptography/Lattices/GoodBasisBadBasis';
import { NoisyEquations } from '@/components/Cryptography/Lattices/NoisyEquations';
import { BreakingSmallLattices } from '@/components/Cryptography/Lattices/BreakingSmallLattices';

export const metadata: Metadata = {
  title: 'Lattices | Cryptography | MathAtlas',
  description:
    'Hiding a secret in noisy linear equations gives cryptography that quantum computers are not known to break. Compare good and bad bases of a lattice, encrypt with learning with errors, run a toy ML-KEM with the real parameters, and break small instances with LLL.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function LatticesPage() {
  return (
    <CryptographyPageLayout slug="lattices">
      <PageHeader title="Lattices" theme="emerald">
        <p>
          A lattice is a grid of points in many dimensions, and finding its shortest vector, or the lattice point nearest a given spot, seems hard even for quantum
          computers. Hiding a secret in noisy linear equations turns that hardness into encryption: it is how ML-KEM, the new standard for key exchange, works.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Good Basis, Bad Basis"
          theme="emerald"
          description={
            <p>
              Drag the target t and compare where Babai’s method lands with the short basis and with the skewed one. Press Scramble for a new skewed basis of the
              same lattice, then Play to watch Gauss reduction bring back a short one.
            </p>
          }
        />
        <GoodBasisBadBasis />
        <DeepDive title="Shortest and closest vectors, and the first lattice schemes" accentColor="emerald">
          <p>
            <strong>Two problems.</strong> A lattice is the set of all whole-number combinations c<sub>1</sub>b<sub>1</sub> + … + c<sub>n</sub>b<sub>n</sub> of
            n independent basis vectors. Many bases give the same lattice: B and U·B do whenever U is a matrix of whole numbers with determinant ±1, and the volume of
            a cell, |det B|, is the same for all of them. The shortest vector problem (SVP) asks for the shortest nonzero lattice vector; the closest vector problem
            (CVP) asks for the lattice point nearest a target. Exact CVP is NP-hard (Peter van Emde Boas, 1981), and the approximate versions used in cryptography
            have resisted decades of work. See also{' '}
            <Link href="/linear-algebra/change-of-basis" className={LINK}>
              Linear Algebra: change of basis
            </Link>
            ,{' '}
            <Link href="/linear-algebra/determinants" className={LINK}>
              determinants
            </Link>{' '}
            and{' '}
            <Link href="/sphere-packing/lattices" className={LINK}>
              Sphere Packing: lattices
            </Link>
            .
          </p>
          <p>
            <strong>Why the basis matters.</strong> Babai’s rounding (1986) writes the target in the basis, rounds each coordinate and maps back, so it returns a
            corner of the cell containing the target. With nearly perpendicular vectors that corner is close to the nearest point; with long, nearly parallel ones
            the cell is a thin sliver and its corners can be far away. The nearest-plane variant does better, but on a bad basis still not well. In two dimensions
            Lagrange and Gauss’s reduction (subtract the nearest whole multiple of the shorter vector, swap, repeat) always ends with a basis whose first vector is a
            shortest vector. No method known does this efficiently in hundreds of dimensions.
          </p>
          <p>
            <strong>Worst case to average case.</strong> In 1996 Miklós Ajtai showed that solving random instances of a certain lattice problem is as hard as
            approximately solving lattice problems in the worst case. Most cryptography rests on problems that are hard on average for no proven reason; Ajtai’s
            connection was the first of its kind, and it started lattice-based cryptography.
          </p>
          <p>
            <strong>Good and bad bases as keys.</strong> The scheme of Oded Goldreich, Shafi Goldwasser and Shai Halevi (GGH, 1997) did what this demo does: the
            private key is a short, nearly perpendicular basis, the public key a skewed basis of the same lattice. A message is a lattice point plus a small error;
            only the good basis decodes it by Babai’s method. In 1999 Phong Nguyen found a structural weakness that broke most of its published challenge instances.
            NTRU, proposed by Jeffrey Hoffstein, Jill Pipher and Joseph Silverman in 1996 and published in 1998, used lattices with extra structure from polynomial
            rings, and survives in improved forms.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Noisy Equations"
          theme="emerald"
          description={
            <p>
              Slide the error from 0 and watch elimination stop working. Then encrypt your own message bit by bit with Regev’s scheme and raise the error until bits
              flip, and finally agree a 32-byte key with a toy ML-KEM.
            </p>
          }
        />
        <NoisyEquations />
        <DeepDive title="Learning with errors, from Regev to ML-KEM" accentColor="emerald">
          <p>
            <strong>Learning with errors.</strong> Oded Regev introduced the learning with errors problem (LWE) in 2005: given a random matrix A and b = As + e mod q,
            with e small, find s. He proved that solving it on average is at least as hard as approximating worst-case lattice problems for a quantum computer, and
            built the encryption scheme in the second tab: the public key is (A, b), a bit is encrypted by summing a random subset of rows and adding ⌊q/2⌋ for a 1,
            and decryption computes v − ⟨u, s⟩, which is the summed error, possibly plus ⌊q/2⌋. Decryption is correct whenever the summed error is under q/4. Regev
            received the Gödel Prize in 2018 for this work.
          </p>
          <p>
            <strong>Rings and modules.</strong> LWE keys are big: the matrix A has m × n entries. Vadim Lyubashevsky, Chris Peikert and Regev introduced ring-LWE in
            2010, replacing numbers with polynomials in ℤ<sub>q</sub>[X]/(X<sup>n</sup> + 1), so one polynomial stands for a whole structured n × n block. Module-LWE
            sits between the two: a small k × k matrix of such polynomials. Kyber uses n = 256, q = 3329 and k = 2, 3 or 4, so its secret has n·k = 512, 768 or 1024
            coefficients. To shrink ciphertexts it also rounds away low-order bits (compression), which adds a little more error.
          </p>
          <p>
            <strong>Standardisation.</strong> NIST began its post-quantum competition in 2016, selected CRYSTALS-Kyber for key establishment in July 2022, and
            published it as ML-KEM in FIPS 203 in August 2024, with three parameter sets: ML-KEM-512, 768 and 1024, in security categories 1, 3 and 5. ML-KEM-768 has
            a 1,184-byte public key and a 1,088-byte ciphertext, the sizes the toy reproduces. The toy uses the same polynomials, noise, compression and sizes, but
            SHA-256 in place of SHA-3 and SHAKE and a simpler sampling of A, so it is not byte-compatible with FIPS 203.
          </p>
          <p>
            <strong>Failures and the Fujisaki–Okamoto transform.</strong> Because the error is random, decryption can in principle fail; the parameters make the
            probability negligible, far below 2<sup>−100</sup>. The bare scheme is only secure against eavesdroppers: someone who can submit altered ciphertexts and
            watch what happens could learn the key. ML-KEM wraps it in a variant of the transform of Eiichiro Fujisaki and Tatsuaki Okamoto (1999): the encryption
            randomness is derived from the message, and decapsulation re-encrypts what it decrypted and compares. A mismatch, whether from tampering or from a
            decryption failure, yields an unrelated pseudorandom key, as the toy shows when the noise is raised. See also{' '}
            <Link href="/cryptography/the-quantum-threat" className={LINK}>
              The Quantum Threat
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Breaking Small Lattices"
          theme="emerald"
          description={
            <p>
              Pick a size and press Play: LLL shortens the basis until the vector holding the secret appears, then the secret is checked. Raise n until the attack
              fails, and measure in the second tab how the time grows towards ML-KEM-512’s 512 unknowns.
            </p>
          }
        />
        <BreakingSmallLattices />
        <DeepDive title="LLL, BKZ, and why the real sizes hold" accentColor="emerald">
          <p>
            <strong>The embedding.</strong> If As + e ≡ b (mod q) with s and e small, then the vector (e, s, 1) lies in the lattice spanned by the rows (q·unit
            vectors, then one row (−column of A, unit vector) per unknown, then (b, 0, 1)), and it is far shorter than a typical vector of that lattice, whose
            volume is q<sup>m</sup>. Finding an unusually short vector is SVP, so a good enough reduction reveals the secret. This is Ravi Kannan’s embedding technique,
            the primal attack on LWE.
          </p>
          <p>
            <strong>LLL.</strong> Arjen Lenstra, Hendrik Lenstra and László Lovász published their reduction algorithm in 1982, to factor polynomials with rational
            coefficients. It extends Gauss’s two-dimensional reduction: size-reduce each vector against the earlier ones, and swap neighbours when the Lovász
            condition |b<sub>k</sub>*|² ≥ (δ − μ<sub>k,k−1</sub>²)|b<sub>k−1</sub>*|² fails (the starred vectors are the Gram–Schmidt directions). It runs in polynomial time and guarantees a first vector within a factor
            2<sup>(n−1)/2</sup> of the shortest (for δ = 3/4). In practice it does much better, about 1.02<sup>n</sup>, according to experiments by Nicolas Gama and
            Phong Nguyen in 2008, which is why it breaks the small cases here and then stops: the factor grows exponentially with the dimension until the hidden
            vector no longer stands out. The demo uses exact integer arithmetic and δ = 0.99.
          </p>
          <p>
            <strong>Stronger reductions.</strong> Claus Schnorr’s block Korkine–Zolotarev reduction (BKZ) finds shortest vectors exactly in blocks of β dimensions,
            trading time for quality; sieving algorithms solve each block in about 2<sup>0.292β</sup> operations, or 2<sup>0.265β</sup> with known quantum speed-ups.
            The core-SVP method estimates a scheme’s security as the cost of one such block for the β the attack needs, and the full analyses behind FIPS 203 put
            the best known attacks on ML-KEM-512 well beyond 2<sup>100</sup> operations. NIST defines its categories by key search: category 1 is as hard as finding an
            AES-128 key, which its 2016 call for proposals estimated at about 2<sup>143</sup> classical gates.
          </p>
          <p>
            <strong>Quantum computers and other uses.</strong> Shor’s algorithm relies on hidden periodic structure that lattice problems do not seem to have; the
            best quantum attacks known gain only modest, square-root-style speed-ups inside the search. A 2024 claim of a quantum algorithm for these problems was
            retracted after a bug was found. LLL is also a standard tool for breaking other schemes: Don Coppersmith’s method for small roots of polynomials (1996)
            attacks RSA with small exponents or partly known factors, and the hidden number problem of Dan Boneh and Ramarathnam Venkatesan (1996) turns ECDSA
            signatures with slightly biased nonces into a lattice whose short vector is the private key. See also{' '}
            <Link href="/cryptography/elliptic-curves" className={LINK}>
              Elliptic Curves
            </Link>{' '}
            and{' '}
            <Link href="/p-versus-np/cryptography" className={LINK}>
              P versus NP: cryptography
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A lattice has many bases; a short one solves closest-point problems that a skewed one cannot.</li>
          <li>Linear equations mod q are easy; add small errors and they become learning with errors, believed hard.</li>
          <li>ML-KEM is LWE with polynomials: n = 256, q = 3329, and a 1,184-byte public key for ML-KEM-768.</li>
          <li>LLL breaks LWE in dozens of dimensions but not in hundreds, where no attack, classical or quantum, is known to be fast.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
