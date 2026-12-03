'use client';

import { QuantumPageLayout } from '@/components/Quantum/QuantumPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PeriodFinding } from '@/components/Quantum/Shors/PeriodFinding';
import { FactoringDemo } from '@/components/Quantum/Shors/FactoringDemo';
import { RSAConnection } from '@/components/Quantum/Shors/RSAConnection';
import { ScalingComparison } from '@/components/Quantum/Shors/ScalingComparison';

export default function ShorsPage() {
  return (
    <QuantumPageLayout slug="shors">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Breaking Cryptography with Quantum Computers
        </h2>
        <p className="text-foreground/80">
          <strong>Shor&apos;s algorithm</strong> lets a quantum computer factor huge numbers
          quickly &mdash; and the safety of RSA encryption rests on that being hard.
        </p>
      </section>

      {/* Demo 1: Period Finding */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Period Finding: The Heart of Shor&apos;s Algorithm
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick N and a base a, and watch a<sup>x</sup> mod N repeat. That repeat length, the
          period r, is what the quantum computer finds; the factors follow from it.
        </p>
        <PeriodFinding />
        <DeepDive title="Period Finding: The Heart of Shor's Algorithm" accentColor="cyan">
          <p>
            <strong>Shor&apos;s algorithm</strong> (1994) showed that a quantum computer could
            factor large integers in polynomial time — an exponential speedup over the best
            known classical algorithms. Since RSA encryption relies on the difficulty of
            factoring, Shor&apos;s algorithm threatens the security of nearly all current
            public-key cryptography.
          </p>
          <p>
            The key insight: factoring reduces to <strong>period finding</strong>, which
            reduces to the <strong>Quantum Fourier Transform</strong> — a problem quantum
            computers solve efficiently. This connection between number theory and quantum
            physics is one of the most beautiful results in computer science.
          </p>
          <p>
            Given N to factor, pick a random a and compute f(x) = a<sup>x</sup> mod N.
            This function is <strong>periodic</strong> — it repeats with some period r.
            Finding r is hard classically but easy for a quantum computer using QFT.
            Once you know r, simple arithmetic gives the factors. Try different values
            of a and N to see the periodic patterns.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Factoring Step-by-Step */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Factoring Step by Step
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose N and a base a, then click &quot;Next Step →&quot; through the algorithm. Some
          choices of a fail (odd r or trivial factors); just pick another and retry.
        </p>
        <FactoringDemo />
        <DeepDive title="Factoring Step by Step" accentColor="cyan">
          <p>
            Walk through Shor&apos;s algorithm from start to finish. Choose N, pick a random
            base a, use quantum period-finding to get r, then compute gcd(a<sup>r/2</sup>±1, N)
            to extract the factors. Not every choice of a works — if r is odd or gives
            trivial factors, you try again. On average, only a few attempts are needed.
          </p>
          <p>
            <strong>Why does this work?</strong> If a<sup>r</sup> ≡ 1 (mod N) and r is even,
            then (a<sup>r/2</sup> − 1)(a<sup>r/2</sup> + 1) ≡ 0 (mod N). Since neither
            factor is 0 mod N (usually), gcd with N gives a non-trivial factor.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: RSA Connection */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Breaking RSA Encryption
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick two primes p and q to build an RSA key, then click &quot;Run Shor&apos;s Attack&quot;
          to factor N and recover the private key.
        </p>
        <RSAConnection />
        <DeepDive title="Breaking RSA Encryption" accentColor="cyan">
          <p>
            RSA security rests on the assumption that factoring N = p × q is hard when p and
            q are large primes. The public key (e, N) is published; the private key d requires
            knowing φ(N) = (p−1)(q−1), which requires the factors. This demo shows how
            Shor&apos;s algorithm recovers the factors and breaks the encryption.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Scaling Comparison */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Classical vs Quantum Factoring Scaling
        </h2>
        <p className="text-foreground/80 mb-4">
          Hover over the rows to compare classical and quantum factoring times as keys grow.
          For RSA-2048, it is longer than the age of the universe versus minutes.
        </p>
        <ScalingComparison />
        <DeepDive title="Classical vs Quantum Factoring Scaling" accentColor="cyan">
          <p>
            The best classical factoring algorithm (General Number Field Sieve) scales as
            exp(n<sup>1/3</sup>) — sub-exponential but still impossibly slow for large keys.
            Shor&apos;s algorithm scales as n³ — polynomial. For RSA-2048 (the current
            standard), classical factoring would take longer than the age of the universe.
            Shor&apos;s would take minutes on a sufficiently large quantum computer.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-cyan-50 to-red-50 dark:from-cyan-900/20 dark:to-red-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Factoring reduces to finding the period of a<sup>x</sup> mod N, which the QFT does efficiently.</li>
          <li>Classical factoring is sub-exponential; Shor&apos;s is polynomial, O(n³).</li>
          <li>A large enough quantum computer would break RSA, ECC and related cryptography.</li>
          <li>NIST has standardized post-quantum schemes, and the transition is underway.</li>
        </ul>
      </section>
    </QuantumPageLayout>
  );
}
