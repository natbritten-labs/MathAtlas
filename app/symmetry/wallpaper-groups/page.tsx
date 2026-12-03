'use client';

import { SymmetryPageLayout } from '@/components/Symmetry/SymmetryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { WallpaperGalleryDemo } from '@/components/Symmetry/WallpaperGroups/WallpaperGalleryDemo';
import { WallpaperPainterDemo } from '@/components/Symmetry/WallpaperGroups/WallpaperPainterDemo';
import { LatticeExplorerDemo } from '@/components/Symmetry/WallpaperGroups/LatticeExplorerDemo';

export default function WallpaperGroupsPage() {
  return (
    <SymmetryPageLayout slug="wallpaper-groups">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Wallpaper Groups
        </h2>
        <p className="text-foreground/80">
          Every pattern that repeats in two directions, from bathroom tiles to crystal structures,
          has one of exactly 17 kinds of symmetry.
        </p>
      </section>

      {/* Demo 1 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The 17 Wallpaper Groups
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any pattern to enlarge it with its fundamental domain highlighted, then press Back
          to Gallery. All 17 start from the same lopsided motif.
        </p>
        <WallpaperGalleryDemo />
        <DeepDive title="Wallpaper Groups" accentColor="cyan">
          <p>
            A <strong>wallpaper group</strong> is the symmetry group of a pattern that repeats in two
            independent directions, tiling the entire plane. One of the great theorems of crystallography
            states that there are exactly <strong>17 distinct wallpaper groups</strong>. Every repeating
            2D pattern -- from bathroom tiles to medieval mosaics to atomic crystal structures -- falls
            into one of these 17 categories.
          </p>
          <p>
            This classification was completed by Fedorov in 1891 and independently by Polya in 1924.
            Remarkably, all 17 groups appear in the decorative arts of the Alhambra palace in Granada,
            created centuries before the mathematical classification existed.
          </p>
        </DeepDive>
        <DeepDive title="The 17 Wallpaper Groups" accentColor="cyan">
          <p>
            A gallery of all 17 wallpaper groups, each generated from the same asymmetric motif.
            Click any pattern to see it enlarged with its fundamental domain highlighted. Notice how
            the same base shape produces 17 entirely different tilings through different symmetry operations.
          </p>
          <p>
            <strong>Key insight:</strong> The 17 groups are constrained by the crystallographic
            restriction: only 2-fold, 3-fold, 4-fold, and 6-fold rotational symmetries are compatible
            with translational periodicity. This is why 5-fold and 7-fold symmetric wallpaper patterns
            are impossible (but quasicrystals can achieve 5-fold -- see the Penrose tilings lesson).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Wallpaper Painter
        </h2>
        <p className="text-foreground/80 mb-4">
          Paint inside the dashed fundamental domain and watch your strokes copy across the plane.
          Switch groups to see the same drawing turn into very different patterns, from p1 to p6m.
        </p>
        <WallpaperPainterDemo />
        <DeepDive title="Wallpaper Painter" accentColor="cyan">
          <p>
            Paint inside a fundamental domain and watch your design replicate across the plane according
            to the selected wallpaper group. Try different groups to see how the same drawing can produce
            dramatically different overall patterns -- from simple translations (p1) to the full hexagonal
            symmetry of p6m.
          </p>
          <p>
            <strong>Key insight:</strong> The fundamental domain is the smallest region that generates
            the entire pattern under the group action. For p1, it is a full parallelogram. For p6m
            (the most symmetric group), it is a tiny triangle -- 1/12 of the hexagonal unit cell.
            More symmetry means a smaller fundamental domain and more copies per unit cell.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Lattices & Symmetry Elements
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a lattice type and see which mirror lines, glide axes, and rotation centers it
          allows. Notice that more lattice symmetry permits more wallpaper groups.
        </p>
        <LatticeExplorerDemo />
        <DeepDive title="Lattices & Symmetry Elements" accentColor="cyan">
          <p>
            Every wallpaper pattern is built on one of 5 <strong>Bravais lattice</strong> types:
            oblique, rectangular, centered rectangular, square, and hexagonal. Each lattice constrains
            which symmetries are possible. Explore how mirror lines, glide reflections, and rotation
            centers are arranged on each lattice type.
          </p>
          <p>
            <strong>Key insight:</strong> The oblique lattice (most general) supports only p1 and p2.
            The rectangular lattice adds mirror lines, enabling pm, pg, pmm, pmg, pgg. The square
            lattice allows 4-fold rotations (p4, p4m, p4g). The hexagonal lattice unlocks 3-fold and
            6-fold symmetries (p3, p3m1, p31m, p6, p6m). More lattice symmetry = more wallpaper groups.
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
            <strong>Exactly 17 wallpaper groups</strong> -- every 2D repeating pattern belongs to one (Fedorov, 1891)
          </li>
          <li>
            <strong>Crystallographic restriction</strong> -- only rotation orders 1, 2, 3, 4, and 6 can repeat
          </li>
          <li>
            <strong>5 Bravais lattices</strong> -- the lattice type limits which groups are possible
          </li>
          <li>
            <strong>The Alhambra</strong> -- all 17 groups appear in Islamic art made centuries earlier
          </li>
        </ul>
      </section>
    </SymmetryPageLayout>
  );
}
