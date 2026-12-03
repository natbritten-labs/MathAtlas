'use client';

import { SymmetryPageLayout } from '@/components/Symmetry/SymmetryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { StarPolygonDemo } from '@/components/Symmetry/IslamicPatterns/StarPolygonDemo';
import { IslamicRosetteDemo } from '@/components/Symmetry/IslamicPatterns/IslamicRosetteDemo';
import { CompassConstructionDemo } from '@/components/Symmetry/IslamicPatterns/CompassConstructionDemo';

export default function IslamicPatternsPage() {
  return (
    <SymmetryPageLayout slug="islamic-patterns">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Islamic Geometric Art
        </h2>
        <p className="text-foreground/80">
          With only a compass and a straightedge, artists across the Islamic world built star
          patterns of astonishing intricacy, centuries before mathematicians named the symmetries
          inside them.
        </p>
      </section>

      {/* Demo 1 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Star Polygons &#123;n/k&#125;
        </h2>
        <p className="text-foreground/80 mb-4">
          Move the n and k sliders to connect every k-th of n points on a circle. Notice when you
          get one continuous star and when it splits into several overlapping shapes.
        </p>
        <StarPolygonDemo />
        <DeepDive title="Islamic Geometric Art" accentColor="cyan">
          <p>
            Islamic geometric art represents one of humanity&apos;s greatest achievements in mathematical
            design. From the 8th century onward, artists across the Islamic world developed sophisticated
            techniques for creating intricate geometric patterns using only <strong>compass and
            straightedge</strong>. These patterns encode deep mathematical structure -- wallpaper
            symmetries, star polygons, and even quasicrystalline order -- centuries before Western
            mathematicians formally described these concepts.
          </p>
          <p>
            The decorative programs of the Alhambra, the Topkapi Palace, and the Shah Mosque showcase
            all 17 wallpaper groups, extraordinary star polygon compositions, and interlacing patterns
            of breathtaking complexity.
          </p>
        </DeepDive>
        <DeepDive title="Star Polygons &#123;n/k&#125;" accentColor="cyan">
          <p>
            A <strong>star polygon</strong> &#123;n/k&#125; is formed by placing n points equally spaced on a
            circle and connecting every k-th point. When GCD(n, k) = 1, the result is a single continuous
            path; otherwise, it decomposes into multiple overlapping regular polygons. Star polygons are
            the fundamental building blocks of Islamic geometric patterns.
          </p>
          <p>
            <strong>Key insight:</strong> The star polygon &#123;n/k&#125; is a single closed path if and only
            if GCD(n, k) = 1. When GCD(n, k) = d &gt; 1, the figure decomposes into d separate copies
            of &#123;(n/d)/(k/d)&#125;, successive copies rotated by 1/n of a full turn — for example,
            &#123;10/4&#125; splits into two pentagrams &#123;5/2&#125;. This connects star polygons directly
            to number theory and modular arithmetic.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Islamic Rosette Patterns
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the 6-, 8-, 10-, and 12-fold patterns, and press Show Construction to see
          the polygon grid the stars are built on.
        </p>
        <IslamicRosetteDemo />
        <DeepDive title="Islamic Rosette Patterns" accentColor="cyan">
          <p>
            Rosettes are created by the &quot;polygons in contact&quot; method: inscribe star polygons
            in a grid of regular polygons, then extend the star edges until they meet. The result is an
            interlocking web of stars, petals, and kite-shaped regions that tiles the plane with
            mesmerizing complexity.
          </p>
          <p>
            <strong>Key insight:</strong> The choice of underlying lattice (hexagonal, square, etc.)
            and star polygon order determines the pattern&apos;s symmetry group. 6-fold stars on a
            hexagonal lattice produce p6m symmetry; 8-fold stars on a square lattice produce p4m.
            The lattice and star together fully determine the pattern&apos;s symmetry.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Compass & Straightedge Construction
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the construction with Next and Prev, or press Auto-play. Watch how the
          construction lines lay out a hidden grid for the final pattern.
        </p>
        <CompassConstructionDemo />
        <DeepDive title="Compass & Straightedge Construction" accentColor="cyan">
          <p>
            Follow the traditional construction process step by step. Starting from a single circle,
            each compass arc and straightedge line is placed with geometric precision, gradually
            revealing the pattern hidden within the construction grid. This is how Islamic artisans
            actually created their designs -- no algebra, no coordinates, just compass and ruler.
          </p>
          <p>
            <strong>Key insight:</strong> The construction lines form a &quot;hidden grid&quot; that is
            erased in the final pattern but governs its structure entirely. Master artisans understood
            which intersections to connect and which to ignore, encoding sophisticated geometric
            knowledge in craft tradition rather than formal mathematics.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-cyan-50 to-teal-50 dark:from-cyan-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Star polygons</strong> -- in &#123;n/k&#125;, GCD(n,k) decides whether the star is one path or several
          </li>
          <li>
            <strong>Polygons in contact</strong> -- rosettes come from stars inscribed in a polygon grid
          </li>
          <li>
            <strong>Compass and straightedge</strong> -- two tools, with the geometry carried by craft tradition
          </li>
          <li>
            <strong>All 17 wallpaper groups</strong> -- used in Islamic art long before their classification
          </li>
        </ul>
      </section>
    </SymmetryPageLayout>
  );
}
