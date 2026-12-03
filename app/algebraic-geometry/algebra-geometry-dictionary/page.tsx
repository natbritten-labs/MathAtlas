import type { Metadata } from 'next';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DictionaryExplorer } from '@/components/AlgebraicGeometry/AlgebraDict/DictionaryExplorer';

export const metadata: Metadata = {
  title: 'The Algebra–Geometry Dictionary | Algebraic Geometry | MathAtlas',
  description:
    'The fundamental correspondence between commutative algebra and geometry: rings ↔ spaces, ideals ↔ subvarieties, prime ideals ↔ irreducible varieties.',
};

export default function AlgebraGeometryDictionaryPage() {
  return (
    <AlgebraicGeometryPageLayout slug="algebra-geometry-dictionary">
      <PageHeader title="The Algebra–Geometry Dictionary" theme="violet">
        <p>
          Every shape in algebraic geometry has an algebraic twin. This page is the phrasebook:
          rings and ideals on one side, curves and points on the other.
        </p>
      </PageHeader>

      {/* Demo: Interactive Dictionary */}
      <section className="space-y-4">
        <SectionHeader
          title="The Dictionary"
          theme="violet"
          description={
            <p>
              Pick an entry to see the algebra on the left and the matching picture on the right.
              Compare the circle with the entry that adds y &minus; x: the variety shrinks to two points.
            </p>
          }
        />
        <DictionaryExplorer />
        <DeepDive title="Polynomial Ring k[x, y] ↔ Affine Plane A²" accentColor="violet">
          <p>
            Algebraic geometry is built on a profound correspondence: <strong>every geometric
            concept has an algebraic counterpart</strong>, and vice versa. This dictionary is
            the Rosetta Stone of the subject — once you internalize it, you can translate
            freely between the language of rings and ideals and the language of curves and
            surfaces.
          </p>
          <p>
            The polynomial ring <code className="mx-1 px-1 bg-secondary rounded">k[x, y]</code> is
            the ring of all polynomial &quot;functions&quot; on the affine plane. Each polynomial
            f(x, y) assigns a value to every point (a, b) in A². The ring structure (addition and
            multiplication) corresponds to pointwise operations on these functions.
          </p>
          <p>
            More generally, <code className="mx-1 px-1 bg-secondary rounded">k[x₁, ..., xₙ]</code> is
            the ring of polynomial functions on affine n-space Aⁿ. This is the starting point:
            the ambient ring encodes the ambient space.{' '}
            <em className="text-module">
              (See: Rings &amp; Fields → Polynomial Rings)
            </em>
          </p>
        </DeepDive>
        <DeepDive title="Ideals I ⊂ k[x, y] ↔ Subvarieties V(I) ⊂ A²" accentColor="violet">
          <p>
            An ideal I = (f₁, ..., fₘ) determines a variety V(I) = {'{'} p ∈ A² : f₁(p) = ··· = fₘ(p) = 0 {'}'}.
            The key reversal: <strong>bigger ideal ⇒ smaller variety</strong>. Adding generators to
            I imposes more equations, so V(I) shrinks.
          </p>
          <div className="bg-muted/50 rounded p-4 font-mono text-sm space-y-1">
            <p><span className="text-module">(0)</span> ⊂ <span className="text-module">(y - x²)</span> ⊂ <span className="text-module">(x, y)</span></p>
            <p className="text-gray-500">↕ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ↕ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ↕</p>
            <p><span className="text-purple-600 dark:text-purple-400">A²</span> &nbsp;⊃ <span className="text-purple-600 dark:text-purple-400">parabola</span> &nbsp;&nbsp;⊃ <span className="text-purple-600 dark:text-purple-400">{'{'} origin {'}'}</span></p>
          </div>
          <p>
            The containment reverses! The zero ideal (0) imposes no constraints, so V((0)) = A²
            (the whole plane). The maximal ideal (x, y) imposes two constraints, cutting down to
            a single point.{' '}
            <em className="text-module">
              (See: Rings &amp; Fields → Ideals)
            </em>
          </p>
        </DeepDive>
        <DeepDive title="Quotient Ring k[x, y] / I(V) ↔ Functions on V" accentColor="violet">
          <p>
            The quotient ring <code className="mx-1 px-1 bg-secondary rounded">k[V] = k[x, y] / I(V)</code> is
            the <strong>coordinate ring</strong> of V — the ring of polynomial functions
            restricted to V. Two polynomials f and g that agree on V (meaning f - g ∈ I(V)) are
            identified in the quotient.
          </p>
          <div className="bg-muted/50 rounded p-4 font-mono text-sm">
            <p className="text-gray-500"># On the circle V(x² + y² - 1):</p>
            <p>k[V] = k[x, y] / (x² + y² - 1)</p>
            <p className="text-gray-500"># In this ring, x² + y² = 1, so:</p>
            <p>x² = 1 - y² &nbsp;&nbsp;<span className="text-gray-500">(geometry constrains algebra)</span></p>
          </div>
          <p>
            The coordinate ring encodes the variety completely: you can recover V from k[V] as
            the set of maximal ideals of k[V]. This is the <strong>spectrum</strong> construction,
            which is the foundation of scheme theory.{' '}
            <em className="text-module">
              (See: Rings &amp; Fields → Quotient Rings)
            </em>
          </p>
        </DeepDive>
        <DeepDive title="Prime Ideals ↔ Irreducible Varieties" accentColor="violet">
          <p>
            An ideal I is <strong>prime</strong> if fg ∈ I implies f ∈ I or g ∈ I. Geometrically,
            V(I) is <strong>irreducible</strong> — it cannot be written as a union of two proper
            subvarieties. This is the algebraic version of &quot;connected in one piece.&quot;
          </p>
          <div className="bg-muted/50 rounded p-4 font-mono text-sm space-y-2">
            <p><span className="text-emerald-500">Prime:</span> (y - x²) → parabola <span className="text-gray-500">(irreducible)</span></p>
            <p><span className="text-red-500">Not prime:</span> (xy) → x-axis ∪ y-axis <span className="text-gray-500">(reducible: xy = 0 ⟹ x = 0 or y = 0)</span></p>
            <p><span className="text-emerald-500">Prime:</span> (x) → y-axis <span className="text-gray-500">(irreducible)</span></p>
          </div>
          <p>
            Maximal ideals are prime ideals that are as large as possible — they correspond to
            individual <strong>points</strong>, the smallest irreducible varieties.{' '}
            <em className="text-module">
              (See: Rings &amp; Fields → Ideals, specifically prime vs. maximal)
            </em>
          </p>
        </DeepDive>
        <DeepDive title="Morphism φ: V → W ↔ Ring Homomorphism φ*: k[W] → k[V]" accentColor="violet">
          <p>
            The correspondence is <em>contravariant</em>: bigger ideals correspond to smaller
            varieties, and a map of varieties going one way induces a ring homomorphism going
            the other way. This reversal is initially confusing but ultimately powerful — it
            lets you use the full machinery of commutative algebra to study geometry.
          </p>
          <p>
            A polynomial map φ: V → W between varieties induces a ring homomorphism
            φ*: k[W] → k[V] going <strong>the other way</strong> — by composition (pullback).
            If g is a function on W, then φ*(g) = g ∘ φ is a function on V.
          </p>
          <div className="bg-muted/50 rounded p-4 font-mono text-sm">
            <p className="text-gray-500"># Map φ: A¹ → parabola, t ↦ (t, t²)</p>
            <p className="text-gray-500"># Pullback φ*: k[x, y]/(y - x²) → k[t]</p>
            <p>φ*(x) = t, &nbsp; φ*(y) = t²</p>
            <p className="text-gray-500"># Direction reverses! φ goes A¹ → V, but φ* goes k[V] → k[A¹]</p>
          </div>
          <p>
            This <strong>contravariance</strong> is the signature feature of algebraic geometry.
            It means that the category of affine varieties is equivalent to the <em>opposite</em> of
            the category of finitely generated reduced k-algebras.{' '}
            <em className="text-module">
              (See: Rings &amp; Fields → Homomorphisms)
            </em>
          </p>
        </DeepDive>
        <DeepDive title="Local Ring at p ↔ Geometry Near a Point p" accentColor="violet">
          <p>
            The <strong>local ring</strong> at a point p is obtained by <em>localizing</em> the
            coordinate ring — allowing division by functions that don&apos;t vanish at p. It
            captures the geometry of V in an infinitesimal neighborhood of p, discarding
            information about the rest of the variety.
          </p>
          <p>
            A point is <strong>smooth</strong> (non-singular) if and only if its local ring is
            a regular local ring — one whose completion is a power series ring k[[x₁, ..., xₙ]]. This
            is the algebraic version of &quot;the variety looks like affine space near p.&quot;
            Singularities are precisely the points where the local ring is <em>not</em> regular.
          </p>
        </DeepDive>
        <DeepDive title="The Complete Dictionary" accentColor="violet">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-foreground/80">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 pr-4 font-medium text-module">Algebra</th>
                  <th className="text-left py-2 font-medium text-purple-700 dark:text-purple-300">Geometry</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs">
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4">k[x₁, ..., xₙ]</td>
                  <td className="py-2">Affine n-space Aⁿ</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4">Ideal I ⊂ k[x₁, ..., xₙ]</td>
                  <td className="py-2">Subvariety V(I) ⊂ Aⁿ</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4">Radical ideal √I</td>
                  <td className="py-2">Variety V(I) (same as V(√I))</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4">Prime ideal</td>
                  <td className="py-2">Irreducible variety</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4">Maximal ideal (x₁-a₁, ..., xₙ-aₙ)</td>
                  <td className="py-2">Point (a₁, ..., aₙ)</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4">Quotient ring k[V] = k[x]/I(V)</td>
                  <td className="py-2">Coordinate ring (functions on V)</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4">Ring homomorphism k[W] → k[V]</td>
                  <td className="py-2">Morphism V → W (contravariant!)</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4">Localization at p</td>
                  <td className="py-2">Infinitesimal neighborhood of p</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4">Regular local ring</td>
                  <td className="py-2">Smooth point</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4">Dimension (Krull dimension)</td>
                  <td className="py-2">Dimension (geometric)</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">Integral domain</td>
                  <td className="py-2">Irreducible variety</td>
                </tr>
              </tbody>
            </table>
          </div>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Polynomials are functions on space; ideals cut out shapes.</li>
          <li>Bigger ideals give smaller varieties.</li>
          <li>Prime ideals give shapes that do not split into pieces; maximal ideals give points.</li>
          <li>Maps between shapes give ring maps in the opposite direction.</li>
        </ul>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
