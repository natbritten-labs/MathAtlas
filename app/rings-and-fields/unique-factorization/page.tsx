'use client';

import { RingsAndFieldsPageLayout } from '@/components/RingsAndFields/RingsAndFieldsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { GaussianIntegerDemo } from '@/components/RingsAndFields/GaussianIntegerDemo';
import { FactorizationFailureDemo } from '@/components/RingsAndFields/FactorizationFailureDemo';
import { NormDivisibilityDemo } from '@/components/RingsAndFields/NormDivisibilityDemo';

export default function UniqueFactorizationPage() {
  return (
    <RingsAndFieldsPageLayout slug="unique-factorization">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Unique Factorization
        </h2>
        <p className="text-foreground/80">
          In the integers, every number breaks into primes in exactly one way. Step into other
          number systems and watch that guarantee hold, and then break.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Gaussian Integer Lattice
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any lattice point to see its norm and whether it is a Gaussian prime. Use the
          presets to watch 5 split, 2 ramify, and 3 stay prime.
        </p>
        <GaussianIntegerDemo />
        <DeepDive title="The Gaussian Integer Lattice" accentColor="emerald">
          <p>
            In Z, every integer factors uniquely into primes. We take this for granted, but
            it is a special property called <strong>unique factorization</strong>, and many
            rings lack it. A ring where every element factors uniquely into irreducibles is
            called a <strong>unique factorization domain</strong> (UFD).
          </p>
          <p>
            The <strong>Gaussian integers</strong> Z[i] = {'{'}a + bi : a, b &isin; Z{'}'}
            form a lattice in the complex plane. They are a Euclidean domain (hence a UFD),
            and their primes have a geometric characterization. Ordinary primes behave in three
            ways: some split into two Gaussian primes, some ramify, and some stay prime.
          </p>
          <p>
            <strong>Key insight:</strong> A prime p in Z splits in Z[i] if p &equiv; 1 (mod 4),
            ramifies if p = 2, and stays prime (inert) if p &equiv; 3 (mod 4). This trichotomy
            connects number theory to the geometry of the complex plane.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          When Factorization Fails
        </h2>
        <p className="text-foreground/80 mb-4">
          Here 6 factors into irreducibles in two different ways. Click each factor to see why it
          cannot be broken down further.
        </p>
        <FactorizationFailureDemo />
        <DeepDive title="When Factorization Fails" accentColor="emerald">
          <p>
            In Z[&radic;-5], the number 6 has two genuinely different factorizations:
            6 = 2 &times; 3 = (1+&radic;-5)(1-&radic;-5). All four factors are irreducible,
            but 2 is <strong>not prime</strong>: it divides the product (1+&radic;-5)(1-&radic;-5)
            without dividing either factor. This is the hallmark of non-unique factorization.
          </p>
          <p>
            <strong>Key insight:</strong> In a UFD, every irreducible element is prime. In
            Z[&radic;-5], irreducible elements are not necessarily prime, and this gap is
            exactly why unique factorization fails. The fix is to use ideals instead -- ideal
            factorization is always unique in Dedekind domains.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Norm and Divisibility
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide a and b to choose a Gaussian integer and watch its norm. Check that norms multiply:
          N(&alpha;&beta;) = N(&alpha;)N(&beta;).
        </p>
        <NormDivisibilityDemo />
        <DeepDive title="Norm and Divisibility" accentColor="emerald">
          <p>
            The <strong>norm</strong> N(a+bi) = a&sup2; + b&sup2; is a multiplicative function
            from Z[i] to Z: N(&alpha;&beta;) = N(&alpha;)N(&beta;). This makes it a powerful
            tool for studying divisibility. If N(&alpha;) is prime in Z, then &alpha; must be
            irreducible (and prime) in Z[i]. The norm reduces questions about Gaussian integers
            to questions about ordinary integers.
          </p>
          <p>
            <strong>Key insight:</strong> Multiplicative norms are the primary tool for
            proving irreducibility in algebraic number rings. If no element has a given norm
            value, then no factorization of that size exists.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Z[i] is a UFD; primes of Z split, ramify, or stay inert depending on their residue mod 4.</li>
          <li>Z[&radic;-5] is not a UFD: 6 has two distinct irreducible factorizations.</li>
          <li>The distinction between irreducible and prime is the key to understanding factorization failure.</li>
          <li>Multiplicative norms reduce divisibility questions to ordinary integer arithmetic.</li>
        </ul>
      </section>
    </RingsAndFieldsPageLayout>
  );
}
