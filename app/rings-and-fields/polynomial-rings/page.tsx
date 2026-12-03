'use client';

import { RingsAndFieldsPageLayout } from '@/components/RingsAndFields/RingsAndFieldsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PolynomialDivisionDemo } from '@/components/RingsAndFields/PolynomialDivisionDemo';
import { PolynomialGCDDemo } from '@/components/RingsAndFields/PolynomialGCDDemo';
import { IrreducibilityDemo } from '@/components/RingsAndFields/IrreducibilityDemo';

export default function PolynomialRingsPage() {
  return (
    <RingsAndFieldsPageLayout slug="polynomial-rings">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Polynomial Rings
        </h2>
        <p className="text-foreground/80">
          Polynomials can be divided with remainder, have greatest common divisors, and come in
          &ldquo;prime&rdquo; versions, just like integers. Run the algorithms one step at a time.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Polynomial Long Division
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a problem and press Next Step or Auto Play. Watch the quotient grow term by term
          while the remainder&rsquo;s degree drops below the divisor&rsquo;s.
        </p>
        <PolynomialDivisionDemo />
        <DeepDive title="Polynomial Long Division" accentColor="emerald">
          <p>
            The polynomial ring F[x] over a field F is one of the most important objects in
            algebra. Like the integers, it supports a division algorithm, a Euclidean algorithm
            for computing GCDs, and a notion of irreducibility. Polynomials that cannot be
            factored play the role of prime numbers.
          </p>
          <p>
            Just as integers can be divided with quotient and remainder, so can polynomials.
            Given f(x) and g(x) with g &ne; 0, there exist unique q(x) and r(x) such that
            f = q &middot; g + r with deg(r) &lt; deg(g). Watch the algorithm unfold step by step.
          </p>
          <p>
            <strong>Key insight:</strong> The division algorithm makes F[x] a Euclidean
            domain. This single property implies that F[x] is a PID and a UFD -- every
            polynomial factors uniquely into irreducibles.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Polynomial GCD
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a pair and press Next Step to replace the larger polynomial by a remainder each
          round. The last nonzero remainder is the GCD.
        </p>
        <PolynomialGCDDemo />
        <DeepDive title="Polynomial GCD" accentColor="emerald">
          <p>
            The Euclidean algorithm extends naturally to polynomials. Repeatedly replace the
            larger polynomial by the remainder of dividing by the smaller, until the remainder
            is zero. The last nonzero remainder is the GCD. This algorithm is fundamental to
            factoring polynomials and computing in quotient rings.
          </p>
          <p>
            <strong>Key insight:</strong> Two polynomials are coprime (gcd = 1) if and only
            if they share no common roots in any extension field (equivalently, in an
            algebraic closure). The extended Euclidean algorithm finds polynomials
            s(x) and t(x) such that s &middot; f + t &middot; g = gcd(f, g).
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Irreducibility Testing
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a polynomial and a field, then switch fields and watch the verdict change. Try
          x&sup2;+1 over Q and over F&#x2082;.
        </p>
        <IrreducibilityDemo />
        <DeepDive title="Irreducibility Testing" accentColor="emerald">
          <p>
            An <strong>irreducible polynomial</strong> cannot be factored into polynomials of
            smaller positive degree. Over the rationals, x&sup2; + 1 is irreducible (no real roots),
            but over F&#x2082; it factors as (x+1)&sup2;. Irreducibility depends critically on
            the base field. Test polynomials and see how the same polynomial behaves differently
            over different fields.
          </p>
          <p>
            <strong>Key insight:</strong> A polynomial of degree 2 or 3 is irreducible over
            a field F if and only if it has no roots in F. For degree 4 and higher, having
            no roots is necessary but not sufficient -- one must also check for quadratic factors.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>F[x] supports a division algorithm, making it a Euclidean domain.</li>
          <li>The Euclidean algorithm computes GCDs of polynomials just as for integers.</li>
          <li>Irreducible polynomials are the &quot;primes&quot; of F[x]; factorization is unique.</li>
          <li>Irreducibility depends on the base field -- always specify where you are factoring.</li>
        </ul>
      </section>
    </RingsAndFieldsPageLayout>
  );
}
