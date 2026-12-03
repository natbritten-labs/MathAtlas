import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SeifertSurfaceBuilder } from '@/components/Topology/SeifertSurfaceBuilder';
import { KnotGenusCalculator } from '@/components/Topology/KnotGenusCalculator';
import { FiberedKnotsExplorer } from '@/components/Topology/FiberedKnotsExplorer';
import { HyperbolicGeometry } from '@/components/Topology/HyperbolicGeometry';

export const metadata: Metadata = {
  title: 'Advanced Topics | Topology & Knot Theory',
  description:
    'Explore advanced topics: Seifert surfaces, knot genus, fibered knots, and hyperbolic geometry.',
};

export default function AdvancedTopicsPage() {
  return (
    <TopologyPageLayout slug="advanced-topics">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Frontiers of Knot Theory
        </h2>
        <p className="text-foreground/80">
          Every knot is the edge of a surface, and most knots carry a hidden hyperbolic
          geometry. These ideas link knot theory to the deepest results in 3D topology.
        </p>
      </section>

      {/* Demo 1: Seifert Surface Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Seifert Surface Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a knot and press Run. Watch its crossings get smoothed into circles, the circles
          become stacked disks, and twisted bands join them into one surface. Click a crossing
          to switch it, or draw your own knot.
        </p>
        <SeifertSurfaceBuilder />
        <DeepDive title="Seifert Surface Builder" accentColor="purple">
          <p>
            A <strong>Seifert surface</strong> is a connected, orientable surface whose boundary is
            the knot. Seifert proved in 1934 that every knot has one, and his proof is the
            algorithm in the demo. First, orient the knot. At each crossing, cut both strands and
            reconnect the four ends the only way that keeps the arrows consistent. This leaves
            disjoint oriented <strong>Seifert circles</strong>. Fill each circle with a disk,
            stacking nested circles at different heights so the disks never meet. Finally, put
            the crossings back as <strong>half-twisted bands</strong> joining the disks. Each
            band&apos;s twist follows its crossing, so the band&apos;s edges cross with the
            correct strand on top.
          </p>
          <p>
            The surface is orientable because each disk&apos;s orientation comes from its circle,
            and every band joins its two disks so that they agree. That is why gold (the side from
            which the boundary runs counterclockwise) never meets blue. The surface has one disk
            per circle and one band per crossing, so its Euler characteristic is
            χ = s − n. A connected orientable surface with one boundary circle has χ = 1 − 2g, so
            its genus is g = (n − s + 1)/2.
          </p>
          <p>
            The <strong>genus of a knot</strong> is the smallest genus of any Seifert surface it
            bounds. The algorithm&apos;s surface depends on the diagram and need not be the
            smallest. For a reduced <strong>alternating</strong> diagram it is minimal, a theorem
            of Crowell and Murasugi (1958–59). All the table presets are drawn that way. The closed
            braid of 5₂ uses 6 crossings and 3 circles, so it gives genus 2, but 5₂ has genus 1.
            Switching one crossing of the trefoil gives a 3-crossing diagram of the unknot, which
            bounds a disk. Seifert&apos;s algorithm still builds a genus-1 surface from it.
          </p>
          <p>
            The readouts use the <strong>Alexander polynomial</strong> Δ(t), computed from the
            diagram&apos;s Wirtinger presentation. Half the span of Δ is a lower bound for the
            knot&apos;s genus, so when the surface reaches that bound it is certainly minimal.
            Every non-trivial knot with at most 10 crossings has Δ ≠ 1. Δ also tells apart all
            knots up to 7 crossings, except that it cannot see mirror images or tell the granny
            knot from the square knot. The demo names a knot only when one of
            those facts settles it. Freehand drawings are made alternating, and the PD code below
            the demo follows the Knot Atlas convention.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Knot Genus Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Knot Genus Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a knot to see its genus beside its crossing number and unknotting number. Only
          the unknot has genus 0.
        </p>
        <KnotGenusCalculator />
        <DeepDive title="Knot Genus Calculator" accentColor="purple">
          <p>
            The <strong>genus</strong> g(K) is the minimal genus among all Seifert surfaces spanning
            the knot. It measures knot complexity: g(K) = 0 if and only if K is the unknot, and
            genus is additive under connected sum.
          </p>
          <p>
            <strong>Key insight:</strong> The genus connects several invariants. The crossing
            number gives an upper bound g(K) &le; (c(K)-1)/2, while the Alexander polynomial
            degree gives a lower bound. Computing exact genus remains difficult in general.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Fibered Knots Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Fibered Knots: Turning the Pages
        </h2>
        <p className="text-foreground/80 mb-4">
          Press play to turn the pages of a torus knot&apos;s open book. Each page is a Seifert
          surface, and the pages sweep through all of space. Follow the pink point to see where a
          full turn takes it.
        </p>
        <FiberedKnotsExplorer />
        <DeepDive title="Fibered Knots: Turning the Pages" accentColor="purple">
          <p>
            A knot K is <strong>fibered</strong> if its complement S³ − K is swept out by a circle&apos;s
            worth of disjoint Seifert surfaces, the <em>pages</em> or <em>fibers</em>, all sharing
            the knot as their edge. Following the pages once around the circle brings each page back
            to itself by a map called the <strong>monodromy</strong>. A fiber is always a
            minimal-genus Seifert surface.
          </p>
          <p>
            For torus knots, Milnor&apos;s construction (1968) gives the pages exactly. On the
            3-sphere |z|² + |w|² = 1, the polynomial f = z<sup>p</sup> + w<sup>q</sup> vanishes on
            the (p, q) torus knot, and the pages are the sets where arg f is constant. The demo
            computes the page arg f = 0 by marching cubes and draws it by stereographic projection.
            It then turns the pages with the symmetry (z, w) ↦ (e<sup>iqφ</sup>z, e<sup>ipφ</sup>w),
            which multiplies f by e<sup>ipqφ</sup>. One full turn is a rotation of order pq, so
            the monodromy is periodic. Each page has genus (p − 1)(q − 1)/2: 1 for the trefoil, 2
            for the cinquefoil and 3 for T(3, 4).
          </p>
          <p>
            <strong>Key insight:</strong> Stallings&apos; theorem (1962) gives a purely algebraic
            test: a knot is fibered if and only if the commutator subgroup of its knot group is
            finitely generated. A fibered knot&apos;s Alexander polynomial must be monic (leading
            coefficient ±1), so 5₂, with Δ = 2t − 3 + 2t⁻¹, is not fibered. The figure-eight
            knot is fibered too, but its monodromy is pseudo-Anosov rather than periodic. It is
            the Anosov map of the punctured torus given by the matrix (2 1; 1 1), and there is no
            polynomial formula as simple as Milnor&apos;s for its pages.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Hyperbolic Geometry */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hyperbolic Geometry &amp; Thurston&apos;s Classification
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a knot to see whether it is a torus, satellite, or hyperbolic knot, and compare
          hyperbolic volumes. The figure-eight has the smallest.
        </p>
        <HyperbolicGeometry />
        <DeepDive title="Hyperbolic Geometry &amp; Thurston&apos;s Classification" accentColor="purple">
          <p>
            By <strong>Thurston&apos;s classification</strong>, every knot is of exactly one of
            three types: a torus knot, a satellite knot, or a hyperbolic knot, whose complement
            admits a complete hyperbolic metric. Remarkably, most knots are hyperbolic, and the
            hyperbolic volume is a powerful, computable invariant.
          </p>
          <p>
            <strong>Key insight:</strong> The figure-eight knot has the smallest hyperbolic volume
            of any knot (~2.02988). By Mostow rigidity, the hyperbolic structure is unique, so
            the volume is a well-defined invariant -- though distinct knots (such as mutant
            pairs) can share the same volume.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            Seifert&apos;s algorithm turns any knot diagram into an orientable surface bounded by
            the knot, with genus (n − s + 1)/2.
          </li>
          <li>
            That surface depends on the diagram: alternating diagrams give a minimal one, but
            others can add extra genus.
          </li>
          <li>Knot genus is 0 only for the unknot and adds under connected sum.</li>
          <li>
            A fibered knot&apos;s complement is swept out by Seifert surfaces turning around a
            circle, like the pages of a book.
          </li>
          <li>Most knots are hyperbolic, and their hyperbolic volume is an invariant.</li>
        </ul>
      </section>
    </TopologyPageLayout>
  );
}
