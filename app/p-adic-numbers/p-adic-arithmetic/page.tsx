'use client';

import { PAdicNumbersPageLayout } from '@/components/PAdicNumbers/PAdicNumbersPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PAdicAddition } from '@/components/PAdicNumbers/PAdicArithmetic/PAdicAddition';
import { PAdicMultiplication } from '@/components/PAdicNumbers/PAdicArithmetic/PAdicMultiplication';
import { FindingInverses } from '@/components/PAdicNumbers/PAdicArithmetic/FindingInverses';

export default function PAdicArithmeticPage() {
  return (
    <PAdicNumbersPageLayout slug="p-adic-arithmetic">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Arithmetic in the p-adic World
        </h2>
        <p className="text-foreground/80">
          p-adic arithmetic is the schoolbook method in base p, except the digits run forever to
          the <strong>left</strong> and the carries never have to stop.
        </p>
      </section>

      {/* Demo 1: p-adic Addition */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          p-adic Addition
        </h2>
        <p className="text-foreground/80 mb-4">
          Enter two integers and step through the addition column by column, watching carries
          move left. Add a positive and a negative number to see the carries ripple on forever.
        </p>
        <PAdicAddition />
        <DeepDive title="Arithmetic in the p-adic World" accentColor="amber">
          <p>
            One of the most surprising facts about p-adic numbers is that their arithmetic works
            almost exactly like ordinary base-p arithmetic -- with one crucial twist. Instead of
            digits extending to the right (as in decimal expansions), p-adic digits extend
            infinitely to the <strong>left</strong>. This means that carries propagate leftward,
            toward higher powers of p, rather than rightward.
          </p>
          <p>
            This simple reversal of direction has profound consequences. Addition and multiplication
            follow the familiar column-by-column algorithms you learned in school, but now they
            produce infinite digit strings. Most remarkably, every integer coprime to p has a
            multiplicative inverse -- an infinite p-adic expansion whose product with the original
            number equals exactly 1.
          </p>
        </DeepDive>
        <DeepDive title="p-adic Addition" accentColor="amber">
          <p>
            Add two integers in their p-adic representation. Step through the algorithm column by
            column: at each position, add the two digits plus any incoming carry, take the result
            mod p to get the output digit, and pass the quotient leftward as the new carry.
          </p>
          <p>
            <strong>Key insight:</strong> p-adic addition is identical to ordinary base-p addition,
            but carries propagate to the left (toward higher powers of p). For negative numbers,
            the digits eventually become p&minus;1 repeating -- just like how &minus;1 in base 10
            would be ...99999 if we allowed infinite digits.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: p-adic Multiplication */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          p-adic Multiplication
        </h2>
        <p className="text-foreground/80 mb-4">
          Enter two integers and step through long multiplication in base p: one shifted partial
          product per digit, then a sum with carries.
        </p>
        <PAdicMultiplication />
        <DeepDive title="p-adic Multiplication" accentColor="amber">
          <p>
            Multiply two integers using the standard long multiplication algorithm in base p.
            Each digit of the second number multiplies the entire first number, producing a
            shifted partial product. The partial products are then summed to give the final result.
          </p>
          <p>
            <strong>Key insight:</strong> Multiplication in Q<sub>p</sub> uses the same
            long-multiplication algorithm as in school arithmetic. Each digit of the result
            depends only on finitely many digits of the inputs, which is why the p-adic product
            is always well-defined -- even for infinite digit strings.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Finding Inverses */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Finding Inverses
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick an n coprime to p and build 1/n one digit at a time. The verification column
          confirms that each new digit is correct to one more power of p.
        </p>
        <FindingInverses />
        <DeepDive title="Finding Inverses" accentColor="amber">
          <p>
            Compute 1/n as a p-adic number by finding digits d<sub>0</sub>, d<sub>1</sub>,
            d<sub>2</sub>, ... one at a time. At each step, choose the digit that makes the
            product n &times; (partial sum) congruent to 1 modulo the next power of p.
            Watch the verification column confirm that each new digit extends the accuracy.
          </p>
          <p>
            <strong>Key insight:</strong> Every integer coprime to p has a p-adic inverse,
            which is an infinite series of digits. The algorithm builds this inverse one digit
            at a time using modular arithmetic -- the digit d<sub>k</sub> is chosen so that
            n &times; (partial sum) &equiv; 1 (mod p<sup>k+1</sup>). This is a concrete instance
            of the general principle that a rational number lies in Z<sub>p</sub> exactly when
            its lowest-terms denominator is not divisible by p.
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
            <strong>Leftward carries</strong> -- addition and multiplication are the base-p
            school algorithms
          </li>
          <li>
            <strong>Digit-by-digit computation</strong> -- each output digit needs only finitely
            many input digits
          </li>
          <li>
            <strong>Universal inverses</strong> -- every integer coprime to p has a p-adic
            inverse
          </li>
          <li>
            <strong>Negative numbers for free</strong> -- their digits eventually repeat
            p&minus;1
          </li>
        </ul>
      </section>
    </PAdicNumbersPageLayout>
  );
}
