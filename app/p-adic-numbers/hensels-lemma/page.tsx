'use client';

import { PAdicNumbersPageLayout } from '@/components/PAdicNumbers/PAdicNumbersPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { HenselLifting } from '@/components/PAdicNumbers/HenselsLemma/HenselLifting';
import { SquareRootsInQp } from '@/components/PAdicNumbers/HenselsLemma/SquareRootsInQp';
import { BuildingSolutionsDemo } from '@/components/PAdicNumbers/HenselsLemma/BuildingSolutionsDemo';

export default function HenselsLemmaPage() {
  return (
    <PAdicNumbersPageLayout slug="hensels-lemma">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Hensel&apos;s Lemma
        </h2>
        <p className="text-foreground/80">
          Hensel&apos;s Lemma is Newton&apos;s method for p-adic numbers: find a root modulo p,
          and it grows into an exact p-adic root one digit at a time.
        </p>
      </section>

      {/* Demo 1: Hensel Lifting */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hensel Lifting
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a polynomial and a prime, then lift a root mod p to higher and higher precision
          with x<sub>n+1</sub> = x<sub>n</sub> &minus; f(x<sub>n</sub>)/f&apos;(x<sub>n</sub>).
          Watch for the singular case, where the derivative vanishes mod p.
        </p>
        <HenselLifting />
        <DeepDive title="Hensel&apos;s Lemma" accentColor="amber">
          <p>
            In real analysis, <strong>Newton&apos;s method</strong> refines an approximate root of a
            polynomial by iterating x &rarr; x &minus; f(x)/f&apos;(x). Each step roughly doubles
            the number of correct decimal digits. Hensel&apos;s Lemma is the p-adic analog: if you
            can find an approximate root modulo p -- that is, some x<sub>0</sub> with
            f(x<sub>0</sub>) &equiv; 0 (mod p) -- and the derivative f&apos;(x<sub>0</sub>) is
            non-zero mod p, then you can uniquely &quot;lift&quot; this root one p-adic digit at a
            time to obtain a true root in the p-adic integers Z<sub>p</sub>.
          </p>
          <p>
            This is a remarkable bridge between modular arithmetic and p-adic analysis. A simple
            computation mod p -- checking whether an equation has a solution and whether the
            derivative is non-zero -- determines whether a full p-adic solution exists. Each
            lifting step adds one more digit of precision, building the infinite p-adic expansion
            of the root.
          </p>
          <p>
            The condition f&apos;(x<sub>0</sub>) ≢ 0 (mod p) is essential: it guarantees that
            at each level, exactly one of the p possible new digits works. When the derivative
            vanishes mod p (the &quot;singular&quot; case), the lemma does not directly apply, and
            the situation becomes more subtle -- there may be zero, one, or multiple lifts.
          </p>
        </DeepDive>
        <DeepDive title="Hensel Lifting" accentColor="amber">
          <p>
            Choose a polynomial and a prime, then watch Newton&apos;s method in the p-adic world.
            Starting from a root mod p, the lifting formula
            x<sub>n+1</sub> = x<sub>n</sub> &minus; f(x<sub>n</sub>)/f&apos;(x<sub>n</sub>)
            extends the root to higher and higher precision, one digit at a time.
          </p>
          <p>
            <strong>Key insight:</strong> Unlike real Newton&apos;s method, which only converges
            under certain conditions, Hensel lifting always works when the initial derivative
            condition is met. Each step produces exactly one more correct p-adic digit -- the
            convergence is linear and guaranteed, not approximate.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Square Roots in Q_p */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Square Roots in Q<sub>p</sub>
        </h2>
        <p className="text-foreground/80 mb-4">
          The grid shows which integers have square roots in which Q<sub>p</sub>. Click a green
          cell to see the square root&apos;s digits, computed by Hensel lifting.
        </p>
        <SquareRootsInQp />
        <DeepDive title="Square Roots in Q&#8346;" accentColor="amber">
          <p>
            A fundamental application of Hensel&apos;s Lemma: determining which numbers have square
            roots in which p-adic fields. The answer comes down to quadratic residues -- if a is a
            square mod p, then Hensel lifts it to a full square root in Z<sub>p</sub>.
          </p>
          <p>
            <strong>Key insight:</strong> The real numbers have a simple rule: positive numbers
            have square roots, negative numbers do not. Each Q<sub>p</sub> has its own rule based
            on quadratic residues mod p. The number 2, for instance, has a square root in
            Q<sub>7</sub> (since 3&sup2; &equiv; 2 mod 7) but not in Q<sub>5</sub> (since no
            square equals 2 mod 5). Different primes &quot;see&quot; different equations as
            solvable.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Building Solutions Digit by Digit */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Building Solutions Digit by Digit
        </h2>
        <p className="text-foreground/80 mb-4">
          Grow the tree one level at a time: each branch tries all p possible next digits, and
          all but one get pruned.
        </p>
        <BuildingSolutionsDemo />
        <DeepDive title="Building Solutions Digit by Digit" accentColor="amber">
          <p>
            Visualize the digit-by-digit construction as a tree. At each level, we try all p
            possible digits and see which ones extend the solution to one higher power of p.
            Hensel&apos;s Lemma guarantees exactly one digit works per branch.
          </p>
          <p>
            <strong>Key insight:</strong> The tree makes visible why Hensel lifting produces a
            unique solution: at every level, p &minus; 1 of the p candidate digits are pruned,
            leaving exactly one surviving child per branch. The two initial roots mod p (the two
            square roots) each grow into their own infinite p-adic expansion -- these are the
            p-adic analogs of +{'\u221A'}a and &minus;{'\u221A'}a.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>p-adic Newton&apos;s method</strong> -- a root mod p lifts to a root in
            Z<sub>p</sub>, one digit at a time
          </li>
          <li>
            <strong>The derivative condition</strong> -- f&apos;(x<sub>0</sub>) ≢ 0 (mod
            p) makes each lift unique
          </li>
          <li>
            <strong>Modular arithmetic decides solvability</strong> -- one check mod p settles a
            root in Z<sub>p</sub>
          </li>
          <li>
            <strong>Each prime has its own square roots</strong> -- 2 is a square in
            Q<sub>7</sub> but not in Q<sub>5</sub>
          </li>
        </ul>
      </section>
    </PAdicNumbersPageLayout>
  );
}
