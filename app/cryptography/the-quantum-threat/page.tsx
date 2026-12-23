import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CryptographyPageLayout } from '@/components/Cryptography/CryptographyPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FindThePeriod } from '@/components/Cryptography/Quantum/FindThePeriod';
import { WhatBreaksWhatBends } from '@/components/Cryptography/Quantum/WhatBreaksWhatBends';
import { HarvestNow } from '@/components/Cryptography/Quantum/HarvestNow';

export const metadata: Metadata = {
  title: 'The Quantum Threat | Cryptography | MathAtlas',
  description:
    'Shor’s algorithm would break RSA, Diffie–Hellman and elliptic curves; Grover’s only halves key lengths. Find a period the way Shor does, see what breaks and what bends, and follow the falling estimates of the machine needed, as of November 2026.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheQuantumThreatPage() {
  return (
    <CryptographyPageLayout slug="the-quantum-threat">
      <PageHeader title="The Quantum Threat" theme="emerald">
        <p>
          A large enough quantum computer running Shor’s algorithm would break RSA, Diffie–Hellman and elliptic-curve cryptography outright, while Grover’s
          algorithm would only halve the strength of keys for ciphers like AES. No such machine exists yet, but estimates of the size needed keep falling, and
          secrets recorded today could be read once one does.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Find the Period"
          theme="emerald"
          description={
            <p>
              Choose N and a, and watch the powers of a repeat; the period gives the factors, or a reason to try another a. Then switch to the quantum step and
              press Measure: continued fractions read the period off one measurement. Here the period is found by brute force, which takes exponential time in
              general; a quantum computer would find it in polynomial time.
            </p>
          }
        />
        <FindThePeriod />
        <DeepDive title="Why factoring reduces to finding a period" accentColor="emerald">
          <p>
            <strong>Shor’s reduction.</strong> Peter Shor presented his algorithms for factoring and discrete logarithms at FOCS in 1994; the full paper appeared
            in the SIAM Journal on Computing in 1997. The quantum computer is used for one job only: given a coprime to N, find the order r of a modulo N, the least
            r &gt; 0 with a<sup>r</sup> ≡ 1 (mod N). If r is even, (a<sup>r/2</sup> − 1)(a<sup>r/2</sup> + 1) = a<sup>r</sup> − 1 is a multiple of N. When
            a<sup>r/2</sup> ≢ −1, neither bracket is a multiple of N by itself (the first cannot be, because r is the least period), so each shares a proper factor
            with N, and Euclid’s algorithm finds it. For odd N with k ≥ 2 distinct prime factors, at least 1 − 1/2<sup>k−1</sup> ≥ 1/2 of the possible a succeed,
            by the Chinese remainder theorem, so a few random tries are enough. See also{' '}
            <Link href="/number-theory/euclidean" className={LINK}>
              Number Theory: the Euclidean algorithm
            </Link>{' '}
            and{' '}
            <Link href="/number-theory/modular-arithmetic" className={LINK}>
              modular arithmetic
            </Link>
            .
          </p>
          <p>
            <strong>Peaks from periodicity.</strong> The quantum computer puts a register of t qubits into an equal superposition of all x below Q = 2<sup>t</sup>,
            computes a<sup>x</sup> mod N into a second register, and applies the quantum Fourier transform to the first. The amplitude of an outcome y is a sum of
            terms e<sup>2πi·xy/Q</sup> over x in one residue class modulo r; these add up only when yr/Q is close to a whole number k, so the probability is
            concentrated near y ≈ kQ/r. The simulation computes exactly these probabilities, P(y) = (1/Q²) Σ |Σ<sub>k</sub> e<sup>2πi·kry/Q</sup>|², summed over
            the r residue classes. With Q ≥ N², the fraction y/Q lies within 1/(2Q) of k/r, and a classical theorem then guarantees that k/r is a convergent of its
            continued fraction; when gcd(k, r) = 1 the denominator is r. See also{' '}
            <Link href="/quantum/qft" className={LINK}>
              Quantum Computing: the quantum Fourier transform
            </Link>
            ,{' '}
            <Link href="/quantum/shors" className={LINK}>
              Quantum Computing: Shor’s algorithm
            </Link>{' '}
            and{' '}
            <Link href="/number-theory/continued-fractions" className={LINK}>
              Number Theory: continued fractions
            </Link>
            .
          </p>
          <p>
            <strong>Discrete logarithms and curves.</strong> Shor’s paper also solves the discrete logarithm problem, finding x from g<sup>x</sup> mod p, by finding
            a period of the two-variable function (a, b) ↦ g<sup>a</sup>h<sup>−b</sup>. The same idea works in any group where the operation can be computed
            efficiently, including elliptic curves; John Proos and Christof Zalka worked out circuits for the curve case in 2003. So Diffie–Hellman, ECDH, ECDSA and
            Ed25519 fall with RSA.
          </p>
          <p>
            <strong>Cost.</strong> The expensive part is the modular exponentiation, done reversibly: with schoolbook arithmetic it takes on the order of n³ gates for
            an n-bit N, polynomial where the best classical method, the number field sieve, is subexponential. Making a quantum computer reliable enough to run
            billions of gates is the hard part, and why the estimates in the third demo count physical qubits in the hundreds of thousands or more.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Breaks, What Bends"
          theme="emerald"
          description={
            <p>
              Switch the quantum attacker on and off and watch which bars vanish and which only shrink; choose a row for the reason. Then cost Grover’s search:
              slide the key length and the number of machines and see how long AES-128 would hold.
            </p>
          }
        />
        <WhatBreaksWhatBends />
        <DeepDive title="Grover’s limits, and what the standards say" accentColor="emerald">
          <p>
            <strong>Grover’s algorithm.</strong> Lov Grover showed in 1996 that a quantum computer can find one marked item among N with about (π/4)√N queries,
            against N/2 on average classically. For an n-bit key that is about 2<sup>n/2</sup> runs of the cipher, which is why it is said to halve key lengths.
            Charles Bennett, Ethan Bernstein, Gilles Brassard and Umesh Vazirani proved in 1997 that no quantum algorithm can do better for unstructured search, so
            a 256-bit key keeps 128 bits of security against any quantum key search. See also{' '}
            <Link href="/quantum/grovers" className={LINK}>
              Quantum Computing: Grover’s algorithm
            </Link>
            .
          </p>
          <p>
            <strong>Why halving is not the whole story.</strong> Grover’s iterations must run one after another. Splitting the keys among M machines leaves each
            (π/4)√(2<sup>n</sup>/M) iterations, a gain of only √M, while classical search gains the full factor M. Each iteration is itself a whole AES circuit run
            on error-corrected qubits. For hash collisions, Brassard, Høyer and Tapp’s 1998 algorithm needs about 2<sup>n/3</sup> queries in theory, but it also
            needs about as much quantum memory, and Daniel Bernstein argued in 2009 that, once hardware is counted, it is no better than classical parallel collision
            search at about 2<sup>n/2</sup>.
          </p>
          <p>
            <strong>What the standards say.</strong> NIST’s report IR 8547 (final version October 2026) plans to deprecate quantum-vulnerable public-key
            algorithms (RSA, Diffie–Hellman, elliptic curves) after 2030 and disallow them after 2035. It says NIST does not expect to move away from its symmetric
            standards: approved primitives with at least 128 bits of classical security, AES-128 included, are believed to meet Category 1, the lowest of the
            post-quantum security categories, which is defined by the difficulty of AES-128 key search. The NSA’s Commercial National Security Algorithm Suite 2.0
            (September 2022) asks more for national security systems: AES-256, SHA-384 or SHA-512, and the lattice schemes now standardised as ML-KEM-1024 and
            ML-DSA-87. ML-KEM-768 and ML-DSA-65 are NIST Category 3, pegged to AES-192 key search; no quantum attack on them is known beyond generic search. See also{' '}
            <Link href="/cryptography/lattices" className={LINK}>
              Lattices
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Harvest Now, Decrypt Later"
          theme="emerald"
          description={
            <p>
              Set how long your data must stay secret, how long migration takes and when you think a quantum computer arrives, then press Play to watch Eve’s vault
              fill and open. Below, tap the estimates of the machine needed to break RSA-2048 and see how far they have fallen.
            </p>
          }
        />
        <HarvestNow />
        <DeepDive title="Mosca’s inequality, the guidance, and what has been deployed" accentColor="emerald">
          <p>
            <strong>Mosca’s inequality.</strong> Michele Mosca put the problem as a simple inequality, in a paper of 2015: if x is how long data must stay secret, y
            how long it takes to move to quantum-safe cryptography, and z how long until a quantum computer can break today’s public-key cryptography, then x + y
            &gt; z means trouble, because anything recorded during the migration will still matter when it can be read. Nobody knows z; the inequality says that
            if x + y is long, z does not have to be short to matter.
          </p>
          <p>
            <strong>Key exchange first.</strong> An attacker who records an encrypted session today can decrypt it later by breaking the key exchange that set it up.
            Signatures are different: forging one needs the quantum computer at the time the signature is checked, so old signatures stay trustworthy as long as
            verifiers switch before then. That is why browsers and messaging apps moved their key exchange first. The US National Security Memorandum 10 (May 2022)
            set 2035 as the target for moving federal systems; NIST IR 8547 names “harvest now, decrypt later” as one of the main reasons the transition is
            urgent. The UK’s National Cyber Security Centre (March 2025) asks organisations to finish discovery and planning by 2028, the highest-priority
            migration by 2031, and migration of everything by 2035.
          </p>
          <p>
            <strong>Hybrid key exchange, already deployed.</strong> Rather than trust a new scheme alone, deployments combine a classical key exchange with a
            post-quantum one, so an attacker must break both. Signal added PQXDH, combining X25519 with Kyber, in September 2023. Apple announced PQ3 for iMessage
            in February 2024, rolling out with iOS 17.4. Chrome turned on a hybrid of X25519 and Kyber by default on desktop in version 124 (2024) and moved to
            X25519MLKEM768 in version 131; Cloudflare has supported hybrid key agreement on its servers since 2022. See also{' '}
            <Link href="/cryptography/agreeing-in-public" className={LINK}>
              Agreeing in Public
            </Link>{' '}
            for the classical key exchange being replaced.
          </p>
          <p>
            <strong>Reading the estimates.</strong> The estimates count physical qubits under stated assumptions: error rates near one in a thousand, a microsecond
            per error-correction cycle, and enough control to run the whole machine for days. The 2026 figures are preprints. Real devices are not on the same
            footing: IBM’s 1,121-qubit Condor (2023) and Caltech’s array of 6,100 trapped atoms (2025) are physical qubits that have not run a large
            error-corrected computation, while Google’s 105-qubit Willow (2024) showed errors falling as an error-correcting code grew. As of November 2026, the
            largest numbers factored by Shor’s algorithm on quantum hardware are 15 and 21, using circuits simplified with knowledge of the answer; claims of
            larger numbers have used other methods that have not been shown to scale.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Shor turns factoring and discrete logarithms into finding a period, which a quantum computer does in polynomial time.</li>
          <li>RSA, Diffie–Hellman and elliptic curves fall outright; AES and SHA-2 only lose about half their bits to Grover, at best.</li>
          <li>Estimates for breaking RSA-2048 fell from about a billion physical qubits (2012) to under 100,000 (2026 preprint).</li>
          <li>If x + y &gt; z, data sent today is already at risk: record now, decrypt later.</li>
        </ul>
      </SummaryCard>
    </CryptographyPageLayout>
  );
}
