'use client';

import { RingsAndFieldsPageLayout } from '@/components/RingsAndFields/RingsAndFieldsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { GFpCalculatorDemo } from '@/components/RingsAndFields/GFpCalculatorDemo';
import { GFpnConstructorDemo } from '@/components/RingsAndFields/GFpnConstructorDemo';
import { FrobeniusMapDemo } from '@/components/RingsAndFields/FrobeniusMapDemo';

export default function FiniteFieldsPage() {
  return (
    <RingsAndFieldsPageLayout slug="finite-fields">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Finite Fields
        </h2>
        <p className="text-foreground/80">
          There is a field with 4 elements and one with 27, but none with 6. Build finite fields
          from scratch and watch the map x &rarr; x&#x1D56; shuffle their elements.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          GF(p) Arithmetic
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a prime and switch between the addition and multiplication tables. Watch the powers
          of the primitive element g sweep through every nonzero element.
        </p>
        <GFpCalculatorDemo />
        <DeepDive title="GF(p) Arithmetic" accentColor="emerald">
          <p>
            A <strong>finite field</strong> (or Galois field) GF(q) exists if and only if q is
            a prime power p&#x207F;. For each prime power there is exactly one finite field
            (up to isomorphism). GF(p) = Z/pZ is the simplest case. For n &gt; 1, GF(p&#x207F;)
            is constructed by quotienting F&#x209A;[x] by an irreducible polynomial of degree n.
          </p>
          <p>
            The field GF(p) is simply Z/pZ: integers modulo a prime. Its multiplicative group
            GF(p)* is cyclic of order p-1, meaning some element g generates all nonzero elements
            as powers g, g&sup2;, ..., g&#x1D56;&#x207B;&#x00B9; = 1. This generator is
            called a <strong>primitive element</strong>.
          </p>
          <p>
            <strong>Key insight:</strong> The multiplicative group of any finite field is
            cyclic. This fundamental fact underlies discrete logarithm cryptography and
            the construction of extension fields.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Constructing GF(p&#x207F;)
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a field to see the irreducible polynomial that builds it and its arithmetic tables.
          Check that every nonzero element has an inverse.
        </p>
        <GFpnConstructorDemo />
        <DeepDive title="Constructing GF(p&#x207F;)" accentColor="emerald">
          <p>
            To build GF(p&#x207F;), take an irreducible polynomial of degree n over GF(p)
            and form the quotient GF(p)[x]/(irreducible). The elements are polynomials of
            degree &lt; n, and arithmetic is performed modulo the irreducible. Different
            irreducible polynomials give isomorphic fields.
          </p>
          <p>
            <strong>Key insight:</strong> GF(4) is NOT Z/4Z. It is F&#x2082;[x]/(x&sup2;+x+1),
            a field with four elements where every nonzero element has an inverse. Z/4Z has
            zero divisors (2 &times; 2 = 0) and is not a field.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Frobenius Automorphism
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a field and hover over an element to highlight its orbit under x &rarr; x&#x1D56;.
          The outlined fixed points are the prime field GF(p).
        </p>
        <FrobeniusMapDemo />
        <DeepDive title="The Frobenius Automorphism" accentColor="emerald">
          <p>
            The map &phi;: x &rarr; x&#x1D56; is an automorphism of GF(p&#x207F;) that fixes
            GF(p) pointwise. The Frobenius generates the Galois group
            Gal(GF(p&#x207F;)/GF(p)) &cong; Z/nZ. Its orbits reveal the subfield structure
            and connect finite field theory to Galois theory.
          </p>
          <p>
            <strong>Key insight:</strong> The Frobenius automorphism has order n, and its
            fixed field is exactly GF(p). The subfields of GF(p&#x207F;) correspond to
            divisors of n, matching the subgroups of the cyclic Galois group.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Finite fields exist for every prime power order and are unique up to isomorphism.</li>
          <li>GF(p) = Z/pZ; GF(p&#x207F;) is constructed via irreducible polynomials over GF(p).</li>
          <li>The multiplicative group of any finite field is cyclic.</li>
          <li>The Frobenius map generates the Galois group and reveals the subfield lattice.</li>
        </ul>
      </section>
    </RingsAndFieldsPageLayout>
  );
}
