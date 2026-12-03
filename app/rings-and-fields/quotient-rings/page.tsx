'use client';

import { RingsAndFieldsPageLayout } from '@/components/RingsAndFields/RingsAndFieldsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CosetBuilderDemo } from '@/components/RingsAndFields/CosetBuilderDemo';
import { PolynomialQuotientDemo } from '@/components/RingsAndFields/PolynomialQuotientDemo';
import { ChineseRemainderDemo } from '@/components/RingsAndFields/ChineseRemainderDemo';

export default function QuotientRingsPage() {
  return (
    <RingsAndFieldsPageLayout slug="quotient-rings">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Quotient Rings
        </h2>
        <p className="text-foreground/80">
          Treat two elements as equal whenever they differ by a member of an ideal, and you get a
          new ring. This one move builds clock arithmetic and finite fields.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Z/nZ as a Quotient
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide n and press Collapse to fold the colored number line into a circle of n residue
          classes.
        </p>
        <CosetBuilderDemo />
        <DeepDive title="Z/nZ as a Quotient" accentColor="emerald">
          <p>
            Given a ring R and an ideal I, the <strong>quotient ring</strong> R/I collects
            elements into cosets: a + I = {'{'}a + i : i &isin; I{'}'}. Two elements are
            &quot;the same&quot; in R/I if their difference belongs to I. This is the ring-theoretic
            analogue of modular arithmetic, and it is the fundamental construction for building
            new rings from old ones.
          </p>
          <p>
            The most familiar quotient ring: Z/(n) = Z/nZ. The integers collapse into n residue
            classes, each a coset of the ideal (n). The arithmetic of Z/nZ is just ordinary
            arithmetic with results reduced modulo n. Watch the number line fold into a circle.
          </p>
          <p>
            <strong>Key insight:</strong> The quotient Z/(n) identifies all integers that
            differ by a multiple of n. The resulting ring has exactly n elements, and its
            structure depends entirely on the prime factorization of n.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Polynomial Quotient Rings
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick an irreducible polynomial over F&#x2082; to build a field from it. Scan the
          multiplication table: every nonzero element has an inverse.
        </p>
        <PolynomialQuotientDemo />
        <DeepDive title="Polynomial Quotient Rings" accentColor="emerald">
          <p>
            The same construction works for polynomial rings. Take F&#x2082;[x] and quotient
            by an irreducible polynomial p(x). The resulting ring F&#x2082;[x]/(p(x)) is a
            finite field! Its elements are polynomials of degree less than deg(p), with
            arithmetic performed modulo p(x). This is how finite fields GF(2&#x207F;) are
            constructed in practice.
          </p>
          <p>
            <strong>Key insight:</strong> Quotienting by an irreducible polynomial is
            exactly analogous to quotienting Z by a prime: both produce fields. The
            irreducible polynomial plays the role of a prime number.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Chinese Remainder Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a pair of moduli and hover over an element of Z/nZ to highlight its pair of
          remainders. No two elements share a pair.
        </p>
        <ChineseRemainderDemo />
        <DeepDive title="The Chinese Remainder Theorem" accentColor="emerald">
          <p>
            When n = pq with gcd(p, q) = 1, the <strong>Chinese Remainder Theorem</strong>
            gives a ring isomorphism Z/nZ &cong; Z/pZ &times; Z/qZ. Every element of Z/nZ
            is uniquely determined by its remainders modulo p and q. This decomposition reveals
            the internal structure of composite moduli.
          </p>
          <p>
            <strong>Key insight:</strong> The CRT is a ring isomorphism, preserving both
            addition and multiplication. It decomposes a complicated ring into simpler
            factors, much like prime factorization decomposes integers.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Quotient rings R/I identify elements that differ by an ideal element.</li>
          <li>Z/nZ is the quotient of Z by the ideal (n); it is a field when n is prime.</li>
          <li>F[x]/(p(x)) is a field when p(x) is irreducible -- this constructs finite fields.</li>
          <li>The CRT decomposes Z/nZ into a product of smaller rings when n factors into coprimes.</li>
        </ul>
      </section>
    </RingsAndFieldsPageLayout>
  );
}
