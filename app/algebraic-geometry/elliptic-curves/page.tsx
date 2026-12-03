import type { Metadata } from 'next';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GroupLawAnimator } from '@/components/AlgebraicGeometry/EllipticCurves/GroupLawAnimator';
import { ParameterSpaceExplorer } from '@/components/AlgebraicGeometry/EllipticCurves/ParameterSpaceExplorer';
import { FiniteFieldElliptic } from '@/components/AlgebraicGeometry/EllipticCurves/FiniteFieldElliptic';

export const metadata: Metadata = {
  title: 'Elliptic Curves & the Group Law | Algebraic Geometry | MathAtlas',
  description:
    'Explore elliptic curves in Weierstrass form, the chord-tangent group law, discriminant, and j-invariant.',
};

export default function EllipticCurvesPage() {
  return (
    <AlgebraicGeometryPageLayout slug="elliptic-curves">
      <PageHeader title="Elliptic Curves & the Group Law" theme="violet">
        <p>
          Draw a line through two points on a cubic curve and it hits a third. That simple fact
          lets you <strong>add</strong> points, turning the curve into a group.
        </p>
      </PageHeader>

      {/* Demo 1: Group Law Animator */}
      <section className="space-y-4">
        <SectionHeader
          title="Elliptic Curve Group Law"
          theme="violet"
          description={
            <p>
              Click the curve to place P and Q, then press &quot;Compute P + Q&quot;. Watch the line
              through them hit a third point R, which is reflected across the x-axis to give P + Q.
            </p>
          }
        />
        <GroupLawAnimator />
        <DeepDive title="The Chord-Tangent Group Law" accentColor="violet">
          <p>
            The <strong>group law</strong> arises from a geometric construction: given two points
            P and Q on the curve, draw the line through them, find the third intersection point
            R with the curve (guaranteed by B&eacute;zout&apos;s theorem), and reflect across
            the x-axis to get P + Q. This &quot;chord-tangent&quot; construction makes the set
            of points on an elliptic curve into an abelian group, with deep applications to
            number theory, cryptography, and the proof of Fermat&apos;s Last Theorem.
          </p>
          <p>
            To add P and Q: draw the line L through them (or the tangent line if P = Q). By
            B&eacute;zout&apos;s theorem, L meets the cubic curve in exactly three points
            (counted with multiplicity): P, Q, and a third point R. Then P + Q is defined as
            the reflection of R across the x-axis, i.e., if R = (x<sub>0</sub>, y<sub>0</sub>),
            then P + Q = (x<sub>0</sub>, -y<sub>0</sub>).
          </p>
          <p>
            The identity element O is the point at infinity [0 : 1 : 0]. The inverse of
            P = (x, y) is -P = (x, -y). Associativity — the hardest axiom to verify — can
            be proved algebraically or via the theory of divisors on curves. Over finite fields
            F<sub>p</sub>, the group E(F<sub>p</sub>) is finite, and the difficulty of the
            <strong> discrete logarithm problem</strong> on these groups is the basis of
            elliptic curve cryptography (ECC).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Parameter Space */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Parameter Space & Discriminant"
          theme="violet"
          description={
            <p>
              Drag the a and b sliders to reshape the curve and move the dot in parameter space.
              On the red curve &Delta; = 0 the cubic picks up a node or cusp and stops being elliptic.
            </p>
          }
        />
        <ParameterSpaceExplorer />
        <DeepDive title="Weierstrass Form, Discriminant, and j-Invariant" accentColor="violet">
          <p>
            An <strong>elliptic curve</strong> is a smooth projective curve of genus 1 with a
            distinguished point O, typically written in <strong>Weierstrass form</strong> as
            y&sup2; = x&sup3; + ax + b. Despite this simple equation, elliptic curves carry
            an extraordinarily rich structure: they are simultaneously algebraic varieties,
            compact Riemann surfaces (complex tori), and abelian groups.
          </p>
          <p>
            The short Weierstrass form y&sup2; = x&sup3; + ax + b defines an elliptic curve
            when the <strong>discriminant</strong> &Delta; = -16(4a&sup3; + 27b&sup2;) is
            nonzero. The condition &Delta; &ne; 0 ensures the curve is smooth — no cusps or
            self-intersections. When &Delta; = 0, the cubic has a repeated root and the curve
            degenerates to a nodal or cuspidal cubic.
          </p>
          <p>
            The <strong>j-invariant</strong> j = -1728(4a)&sup3;/&Delta; classifies elliptic
            curves up to isomorphism over an algebraically closed field: two curves are
            isomorphic if and only if they have the same j-invariant. Every value j &isin; k
            is realized by some elliptic curve. Special values — j = 0 and j = 1728 — correspond
            to curves with extra automorphisms (complex multiplication by cube roots or fourth
            roots of unity).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Finite Field */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Elliptic Curves over Finite Fields"
          theme="violet"
          description={
            <p>
              Choose a prime p and move a and b. Each dot is a solution of y&sup2; &equiv; x&sup3; + ax + b
              (mod p); notice the count always stays close to p + 1.
            </p>
          }
        />
        <FiniteFieldElliptic />
        <DeepDive title="Counting Points: Hasse&apos;s Theorem" accentColor="violet">
          <p>
            Over a finite field 𝔽<sub>p</sub>, an elliptic curve has only finitely many
            points. Each glowing dot is a solution (x, y) to y² ≡ x³ + ax + b (mod p).
            The group order is bounded by Hasse&apos;s theorem: |p + 1 - |E|| ≤ 2√p.
            These finite groups are the foundation of elliptic curve cryptography.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>A line through two points of a cubic meets it in a third, which defines P + Q.</li>
          <li>The curve is smooth, and the group law works, exactly when &Delta; &ne; 0.</li>
          <li>The j-invariant tells elliptic curves apart up to isomorphism.</li>
          <li>Over 𝔽<sub>p</sub> there are finitely many points, which is what cryptography uses.</li>
        </ul>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
