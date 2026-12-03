'use client';

import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { FieldArithmeticPlayground } from '@/components/GaloisTheory/FieldsAndExtensions/FieldArithmeticPlayground';
import { ExtensionTowerBuilder } from '@/components/GaloisTheory/FieldsAndExtensions/ExtensionTowerBuilder';
import { MinimalPolynomialFinder } from '@/components/GaloisTheory/FieldsAndExtensions/MinimalPolynomialFinder';

export default function FieldsAndExtensionsPage() {
  return (
    <GaloisTheoryPageLayout slug="fields-and-extensions">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Fields &amp; Extensions
        </h2>
        <p className="text-foreground/80">
          Start with the rational numbers, add one new number such as the square root of 2, and you
          get a bigger number system. Do arithmetic in these extensions, then stack them into
          towers.
        </p>
      </section>

      {/* Demo 1 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Field Arithmetic Playground
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick d, enter two elements a + b·√d, and try x + y, x · y, and x<sup>-1</sup>. Multiply (1 +
          √2)(1 - √2) and watch the irrational parts cancel.
        </p>
        <FieldArithmeticPlayground />
        <DeepDive title="Field Arithmetic Playground" accentColor="purple">
          <p>
          A <strong>field extension</strong> is built by starting with a base field (like the
          rationals Q) and adjoining new elements — typically roots of polynomials. The resulting
          larger field inherits all the arithmetic of Q, plus the new element and everything you
          can build from it. Understanding these extensions is the foundation of Galois theory.
          </p>
          <p>
          Elements of Q(√d) look like a + b·√d. Addition is straightforward.
          Multiplication uses the key relation: √d · √d = d. Try multiplying
          (1 + √2)(1 - √2) to see how the irrational parts cancel.
          </p>
          <p>
            <strong>Key insight:</strong> The relation (√d)<sup>2</sup> = d is exactly the minimal
            polynomial x<sup>2</sup> - d = 0 at work. Every element of Q(√d) can be written uniquely
            as a + b·√d, making {'{'}1, √d{'}'} a basis for Q(√d) as a vector space
            over Q. The dimension of this vector space is the <strong>degree</strong> of the extension.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Extension Tower Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Press the Adjoin buttons to stack extensions on top of Q, and use Undo to back up. Notice
          that the total degree multiplies at each step rather than adding.
        </p>
        <ExtensionTowerBuilder />
        <DeepDive title="Extension Tower Builder" accentColor="purple">
          <p>
          Build a tower of field extensions by successively adjoining elements. The <strong>tower
          law</strong> says that degrees multiply: [E:F] = [E:K] * [K:F]. Watch the total degree
          grow as each new element is adjoined.
          </p>
          <p>
            <strong>Key insight:</strong> Adjoining √2 to Q gives degree 2. Adjoining √3
            on top gives another factor of 2 (since √3 is not in Q(√2)), for total
            degree 4. But adjoining √6 on top of Q(√2, √3) gives degree 1 — it
            is already there as √2 · √3. This is why the tower law is multiplicative,
            not additive.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Minimal Polynomial Finder
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose an element to see its minimal polynomial and its conjugates plotted. Notice that
          the number of conjugates matches the degree of the polynomial.
        </p>
        <MinimalPolynomialFinder />
        <DeepDive title="Minimal Polynomial Finder" accentColor="purple">
          <p>
          Every algebraic number has a unique <strong>minimal polynomial</strong> over Q: the
          lowest-degree monic polynomial with rational coefficients that it satisfies. The degree
          of this polynomial equals the degree of the field extension. Its other roots are the
          <strong> conjugates</strong> of the original element.
          </p>
          <p>
            <strong>Key insight:</strong> The conjugates of √2 + √3 are ±√2 ± √3
            (four values), giving a minimal polynomial of degree 4. This is because any automorphism
            of Q(√2, √3)/Q can independently flip the signs of √2 and √3,
            producing four distinct conjugates.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Field extensions</strong> — adjoin a root and get a vector space over the base field</li>
          <li><strong>Tower law</strong> — degrees multiply: [E:F] = [E:K][K:F]</li>
          <li><strong>Minimal polynomial</strong> — its degree equals the degree of the extension</li>
          <li><strong>Conjugates</strong> — its other roots, which automorphisms swap among</li>
        </ul>
      </section>
    </GaloisTheoryPageLayout>
  );
}
