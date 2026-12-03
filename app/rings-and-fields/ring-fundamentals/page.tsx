'use client';

import { RingsAndFieldsPageLayout } from '@/components/RingsAndFields/RingsAndFieldsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { RingAxiomCheckerDemo } from '@/components/RingsAndFields/RingAxiomCheckerDemo';
import { ZModNTablesDemo } from '@/components/RingsAndFields/ZModNTablesDemo';
import { RingExamplesDemo } from '@/components/RingsAndFields/RingExamplesDemo';

export default function RingFundamentalsPage() {
  return (
    <RingsAndFieldsPageLayout slug="ring-fundamentals">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          What Is a Ring?
        </h2>
        <p className="text-foreground/80">
          Integers, clock arithmetic, matrices, and polynomials all let you add and multiply.
          A <strong>ring</strong> is the rulebook they share, and the interesting part is which
          rules each one breaks.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Ring Axiom Checker
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a structure and read down its axiom checklist. Notice which ones lack a
          multiplicative identity, and which one&rsquo;s multiplication depends on order.
        </p>
        <RingAxiomCheckerDemo />
        <DeepDive title="Ring Axiom Checker" accentColor="emerald">
          <p>
            A <strong>ring</strong> is a set equipped with two operations -- addition and
            multiplication -- satisfying a list of axioms. Rings generalize the integers:
            you can add, subtract, and multiply, but not necessarily divide. Some rings are
            commutative, some have a multiplicative identity, and some have zero divisors
            (nonzero elements whose product is zero).
          </p>
          <p>
            Not every algebraic structure is a ring. Select different examples and see which
            axioms they satisfy. The even integers 2Z form a ring without unity. The 2&times;2
            matrices over Z/2Z form a non-commutative ring. Understanding what can fail
            sharpens the definition.
          </p>
          <p>
            <strong>Key insight:</strong> A ring must be an abelian group under addition
            and a monoid (or semigroup) under multiplication, with distributivity linking
            the two operations. Dropping any axiom gives a different algebraic structure.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Z/nZ Arithmetic Tables
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide n and toggle between addition and multiplication. Compare a prime n with a composite
          one, where nonzero entries multiply to 0.
        </p>
        <ZModNTablesDemo />
        <DeepDive title="Z/nZ Arithmetic Tables" accentColor="emerald">
          <p>
            The integers modulo n form the most important family of rings. When n is prime,
            Z/nZ is a field -- every nonzero element has a multiplicative inverse. When n is
            composite, zero divisors appear: nonzero elements whose product is zero. Toggle
            between addition and multiplication to see both structures.
          </p>
          <p>
            <strong>Key insight:</strong> Z/nZ is a field if and only if n is prime. The
            zero divisors of Z/nZ are exactly the elements that share a common factor with n.
            The units (invertible elements) are those coprime to n.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Ring Examples Gallery
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a ring to expand its card and compare the property badges. Look for the field and
          for the ring with zero divisors.
        </p>
        <RingExamplesDemo />
        <DeepDive title="Ring Examples Gallery" accentColor="emerald">
          <p>
            Rings come in many flavors. The integers Z are the prototypical commutative ring
            with unity. The rationals Q go further and form a field. The Gaussian integers
            Z[i] live in the complex plane. The polynomial ring Z[x] contains infinite objects.
            Compare their properties side by side.
          </p>
          <p>
            <strong>Key insight:</strong> The hierarchy matters: every field is an integral
            domain, every integral domain is a commutative ring with unity, but the converses
            fail. Z/6Z has unity and is commutative, but it is not a domain (2 &times; 3 = 0).
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A ring has addition (abelian group) and multiplication (distributes over addition).</li>
          <li>Zero divisors, units, commutativity, and unity are the key properties that distinguish rings.</li>
          <li>Z/nZ is a field exactly when n is prime; otherwise it has zero divisors.</li>
          <li>Fields &sub; integral domains &sub; commutative rings with unity &sub; rings.</li>
        </ul>
      </section>
    </RingsAndFieldsPageLayout>
  );
}
